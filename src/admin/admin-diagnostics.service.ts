import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';
import * as sql from '../database/db-types';
import { DatabaseService } from '../database/database.service';
import type { Identity } from '../auth/auth.service';
import { isSuperAdmin } from '../auth/super-admin';
import { AdminService } from './admin.service';
import { WorkflowService } from './workflow.service';
import { isHomePath, looksLikeBotWall, looksLikeErrorPage, matchContent, readPage } from './link-content';

/** Kết luận chắc chắn là link hỏng hoặc trỏ sai chỗ. */
const BROKEN_STATUSES = new Set<LinkCheckStatus>(['BROKEN_404', 'SOFT_404', 'WRONG_PAGE', 'DNS_ERROR', 'INVALID_URL']);
const MAX_REDIRECTS = 5;
const MAX_PAGE_BYTES = 2_000_000;

/** Địa chỉ nội bộ: không cho máy chủ tự gọi vào mạng của chính nó. */
function isPrivateAddress(ip: string): boolean {
  const v4 = ip.replace(/^::ffff:/i, '');
  if (isIP(v4) === 4) {
    const [a, b] = v4.split('.').map(Number);
    return a === 0 || a === 10 || a === 127 || (a === 100 && b >= 64 && b < 128) || (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b < 32) || (a === 192 && b === 168);
  }
  return ip === '::' || ip === '::1' || /^f[cd]|^fe[89ab]/i.test(ip);
}

async function readLimited(res: Response): Promise<string> {
  if (!res.body) return '';
  const reader = res.body.getReader();
  const parts: Uint8Array[] = [];
  let size = 0;
  while (size < MAX_PAGE_BYTES) {
    const { done, value } = await reader.read();
    if (done) break;
    parts.push(value);
    size += value.length;
  }
  await reader.cancel().catch(() => {});
  return Buffer.concat(parts).toString('utf8');
}

export type LinkCheckStatus =
  | 'OK'
  | 'PARTIAL'
  | 'MISMATCH'
  | 'UNREADABLE'
  | 'HOMEPAGE'
  | 'WRONG_PAGE'
  | 'SOFT_404'
  | 'DNS_ERROR'
  | 'REDIRECT'
  | 'RESTRICTED_403'
  | 'BROKEN_404'
  | 'SERVER_ERROR'
  | 'TIMEOUT'
  | 'NETWORK_ERROR'
  | 'NON_HTTPS'
  | 'INVALID_URL';

export interface LinkCheckResult {
  url: string;
  status: LinkCheckStatus;
  httpStatus: number | null;
  finalUrl: string | null;
  isHttps: boolean;
  message: string;
  checkedAt: string;
}

export interface DiagnosticIssue {
  id: string;
  code: string;
  title: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  category: 'technical' | 'validity' | 'domain';
  fieldKey: string;
  tab: 'overview' | 'content' | 'validity' | 'links' | 'issues';
  currentValue: string;
  cause: string;
  impact: string;
  suggestion: string;
  suggestedPatch: Record<string, unknown> | null;
  reference: string;
  dismissed: boolean;
  dismissReason?: string;
}

const EDITORS = new Set(['editor', 'reviewer', 'admin']);
/** Ghi nhận người thật đã tự mở link, lưu trong nhật ký kiểm duyệt (không đổi cấu trúc CSDL). */
const MANUAL_LINK_NOTE = 'Đã mở link xem tay: ';

function manualNote(url: string): string {
  return `${MANUAL_LINK_NOTE}${url}`.slice(0, 1000);
}

function ensureId(raw: string): number {
  if (!/^[1-9]\d{0,14}$/.test(String(raw ?? ''))) {
    throw new BadRequestException('Mã phiên bản không hợp lệ');
  }
  return Number(raw);
}

function needAnyRole(actor: Identity, allowed: Set<string>): void {
  if (!actor.roles.some((r) => allowed.has(r))) {
    throw new ForbiddenException('Tài khoản không có quyền thực hiện thao tác này');
  }
}

@Injectable()
export class AdminDiagnosticsService {
  private readonly linkCheckCache = new Map<string, LinkCheckResult>();
  private readonly dismissedIssues = new Map<
    string,
    { actorId: number; actorName: string; reason: string; dismissedAt: string }
  >();

  constructor(
    private readonly db: DatabaseService,
    private readonly admin: AdminService,
    private readonly workflow: WorkflowService,
  ) {}

  async getLinks(rawVersionId: string) {
    const versionId = ensureId(rawVersionId);
    const d = this.db.dialect;
    const verRes = await this.db.request().input('id', sql.BigInt, versionId).query(`
      SELECT ${d.top1Head} kv.id AS "versionId", kv.title, kv.editorial_status AS "editorialStatus",
             ki.business_code AS "businessCode"
      FROM ${d.tbl('knowledge_version')} kv
      JOIN ${d.tbl('knowledge_item')} ki ON ki.id=kv.item_id AND ki.deleted_at IS NULL
      WHERE kv.id=@id ${d.limit1Tail};
    `);
    const ver = verRes.recordset[0] as
      | { versionId: number; title: string; editorialStatus: string; businessCode: string }
      | undefined;
    if (!ver) throw new NotFoundException('Không tìm thấy phiên bản nội dung');

    const manualRes = await this.db.request()
      .input('id', sql.BigInt, versionId)
      .input('prefix', sql.NVarChar(100), `${MANUAL_LINK_NOTE}%`)
      .query(`
        SELECT me.reason_note AS "note", me.occurred_at AS "at", u.display_name AS "by"
        FROM ${d.tbl('moderation_event')} me
        JOIN ${d.tbl('app_user')} u ON u.id=me.actor_id
        WHERE me.version_id=@id AND me.action='dismiss_issue' AND me.reason_note LIKE @prefix
        ORDER BY me.occurred_at, me.id;
      `);
    // Xếp tăng dần nên lần xem sau cùng của mỗi link ghi đè lần trước.
    const manualChecks = new Map(manualRes.recordset.map((row) => [String(row.note), { by: row.by, at: row.at }]));

    const [snapRes, legalRes] = await Promise.all([
      this.db.request().input('id', sql.BigInt, versionId).query(`
        SELECT kvs.snapshot_id AS "snapshotId", kvs.evidence_role AS "evidenceRole",
               kvs.locator, ss.source_id AS "sourceId", ss.captured_url AS "capturedUrl",
               ss.captured_at AS "capturedAt", ${d.hex64('ss.content_sha256')} AS "sha256Hex",
               s.title AS "sourceTitle", s.canonical_url AS "canonicalUrl",
               s.trust_tier AS "trustTier", fa.storage_key AS "storageKey",
               latest.decision AS "verificationDecision", latest.verified_at AS "verifiedAt"
        FROM ${d.tbl('knowledge_version_source')} kvs
        JOIN ${d.tbl('source_snapshot')} ss ON ss.id=kvs.snapshot_id
        JOIN ${d.tbl('source')} s ON s.id=ss.source_id
        LEFT JOIN ${d.tbl('file_asset')} fa ON fa.id=ss.file_asset_id
        ${d.lateralOne(
          'latest',
          `SELECT sv.decision, sv.verified_at
           FROM ${d.tbl('source_verification')} sv
           WHERE sv.source_snapshot_id=ss.id AND sv.verified_at<=${d.now}
           ORDER BY sv.verified_at DESC, sv.id DESC`,
        )}
        WHERE kvs.version_id=@id
        ORDER BY kvs.evidence_role, kvs.snapshot_id;
      `),
      this.db.request().input('id', sql.BigInt, versionId).query(`
        SELECT ld.id AS "legalDocumentId", ld.document_number AS "documentNumber",
               ld.title, kb.basis_role AS "basisRole", ld.official_status_note AS "statusNote"
        FROM ${d.tbl('knowledge_basis_document')} kb
        JOIN ${d.tbl('legal_document')} ld ON ld.id=kb.legal_document_id
        WHERE kb.knowledge_version_id=@id
        ORDER BY ld.issued_on DESC, ld.id;
      `),
    ]);

    const seenUrls = new Set<string>();
    const links = snapRes.recordset.map((row) => {
      const url = String(row.capturedUrl || row.canonicalUrl || '').trim();
      const duplicate = url ? seenUrls.has(url) : false;
      if (url) seenUrls.add(url);
      const cached = this.linkCheckCache.get(`${versionId}:${url}`) ?? null;
      return {
        linkId: `snap-${row.snapshotId}`,
        kind: 'source_snapshot',
        snapshotId: Number(row.snapshotId),
        sourceId: Number(row.sourceId),
        sourceTitle: row.sourceTitle,
        url,
        evidenceRole: row.evidenceRole,
        locator: row.locator,
        trustTier: row.trustTier,
        capturedAt: row.capturedAt,
        sha256Hex: row.sha256Hex,
        storageKey: row.storageKey,
        verificationDecision: row.verificationDecision ?? 'needs_review',
        verifiedAt: row.verifiedAt,
        isDuplicate: duplicate,
        lastCheck: cached,
        manualCheck: manualChecks.get(manualNote(url)) ?? null,
      };
    });

    return {
      versionId,
      title: ver.title,
      businessCode: ver.businessCode,
      editorialStatus: ver.editorialStatus,
      links,
      legalDocuments: legalRes.recordset,
    };
  }

  /** Chặn link trỏ vào mạng nội bộ. Bộ kiểm thử ghi đè để dùng được máy chủ giả trên 127.0.0.1. */
  protected async isBlockedHost(hostname: string): Promise<boolean> {
    const host = hostname.replace(/^\[|\]$/g, '');
    if (isIP(host)) return isPrivateAddress(host);
    const addresses = await lookup(host, { all: true });
    return addresses.some((item) => isPrivateAddress(item.address));
  }

  async checkUrlStatus(url: string, expectedTitles: string[] = []): Promise<LinkCheckResult> {
    const checkedAt = new Date().toISOString();
    let parsed: URL;
    try {
      parsed = new URL(url);
      if (!['http:', 'https:'].includes(parsed.protocol)) {
        throw new Error('Unsupported protocol');
      }
    } catch {
      return {
        url,
        status: 'INVALID_URL',
        httpStatus: null,
        finalUrl: null,
        isHttps: false,
        message: 'Địa chỉ viết sai hoặc thiếu http:// / https://',
        checkedAt,
      };
    }

    const isHttps = parsed.protocol === 'https:';
    let current = parsed;
    let httpStatus: number | null = null;
    const done = (status: LinkCheckStatus, message: string): LinkCheckResult => ({
      url,
      status,
      httpStatus,
      finalUrl: current.toString(),
      isHttps: current.protocol === 'https:',
      message: current.toString() === parsed.toString() ? message : `${message} (đã chuyển tới ${current.toString()})`,
      checkedAt,
    });

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    try {
      let res: Response;
      for (let hop = 0; ; hop++) {
        if (await this.isBlockedHost(current.hostname)) {
          return done('INVALID_URL', 'Địa chỉ trỏ vào mạng nội bộ, không phải trang công khai');
        }
        res = await fetch(current.toString(), {
          redirect: 'manual',
          signal: controller.signal,
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36 GocDanSinh-LinkChecker/1.0',
            Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
            'Accept-Language': 'vi-VN,vi;q=0.9,en;q=0.8',
          },
        });
        httpStatus = res.status;
        const location = res.headers.get('location');
        if (res.status < 300 || res.status >= 400 || !location) break;
        await res.body?.cancel().catch(() => {});
        if (hop >= MAX_REDIRECTS) return done('REDIRECT', 'Chuyển hướng quá nhiều lần, hãy mở link kiểm tra');
        const next = new URL(location, current);
        if (!['http:', 'https:'].includes(next.protocol)) return done('REDIRECT', 'Chuyển hướng tới địa chỉ lạ, hãy mở link kiểm tra');
        current = next;
      }

      const drop = async () => { await res.body?.cancel().catch(() => {}); };
      if (res.status === 404 || res.status === 410) {
        await drop();
        return done('BROKEN_404', `Trang không còn tồn tại (HTTP ${res.status})`);
      }
      if ([401, 403, 429].includes(res.status)) {
        await drop();
        return done('RESTRICTED_403', `Trang chặn kiểm tra tự động (HTTP ${res.status}). Chưa biết đúng hay sai, hãy mở link xem tay`);
      }
      if (res.status >= 400) {
        await drop();
        return done('SERVER_ERROR', `Trang nguồn báo lỗi HTTP ${res.status} (có thể tạm thời)`);
      }
      if (!isHomePath(parsed) && isHomePath(current)) {
        await drop();
        return done('WRONG_PAGE', 'Bài không còn ở địa chỉ này: trang đẩy về trang chủ');
      }

      const type = res.headers.get('content-type') ?? '';
      if (type && !/text\/|html|xml/i.test(type)) {
        await drop();
        return done('UNREADABLE', `Mở được nhưng là tệp (${type.split(';')[0]}), chưa đọc nội dung; hãy mở xem tay`);
      }

      const page = readPage(await readLimited(res));
      if (looksLikeBotWall(page)) {
        return done('RESTRICTED_403', 'Trang bắt xác nhận không phải máy. Chưa biết đúng hay sai, hãy mở link xem tay');
      }
      if (looksLikeErrorPage(page)) return done('SOFT_404', 'Trang mở ra nhưng báo không tìm thấy bài');
      if (isHomePath(current)) return done('HOMEPAGE', 'Link chỉ là trang chủ, cần thay bằng link đúng bài');

      const headline = page.headlines[0] ? ` Tiêu đề trang: "${page.headlines[0].slice(0, 160)}"` : '';
      const match = matchContent(page, expectedTitles);
      if (match === 'unreadable') {
        return done('UNREADABLE', `Mở được nhưng không đọc được nội dung tự động, chưa biết đúng bài hay không.${headline}`);
      }
      if (match === 'mismatch') return done('MISMATCH', `Mở được nhưng nội dung không thấy khớp tài liệu.${headline}`);
      if (match === 'partial') return done('PARTIAL', `Trang có nhắc nội dung này nhưng tiêu đề khác, hãy đọc đối chiếu.${headline}`);
      if (current.protocol !== 'https:') return done('NON_HTTPS', `Đúng bài nhưng chưa dùng HTTPS.${headline}`);
      return done('OK', `Mở được, tiêu đề hoặc số hiệu khớp tài liệu.${headline}`);
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        return done('TIMEOUT', 'Trang không trả lời sau 15 giây. Chưa biết đúng hay sai, hãy mở link xem tay');
      }
      const cause = (err as { cause?: { code?: unknown } } | null)?.cause;
      const code = String(cause?.code ?? (err as { code?: unknown } | null)?.code ?? '');
      if (code === 'ENOTFOUND') return done('DNS_ERROR', 'Tên miền không tồn tại, kiểm tra lại địa chỉ');
      if (/CERT|UNABLE_TO_VERIFY|ERR_TLS/i.test(code)) {
        return done('NETWORK_ERROR', `Chứng chỉ bảo mật của trang chưa đầy đủ (${code}). Trình duyệt có thể vẫn mở được, hãy xem tay`);
      }
      return done('NETWORK_ERROR', `Máy chủ không kết nối được tới trang (${code || 'lỗi mạng'}). Chưa biết đúng hay sai, hãy xem tay`);
    } finally {
      clearTimeout(timer);
    }
  }

  async checkLinks(rawVersionId: string, actor: Identity, body: Record<string, unknown>) {
    needAnyRole(actor, EDITORS);
    const versionId = ensureId(rawVersionId);
    const data = await this.getLinks(String(versionId));
    const targetUrl = typeof body.url === 'string' ? body.url.trim() : '';
    const targets = data.links.filter((l) => l.url && (!targetUrl || l.url === targetUrl));
    if (targetUrl && !targets.length) {
      throw new BadRequestException('Đường dẫn này không thuộc tài liệu');
    }

    const results: LinkCheckResult[] = [];
    const seen = new Set<string>();
    for (const link of targets) {
      if (seen.has(link.url)) continue;
      seen.add(link.url);
      // Tên nguồn ngắn thường là tên cơ quan ("Công an tỉnh ..."), so vào sẽ khớp nhầm mọi trang của cơ quan đó.
      const sourceTitle = String(link.sourceTitle ?? '');
      const expected = [data.title, sourceTitle.split(/\s+/).length >= 8 ? sourceTitle : ''].filter(Boolean);
      const res = await this.checkUrlStatus(link.url, expected);
      this.linkCheckCache.set(`${versionId}:${link.url}`, res);
      results.push(res);
    }
    return {
      ok: true,
      versionId,
      checkedCount: results.length,
      results,
    };
  }

  /** Người nhập xác nhận đã tự mở link. Chỉ là ghi nhận: không đổi trạng thái "Xác minh" của nguồn. */
  async markLinkChecked(rawVersionId: string, actor: Identity, body: Record<string, unknown>) {
    needAnyRole(actor, EDITORS);
    const versionId = ensureId(rawVersionId);
    const url = typeof body.url === 'string' ? body.url.trim() : '';
    const data = await this.getLinks(String(versionId));
    if (!url || !data.links.some((l) => l.url === url)) {
      throw new BadRequestException('Đường dẫn này không thuộc tài liệu');
    }
    const d = this.db.dialect;
    await this.db.request()
      .input('ver', sql.BigInt, versionId)
      .input('actor', sql.BigInt, actor.id)
      .input('status', sql.NVarChar(20), data.editorialStatus)
      .input('note', sql.NVarChar(1000), manualNote(url))
      .query(`
        INSERT INTO ${d.tbl('moderation_event')}(version_id, actor_id, action, from_status, to_status, reason_note, occurred_at)
        VALUES (@ver, @actor, 'dismiss_issue', @status, @status, @note, ${d.now});
      `);
    return { ok: true, versionId };
  }

  async updateLink(rawVersionId: string, actor: Identity, body: Record<string, unknown>) {
    needAnyRole(actor, EDITORS);
    const requestedId = ensureId(rawVersionId);
    const action = typeof body.action === 'string' ? body.action.trim() : 'replace';
    const newUrl = typeof body.url === 'string' ? body.url.trim() : '';
    const sourceTitle = typeof body.sourceTitle === 'string' ? body.sourceTitle.trim().slice(0, 300) : '';
    const evidenceRole = typeof body.evidenceRole === 'string' && ['primary_legal', 'procedure_official', 'scam_advisory', 'supporting'].includes(body.evidenceRole)
      ? body.evidenceRole
      : 'supporting';
    const reason = typeof body.reason === 'string' ? body.reason.trim() : '';
    if (reason.length < 5) {
      throw new BadRequestException('Vui lòng nhập lý do cập nhật đường dẫn (tối thiểu 5 ký tự)');
    }
    if (action !== 'remove') {
      let parsed: URL;
      try {
        parsed = new URL(newUrl);
      } catch {
        throw new BadRequestException('Đường dẫn URL mới không đúng định dạng');
      }
      if (!['http:', 'https:'].includes(parsed.protocol)) {
        throw new BadRequestException('Chỉ chấp nhận đường dẫn http:// hoặc https://');
      }
    }

    const ensured = await this.workflow.ensureEditableDraft(String(requestedId), actor);
    const targetVersionId = ensured.versionId;
    const oldSnapshotId = body.snapshotId ? Number(body.snapshotId) : null;
    const d = this.db.dialect;

    const result = await this.db.transaction(async (req) => {
      // Nguồn đổi thì kết quả kiểm tra tự động cũ không còn đúng: Biên tập viên phải kiểm tra lại trước khi gửi duyệt.
      await req().input('ver', sql.BigInt, targetVersionId).query(`
        UPDATE ${d.tbl('knowledge_version')}
        SET auto_check_result=NULL, auto_check_note=NULL, auto_checked_at=NULL,
            risk_level=NULL, review_track=NULL, classified_by=NULL, classified_at=NULL
        WHERE id=@ver AND editorial_status IN ('draft','rejected');
      `);
      let oldUrl = '';
      if (oldSnapshotId && Number.isInteger(oldSnapshotId) && oldSnapshotId > 0) {
        const oldRes = await req()
          .input('ver', sql.BigInt, targetVersionId)
          .input('snap', sql.BigInt, oldSnapshotId)
          .query(`
            SELECT ss.captured_url AS "capturedUrl", s.canonical_url AS "canonicalUrl",
                   s.title AS "sourceTitle", kvs.evidence_role AS "evidenceRole"
            FROM ${d.tbl('knowledge_version_source')} kvs
            JOIN ${d.tbl('source_snapshot')} ss ON ss.id=kvs.snapshot_id
            JOIN ${d.tbl('source')} s ON s.id=ss.source_id
            WHERE kvs.version_id=@ver AND kvs.snapshot_id=@snap;
          `);
        const oldRow = oldRes.recordset[0] as
          | { capturedUrl?: string; canonicalUrl?: string; sourceTitle?: string; evidenceRole?: string }
          | undefined;
        oldUrl = String(oldRow?.capturedUrl || oldRow?.canonicalUrl || '');
        if (action === 'remove' || action === 'replace') {
          await req()
            .input('ver', sql.BigInt, targetVersionId)
            .input('snap', sql.BigInt, oldSnapshotId)
            .query(`DELETE FROM ${d.tbl('knowledge_version_source')} WHERE version_id=@ver AND snapshot_id=@snap;`);
        }
      }

      if (action === 'remove') {
        await req()
          .input('ver', sql.BigInt, targetVersionId)
          .input('actor', sql.BigInt, actor.id)
          .input('note', sql.NVarChar(1000), `Gỡ liên kết nguồn ${oldUrl || `#${oldSnapshotId}`}: ${reason}`)
          .query(`
            INSERT INTO ${d.tbl('moderation_event')}(version_id, actor_id, action, from_status, to_status, reason_note, occurred_at)
            VALUES (@ver, @actor, 'edit', 'draft', 'draft', @note, ${d.now});
          `);
        return { action: 'remove', newSnapshotId: null, oldUrl };
      }

      // Dùng chung cách gắn nguồn với bước tiếp nhận: mức tin cậy theo tên miền, bản lưu, trạng thái "cần xác minh".
      const newSnapshotId = await this.workflow.attachSourceUrl(
        req, targetVersionId, newUrl, sourceTitle, actor, null, evidenceRole,
      );

      await req()
        .input('ver', sql.BigInt, targetVersionId)
        .input('actor', sql.BigInt, actor.id)
        .input('note', sql.NVarChar(1000), `Cập nhật URL (${oldUrl || 'mới'} -> ${newUrl}): ${reason}`)
        .query(`
          INSERT INTO ${d.tbl('moderation_event')}(version_id, actor_id, action, from_status, to_status, reason_note, occurred_at)
          VALUES (@ver, @actor, 'evidence_attach', 'draft', 'draft', @note, ${d.now});
        `);

      return { action, newSnapshotId, oldUrl };
    });

    return {
      ok: true,
      versionId: targetVersionId,
      createdNewDraft: ensured.createdNewDraft,
      verificationDecision: 'needs_review',
      ...result,
    };
  }

  async getIssues(rawVersionId: string) {
    const versionId = ensureId(rawVersionId);
    const detail = (await this.admin.detail(String(versionId))) as Record<string, unknown>;
    const issues: DiagnosticIssue[] = [];
    const today = new Date().toISOString().slice(0, 10);
    const soonDate = new Date(Date.now() + 30 * 86400_000).toISOString().slice(0, 10);

    const addIssue = (item: Omit<DiagnosticIssue, 'id' | 'dismissed' | 'dismissReason'>) => {
      const dismissKey = `${versionId}:${item.code}`;
      const dismissed = this.dismissedIssues.get(dismissKey);
      issues.push({
        id: dismissKey,
        ...item,
        dismissed: Boolean(dismissed),
        dismissReason: dismissed?.reason,
      });
    };

    const title = String(detail.title ?? '').trim();
    const summary = String(detail.summary ?? '').trim();
    const bodyMd = String(detail.bodyMarkdown ?? '').trim();
    const domain = String(detail.domainCode ?? '');
    const effFrom = detail.effectiveFrom ? String(detail.effectiveFrom).slice(0, 10) : '';
    const effTo = detail.effectiveTo ? String(detail.effectiveTo).slice(0, 10) : '';
    const evidence = Array.isArray(detail.evidence) ? (detail.evidence as Array<Record<string, unknown>>) : [];
    const legalBases = Array.isArray(detail.legalBases) ? (detail.legalBases as Array<Record<string, unknown>>) : [];

    // 1. Technical & Data checks (only provable NOT NULL / source / HTTP rules)
    if (!title) {
      addIssue({
        code: 'TECH_MISSING_TITLE',
        title: 'Thiếu tiêu đề tài liệu',
        severity: 'critical',
        category: 'technical',
        fieldKey: 'title',
        tab: 'content',
        currentValue: '(Trống)',
        cause: 'Trường title (NOT NULL) đang trống.',
        impact: 'Vi phạm ràng buộc cơ sở dữ liệu và không hiển thị được trên giao diện.',
        suggestion: 'Nhập tiêu đề đầy đủ của văn bản / thủ tục / cảnh báo.',
        suggestedPatch: null,
        reference: 'Ràng buộc NOT NULL knowledge_version.title (01_schema.sql)',
      });
    }
    if (!summary) {
      addIssue({
        code: 'TECH_MISSING_SUMMARY',
        title: 'Thiếu tóm tắt tài liệu',
        severity: 'high',
        category: 'technical',
        fieldKey: 'summary',
        tab: 'content',
        currentValue: '(Trống)',
        cause: 'Trường summary (NOT NULL) đang trống.',
        impact: 'Vi phạm ràng buộc cơ sở dữ liệu và thẻ xem trước thiếu mô tả.',
        suggestion: 'Nhập phần tóm tắt nội dung chính.',
        suggestedPatch: null,
        reference: 'Ràng buộc NOT NULL knowledge_version.summary (01_schema.sql)',
      });
    }
    if (!bodyMd) {
      addIssue({
        code: 'TECH_MISSING_BODY',
        title: 'Thiếu nội dung chi tiết',
        severity: 'critical',
        category: 'technical',
        fieldKey: 'bodyMarkdown',
        tab: 'content',
        currentValue: '(Trống)',
        cause: 'Trường body_markdown (NOT NULL) đang trống.',
        impact: 'RAG không có nội dung để truy hồi và trích dẫn.',
        suggestion: 'Nhập nội dung chi tiết từ nguồn chính thức.',
        suggestedPatch: null,
        reference: 'Ràng buộc NOT NULL knowledge_version.body_markdown (01_schema.sql)',
      });
    }
    if (evidence.length === 0) {
      addIssue({
        code: 'TECH_MISSING_EVIDENCE',
        title: 'Chưa gắn nguồn tham chiếu / minh chứng',
        severity: 'critical',
        category: 'technical',
        fieldKey: 'links',
        tab: 'links',
        currentValue: '0 nguồn',
        cause: 'Phiên bản chưa liên kết tới source_snapshot nào.',
        impact: 'Không thể đối chiếu gốc và AI không được phép trích dẫn nguồn chưa kiểm chứng.',
        suggestion: 'Thêm ít nhất 1 URL nguồn chính thống hoặc tệp minh chứng tại tab Đường dẫn & Nguồn.',
        suggestedPatch: null,
        reference: 'Nguyên tắc kiểm chứng RAG 100% có trích dẫn',
      });
    } else {
      const unverified = evidence.filter((e) => !e.isVerified);
      if (unverified.length > 0) {
        addIssue({
          code: 'TECH_UNVERIFIED_SOURCE',
          title: `Có ${unverified.length} nguồn chưa được xác minh`,
          severity: 'high',
          category: 'technical',
          fieldKey: 'links',
          tab: 'links',
          currentValue: `${unverified.length}/${evidence.length} nguồn chưa accepted`,
          cause: 'Minh chứng mới thêm hoặc đang ở trạng thái needs_review.',
          impact: 'Cần xác minh nguồn trước khi phê duyệt công bố.',
          suggestion: 'Mở tab Đường dẫn & Nguồn để kiểm tra link và xác minh minh chứng.',
          suggestedPatch: null,
          reference: 'Quy trình 5 bước – Bước 2/3',
        });
      }
      for (const e of evidence) {
        const u = String(e.sourceUrl ?? '');
        const cached = this.linkCheckCache.get(`${versionId}:${u}`);
        if (u.startsWith('http://')) {
          addIssue({
            code: 'LINK_NON_HTTPS',
            title: 'Đường dẫn nguồn chưa dùng HTTPS',
            severity: 'medium',
            category: 'technical',
            fieldKey: 'links',
            tab: 'links',
            currentValue: u,
            cause: 'URL dùng giao thức http:// thay vì https://.',
            impact: 'Trình duyệt có thể cảnh báo kết nối không an toàn khi người dân bấm căn cứ.',
            suggestion: 'Kiểm tra và nâng cấp đường dẫn lên https:// nếu trang nguồn hỗ trợ.',
            suggestedPatch: null,
            reference: 'Chính sách nguồn an toàn',
          });
        }
        if (cached && BROKEN_STATUSES.has(cached.status)) {
          addIssue({
            code: 'LINK_BROKEN',
            title: `Đường dẫn nguồn bị lỗi (${cached.status})`,
            severity: 'critical',
            category: 'technical',
            fieldKey: 'links',
            tab: 'links',
            currentValue: `${u} (${cached.message})`,
            cause: 'Kiểm tra link thấy trang không còn, trỏ sai chỗ hoặc địa chỉ sai.',
            impact: 'Người dân bấm vào trích dẫn của AI sẽ không tới được bài nguồn.',
            suggestion: 'Thay thế bằng URL chính thức còn hoạt động tại tab Đường dẫn & Nguồn.',
            suggestedPatch: null,
            reference: 'Kiểm tra liên kết tự động',
          });
        }
      }
    }

    // 2. Legal validity checks
    if (!effFrom) {
      addIssue({
        code: 'VAL_MISSING_EFFECTIVE_FROM',
        title: 'Chưa có ngày bắt đầu hiệu lực',
        severity: 'high',
        category: 'validity',
        fieldKey: 'effectiveFrom',
        tab: 'validity',
        currentValue: '(Trống)',
        cause: 'Trường effective_from chưa được nhập.',
        impact: 'Không thể công bố hoặc xác định phạm vi hiệu lực theo thời gian.',
        suggestion: 'Nhập ngày hiệu lực theo văn bản gốc (hoặc ngày công bố cảnh báo).',
        suggestedPatch: { effectiveFrom: today },
        reference: 'Ràng buộc công bố CK_publication_fields',
      });
    }
    if (effFrom && effTo && effTo <= effFrom) {
      addIssue({
        code: 'VAL_INVALID_DATE_RANGE',
        title: 'Ngày hết hiệu lực nhỏ hơn hoặc bằng ngày hiệu lực',
        severity: 'critical',
        category: 'validity',
        fieldKey: 'effectiveTo',
        tab: 'validity',
        currentValue: `${effFrom} -> ${effTo}`,
        cause: 'effective_to <= effective_from.',
        impact: 'Vi phạm ràng buộc dữ liệu hiệu lực pháp lý.',
        suggestion: 'Kiểm tra lại ngày ban hành, ngày hiệu lực và ngày hết hiệu lực.',
        suggestedPatch: null,
        reference: 'CK_version_dates',
      });
    }
    if (effTo && effTo < today && detail.editorialStatus === 'published' && !detail.withdrawnAt) {
      addIssue({
        code: 'VAL_EXPIRED_STILL_PUBLISHED',
        title: 'Tài liệu đã hết hiệu lực nhưng vẫn đang công bố',
        severity: 'critical',
        category: 'validity',
        fieldKey: 'effectiveTo',
        tab: 'validity',
        currentValue: `Hết hiệu lực ${effTo}`,
        cause: 'Ngày hết hiệu lực nhỏ hơn ngày hiện tại nhưng chưa được gỡ công bố hoặc thay thế.',
        impact: 'Người dân và AI có thể tra cứu nhầm quy định đã hết hiệu lực.',
        suggestion: 'Cập nhật phiên bản mới thay thế hoặc gỡ công bố phiên bản này.',
        suggestedPatch: null,
        reference: 'Mục V & VI.2 – Kiểm soát hiệu lực RAG',
      });
    } else if (effTo && effTo >= today && effTo <= soonDate) {
      addIssue({
        code: 'VAL_EXPIRING_SOON',
        title: `Tài liệu sắp hết hiệu lực (${effTo})`,
        severity: 'medium',
        category: 'validity',
        fieldKey: 'effectiveTo',
        tab: 'validity',
        currentValue: effTo,
        cause: 'Ngày hết hiệu lực trong vòng 30 ngày tới.',
        impact: 'Cần rà soát văn bản thay thế kịp thời.',
        suggestion: 'Kiểm tra Công báo xem đã có văn bản sửa đổi/thay thế chưa.',
        suggestedPatch: null,
        reference: 'Hậu kiểm định kỳ',
      });
    }
    if ((domain === 'LEGAL' || domain === 'ADMIN') && legalBases.length === 0) {
      addIssue({
        code: 'VAL_MISSING_LEGAL_BASIS',
        title: 'Thiếu liên kết văn bản pháp lý làm căn cứ',
        severity: 'high',
        category: 'validity',
        fieldKey: 'legalBases',
        tab: 'validity',
        currentValue: '0 văn bản căn cứ',
        cause: 'Chưa gắn bản ghi trong knowledge_basis_document.',
        impact: 'Không theo dõi được tự động khi văn bản gốc bị sửa đổi/thay thế.',
        suggestion: 'Liên kết văn bản luật/nghị định/thông tư gốc tại tab Hiệu lực & văn bản liên quan.',
        suggestedPatch: null,
        reference: 'Quy trình 5 bước – Theo dõi hiệu lực',
      });
    }

    // 3. Domain-specific checks
    if (domain === 'LEGAL') {
      const ben = (detail.benefit as Record<string, unknown> | null) ?? null;
      if (!ben || !String(ben.beneficiaryGroup ?? '').trim()) {
        addIssue({
          code: 'LEG_MISSING_BENEFICIARY',
          title: 'Thiếu đối tượng thụ hưởng / áp dụng',
          severity: 'high',
          category: 'domain',
          fieldKey: 'beneficiaryGroup',
          tab: 'content',
          currentValue: '(Trống)',
          cause: 'Trường beneficiary_group của nhóm LEGAL đang trống.',
          impact: 'AI khó trả lời đúng trường hợp công dân có thuộc diện áp dụng không.',
          suggestion: 'Ghi rõ đối tượng áp dụng theo điều khoản căn cứ.',
          suggestedPatch: null,
          reference: 'Cấu trúc nhóm LEGAL',
        });
      }
      if (!ben || !String(ben.entitlementText ?? '').trim()) {
        addIssue({
          code: 'LEG_MISSING_ENTITLEMENT',
          title: 'Thiếu nội dung quyền lợi / quy định chính',
          severity: 'high',
          category: 'domain',
          fieldKey: 'entitlementText',
          tab: 'content',
          currentValue: '(Trống)',
          cause: 'Trường entitlement_text đang trống.',
          impact: 'Thiếu phần thông tin cốt lõi cho người dân.',
          suggestion: 'Tóm tắt rõ quyền lợi, mức hưởng hoặc nghĩa vụ pháp lý chính.',
          suggestedPatch: null,
          reference: 'Cấu trúc nhóm LEGAL',
        });
      }
    } else if (domain === 'ADMIN') {
      const proc = (detail.procedure as Record<string, unknown> | null) ?? null;
      const steps = Array.isArray(detail.steps) ? detail.steps : [];
      const reqs = Array.isArray(detail.requirements) ? detail.requirements : [];
      if (!proc || !String(proc.processingTime ?? '').trim()) {
        addIssue({
          code: 'ADM_MISSING_TIME',
          title: 'Thiếu thời hạn giải quyết thủ tục',
          severity: 'high',
          category: 'domain',
          fieldKey: 'processingTime',
          tab: 'content',
          currentValue: '(Trống)',
          cause: 'Trường processing_time_text chưa có dữ liệu.',
          impact: 'Người dân không biết thời gian chờ giải quyết hồ sơ.',
          suggestion: 'Bổ sung thời hạn theo Cổng Dịch vụ công Quốc gia (ví dụ: 03 ngày làm việc).',
          suggestedPatch: null,
          reference: 'Cấu trúc nhóm ADMIN',
        });
      }
      if (!proc || !String(proc.resultDescription ?? '').trim()) {
        addIssue({
          code: 'ADM_MISSING_RESULT',
          title: 'Thiếu mô tả kết quả giải quyết',
          severity: 'medium',
          category: 'domain',
          fieldKey: 'resultDescription',
          tab: 'content',
          currentValue: '(Trống)',
          cause: 'Trường result_description chưa có dữ liệu.',
          impact: 'Người dân không rõ sẽ nhận giấy tờ/kết quả gì.',
          suggestion: 'Bổ sung tên kết quả (bản giấy / bản điện tử trên VNeID).',
          suggestedPatch: null,
          reference: 'Cấu trúc nhóm ADMIN',
        });
      }
      if (steps.length === 0) {
        addIssue({
          code: 'ADM_MISSING_STEPS',
          title: 'Chưa có các bước thực hiện thủ tục',
          severity: 'high',
          category: 'domain',
          fieldKey: 'steps',
          tab: 'content',
          currentValue: '0 bước',
          cause: 'Bảng procedure_step chưa có dữ liệu cho phiên bản này.',
          impact: 'Chatbot không thể hướng dẫn quy trình từng bước cho người dân.',
          suggestion: 'Kiểm tra và bổ sung trình tự các bước thực hiện từ nguồn Cổng DVC.',
          suggestedPatch: null,
          reference: 'Khung trả lời RAG: Kết luận -> Các bước',
        });
      }
    } else if (domain === 'SCAM') {
      const scam = (detail.scam as Record<string, unknown> | null) ?? null;
      if (!scam || !String(scam.warningSigns ?? '').trim()) {
        addIssue({
          code: 'SCM_MISSING_SIGNS',
          title: 'Thiếu dấu hiệu nhận biết lừa đảo',
          severity: 'high',
          category: 'domain',
          fieldKey: 'warningSigns',
          tab: 'content',
          currentValue: '(Trống)',
          cause: 'Trường warning_signs đang trống.',
          impact: 'Người dân khó đối chiếu dấu hiệu thực tế để phòng tránh.',
          suggestion: 'Bổ sung các dấu hiệu nhận biết đặc trưng của thủ đoạn này.',
          suggestedPatch: null,
          reference: 'Cấu trúc nhóm SCAM',
        });
      }
      if (!scam || !String(scam.immediateActions ?? '').trim()) {
        addIssue({
          code: 'SCM_MISSING_ACTIONS',
          title: 'Thiếu hướng dẫn xử lý khẩn cấp',
          severity: 'critical',
          category: 'domain',
          fieldKey: 'immediateActions',
          tab: 'content',
          currentValue: '(Trống)',
          cause: 'Trường immediate_actions đang trống.',
          impact: 'Nạn nhân không biết bước sơ cứu tài chính ngay lập tức.',
          suggestion: 'Ghi rõ hướng dẫn khóa thẻ/tài khoản, đổi mật khẩu, gọi hotline ngân hàng và trình báo Công an.',
          suggestedPatch: null,
          reference: 'An toàn tài chính khẩn cấp',
        });
      }
    }

    const activeIssues = issues.filter((i) => !i.dismissed);
    return {
      versionId,
      totalCount: issues.length,
      activeCount: activeIssues.length,
      criticalCount: activeIssues.filter((i) => i.severity === 'critical').length,
      highCount: activeIssues.filter((i) => i.severity === 'high').length,
      issues,
    };
  }

  async applyIssueSuggestion(rawVersionId: string, actor: Identity, body: Record<string, unknown>) {
    needAnyRole(actor, EDITORS);
    const versionId = ensureId(rawVersionId);
    const issueCode = typeof body.issueCode === 'string' ? body.issueCode.trim() : '';
    const detail = (await this.admin.detail(String(versionId))) as Record<string, unknown>;
    const issuesData = await this.getIssues(String(versionId));
    const issue = issuesData.issues.find((i) => i.code === issueCode);
    if (!issue) throw new NotFoundException('Không tìm thấy mã vấn đề cần áp dụng');

    const patch = (body.patch && typeof body.patch === 'object' ? body.patch : issue.suggestedPatch) as Record<
      string,
      unknown
    > | null;
    if (!patch || Object.keys(patch).length === 0) {
      throw new BadRequestException('Vấn đề này cần biên tập viên nhập nội dung thủ công tại trường tương ứng');
    }

    const saved = await this.workflow.saveDraft(String(versionId), actor, {
      title: patch.title ?? detail.title,
      summary: patch.summary ?? detail.summary,
      bodyMarkdown: patch.bodyMarkdown ?? detail.bodyMarkdown,
      effectiveFrom:
        patch.effectiveFrom ??
        (detail.effectiveFrom ? String(detail.effectiveFrom).slice(0, 10) : new Date().toISOString().slice(0, 10)),
      effectiveTo: patch.effectiveTo ?? (detail.effectiveTo ? String(detail.effectiveTo).slice(0, 10) : undefined),
      autoCreateDraft: true,
    });

    return { ...saved, appliedCode: issueCode };
  }

  async dismissIssue(rawVersionId: string, actor: Identity, body: Record<string, unknown>) {
    needAnyRole(actor, EDITORS);
    const versionId = ensureId(rawVersionId);
    const issueCode = typeof body.issueCode === 'string' ? body.issueCode.trim() : '';
    const reason = typeof body.reason === 'string' ? body.reason.trim() : '';
    if (!issueCode) throw new BadRequestException('Thiếu mã vấn đề (issueCode)');
    if (reason.length < 5) throw new BadRequestException('Vui lòng nhập lý do bỏ qua cảnh báo (tối thiểu 5 ký tự)');

    const d = this.db.dialect;
    await this.db
      .request()
      .input('ver', sql.BigInt, versionId)
      .input('actor', sql.BigInt, actor.id)
      .input('note', sql.NVarChar(1000), `Bỏ qua gợi ý [${issueCode}]: ${reason}`)
      .query(`
        INSERT INTO ${d.tbl('moderation_event')}(version_id, actor_id, action, from_status, to_status, reason_note, occurred_at)
        VALUES (@ver, @actor, 'dismiss_issue', 'draft', 'draft', @note, ${d.now});
      `)
      .catch(() => {});

    this.dismissedIssues.set(`${versionId}:${issueCode}`, {
      actorId: actor.id,
      actorName: actor.displayName,
      reason,
      dismissedAt: new Date().toISOString(),
    });
    return { ok: true, versionId, issueCode };
  }

  async ragResync(actor: Identity) {
    // Đồng bộ lại dữ liệu AI: chỉ Quản trị viên cao nhất (thiết kế 21/12/2026).
    if (!isSuperAdmin(actor)) throw new ForbiddenException('Chỉ Quản trị viên cao nhất được đồng bộ lại dữ liệu AI');
    const d = this.db.dialect;
    await this.db
      .request()
      .query(d.isPg ? `SELECT usp_refresh_legal_validity(NULL);` : `EXEC dbo.usp_refresh_legal_validity @as_of=NULL;`)
      .catch(() => {});

    const [activeRes, excludedRes, chunkRes] = await Promise.all([
      this.db.request().query(`
        SELECT COUNT(*) AS cnt
        FROM ${d.tbl('knowledge_version')} kv
        JOIN ${d.tbl('knowledge_item')} ki ON ki.id=kv.item_id AND ki.deleted_at IS NULL
        WHERE kv.editorial_status='published'
          AND kv.withdrawn_at IS NULL
          AND (kv.effective_to IS NULL OR kv.effective_to >= ${d.isPg ? 'CURRENT_DATE' : 'CAST(GETUTCDATE() AS DATE)'});
      `),
      this.db.request().query(`
        SELECT kv.id AS "versionId", ki.business_code AS "businessCode", kv.title,
               CASE
                 WHEN kv.withdrawn_at IS NOT NULL THEN 'Đã gỡ công bố (withdrawn)'
                 WHEN kv.effective_to IS NOT NULL AND kv.effective_to < ${d.isPg ? 'CURRENT_DATE' : 'CAST(GETUTCDATE() AS DATE)'} THEN 'Đã hết hiệu lực'
                 ELSE 'Chưa công bố'
               END AS "excludeReason"
        FROM ${d.tbl('knowledge_version')} kv
        JOIN ${d.tbl('knowledge_item')} ki ON ki.id=kv.item_id AND ki.deleted_at IS NULL
        WHERE kv.editorial_status='published'
          AND (kv.withdrawn_at IS NOT NULL OR (kv.effective_to IS NOT NULL AND kv.effective_to < ${d.isPg ? 'CURRENT_DATE' : 'CAST(GETUTCDATE() AS DATE)'}))
        ORDER BY kv.id DESC;
      `),
      this.db.request().query(`SELECT COUNT(*) AS cnt FROM ${d.tbl('content_chunk')};`).catch(() => ({ recordset: [{ cnt: 0 }] })),
    ]);

    return {
      ok: true,
      syncedAt: new Date().toISOString(),
      activeEligibleCount: Number(activeRes.recordset[0]?.cnt ?? 0),
      totalChunks: Number(chunkRes.recordset[0]?.cnt ?? 0),
      excludedCount: excludedRes.recordset.length,
      excludedItems: excludedRes.recordset.slice(0, 30),
    };
  }
}
