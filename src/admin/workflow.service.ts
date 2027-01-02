import {
  BadRequestException, ConflictException, ForbiddenException,
  Injectable, Logger, NotFoundException, OnModuleInit,
} from '@nestjs/common';
import * as fs from 'node:fs';
import * as path from 'node:path';
import * as sql from '../database/db-types';
import { DatabaseService, type DbRequest } from '../database/database.service';
import type { Identity } from '../auth/auth.service';
import { isSuperAdmin } from '../auth/super-admin';
import { documentTypeCode, parseFees, parseRequirements } from './procedure-docs';

// Chỉ tài khoản Quản trị chính (isSuperAdmin) được tự duyệt bài mình; mọi tài khoản khác làm đúng vai trò được phân.
const WRITERS = new Set(['editor', 'admin']);
const REVIEWERS = new Set(['reviewer', 'admin']);
const PUBLISHERS = new Set(['publisher', 'admin']);
const EMERGENCY_WITHDRAW = new Set(['publisher', 'admin']);
const EDITOR_OVERRIDE = new Set(['editor', 'admin']);
// Admin/Người phê duyệt hoàn tác gỡ công bố trong vòng 30 giây; quá hạn phải duyệt lại từ đầu.
const UNDO_WITHDRAW_SECONDS = 30;
const ADMIN_ROLE = new Set(['admin']);
type WithdrawSnapshot = {
  title: string;
  summary: string;
  bodyMarkdown: string;
  effectiveFrom: string | null;
  effectiveTo: string | null;
  contentSha256: string | null;
};
// Bước 5: Biên tập viên, Kiểm duyệt viên (hoặc Admin) đề xuất gỡ công bố; Người phê duyệt quyết định.
const WITHDRAW_PROPOSERS = new Set(['editor', 'reviewer', 'admin']);
const WITHDRAW_REASON_KINDS = new Set(['sai_noi_dung', 'het_hieu_luc', 'nguon_hong', 'trung_lap', 'khac']);
const DOMAIN_TO_KIND: Record<string, string> = {
  LEGAL: 'benefit',
  ADMIN: 'procedure',
  SCAM: 'scam',
};
const RELATION_KINDS = new Set([
  'sua_doi',
  'bo_sung',
  'thay_the',
  'thay_the_mot_phan',
  'bai_bo',
  'bai_bo_mot_phan',
]);

function idOf(raw: string): number {
  if (!/^[1-9]\d{0,14}$/.test(raw) || !Number.isSafeInteger(Number(raw))) {
    throw new BadRequestException('ID phiên bản không hợp lệ');
  }
  return Number(raw);
}
function text(value: unknown, max: number, label: string, min = 1): string {
  if (typeof value !== 'string' || value.trim().length < min || value.trim().length > max) {
    throw new BadRequestException(`${label}: cần từ ${min} đến ${max} ký tự`);
  }
  return value.trim();
}
function date(value: unknown): string | null {
  if (value === null || value === undefined || value === '') return null;
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
      !Number.isFinite(Date.parse(value)) || new Date(value).toISOString().slice(0,10) !== value) {
    throw new BadRequestException('Ngày áp dụng phải có định dạng YYYY-MM-DD hợp lệ');
  }
  return value;
}
// Danh sách nhập mỗi dòng một ý (bước thủ tục, điều kiện, dấu hiệu). Trả null nếu không gửi trường này.
export function parseLines(value: unknown, label: string, maxItems = 30, maxLen = 1000): string[] | null {
  if (value === undefined || value === null) return null;
  const raw = Array.isArray(value) ? value.map(String).join('\n') : typeof value === 'string' ? value : '';
  const items = raw.split(/\r?\n/).map(x => x.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, '').trim()).filter(Boolean);
  if (items.length > maxItems) throw new BadRequestException(`${label}: tối đa ${maxItems} dòng`);
  for (const it of items) {
    if (it.length > maxLen) throw new BadRequestException(`${label}: mỗi dòng tối đa ${maxLen} ký tự`);
  }
  return items;
}

// Mức tin cậy của nguồn theo tên miền: 1 = cổng chính thức nhà nước, 3 = nguồn khác (báo chí, trang tư nhân).
export function sourceTrust(url: string): { tier: number; kind: string } {
  let host = '';
  try { host = new URL(url).hostname.toLowerCase(); } catch { return { tier: 3, kind: 'other' }; }
  const official = host.endsWith('.gov.vn') || host === 'gov.vn' || host === 'chinhphu.vn' || host.endsWith('.chinhphu.vn')
    || host === 'vbpl.vn' || host.endsWith('.vbpl.vn');
  return official ? { tier: 1, kind: 'official_portal' } : { tier: 3, kind: 'other' };
}

const SCOPE_KINDS = new Set(['nationwide', 'unit']);

function hasRole(actor: Identity, roles: Set<string>) { return actor.roles.some(role => roles.has(role)); }
function needRole(actor: Identity, roles: Set<string>) {
  if (!hasRole(actor, roles)) throw new ForbiddenException('Vai trò của bạn không được thực hiện thao tác này');
}
function sameId(a: unknown, b: unknown): boolean {
  const na = Number(a);
  const nb = Number(b);
  return Number.isSafeInteger(na) && na > 0 && Number.isSafeInteger(nb) && nb > 0 && na === nb;
}
function samePeople(
  actor: Identity,
  createdBy: number | null,
  submittedBy: number | null,
  contentCheckedBy: number | null = null,
) {
  if (isSuperAdmin(actor)) return;
  const reasons: string[] = [];
  if (sameId(actor.id, createdBy)) reasons.push(`người tạo (ID ${createdBy})`);
  if (sameId(actor.id, submittedBy)) reasons.push(`người gửi duyệt (ID ${submittedBy})`);
  if (sameId(actor.id, contentCheckedBy)) reasons.push(`người đối chiếu (ID ${contentCheckedBy})`);
  if (reasons.length) {
    throw new ForbiddenException(
      `Biên tập viên tạo, đối chiếu hoặc gửi duyệt không được tự kiểm duyệt nội dung (tài khoản ID ${actor.id} trùng với ${reasons.join(', ')}).`,
    );
  }
}

// Quy tắc CSDL chặn công bố (mã GDS-...) phải hiện lý do, không để thành "Internal server error".
function publishError(err: unknown): never {
  const e = err as { detail?: string; message?: string };
  const code = String(e?.detail ?? '').match(/GDS-(\d+)/)?.[1];
  if (!code) throw err;
  const hint = code === '52011' ? ' Thiếu mục bắt buộc của nội dung (CSDL bản cũ còn đòi "Cơ quan tiếp nhận hồ sơ").' : '';
  throw new ConflictException(`Không thể công bố (mã ${code}): ${e.message}.${hint}`);
}

@Injectable()
export class WorkflowService implements OnModuleInit {
  private readonly logger = new Logger(WorkflowService.name);
  private migrationChecked = false;
  private readonly undoDeleteDraftTokens = new Map<
    string,
    {
      versionId: number;
      itemId: number;
      actorId: number;
      expiresAtMs: number;
      previousStatus: 'draft' | 'rejected';
    }
  >();

  private readonly undoRecallTokens = new Map<
    string,
    {
      versionId: number;
      actorId: number;
      expiresAtMs: number;
      previousStatus: 'review' | 'approved';
      previousApprovedBy: number | null;
      previousApprovedAt: string | null;
      previousSha256: string | null;
    }
  >();

  private readonly undoSubmitTokens = new Map<
    string,
    { versionId: number; actorId: number; expiresAtMs: number; submittedAtMs: number; previousStatus: 'draft' | 'published' }
  >();
  private readonly undoTransferTokens = new Map<
    string,
    {
      versionId: number;
      actorId: number;
      expiresAtMs: number;
      actionAtMs: number;
      previousStatus: 'review' | 'approved';
      previousTrack: string;
      previousRisk: string;
      previousApprovedBy: number | null;
      previousApprovedAt: string | null;
      previousPublisherApprovedBy: number | null;
      previousPublisherApprovedAt: string | null;
    }
  >();
  private readonly undoPublisherApproveTokens = new Map<
    string,
    {
      versionId: number;
      actorId: number;
      expiresAtMs: number;
      approvedAtMs: number;
    }
  >();
  private readonly undoApproveTokens = new Map<
    string,
    { versionId: number; actorId: number; expiresAtMs: number; approvedAtMs: number }
  >();
  private readonly undoReturnTokens = new Map<
    string,
    {
      versionId: number;
      actorId: number;
      role: 'reviewer' | 'publisher';
      expiresAtMs: number;
      rejectedAtMs: number;
      previousStatus: 'review' | 'approved';
      previousApprovedBy: number | null;
      previousApprovedAt: string | null;
      previousSha256: string | null;
      previousLastEditedAt: string | null;
    }
  >();
  private readonly undoWithdrawTokens = new Map<
    string,
    {
      versionId: number;
      actorId: number;
      expiresAtMs: number;
      withdrawnAtMs: number;
      snapshot: WithdrawSnapshot | null;
      editedWhileWithdrawn: boolean;
    }
  >();

  constructor(private readonly db: DatabaseService) {}

  onModuleInit(): void {
    if (process.env.NODE_ENV === 'test' || !this.db?.dialect?.isPg) return;
    void this.ensureWithdrawnEditMigration();
  }

  // Tự động áp dụng migration 21 & 22 (idempotent, an toàn) khi chạy trên PostgreSQL/Supabase
  // để Admin không cần vào SQL Editor chạy tay.
  private async ensureWithdrawnEditMigration(force = false): Promise<boolean> {
    if (!this.db?.dialect?.isPg) return false;
    if (this.migrationChecked && !force) return true;
    try {
      const files = [
        '21_chinh_sua_tai_lieu_da_cong_bo.sql',
        '22_quan_ly_phien_ban_duy_nhat.sql',
        '23_thoi_gian_chinh_sua_va_duyet_lai.sql',
        '24_tai_cau_truc_thu_tuc_hanh_chinh.sql',
        '25_mau_don_dinh_kem.sql',
        '26_kiem_duyet_chi_tiet.sql',
        '27_chuan_hoa_5_vai_tro.sql',
        '28_hoan_tac_kiem_duyet.sql',
        '29_phe_duyet_cong_bo.sql',
      ];
      for (const fname of files) {
        const sqlPath = path.join(process.cwd(), 'db', 'postgres', fname);
        if (!fs.existsSync(sqlPath)) continue;
        const ddl = fs.readFileSync(sqlPath, 'utf8');
        await this.db.request().query(ddl);
      }
      this.migrationChecked = true;
      this.logger.log('Đã tự động đảm bảo migration 21 & 22 trên PostgreSQL.');
      return true;
    } catch (err) {
      this.logger.warn(`Không thể tự áp dụng migration 21 & 22: ${err instanceof Error ? err.message : String(err)}`);
      return false;
    }
  }

  // Ghi phạm vi áp dụng và dữ liệu có cấu trúc bắt buộc trước khi duyệt:
  // ADMIN: các bước + nơi nộp; LEGAL: điều kiện hưởng; SCAM: dấu hiệu nhận biết.
  // Trường nào không gửi thì giữ nguyên; trường nào gửi thì thay toàn bộ.
  private async writeStructure(
    req: () => DbRequest,
    versionId: number,
    domainCode: string,
    body: Record<string, unknown>,
    required: boolean,
  ) {
    const d = this.db.dialect;
    const scopeRaw = typeof body.scopeKind === 'string' ? body.scopeKind.trim() : '';
    if (scopeRaw || required) {
      const scopeKind = scopeRaw || 'nationwide';
      if (!SCOPE_KINDS.has(scopeKind)) throw new BadRequestException('Phạm vi áp dụng phải là "Toàn quốc" hoặc "Một địa phương"');
      let unitId: number | null = null;
      if (scopeKind === 'unit') {
        const unitRaw = String(body.adminUnitId ?? '').trim();
        if (!/^[1-9]\d{0,14}$/.test(unitRaw)) throw new BadRequestException('Chọn địa phương áp dụng');
        unitId = Number(unitRaw);
        const u = await req().input('u', sql.BigInt, unitId).query(`SELECT ${d.top1Head} id FROM ${d.tbl('admin_unit')} WHERE id=@u ${d.limit1Tail};`);
        if (!u.recordset.length) throw new BadRequestException('Địa phương áp dụng không tồn tại');
      }
      await req().input('v', sql.BigInt, versionId).query(`DELETE FROM ${d.tbl('item_scope')} WHERE version_id=@v;`);
      await req().input('v', sql.BigInt, versionId).input('k', sql.NVarChar(20), scopeKind).input('u', sql.BigInt, unitId)
        .query(`INSERT INTO ${d.tbl('item_scope')}(version_id, scope_kind, admin_unit_id) VALUES (@v, @k, @u);`);
    }

    if (domainCode === 'ADMIN') {
      const steps = parseLines(body.steps, 'Các bước thực hiện');
      if (required && !steps?.length) throw new BadRequestException('Thủ tục cần ít nhất 1 bước thực hiện (mỗi dòng một bước)');
      if (steps) {
        await req().input('v', sql.BigInt, versionId).query(`DELETE FROM ${d.tbl('procedure_step')} WHERE version_id=@v;`);
        for (let i = 0; i < steps.length; i++) {
          const line = steps[i];
          const colon = line.indexOf(':');
          const title = (colon > 0 && colon <= 120 ? line.slice(0, colon) : line).trim().slice(0, 200);
          const instruction = (colon > 0 && colon <= 120 ? line.slice(colon + 1).trim() : '') || line;
          await req().input('v', sql.BigInt, versionId).input('n', sql.Int, i + 1)
            .input('t', sql.NVarChar(200), title).input('ins', sql.NVarChar(2000), instruction)
            .query(`INSERT INTO ${d.tbl('procedure_step')}(version_id, step_no, step_title, instruction) VALUES (@v, @n, @t, @ins);`);
        }
      }
      const officeRaw = String(body.officeOrganizationId ?? '').trim();
      // Cơ quan tiếp nhận không bắt buộc (02/01/2027); gửi chuỗi rỗng nghĩa là bỏ chọn.
      if (!officeRaw && body.officeOrganizationId !== undefined) {
        await req().input('v', sql.BigInt, versionId).query(`DELETE FROM ${d.tbl('procedure_office')} WHERE version_id=@v;`);
      }
      if (officeRaw) {
        const officeId = idOf(officeRaw);
        const o = await req().input('o', sql.BigInt, officeId).query(`SELECT ${d.top1Head} id FROM ${d.tbl('organization')} WHERE id=@o ${d.limit1Tail};`);
        if (!o.recordset.length) throw new BadRequestException('Cơ quan tiếp nhận không tồn tại');
        const channel = typeof body.submissionChannel === 'string' && body.submissionChannel.trim()
          ? body.submissionChannel.trim().slice(0, 40) : 'truc_tiep';
        const instructions = typeof body.officeInstructions === 'string' ? body.officeInstructions.trim().slice(0, 2000) : '';
        await req().input('v', sql.BigInt, versionId).query(`DELETE FROM ${d.tbl('procedure_office')} WHERE version_id=@v;`);
        await req().input('v', sql.BigInt, versionId).input('o', sql.BigInt, officeId)
          .input('ch', sql.NVarChar(40), channel).input('ins', sql.NVarChar(2000), instructions || null)
          .query(`INSERT INTO ${d.tbl('procedure_office')}(version_id, organization_id, office_role, submission_channel, instructions)
                  VALUES (@v, @o, 'receiving', @ch, @ins);`);
      }
      // Giấy tờ cần chuẩn bị và lệ phí: không bắt buộc để duyệt (có thủ tục không thu phí,
      // có thủ tục chưa tra được), nhưng có thì trợ lý trả lời được câu hỏi "cần giấy tờ gì", "phí bao nhiêu".
      const requirements = parseRequirements(body.requirements);
      if (requirements) {
        await req().input('v', sql.BigInt, versionId).query(`DELETE FROM ${d.tbl('procedure_requirement')} WHERE version_id=@v;`);
        for (let i = 0; i < requirements.length; i++) {
          const r = requirements[i];
          const code = documentTypeCode(r.name);
          let typeId = Number((await req().input('c', sql.NVarChar(60), code)
            .query(`SELECT ${d.top1Head} id FROM ${d.tbl('document_type')} WHERE code=@c ${d.limit1Tail};`)).recordset[0]?.id ?? 0);
          if (!typeId) {
            const ins = await req().input('c', sql.NVarChar(60), code).input('n', sql.NVarChar(sql.MAX), r.name)
              .query(d.isPg
                ? `INSERT INTO document_type(code, name) VALUES (@c, @n) RETURNING id;`
                : `INSERT INTO dbo.[document_type](code, name) VALUES (@c, @n); SELECT CONVERT(BIGINT,SCOPE_IDENTITY()) AS id;`);
            typeId = Number(ins.recordset[0].id);
          }
          await req().input('v', sql.BigInt, versionId).input('n', sql.Int, i + 1).input('t', sql.BigInt, typeId)
            .input('q', sql.Int, r.quantity).input('r', sql.Bit, r.isRequired).input('c', sql.NVarChar(sql.MAX), r.conditionNote)
            .query(`INSERT INTO ${d.tbl('procedure_requirement')}(version_id, requirement_no, document_type_id, is_required, quantity, condition_note)
                    VALUES (@v, @n, @t, @r, @q, @c);`);
        }
      }
      const fees = parseFees(body.fees);
      if (fees) {
        await req().input('v', sql.BigInt, versionId).query(`DELETE FROM ${d.tbl('procedure_fee')} WHERE version_id=@v;`);
        for (const f of fees) {
          await req().input('v', sql.BigInt, versionId).input('k', sql.NVarChar(30), f.feeKind)
            .input('a', sql.NVarChar(20), f.amount === null ? null : String(f.amount)).input('p', sql.NVarChar(1000), f.rule)
            .query(`INSERT INTO ${d.tbl('procedure_fee')}(version_id, fee_kind, amount, currency_code, pricing_rule)
                    VALUES (@v, @k, @a, 'VND', @p);`);
        }
      }
    } else if (domainCode === 'LEGAL') {
      const conditions = parseLines(body.conditions, 'Điều kiện hưởng');
      if (required && !conditions?.length) throw new BadRequestException('Quyền lợi cần ít nhất 1 điều kiện hưởng (mỗi dòng một điều kiện)');
      if (conditions) {
        await req().input('v', sql.BigInt, versionId).query(`DELETE FROM ${d.tbl('benefit_condition')} WHERE version_id=@v;`);
        for (let i = 0; i < conditions.length; i++) {
          await req().input('v', sql.BigInt, versionId).input('n', sql.Int, i + 1).input('t', sql.NVarChar(1000), conditions[i])
            .query(`INSERT INTO ${d.tbl('benefit_condition')}(version_id, condition_no, condition_text, condition_type) VALUES (@v, @n, @t, 'eligibility');`);
        }
      }
    } else if (domainCode === 'SCAM') {
      let indicators = parseLines(body.indicators, 'Dấu hiệu nhận biết');
      if (required && !indicators?.length) indicators = parseLines(body.warningSigns, 'Dấu hiệu nhận biết');
      if (required && !indicators?.length) throw new BadRequestException('Cảnh báo lừa đảo cần ít nhất 1 dấu hiệu nhận biết (mỗi dòng một dấu hiệu)');
      if (indicators) {
        await req().input('v', sql.BigInt, versionId).query(`DELETE FROM ${d.tbl('scam_indicator')} WHERE version_id=@v;`);
        for (let i = 0; i < indicators.length; i++) {
          await req().input('v', sql.BigInt, versionId).input('n', sql.Int, i + 1).input('t', sql.NVarChar(1000), indicators[i])
            .query(`INSERT INTO ${d.tbl('scam_indicator')}(version_id, indicator_no, indicator_kind, description) VALUES (@v, @n, 'sign', @t);`);
        }
      }
    }
  }

  // Gắn URL nguồn làm chứng cứ cho phiên bản: tạo nguồn (nếu chưa có), bản lưu và đánh dấu "cần xác minh".
  // Kiểm duyệt viên xác minh ở bước kiểm duyệt; chưa xác minh thì không phê duyệt được.
  async attachSourceUrl(
    req: () => DbRequest, versionId: number, url: string, title: string,
    actor: Identity, organizationId: number | null, evidenceRole: string,
  ): Promise<number> {
    const d = this.db.dialect;
    const trust = sourceTrust(url);
    const existing = await req().input('url', sql.NVarChar(1000), url).query(`
      SELECT ${d.top1Head} id FROM ${d.tbl('source')} WHERE canonical_url=@url AND archived_at IS NULL ORDER BY trust_tier, id ${d.limit1Tail};
    `);
    let sourceId = Number(existing.recordset[0]?.id ?? 0);
    if (!sourceId) {
      const ins = await req()
        .input('org', sql.BigInt, organizationId)
        .input('kind', sql.NVarChar(30), trust.kind)
        .input('title', sql.NVarChar(2000), (title || `Nguồn ${new URL(url).hostname}`).slice(0, 2000))
        .input('url', sql.NVarChar(1000), url)
        .input('tier', sql.Int, trust.tier)
        .query(d.isPg
          ? `INSERT INTO source(organization_id, source_kind, title, canonical_url, trust_tier, created_at)
             VALUES (@org, @kind, @title, @url, @tier, NOW()) RETURNING id;`
          : `INSERT INTO dbo.[source](organization_id, source_kind, title, canonical_url, trust_tier, created_at)
             VALUES (@org, @kind, @title, @url, @tier, SYSUTCDATETIME()); SELECT CONVERT(BIGINT,SCOPE_IDENTITY()) AS id;`);
      sourceId = Number(ins.recordset[0]?.id ?? 0);
    }
    const snap = await req()
      .input('src', sql.BigInt, sourceId)
      .input('url', sql.NVarChar(1000), url)
      .query(d.isPg
        ? `INSERT INTO source_snapshot(source_id, captured_at, content_sha256, captured_url, capture_method)
           VALUES (@src, NOW(), sha256(convert_to(@url,'UTF8')), @url, 'web') RETURNING id;`
        : `INSERT INTO dbo.source_snapshot(source_id, captured_at, content_sha256, captured_url, capture_method)
           VALUES (@src, SYSUTCDATETIME(), HASHBYTES('SHA2_256', CONVERT(VARBINARY(MAX), @url)), @url, N'web');
           SELECT CONVERT(BIGINT,SCOPE_IDENTITY()) AS id;`);
    const snapshotId = Number(snap.recordset[0]?.id ?? 0);
    await req().input('snap', sql.BigInt, snapshotId).input('actor', sql.BigInt, actor.id)
      .input('note', sql.NVarChar(1000), 'Biên tập viên gắn nguồn; chờ Kiểm duyệt viên đối chiếu bản gốc')
      .query(`INSERT INTO ${d.tbl('source_verification')}(source_snapshot_id, reviewer_id, decision, evidence_note, verified_at)
              VALUES (@snap, @actor, 'needs_review', @note, ${d.now});`);
    await req().input('v', sql.BigInt, versionId).input('snap', sql.BigInt, snapshotId).input('role', sql.NVarChar(40), evidenceRole)
      .query(`INSERT INTO ${d.tbl('knowledge_version_source')}(version_id, snapshot_id, evidence_role, locator) VALUES (@v, @snap, @role, NULL);`);
    return snapshotId;
  }

  // Những gì còn thiếu để phiên bản được duyệt (cùng điều kiện với thủ tục phê duyệt trong CSDL).
  async missingForApproval(req: () => DbRequest, versionId: number): Promise<string[]> {
    const d = this.db.dialect;
    const r = await req().input('v', sql.BigInt, versionId).query(`
      SELECT ki.kind,
        (SELECT COUNT(*) FROM ${d.tbl('item_scope')} WHERE version_id=@v) AS "scopes",
        (SELECT COUNT(*) FROM ${d.tbl('knowledge_version_source')} WHERE version_id=@v) AS "sources",
        (SELECT COUNT(*) FROM ${d.tbl('knowledge_basis_document')} WHERE knowledge_version_id=@v) AS "bases",
        (SELECT COUNT(*) FROM ${d.tbl('procedure_detail')} WHERE version_id=@v) AS "procDetail",
        (SELECT COUNT(*) FROM ${d.tbl('procedure_step')} WHERE version_id=@v) AS "steps",
        (SELECT COUNT(*) FROM ${d.tbl('procedure_office')} WHERE version_id=@v) AS "offices",
        (SELECT COUNT(*) FROM ${d.tbl('benefit_detail')} WHERE version_id=@v) AS "benDetail",
        (SELECT COUNT(*) FROM ${d.tbl('benefit_condition')} WHERE version_id=@v) AS "conditions",
        (SELECT COUNT(*) FROM ${d.tbl('scam_detail')} WHERE version_id=@v) AS "scamDetail",
        (SELECT COUNT(*) FROM ${d.tbl('scam_indicator')} WHERE version_id=@v) AS "indicators",
        (SELECT COUNT(*) FROM ${d.tbl('item_category')} ic WHERE ic.item_id=kv.item_id AND ic.is_primary=${d.boolTrue}) AS "categories"
      FROM ${d.tbl('knowledge_version')} kv JOIN ${d.tbl('knowledge_item')} ki ON ki.id=kv.item_id
      WHERE kv.id=@v;
    `);
    const row = r.recordset[0] as Record<string, unknown> | undefined;
    if (!row) return ['Không tìm thấy phiên bản'];
    const n = (k: string) => Number(row[k] ?? 0);
    const miss: string[] = [];
    if (!n('categories')) miss.push('danh mục chính');
    if (!n('scopes')) miss.push('phạm vi áp dụng');
    if (!n('sources')) miss.push('đường dẫn nguồn');
    const kind = String(row.kind);
    if (kind === 'procedure') {
      if (!n('bases')) miss.push('văn bản căn cứ');
      if (!n('procDetail')) miss.push('thông tin thủ tục');
      if (!n('steps')) miss.push('các bước thực hiện');
    } else if (kind === 'benefit') {
      if (!n('bases')) miss.push('văn bản căn cứ');
      if (!n('benDetail')) miss.push('thông tin quyền lợi');
      if (!n('conditions')) miss.push('điều kiện hưởng');
    } else if (kind === 'scam') {
      if (!n('scamDetail')) miss.push('thông tin cảnh báo');
      if (!n('indicators')) miss.push('dấu hiệu nhận biết');
    }
    return miss;
  }

  private async meta(id: number) {
    const d = this.db.dialect;
    const r = await this.db.request().input('id', sql.BigInt, id).query(`
      SELECT ${d.top1Head} v.id, v.created_by AS "createdBy",
        v.content_checked_by AS "contentCheckedBy",
        v.editorial_status AS status, v.withdrawn_at AS "withdrawnAt", v.approved_by AS "approvedBy",
        v.review_track AS "reviewTrack",
        i.business_code AS "businessCode",
        (SELECT ${d.top1Head} m.actor_id FROM ${d.tbl('moderation_event')} m
          WHERE m.version_id=v.id AND m.action='submit'
          ORDER BY m.occurred_at DESC, m.id DESC ${d.limit1Tail}) AS "submittedBy"
      FROM ${d.tbl('knowledge_version')} v
      JOIN ${d.tbl('knowledge_item')} i ON i.id=v.item_id AND i.deleted_at IS NULL
      WHERE v.id=@id
      ${d.limit1Tail};
    `);
    if (!r.recordset.length) throw new NotFoundException('Không tìm thấy phiên bản nội dung');
    return r.recordset[0] as {
      createdBy: number | null; contentCheckedBy?: number | null; status: string; withdrawnAt?: unknown;
      approvedBy: number | null; businessCode: string; submittedBy: number | null; reviewTrack: string | null;
    };
  }

  async createIntake(actor: Identity, body: Record<string, unknown>) {
    needRole(actor, WRITERS);
    const domainCode = typeof body.domainCode === 'string' ? body.domainCode.trim().toUpperCase() : '';
    const kind = DOMAIN_TO_KIND[domainCode];
    if (!kind) throw new BadRequestException('Nhóm phải là LEGAL, ADMIN hoặc SCAM');

    const today = new Date().toISOString().slice(0, 10);
    const businessCode = text(body.businessCode, 60, 'Mã nghiệp vụ', 3);
    const title = text(body.title, 2000, 'Tiêu đề', 3);
    const summary = text(body.summary, 2000, 'Tóm tắt', 10);
    const bodyMarkdown = text(body.bodyMarkdown, 20000, 'Nội dung chính', 20);
    const documentNumber = domainCode === 'SCAM' && !body.documentNumber
      ? `CB-${businessCode}`.slice(0, 100)
      : text(body.documentNumber, 100, 'Số hiệu văn bản', 2);
    // 'khac' (khác): CSDL chỉ cho các loại văn bản pháp luật trong CK_gds_document_kind; 'canh_bao' bị từ chối.
    const documentKind = domainCode === 'SCAM' && !body.documentKind
      ? 'khac'
      : text(body.documentKind, 50, 'Loại văn bản', 2);
    const issuedOn = domainCode === 'SCAM' && !body.issuedOn ? today : date(body.issuedOn);
    if (!issuedOn) throw new BadRequestException('Ngày ban hành là bắt buộc (YYYY-MM-DD)');
    const effectiveFrom = domainCode === 'SCAM' && !body.effectiveFrom ? issuedOn : date(body.effectiveFrom);
    if (!effectiveFrom) throw new BadRequestException('Ngày hiệu lực là bắt buộc (YYYY-MM-DD)');
    const effectiveTo = date(body.effectiveTo);
    if (effectiveFrom < issuedOn) {
      throw new BadRequestException('Ngày hiệu lực không được trước ngày ban hành');
    }
    if (effectiveTo && effectiveFrom >= effectiveTo) {
      throw new BadRequestException('Ngày hết hiệu lực phải sau ngày hiệu lực');
    }

    const sourceUrlRaw = text(body.sourceUrl, 500, 'URL nguồn', 10);
    let sourceUrl: string;
    try {
      const parsed = new URL(sourceUrlRaw);
      if (parsed.protocol !== 'https:') throw new Error('HTTPS required');
      sourceUrl = parsed.toString();
    } catch {
      throw new BadRequestException('URL nguồn phải là đường dẫn https:// hợp lệ');
    }

    const orgIdRaw = String(body.issuingOrganizationId ?? '').trim();
    const orgId = idOf(orgIdRaw);
    const categoryIdRaw = body.categoryId ? String(body.categoryId).trim() : '';
    const categoryId = categoryIdRaw ? idOf(categoryIdRaw) : null;

    if (body.crossChecked !== true) {
      throw new BadRequestException('Phải tích chọn "Đã đối chiếu với bản gốc"');
    }

    const relationKind = typeof body.relationKind === 'string' ? body.relationKind.trim() : '';
    let targetDocumentId: number | null = null;
    const relationNote = typeof body.relationNote === 'string' ? body.relationNote.trim().slice(0, 500) : '';
    if (relationKind) {
      if (!RELATION_KINDS.has(relationKind)) {
        throw new BadRequestException('Loại quan hệ văn bản không hợp lệ');
      }
      targetDocumentId = idOf(String(body.targetDocumentId ?? '').trim());
    }

    const shaText = `${title}\n${summary}\n${bodyMarkdown}`.slice(0, 4000);
    const d = this.db.dialect;

    return this.db.transaction(async (req) => {
      const dupRes = await req().input('code', sql.NVarChar(60), businessCode).query(`
        SELECT ${d.top1Head} id FROM ${d.tbl('knowledge_item')} WHERE business_code=@code ${d.limit1Tail};
      `);
      if (dupRes.recordset.length) {
        throw new ConflictException(`Mã nghiệp vụ "${businessCode}" đã tồn tại`);
      }

      const domRes = await req().input('dom', sql.NVarChar(20), domainCode).query(`
        SELECT ${d.top1Head} id FROM ${d.tbl('domain')} WHERE code=@dom ${d.limit1Tail};
      `);
      const domainId = Number(domRes.recordset[0]?.id ?? 0);
      if (!domainId) throw new NotFoundException('Không tìm thấy nhóm nội dung');

      const boolTrue = d.isPg ? 'TRUE' : '1';
      const catRes = categoryId
        ? await req().input('cid', sql.BigInt, categoryId).input('did', sql.BigInt, domainId).query(`
            SELECT ${d.top1Head} id FROM ${d.tbl('category')} WHERE id=@cid AND domain_id=@did AND is_active=${boolTrue} ${d.limit1Tail};
          `)
        : await req().input('did', sql.BigInt, domainId).query(`
            SELECT ${d.top1Head} id FROM ${d.tbl('category')} WHERE domain_id=@did AND is_active=${boolTrue} ORDER BY id ${d.limit1Tail};
          `);
      const resolvedCatId = Number(catRes.recordset[0]?.id ?? 0);
      if (!resolvedCatId) throw new BadRequestException('Danh mục không hợp lệ cho nhóm đã chọn');

      const orgRes = await req().input('oid', sql.BigInt, orgId).query(`
        SELECT ${d.top1Head} id FROM ${d.tbl('organization')} WHERE id=@oid ${d.limit1Tail};
      `);
      if (!orgRes.recordset.length) throw new BadRequestException('Cơ quan ban hành không tồn tại');

      const itemRes = await req()
        .input('did', sql.BigInt, domainId)
        .input('kind', sql.NVarChar(20), kind)
        .input('code', sql.NVarChar(60), businessCode)
        .input('title', sql.NVarChar(2000), title)
        .input('actor', sql.BigInt, actor.id)
        .query(
          d.isPg
            ? `INSERT INTO knowledge_item(domain_id,kind,business_code,canonical_title,created_by,created_at)
               VALUES (@did,@kind,@code,@title,@actor,NOW()) RETURNING id;`
            : `INSERT INTO dbo.knowledge_item(domain_id,kind,business_code,canonical_title,created_by,created_at)
               VALUES (@did,@kind,@code,@title,@actor,SYSUTCDATETIME());
               SELECT CONVERT(BIGINT,SCOPE_IDENTITY()) AS id;`
        );
      const itemId = Number(itemRes.recordset[0]?.id ?? 0);

      await req()
        .input('item', sql.BigInt, itemId)
        .input('cat', sql.BigInt, resolvedCatId)
        .input('did', sql.BigInt, domainId)
        .query(`
          INSERT INTO ${d.tbl('item_category')}(item_id,category_id,domain_id,is_primary)
          VALUES (@item,@cat,@did,${boolTrue});
        `);

      const verRes = await req()
        .input('item', sql.BigInt, itemId)
        .input('title', sql.NVarChar(2000), title)
        .input('summary', sql.NVarChar(2000), summary)
        .input('body', sql.NVarChar(sql.MAX), bodyMarkdown)
        .input('from', sql.Date, effectiveFrom)
        .input('to', sql.Date, effectiveTo)
        .input('shaText', sql.NVarChar(4000), shaText)
        .input('actor', sql.BigInt, actor.id)
        .query(
          d.isPg
            ? `INSERT INTO knowledge_version(item_id,version_no,title,summary,body_markdown,editorial_status,effective_from,effective_to,content_sha256,created_by,created_at,content_checked_by,content_checked_at)
               VALUES (@item,1,@title,@summary,@body,'draft',@from,@to,sha256(convert_to(@shaText,'UTF8')),@actor,NOW(),@actor,NOW()) RETURNING id;`
            : `INSERT INTO dbo.knowledge_version(item_id,version_no,title,summary,body_markdown,editorial_status,effective_from,effective_to,content_sha256,created_by,created_at,content_checked_by,content_checked_at)
               VALUES (@item,1,@title,@summary,@body,N'draft',@from,@to,HASHBYTES('SHA2_256',@shaText),@actor,SYSUTCDATETIME(),@actor,SYSUTCDATETIME());
               SELECT CONVERT(BIGINT,SCOPE_IDENTITY()) AS id;`
        );
      const versionId = Number(verRes.recordset[0]?.id ?? 0);

      const checkNote = `Đã đối chiếu với bản gốc khi tiếp nhận (Nguồn: ${sourceUrl})`.slice(0, 1000);
      await req()
        .input('ver', sql.BigInt, versionId)
        .input('actor', sql.BigInt, actor.id)
        .input('note', sql.NVarChar(1000), checkNote)
        .query(`
          INSERT INTO ${d.tbl('moderation_event')}(version_id,actor_id,action,from_status,to_status,reason_note,occurred_at)
          VALUES (@ver,@actor,'content_check','draft','draft',@note,${d.now});
        `);

      const existingDoc = await req()
        .input('oid', sql.BigInt, orgId)
        .input('num', sql.NVarChar(100), documentNumber)
        .input('issued', sql.Date, issuedOn)
        .query(`
          SELECT ${d.top1Head} id FROM ${d.tbl('legal_document')}
          WHERE issuing_organization_id=@oid AND document_number=@num AND issued_on=@issued ${d.limit1Tail};
        `);

      let documentId = Number(existingDoc.recordset[0]?.id ?? 0);
      if (!documentId) {
        const statusNote = `Tiếp nhận từ nguồn: ${sourceUrl}`.slice(0, 500);
        const docRes = await req()
          .input('oid', sql.BigInt, orgId)
          .input('num', sql.NVarChar(100), documentNumber)
          .input('title', sql.NVarChar(2000), title)
          .input('dkind', sql.NVarChar(50), documentKind)
          .input('issued', sql.Date, issuedOn)
          .input('from', sql.Date, effectiveFrom)
          .input('to', sql.Date, effectiveTo)
          .input('note', sql.NVarChar(500), statusNote)
          .query(
            d.isPg
              ? `INSERT INTO legal_document(issuing_organization_id,document_number,title,document_kind,issued_on,effective_from,effective_to,official_status_note)
                 VALUES (@oid,@num,@title,@dkind,@issued,@from,@to,@note) RETURNING id;`
              : `INSERT INTO dbo.legal_document(issuing_organization_id,document_number,title,document_kind,issued_on,effective_from,effective_to,official_status_note)
                 VALUES (@oid,@num,@title,@dkind,@issued,@from,@to,@note);
                 SELECT CONVERT(BIGINT,SCOPE_IDENTITY()) AS id;`
          );
        documentId = Number(docRes.recordset[0]?.id ?? 0);
      }

      await req()
        .input('ver', sql.BigInt, versionId)
        .input('doc', sql.BigInt, documentId)
        .query(`
          INSERT INTO ${d.tbl('knowledge_basis_document')}(knowledge_version_id,legal_document_id,basis_role)
          VALUES (@ver,@doc,'primary');
        `);

      // Domain-specific specialized metadata
      if (domainCode === 'LEGAL') {
        const beneficiary = typeof body.beneficiaryGroup === 'string' ? body.beneficiaryGroup.trim().slice(0, 1000) : '';
        const entitlement = typeof body.entitlementText === 'string' ? body.entitlementText.trim().slice(0, 4000) : '';
        const claimGuidance = typeof body.claimGuidance === 'string' ? body.claimGuidance.trim().slice(0, 4000) : '';
        // Luôn tạo phần quyền lợi: thủ tục phê duyệt trong CSDL bắt buộc có.
        await req()
          .input('ver', sql.BigInt, versionId)
          .input('ben', sql.NVarChar(1000), beneficiary || 'Công dân đủ điều kiện theo quy định')
          .input('ent', sql.NVarChar(4000), entitlement || summary)
          .input('gui', sql.NVarChar(4000), claimGuidance || 'Đối chiếu văn bản gốc trước khi thực hiện')
          .query(`
            INSERT INTO ${d.tbl('benefit_detail')}(version_id,beneficiary_group,entitlement_text,claim_guidance)
            VALUES (@ver,@ben,@ent,@gui);
          `);
      } else if (domainCode === 'ADMIN') {
        const procCode = typeof body.procedureCode === 'string' && body.procedureCode.trim()
          ? body.procedureCode.trim().slice(0, 80) : businessCode;
        const eligNote = typeof body.eligibilityNote === 'string' ? body.eligibilityNote.trim().slice(0, 2000) : '';
        const procTime = typeof body.processingTime === 'string' ? body.processingTime.trim().slice(0, 300) : '';
        const resultDesc = typeof body.resultDescription === 'string' ? body.resultDescription.trim().slice(0, 1000) : '';
        await req()
          .input('ver', sql.BigInt, versionId)
          .input('pcode', sql.NVarChar(80), procCode)
          .input('elig', sql.NVarChar(2000), eligNote || 'Theo quy định hiện hành')
          .input('ptime', sql.NVarChar(300), procTime || 'Theo công bố của cơ quan tiếp nhận')
          .input('res', sql.NVarChar(1000), resultDesc || 'Văn bản/kết quả giải quyết thủ tục hành chính')
          .query(`
            INSERT INTO ${d.tbl('procedure_detail')}(version_id,procedure_code,eligibility_note,processing_time_text,result_description)
            VALUES (@ver,@pcode,@elig,@ptime,@res);
          `);
      } else if (domainCode === 'SCAM') {
        const severity = ['low', 'medium', 'high', 'critical'].includes(String(body.severity ?? ''))
          ? String(body.severity) : 'high';
        const mechanism = typeof body.mechanism === 'string' ? body.mechanism.trim().slice(0, 2000) : summary;
        const warningSigns = typeof body.warningSigns === 'string' && body.warningSigns.trim()
          ? body.warningSigns.trim().slice(0, 2000)
          : (typeof body.indicators === 'string' ? body.indicators.trim().slice(0, 2000) : '');
        const immediateActions = typeof body.immediateActions === 'string' ? body.immediateActions.trim().slice(0, 2000) : '';
        const reportingGuidance = typeof body.reportingGuidance === 'string' ? body.reportingGuidance.trim().slice(0, 2000) : '';
        await req()
          .input('ver', sql.BigInt, versionId)
          .input('sev', sql.NVarChar(20), severity)
          .input('mech', sql.NVarChar(2000), mechanism || summary)
          .input('warn', sql.NVarChar(2000), warningSigns || 'Yêu cầu cung cấp OTP, mật khẩu, chuyển tiền hoặc bấm link lạ')
          .input('act', sql.NVarChar(2000), immediateActions || 'Ngừng tương tác ngay, khóa tài khoản/thẻ và liên hệ ngân hàng')
          .input('rep', sql.NVarChar(2000), reportingGuidance || 'Trình báo cơ quan Công an gần nhất và lưu lại bằng chứng')
          .query(`
            INSERT INTO ${d.tbl('scam_detail')}(version_id,severity,mechanism,warning_signs,immediate_actions,reporting_guidance)
            VALUES (@ver,@sev,@mech,@warn,@act,@rep);
          `);
      }

      // Phạm vi áp dụng + bước/nơi nộp, điều kiện hoặc dấu hiệu (bắt buộc để duyệt được).
      await this.writeStructure(req, versionId, domainCode, body, true);
      // URL nguồn trở thành chứng cứ "cần xác minh"; Kiểm duyệt viên đối chiếu ở bước kiểm duyệt.
      const role = domainCode === 'LEGAL' ? 'primary_legal' : domainCode === 'ADMIN' ? 'procedure_official' : 'scam_advisory';
      await this.attachSourceUrl(req, versionId, sourceUrl, title, actor, orgId, role);
      // Mức rủi ro KHÔNG lấy từ trình duyệt: hệ thống phân loại ở bước "Kiểm tra tự động" của phiên bản.

      if (relationKind && targetDocumentId) {
        if (targetDocumentId === documentId) {
          throw new BadRequestException('Văn bản bị ảnh hưởng phải khác văn bản đang tiếp nhận');
        }
        const targetRes = await req().input('tid', sql.BigInt, targetDocumentId).query(`
          SELECT ${d.top1Head} id FROM ${d.tbl('legal_document')} WHERE id=@tid ${d.limit1Tail};
        `);
        if (!targetRes.recordset.length) {
          throw new BadRequestException('Văn bản bị ảnh hưởng không tồn tại');
        }
        // Chỉ ghi vào bảng chờ. Quan hệ (thay thế, bãi bỏ...) có hiệu lực khi phiên bản được công bố,
        // để văn bản cũ không bị tính hết hiệu lực khi văn bản mới còn là bản nháp.
        await req()
          .input('ver', sql.BigInt, versionId)
          .input('fromDoc', sql.BigInt, documentId)
          .input('toDoc', sql.BigInt, targetDocumentId)
          .input('rkind', sql.NVarChar(40), relationKind)
          .input('effOn', sql.Date, effectiveFrom)
          .input('rnote', sql.NVarChar(500), relationNote || null)
          .input('actor', sql.BigInt, actor.id)
          .query(`
            INSERT INTO ${d.tbl('pending_document_relation')}(version_id,from_document_id,to_document_id,relation_kind,effective_on,note,created_by,created_at)
            VALUES (@ver,@fromDoc,@toDoc,@rkind,@effOn,@rnote,@actor,${d.now});
          `);
      }

      return { ok: true, itemId, versionId, documentId, status: 'draft' };
    });
  }

  async ensureEditableDraft(raw: string, actor: Identity) {
    if (!hasRole(actor, WRITERS) && !hasRole(actor, ADMIN_ROLE)) {
      throw new ForbiddenException('Vai trò của bạn không được thực hiện thao tác này');
    }
    const id = idOf(raw);
    const d = this.db.dialect;
    const curRes = await this.db.request().input('id', sql.BigInt, id).query(`
      SELECT ${d.top1Head} kv.id, kv.item_id AS "itemId", kv.editorial_status AS status, kv.created_by AS "createdBy"
      FROM ${d.tbl('knowledge_version')} kv
      JOIN ${d.tbl('knowledge_item')} ki ON ki.id=kv.item_id AND ki.deleted_at IS NULL
      WHERE kv.id=@id ${d.limit1Tail};
    `);
    const cur = curRes.recordset[0] as { id: number; itemId: number; status: string; createdBy: number | null } | undefined;
    if (!cur) throw new NotFoundException('Không tìm thấy phiên bản nội dung');
    if (cur.status === 'draft' || cur.status === 'rejected') {
      if (!hasRole(actor, EDITOR_OVERRIDE) && !hasRole(actor, ADMIN_ROLE) && actor.id !== cur.createdBy) {
        throw new ForbiddenException('Chỉ tác giả hoặc biên tập viên có quyền sửa');
      }
      return { ok: true, versionId: Number(cur.id), createdNewDraft: false, reusedExistingDraft: false, sourceVersionId: id };
    }
    if (cur.status === 'review' || cur.status === 'approved') {
      throw new ConflictException(
        cur.status === 'approved'
          ? 'Tài liệu đã được phê duyệt. Vui lòng thu hồi phê duyệt về Bản nháp trước khi chỉnh sửa.'
          : 'Tài liệu đang chờ kiểm duyệt/phê duyệt. Vui lòng thu hồi về Bản nháp trước khi chỉnh sửa.',
      );
    }
    const existingRes = await this.db.request().input('itemId', sql.BigInt, cur.itemId).query(`
      SELECT ${d.top1Head} id, created_by AS "createdBy"
      FROM ${d.tbl('knowledge_version')}
      WHERE item_id=@itemId AND editorial_status IN ('draft', 'rejected')
      ORDER BY version_no DESC, id DESC ${d.limit1Tail};
    `);
    const existing = existingRes.recordset[0] as { id: number; createdBy: number | null } | undefined;
    if (existing) {
      if (!hasRole(actor, EDITOR_OVERRIDE) && !hasRole(actor, ADMIN_ROLE) && actor.id !== existing.createdBy) {
        throw new ForbiddenException('Đã có bản nháp đang mở bởi tác giả khác');
      }
      return {
        ok: true,
        versionId: Number(existing.id),
        createdNewDraft: false,
        reusedExistingDraft: true,
        sourceVersionId: id,
      };
    }
    const created = await this.createNewVersion(String(id), actor);
    return {
      ok: true,
      versionId: Number(created.versionId),
      createdNewDraft: true,
      reusedExistingDraft: false,
      sourceVersionId: id,
    };
  }

  // Preserve the user's existing draft, its evidence links and subtype metadata.
  // Published active documents are NEVER mutated directly: autoCreateDraft=true opens/creates a draft version.
  // Withdrawn documents (editorial_status='published' AND withdrawn_at IS NOT NULL) can be edited directly.
  async saveDraft(raw: string, actor: Identity, body: Record<string, unknown>) {
    if (!hasRole(actor, WRITERS) && !hasRole(actor, ADMIN_ROLE)) {
      throw new ForbiddenException('Vai trò của bạn không được thực hiện thao tác này');
    }
    let id = idOf(raw);
    let createdNewDraft = false;
    const title = text(body.title, 2000, 'Tiêu đề', 3);
    const summary = text(body.summary, 1600, 'Tóm tắt', 10);
    // Đối với thủ tục hành chính (ADMIN), trường "Nội dung bổ sung (Markdown)" không bắt buộc nhập.
    const rawBody = typeof body.bodyMarkdown === 'string' ? body.bodyMarkdown.trim() : '';
    const isAdminPayload = body.domainCode === 'ADMIN' || body.structuredMeta !== undefined;
    const markdown = isAdminPayload
      ? rawBody.slice(0, 50000)
      : text(body.bodyMarkdown, 50000, 'Nội dung', 10);
    const effectiveFrom = date(body.effectiveFrom);
    const effectiveTo = body.effectiveTo ? date(body.effectiveTo) : null;
    const original = await this.meta(id);
    const isWithdrawnDirectEdit = original.status === 'published' && Boolean(original.withdrawnAt);
    if (isWithdrawnDirectEdit) {
      if (!hasRole(actor, ADMIN_ROLE) && !hasRole(actor, EDITOR_OVERRIDE)) {
        throw new ForbiddenException('Chỉ Admin hoặc biên tập viên có quyền chỉnh sửa trực tiếp tài liệu đã gỡ công bố');
      }
    } else if (original.status === 'review') {
      throw new ConflictException('Tài liệu đang chờ kiểm duyệt/phê duyệt. Vui lòng thu hồi yêu cầu về Bản nháp trước khi lưu thay đổi.');
    } else if (original.status === 'approved') {
      throw new ConflictException('Tài liệu đã được phê duyệt. Vui lòng thu hồi phê duyệt về Bản nháp trước khi lưu thay đổi.');
    } else if (original.status !== 'draft' && original.status !== 'rejected') {
      if (body.autoCreateDraft === true) {
        const ensured = await this.ensureEditableDraft(String(id), actor);
        id = ensured.versionId;
        createdNewDraft = ensured.createdNewDraft;
      } else {
        throw new ConflictException('Không được phép chỉnh sửa trực tiếp tài liệu đang công bố. Hãy gỡ công bố hoặc tạo bản nháp chỉnh sửa.');
      }
    } else if (!hasRole(actor, EDITOR_OVERRIDE) && !hasRole(actor, ADMIN_ROLE) && actor.id !== original.createdBy) {
      throw new ForbiddenException('Chỉ tác giả hoặc biên tập viên có quyền sửa');
    }
    const expectedSha256 = typeof body.expectedSha256 === 'string' ? body.expectedSha256.trim().toLowerCase() : '';
    const d = this.db.dialect;
    let savedSha256: string | null = null;
    let savedLastEditedAt: string | null = null;
    const runSaveTx = async () => {
      await this.db.transaction(async (req) => {
      const cur = await req().input('id', sql.BigInt, id).query(`
        SELECT kv.editorial_status, kv.withdrawn_at AS "withdrawnAt", kv.item_id AS "itemId", ki.kind, d.code AS "domainCode",
               kv.title AS "oldTitle", kv.summary AS "oldSummary", kv.body_markdown AS "oldBody",
               kv.effective_from AS "oldEffectiveFrom", kv.effective_to AS "oldEffectiveTo",
               ${d.hex64('kv.content_sha256')} AS "contentSha256"
        FROM ${d.tbl('knowledge_version')} kv
        JOIN ${d.tbl('knowledge_item')} ki ON ki.id=kv.item_id
        JOIN ${d.tbl('domain')} d ON d.id=ki.domain_id
        ${d.updlock}
        WHERE kv.id=@id ${d.forUpdate};
      `);
      const row = cur.recordset[0] as {
        editorial_status?: string; withdrawnAt?: unknown; itemId?: number; kind?: string; domainCode?: string; contentSha256?: string;
        oldTitle?: string; oldSummary?: string; oldBody?: string; oldEffectiveFrom?: unknown; oldEffectiveTo?: unknown;
      } | undefined;
      const old = row?.editorial_status;
      const rowIsWithdrawn = old === 'published' && Boolean(row?.withdrawnAt);
      if (!old || (!['draft', 'rejected'].includes(old) && !rowIsWithdrawn)) {
        throw new ConflictException('Phiên bản đã thay đổi trạng thái; vui lòng tải lại');
      }
      if (expectedSha256 && !createdNewDraft && row?.contentSha256 && String(row.contentSha256).toLowerCase() !== expectedSha256) {
        throw new ConflictException('Nội dung bản nháp đã được người khác cập nhật; vui lòng tải lại trước khi lưu');
      }
      const nextStatusSql = rowIsWithdrawn ? `'published'` : `'draft'`;
      const updSave = await req()
        .input('id', sql.BigInt, id)
        .input('title', sql.NVarChar(2000), title)
        .input('summary', sql.NVarChar(1600), summary)
        .input('body', sql.NVarChar(sql.MAX), markdown)
        .input('effectiveFrom', sql.Date, effectiveFrom)
        .input('effectiveTo', sql.Date, effectiveTo)
        .query(`
          UPDATE ${d.tbl('knowledge_version')}
          SET title=@title, summary=@summary, body_markdown=@body,
              effective_from=COALESCE(@effectiveFrom, effective_from),
              effective_to=COALESCE(@effectiveTo, effective_to),
              content_sha256=${d.sha256Utf8('@body')},
              editorial_status=${nextStatusSql},
              last_edited_at=${d.now}
          WHERE id=@id AND ${rowIsWithdrawn ? `(editorial_status='published' AND withdrawn_at IS NOT NULL)` : `editorial_status IN ('draft','rejected')`};
        `);
      if (updSave.rowsAffected[0] !== 1) {
        throw new ConflictException('Trạng thái tài liệu đã thay đổi; vui lòng tải lại trước khi lưu.');
      }

      if (body.categoryId !== undefined && body.categoryId !== null && String(body.categoryId).trim() !== '') {
        const catId = Number(body.categoryId);
        if (Number.isInteger(catId) && catId > 0 && row?.itemId) {
          const catCheck = await req().input('catId', sql.BigInt, catId).query(`
            SELECT ${d.top1Head} id, domain_id AS "domainId" FROM ${d.tbl('category')} WHERE id=@catId ${d.limit1Tail};
          `);
          if (catCheck.recordset.length) {
            const domId = Number(catCheck.recordset[0].domainId);
            await req().input('itemId', sql.BigInt, row.itemId).query(
              d.isPg
                ? `UPDATE item_category SET is_primary=FALSE WHERE item_id=@itemId;`
                : `UPDATE dbo.item_category SET is_primary=0 WHERE item_id=@itemId;`,
            );
            await req()
              .input('itemId', sql.BigInt, row.itemId)
              .input('catId', sql.BigInt, catId)
              .input('domId', sql.BigInt, domId)
              .query(
                d.isPg
                  ? `INSERT INTO item_category(item_id, category_id, domain_id, is_primary)
                     VALUES (@itemId, @catId, @domId, TRUE)
                     ON CONFLICT (item_id, category_id) DO UPDATE SET is_primary=TRUE;`
                  : `IF EXISTS (SELECT 1 FROM dbo.item_category WHERE item_id=@itemId AND category_id=@catId)
                       UPDATE dbo.item_category SET is_primary=1 WHERE item_id=@itemId AND category_id=@catId;
                     ELSE
                       INSERT INTO dbo.item_category(item_id, category_id, domain_id, is_primary)
                       VALUES (@itemId, @catId, @domId, 1);`,
              );
          }
        }
      }

      const domainCode = row?.domainCode ?? '';
      if (domainCode === 'LEGAL' && (body.beneficiaryGroup !== undefined || body.entitlementText !== undefined || body.claimGuidance !== undefined)) {
        const benGroup = typeof body.beneficiaryGroup === 'string' ? body.beneficiaryGroup.trim().slice(0, 500) : '';
        const entText = typeof body.entitlementText === 'string' ? body.entitlementText.trim().slice(0, 2000) : '';
        const claimG = typeof body.claimGuidance === 'string' ? body.claimGuidance.trim().slice(0, 2000) : '';
        const existingBen = await req().input('ver', sql.BigInt, id).query(`SELECT version_id FROM ${d.tbl('benefit_detail')} WHERE version_id=@ver;`);
        if (existingBen.recordset.length) {
          await req().input('ver', sql.BigInt, id).input('bg', sql.NVarChar(500), benGroup).input('et', sql.NVarChar(2000), entText).input('cg', sql.NVarChar(2000), claimG)
            .query(`UPDATE ${d.tbl('benefit_detail')} SET beneficiary_group=COALESCE(NULLIF(@bg,''), beneficiary_group), entitlement_text=COALESCE(NULLIF(@et,''), entitlement_text), claim_guidance=COALESCE(NULLIF(@cg,''), claim_guidance) WHERE version_id=@ver;`);
        } else {
          await req().input('ver', sql.BigInt, id).input('bg', sql.NVarChar(500), benGroup || 'Công dân đủ điều kiện theo quy định').input('et', sql.NVarChar(2000), entText || summary).input('cg', sql.NVarChar(2000), claimG || 'Nộp hồ sơ tại cơ quan có thẩm quyền')
            .query(`INSERT INTO ${d.tbl('benefit_detail')}(version_id,beneficiary_group,entitlement_text,claim_guidance) VALUES (@ver,@bg,@et,@cg);`);
        }
      } else if (domainCode === 'ADMIN' && (body.procedureCode !== undefined || body.eligibilityNote !== undefined || body.processingTime !== undefined || body.resultDescription !== undefined || body.structuredMeta !== undefined)) {
        const pcode = typeof body.procedureCode === 'string' ? body.procedureCode.trim().slice(0, 80) : '';
        const elig = typeof body.eligibilityNote === 'string' ? body.eligibilityNote.trim().slice(0, 2000) : '';
        const ptime = typeof body.processingTime === 'string' ? body.processingTime.trim().slice(0, 300) : '';
        const res = typeof body.resultDescription === 'string' ? body.resultDescription.trim().slice(0, 1000) : '';
        const metaJson = body.structuredMeta && typeof body.structuredMeta === 'object'
          ? JSON.stringify(body.structuredMeta)
          : (typeof body.structuredMeta === 'string' && body.structuredMeta.trim() ? body.structuredMeta.trim() : null);
        const existingProc = await req().input('ver', sql.BigInt, id).query(`SELECT version_id FROM ${d.tbl('procedure_detail')} WHERE version_id=@ver;`);
        if (existingProc.recordset.length) {
          await req().input('ver', sql.BigInt, id).input('pcode', sql.NVarChar(80), pcode).input('elig', sql.NVarChar(2000), elig).input('ptime', sql.NVarChar(300), ptime).input('res', sql.NVarChar(1000), res).input('meta', sql.NVarChar(sql.MAX), metaJson)
            .query(
              d.isPg
                ? `UPDATE procedure_detail SET procedure_code=COALESCE(NULLIF(@pcode,''), procedure_code), eligibility_note=COALESCE(NULLIF(@elig,''), eligibility_note), processing_time_text=COALESCE(NULLIF(@ptime,''), processing_time_text), result_description=COALESCE(NULLIF(@res,''), result_description), structured_meta=COALESCE(@meta::jsonb, structured_meta) WHERE version_id=@ver;`
                : `UPDATE dbo.procedure_detail SET procedure_code=COALESCE(NULLIF(@pcode,''), procedure_code), eligibility_note=COALESCE(NULLIF(@elig,''), eligibility_note), processing_time_text=COALESCE(NULLIF(@ptime,''), processing_time_text), result_description=COALESCE(NULLIF(@res,''), result_description), structured_meta=COALESCE(@meta, structured_meta) WHERE version_id=@ver;`,
            );
        } else {
          await req().input('ver', sql.BigInt, id).input('pcode', sql.NVarChar(80), pcode || `PROC-${id}`).input('elig', sql.NVarChar(2000), elig || 'Chưa có thông tin').input('ptime', sql.NVarChar(300), ptime || 'Chưa có thông tin').input('res', sql.NVarChar(1000), res || 'Chưa có thông tin').input('meta', sql.NVarChar(sql.MAX), metaJson)
            .query(
              d.isPg
                ? `INSERT INTO procedure_detail(version_id,procedure_code,eligibility_note,processing_time_text,result_description,structured_meta) VALUES (@ver,@pcode,@elig,@ptime,@res,@meta::jsonb);`
                : `INSERT INTO dbo.procedure_detail(version_id,procedure_code,eligibility_note,processing_time_text,result_description,structured_meta) VALUES (@ver,@pcode,@elig,@ptime,@res,@meta);`,
            );
        }
      } else if (domainCode === 'SCAM' && (body.severity !== undefined || body.mechanism !== undefined || body.warningSigns !== undefined || body.indicators !== undefined || body.immediateActions !== undefined || body.reportingGuidance !== undefined)) {
        const sev = typeof body.severity === 'string' && ['low', 'medium', 'high', 'critical'].includes(body.severity) ? body.severity : '';
        const mech = typeof body.mechanism === 'string' ? body.mechanism.trim().slice(0, 2000) : '';
        const warn = typeof body.warningSigns === 'string' && body.warningSigns.trim()
          ? body.warningSigns.trim().slice(0, 2000)
          : (typeof body.indicators === 'string' ? body.indicators.trim().slice(0, 2000) : '');
        const act = typeof body.immediateActions === 'string' ? body.immediateActions.trim().slice(0, 2000) : '';
        const rep = typeof body.reportingGuidance === 'string' ? body.reportingGuidance.trim().slice(0, 2000) : '';
        const existingScam = await req().input('ver', sql.BigInt, id).query(`SELECT version_id FROM ${d.tbl('scam_detail')} WHERE version_id=@ver;`);
        if (existingScam.recordset.length) {
          await req().input('ver', sql.BigInt, id).input('sev', sql.NVarChar(20), sev).input('mech', sql.NVarChar(2000), mech).input('warn', sql.NVarChar(2000), warn).input('act', sql.NVarChar(2000), act).input('rep', sql.NVarChar(2000), rep)
            .query(`UPDATE ${d.tbl('scam_detail')} SET severity=COALESCE(NULLIF(@sev,''), severity), mechanism=COALESCE(NULLIF(@mech,''), mechanism), warning_signs=COALESCE(NULLIF(@warn,''), warning_signs), immediate_actions=COALESCE(NULLIF(@act,''), immediate_actions), reporting_guidance=COALESCE(NULLIF(@rep,''), reporting_guidance) WHERE version_id=@ver;`);
        } else {
          await req().input('ver', sql.BigInt, id).input('sev', sql.NVarChar(20), sev || 'high').input('mech', sql.NVarChar(2000), mech || summary).input('warn', sql.NVarChar(2000), warn || 'Yêu cầu cung cấp OTP, mật khẩu, chuyển tiền hoặc bấm link lạ').input('act', sql.NVarChar(2000), act || 'Ngừng tương tác ngay, khóa tài khoản/thẻ và liên hệ ngân hàng').input('rep', sql.NVarChar(2000), rep || 'Trình báo cơ quan Công an gần nhất và lưu lại bằng chứng')
            .query(`INSERT INTO ${d.tbl('scam_detail')}(version_id,severity,mechanism,warning_signs,immediate_actions,reporting_guidance) VALUES (@ver,@sev,@mech,@warn,@act,@rep);`);
        }
      }

      await this.writeStructure(req, id, domainCode, body, false);

      // Gắn một hoặc nhiều văn bản căn cứ pháp lý (từ basisItems hoặc basisDocumentId / newBasisNumber)
      const rawBasisList = Array.isArray(body.basisItems)
        ? (body.basisItems as Array<Record<string, unknown>>)
        : [{
            legalDocumentId: body.basisDocumentId,
            newBasisNumber: body.newBasisNumber,
            newBasisTitle: body.newBasisTitle,
            basisRole: 'primary',
          }];
      const resolvedBases: Array<{ docId: number; role: string }> = [];
      const seenBasisIds = new Set<number>();
      for (let i = 0; i < rawBasisList.length; i++) {
        const bItem = rawBasisList[i] ?? {};
        const basisIdRaw = String(bItem.legalDocumentId ?? '').trim();
        const newBasisNum = typeof bItem.newBasisNumber === 'string' ? bItem.newBasisNumber.trim().slice(0, 100) : '';
        let linkedBasisId = /^[1-9]\d{0,14}$/.test(basisIdRaw) ? Number(basisIdRaw) : 0;
        if (!linkedBasisId && newBasisNum) {
          const existDoc = await req().input('num', sql.NVarChar(100), newBasisNum).query(`
            SELECT ${d.top1Head} id FROM ${d.tbl('legal_document')} WHERE document_number=@num ${d.limit1Tail};
          `);
          if (existDoc.recordset.length) {
            linkedBasisId = Number(existDoc.recordset[0].id);
          } else {
            const newBasisTitle = typeof bItem.newBasisTitle === 'string' && bItem.newBasisTitle.trim()
              ? bItem.newBasisTitle.trim().slice(0, 2000) : title;
            const newBasisOrgId = /^[1-9]\d{0,14}$/.test(String(body.newBasisOrgId ?? '').trim())
              ? Number(body.newBasisOrgId)
              : Number((await req().query(`SELECT ${d.top1Head} id FROM ${d.tbl('organization')} ORDER BY id ${d.limit1Tail};`)).recordset[0]?.id ?? 1);
            const docDate = effectiveFrom || new Date().toISOString().slice(0, 10);
            const insDoc = await req()
              .input('org', sql.BigInt, newBasisOrgId)
              .input('num', sql.NVarChar(100), newBasisNum)
              .input('title', sql.NVarChar(2000), newBasisTitle)
              .input('eff', sql.Date, docDate)
              .input('note', sql.NVarChar(500), 'Thêm từ biểu mẫu chỉnh sửa')
              .query(
                d.isPg
                  ? `INSERT INTO legal_document(issuing_organization_id, document_number, document_kind, title, issued_on, effective_from, official_status_note)
                     VALUES (@org, @num, 'nghi_dinh', @title, @eff, @eff, @note) RETURNING id;`
                  : `INSERT INTO dbo.legal_document(issuing_organization_id, document_number, document_kind, title, issued_on, effective_from, official_status_note)
                     VALUES (@org, @num, N'nghi_dinh', @title, @eff, @eff, @note);
                     SELECT CONVERT(BIGINT,SCOPE_IDENTITY()) AS id;`,
              );
            if (insDoc.recordset.length) linkedBasisId = Number(insDoc.recordset[0].id);
          }
        }
        if (linkedBasisId > 0 && !seenBasisIds.has(linkedBasisId)) {
          seenBasisIds.add(linkedBasisId);
          const role = bItem.basisRole === 'supporting' ? 'supporting' : (resolvedBases.length === 0 ? 'primary' : 'supporting');
          resolvedBases.push({ docId: linkedBasisId, role });
        }
      }
      if (Array.isArray(body.basisItems) && resolvedBases.length > 0) {
        await req().input('ver', sql.BigInt, id).query(`DELETE FROM ${d.tbl('knowledge_basis_document')} WHERE knowledge_version_id=@ver;`);
      }
      for (const b of resolvedBases) {
        await req()
          .input('ver', sql.BigInt, id)
          .input('doc', sql.BigInt, b.docId)
          .input('brole', sql.NVarChar(30), b.role)
          .query(
            d.isPg
              ? `INSERT INTO knowledge_basis_document(knowledge_version_id, legal_document_id, basis_role)
                 VALUES (@ver, @doc, @brole) ON CONFLICT (knowledge_version_id, legal_document_id) DO UPDATE SET basis_role=EXCLUDED.basis_role;`
              : `IF NOT EXISTS (SELECT 1 FROM dbo.knowledge_basis_document WHERE knowledge_version_id=@ver AND legal_document_id=@doc)
                 INSERT INTO dbo.knowledge_basis_document(knowledge_version_id, legal_document_id, basis_role) VALUES (@ver, @doc, @brole);`,
          );
      }
      // Nội dung đã đổi: kết quả kiểm tra tự động và phân loại rủi ro cũ không còn đúng, phải chạy lại.
      // (Bỏ qua với bản đã gỡ công bố vì trigger gds_trg_version_workflow_locked khóa các cột bước 1-3 sau khi đã duyệt.)
      if (!rowIsWithdrawn) {
        await req().input('id', sql.BigInt, id).query(`
          UPDATE ${d.tbl('knowledge_version')}
          SET auto_check_result=NULL, auto_check_note=NULL, auto_checked_at=NULL,
              risk_level=NULL, review_track=NULL, classified_by=NULL, classified_at=NULL
          WHERE id=@id;
        `);
      }

      const changedFields: string[] = [];
      if ((row?.oldTitle ?? '') !== title) changedFields.push('Tiêu đề');
      if ((row?.oldSummary ?? '') !== summary) changedFields.push('Tóm tắt');
      if ((row?.oldBody ?? '') !== markdown) changedFields.push('Nội dung');
      const oldEffFrom = row?.oldEffectiveFrom ? String(row.oldEffectiveFrom).slice(0, 10) : '';
      if (oldEffFrom !== effectiveFrom) changedFields.push('Ngày hiệu lực');
      const oldEffTo = row?.oldEffectiveTo ? String(row.oldEffectiveTo).slice(0, 10) : '';
      if (effectiveTo && oldEffTo !== effectiveTo) changedFields.push('Ngày hết hiệu lực');
      if (body.categoryId) changedFields.push('Danh mục');
      if (body.basisDocumentId || body.newBasisNumber) changedFields.push('Văn bản căn cứ');
      if (body.beneficiaryGroup !== undefined || body.entitlementText !== undefined || body.claimGuidance !== undefined) changedFields.push('Chi tiết quyền lợi');
      if (body.procedureCode !== undefined || body.eligibilityNote !== undefined || body.processingTime !== undefined || body.resultDescription !== undefined) changedFields.push('Chi tiết thủ tục');
      if (body.severity !== undefined || body.mechanism !== undefined || body.warningSigns !== undefined || body.immediateActions !== undefined || body.reportingGuidance !== undefined) changedFields.push('Chi tiết cảnh báo');
      const changeSummary = changedFields.length
        ? `${isWithdrawnDirectEdit ? 'Chỉnh sửa trực tiếp khi đã gỡ công bố' : (createdNewDraft ? 'Tạo bản nháp cập nhật' : 'Chỉnh sửa bản nháp')}: ${Array.from(new Set(changedFields)).join(', ')}`
        : (isWithdrawnDirectEdit ? 'Lưu chỉnh sửa trực tiếp khi đã gỡ công bố (không thay đổi trường chính)' : 'Lưu bản nháp (không thay đổi trường chính)');

      await req()
        .input('id', sql.BigInt, id)
        .input('actor', sql.BigInt, actor.id)
        .input('action', sql.NVarChar(30), old === 'rejected' ? 'revise' : 'edit')
        .input('old', sql.NVarChar(24), old)
        .input('toStatus', sql.NVarChar(24), isWithdrawnDirectEdit ? 'published' : 'draft')
        .input('note', sql.NVarChar(1000), changeSummary)
        .query(`
          INSERT INTO ${d.tbl('moderation_event')}(version_id, actor_id, action, from_status, to_status, reason_note, occurred_at)
          VALUES (@id, @actor, @action, @old, @toStatus, @note, ${d.now});
        `);

      const shaRes = await req().input('id', sql.BigInt, id).query(`
        SELECT ${d.hex64('content_sha256')} AS "contentSha256",
               last_edited_at AS "lastEditedAt"
        FROM ${d.tbl('knowledge_version')} WHERE id=@id;
      `);
      savedSha256 = shaRes.recordset[0]?.contentSha256 ? String(shaRes.recordset[0].contentSha256) : null;
      const rawEdited = shaRes.recordset[0]?.lastEditedAt;
      savedLastEditedAt = rawEdited ? new Date(String(rawEdited)).toISOString() : null;
      });
    };
    try {
      await runSaveTx();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      if (isWithdrawnDirectEdit && /immutable|53005|53100|56102/i.test(msg)) {
        // Thử tự động cập nhật trigger 21 & 22 rồi lưu lại một lần.
        const applied = await this.ensureWithdrawnEditMigration(true);
        if (applied) {
          await runSaveTx();
        } else {
          throw new ConflictException('CSDL chưa cập nhật migration 21_chinh_sua_tai_lieu_da_cong_bo.sql nên chưa cho phép sửa trực tiếp bản đã gỡ công bố.');
        }
      } else {
        throw err;
      }
    }
    if (isWithdrawnDirectEdit) {
      for (const entry of this.undoWithdrawTokens.values()) {
        if (entry.versionId === id) entry.editedWhileWithdrawn = true;
      }
    }
    return {
      ok: true,
      status: isWithdrawnDirectEdit ? 'withdrawn' : 'draft',
      versionId: id,
      createdNewDraft,
      sourceVersionId: idOf(raw),
      editedWhileWithdrawn: isWithdrawnDirectEdit,
      contentSha256: savedSha256,
      lastEditedAt: savedLastEditedAt,
    };
  }

  async submit(
    raw: string,
    actor: Identity,
    body: Record<string,unknown>,
    classify?: (input: Record<string, unknown>) => { riskLevel: 'thap' | 'cao'; reviewTrack: 'nhanh' | 'xac_minh'; reasons: string[] },
  ) {
    const skipAutoCheck = body.skipAutoCheck === true;
    if (!skipAutoCheck) {
      needRole(actor, WRITERS);
    } else if (!hasRole(actor, WRITERS) && !hasRole(actor, ADMIN_ROLE)) {
      throw new ForbiddenException('Vai trò của bạn không được thực hiện thao tác này');
    }
    const id = idOf(raw);
    const note = text(body.reason, 1000, 'Ghi chú gửi duyệt', 15);
    const original = await this.meta(id);
    if (!hasRole(actor, EDITOR_OVERRIDE) && !hasRole(actor, ADMIN_ROLE) && actor.id !== original.createdBy) {
      throw new ForbiddenException('Bạn không được gửi duyệt phiên bản của tác giả khác');
    }
    const isWithdrawnSubmit = skipAutoCheck && original.status === 'published' && Boolean(original.withdrawnAt);
    if (original.status === 'review') {
      throw new ConflictException('Tài liệu này đang ở trạng thái Chờ kiểm duyệt, không thể gửi lại nhiều lần.');
    }
    if (original.status !== 'draft' && !isWithdrawnSubmit) {
      throw new ConflictException('Chỉ bản draft mới được gửi duyệt');
    }
    const previousStatus: 'draft' | 'published' = isWithdrawnSubmit ? 'published' : 'draft';
    const d = this.db.dialect;
    let routedRisk: 'thap' | 'cao' = 'cao';
    let routedTrack: 'nhanh' | 'xac_minh' = 'xac_minh';
    let routedReasons: string[] = [];
    let routedAutoResult: string | null = null;
    let routedAutoNote: string | null = null;

    // Khi Admin bấm Gửi kiểm duyệt (skipAutoCheck=true), tự động chạy kiểm tra & phân loại rủi ro
    // ngay ở bước gửi duyệt (KHÔNG chạy khi bấm Lưu thay đổi).
    if (skipAutoCheck && !isWithdrawnSubmit && typeof classify === 'function') {
      try {
        const autoRes = await this.runAutoCheck(String(id), actor, classify);
        routedRisk = autoRes.risk.riskLevel;
        routedTrack = autoRes.risk.reviewTrack;
        routedReasons = autoRes.risk.reasons || [];
        routedAutoResult = autoRes.report.status;
        routedAutoNote = autoRes.report.note || '';
        if (!autoRes.report.passed || autoRes.report.status === 'khong_dat') {
          const detailMsg = autoRes.report.missing?.length
            ? `Còn thiếu: ${autoRes.report.missing.join(', ')}. `
            : '';
          throw new BadRequestException(
            `Không thể gửi kiểm duyệt do chưa đạt kiểm tra dữ liệu. ${detailMsg}${routedAutoNote}`.trim(),
          );
        }
      } catch (err) {
        if (err instanceof BadRequestException || err instanceof ForbiddenException || err instanceof ConflictException) {
          throw err;
        }
        // Nếu quá trình phân loại gặp lỗi kỹ thuật, tự động chuyển vào luồng cần xác minh (an toàn).
        routedRisk = 'cao';
        routedTrack = 'xac_minh';
        routedReasons = ['Chưa hoàn tất phân loại tự động; tự động chuyển sang luồng cần xác minh để Kiểm duyệt viên kiểm tra.'];
      }
    } else if (isWithdrawnSubmit) {
      // Tài liệu đã gỡ công bố gửi duyệt lại: luôn đưa vào luồng cần xác minh để đảm bảo an toàn.
      routedRisk = 'cao';
      routedTrack = 'xac_minh';
      routedReasons = ['Tài liệu đã gỡ công bố gửi kiểm duyệt lại; chuyển Kiểm duyệt viên xác minh trước khi phê duyệt công bố lại.'];
    }

    await this.db.transaction(async (req) => {
      const cur = await req().input('id', sql.BigInt, id).query(`
        SELECT editorial_status, withdrawn_at AS "withdrawnAt", title, body_markdown, auto_check_result, auto_check_note, risk_level, review_track AS "reviewTrack"
        FROM ${d.tbl('knowledge_version')} ${d.updlock} WHERE id=@id ${d.forUpdate};
      `);
      const row = cur.recordset[0] as {
        editorial_status?: string; withdrawnAt?: unknown; title?: string; body_markdown?: string;
        auto_check_result?: string | null; auto_check_note?: string | null;
        risk_level?: string | null; reviewTrack?: string | null;
      } | undefined;
      const curIsWithdrawn = skipAutoCheck && row?.editorial_status === 'published' && Boolean(row?.withdrawnAt);
      if (!row || (row.editorial_status !== 'draft' && !curIsWithdrawn)) {
        throw new ConflictException('Chỉ bản nháp mới được gửi duyệt');
      }
      if ((row.title ?? '').trim().length < 3) {
        throw new BadRequestException('Nội dung thiếu tiêu đề hợp lệ (tối thiểu 3 ký tự).');
      }
      if (!curIsWithdrawn && (row.body_markdown ?? '').trim().length < 10) {
        throw new BadRequestException('Nội dung thiếu phần trình bày (tối thiểu 10 ký tự).');
      }
      // Giữ tương thích với luồng kiểm thử cũ khi không truyền skipAutoCheck.
      if (!skipAutoCheck) {
        if (!row.auto_check_result || !row.risk_level) {
          throw new BadRequestException('Chưa chạy "Kiểm tra tự động" cho bản nháp này (hoặc nội dung vừa sửa). Bấm Kiểm tra tự động trước khi gửi duyệt.');
        }
        if (row.auto_check_result === 'khong_dat') {
          throw new BadRequestException(`Kiểm tra tự động chưa đạt, chưa gửi duyệt được. ${row.auto_check_note ?? ''}`.trim());
        }
        routedRisk = row.risk_level === 'thap' ? 'thap' : 'cao';
        routedTrack = row.reviewTrack === 'nhanh' ? 'nhanh' : 'xac_minh';
        routedAutoResult = row.auto_check_result ?? null;
        routedAutoNote = row.auto_check_note ?? null;
      }
      const missing = await this.missingForApproval(req, id);
      if (missing.length) {
        throw new BadRequestException(`Còn thiếu: ${missing.join(', ')}. Bổ sung rồi gửi duyệt lại.`);
      }
      // Đảm bảo không bao giờ rơi vào trạng thái "Chưa phân luồng" khi đã gửi kiểm duyệt.
      if (!curIsWithdrawn && skipAutoCheck && (!row.risk_level || !row.reviewTrack)) {
        await req()
          .input('id', sql.BigInt, id)
          .input('risk', sql.NVarChar(20), routedRisk)
          .input('track', sql.NVarChar(20), routedTrack)
          .input('actor', sql.BigInt, actor.id)
          .query(`
            UPDATE ${d.tbl('knowledge_version')}
            SET risk_level=@risk, review_track=@track, classified_by=@actor, classified_at=${d.now}
            WHERE id=@id;
          `);
      }
      const upd = await req().input('id', sql.BigInt, id).input('from', sql.NVarChar(24), previousStatus).query(`
        UPDATE ${d.tbl('knowledge_version')}
        SET editorial_status='review'
        WHERE id=@id AND editorial_status=@from${curIsWithdrawn ? ' AND withdrawn_at IS NOT NULL' : ''};
      `);
      if (upd.rowsAffected[0] !== 1) throw new ConflictException('Trạng thái bị thay đổi đồng thời');
      const fullNote = routedReasons.length
        ? `${note} | Phân luồng: ${routedTrack === 'nhanh' ? 'Luồng nhanh' : 'Cần xác minh'} (${routedReasons.join('; ')})`.slice(0, 1000)
        : note;
      await req().input('id', sql.BigInt, id).input('actor', sql.BigInt, actor.id)
        .input('from', sql.NVarChar(24), previousStatus)
        .input('note', sql.NVarChar(1000), fullNote).query(`
          INSERT INTO ${d.tbl('moderation_event')}(version_id, actor_id, action, from_status, to_status, reason_note, occurred_at)
          VALUES (@id, @actor, 'submit', @from, 'review', @note, ${d.now});
        `);
    });
    const nowMs = Date.now();
    for (const [tok, entry] of this.undoSubmitTokens.entries()) {
      if (entry.expiresAtMs < nowMs - 60_000) this.undoSubmitTokens.delete(tok);
    }
    const undoToken =
      typeof globalThis.crypto?.randomUUID === 'function'
        ? globalThis.crypto.randomUUID().replace(/-/g, '')
        : `${nowMs.toString(36)}_${Math.random().toString(36).slice(2, 14)}`;
    const expiresAtMs = nowMs + UNDO_WITHDRAW_SECONDS * 1000;
    this.undoSubmitTokens.set(undoToken, {
      versionId: id,
      actorId: actor.id,
      expiresAtMs,
      submittedAtMs: nowMs,
      previousStatus,
    });
    return {
      ok: true,
      status: 'review',
      previousStatus,
      versionId: id,
      riskLevel: routedRisk,
      reviewTrack: routedTrack,
      autoCheckResult: routedAutoResult,
      autoCheckNote: routedAutoNote,
      reasons: routedReasons,
      undoToken,
      undoExpiresAt: new Date(expiresAtMs).toISOString(),
      undoTtlSeconds: UNDO_WITHDRAW_SECONDS,
    };
  }

  async undoSubmit(raw: string, actor: Identity, body: Record<string, unknown>) {
    if (!hasRole(actor, WRITERS) && !hasRole(actor, ADMIN_ROLE)) {
      throw new ForbiddenException('Vai trò của bạn không được thực hiện thao tác này');
    }
    const id = idOf(raw);
    const undoToken = typeof body.undoToken === 'string' ? body.undoToken.trim() : '';
    if (!undoToken) {
      throw new BadRequestException('Thiếu mã hoàn tác (undoToken)');
    }
    const tokenEntry = this.undoSubmitTokens.get(undoToken);
    if (!tokenEntry || tokenEntry.versionId !== id) {
      throw new ConflictException('Mã hoàn tác không hợp lệ hoặc đã được sử dụng');
    }
    if (Date.now() > tokenEntry.expiresAtMs) {
      this.undoSubmitTokens.delete(undoToken);
      throw new ConflictException('Đã quá 30 giây kể từ khi gửi kiểm duyệt; không còn cho phép hoàn tác nhanh.');
    }
    const d = this.db.dialect;
    await this.db.transaction(async (req) => {
      const curRes = await req().input('id', sql.BigInt, id).query(`
        SELECT editorial_status AS status, created_by AS "createdBy"
        FROM ${d.tbl('knowledge_version')} ${d.updlock}
        WHERE id=@id ${d.forUpdate};
      `);
      const cur = curRes.recordset[0] as { status?: string; createdBy?: number | null } | undefined;
      if (!cur) throw new NotFoundException('Không tìm thấy phiên bản nội dung');
      if (cur.status !== 'review') {
        throw new ConflictException('Không thể hoàn tác vì tài liệu đã được người kiểm duyệt xử lý hoặc đã chuyển trạng thái.');
      }
      if (!hasRole(actor, EDITOR_OVERRIDE) && !hasRole(actor, ADMIN_ROLE) && actor.id !== cur.createdBy && actor.id !== tokenEntry.actorId) {
        throw new ForbiddenException('Bạn không có quyền hoàn tác yêu cầu kiểm duyệt này');
      }
      const processedRes = await req().input('id', sql.BigInt, id).query(`
        SELECT ${d.top1Head} action
        FROM ${d.tbl('moderation_event')}
        WHERE version_id=@id
          AND action IN ('approve','reject','publish')
          AND occurred_at > (
            SELECT COALESCE(MAX(m2.occurred_at), ${d.isPg ? `TIMESTAMPTZ '1970-01-01'` : `CONVERT(DATETIME2, '1970-01-01')`})
            FROM ${d.tbl('moderation_event')} m2
            WHERE m2.version_id=@id AND m2.action='submit'
          )
        ${d.limit1Tail};
      `);
      if (processedRes.recordset.length) {
        throw new ConflictException('Không thể hoàn tác vì yêu cầu kiểm duyệt đã được người kiểm duyệt xử lý.');
      }
      const restoreStatus = tokenEntry.previousStatus || 'draft';
      const upd = await req().input('id', sql.BigInt, id).input('to', sql.NVarChar(24), restoreStatus).query(
        restoreStatus === 'draft'
          ? `UPDATE ${d.tbl('knowledge_version')}
             SET editorial_status='draft',
                 auto_check_result=NULL, auto_check_note=NULL, auto_checked_at=NULL,
                 risk_level=NULL, review_track=NULL, classified_by=NULL, classified_at=NULL
             WHERE id=@id AND editorial_status='review';`
          : `UPDATE ${d.tbl('knowledge_version')}
             SET editorial_status=@to
             WHERE id=@id AND editorial_status='review';`,
      );
      if (upd.rowsAffected[0] !== 1) {
        throw new ConflictException('Trạng thái tài liệu đã thay đổi; không thể hoàn tác.');
      }
      await req()
        .input('id', sql.BigInt, id)
        .input('actor', sql.BigInt, actor.id)
        .input('to', sql.NVarChar(24), restoreStatus)
        .query(`
          INSERT INTO ${d.tbl('moderation_event')}(version_id, actor_id, action, from_status, to_status, reason_note, occurred_at)
          VALUES (@id, @actor, 'revise', 'review', @to, 'Hoàn tác gửi kiểm duyệt trong vòng 30 giây', ${d.now});
        `);
    });
    const restoredStatus = tokenEntry.previousStatus || 'draft';
    this.undoSubmitTokens.delete(undoToken);
    return { ok: true, status: restoredStatus, versionId: id };
  }

  // Thu hồi tài liệu đang chờ kiểm duyệt / chờ phê duyệt (review) hoặc đã phê duyệt (approved) về Bản nháp để chỉnh sửa.
  // Giữ nguyên toàn bộ lịch sử kiểm duyệt & phê duyệt trước đó trong moderation_event.
  async recallToDraft(raw: string, actor: Identity, body: Record<string, unknown>) {
    const id = idOf(raw);
    const reason = text(body.reason, 1000, 'Lý do thu hồi', 10);
    const m = await this.meta(id);
    if (m.status !== 'review' && m.status !== 'approved') {
      throw new ConflictException('Chỉ có thể thu hồi tài liệu đang ở trạng thái Chờ kiểm duyệt, Chờ phê duyệt hoặc Đã phê duyệt.');
    }
    if (m.status === 'review') {
      if (!hasRole(actor, WRITERS) && !hasRole(actor, ADMIN_ROLE) && !hasRole(actor, PUBLISHERS)) {
        throw new ForbiddenException('Bạn không có quyền thu hồi yêu cầu kiểm duyệt này.');
      }
      if (!hasRole(actor, EDITOR_OVERRIDE) && !hasRole(actor, ADMIN_ROLE) && !hasRole(actor, PUBLISHERS) && actor.id !== m.createdBy && actor.id !== m.submittedBy) {
        throw new ForbiddenException('Chỉ tác giả, biên tập viên hoặc Admin mới được thu hồi yêu cầu kiểm duyệt này.');
      }
    } else if (m.status === 'approved') {
      if (!hasRole(actor, ADMIN_ROLE) && !hasRole(actor, PUBLISHERS)) {
        throw new ForbiddenException('Bạn không có quyền thu hồi kết quả phê duyệt. Vui lòng gửi yêu cầu thu hồi đến người có thẩm quyền.');
      }
    }

    const d = this.db.dialect;
    let prevApprovedBy: number | null = null;
    let prevApprovedAt: string | null = null;
    let prevSha256: string | null = null;
    const prevStatus = m.status as 'review' | 'approved';

    await this.db.transaction(async (req) => {
      const curRes = await req().input('id', sql.BigInt, id).query(`
        SELECT editorial_status AS status, approved_by AS "approvedBy", approved_at AS "approvedAt",
               ${d.hex64('content_sha256')} AS "contentSha256"
        FROM ${d.tbl('knowledge_version')} ${d.updlock}
        WHERE id=@id ${d.forUpdate};
      `);
      const cur = curRes.recordset[0] as {
        status?: string; approvedBy?: number | null; approvedAt?: unknown; contentSha256?: string | null;
      } | undefined;
      if (!cur) throw new NotFoundException('Không tìm thấy phiên bản nội dung');
      if (cur.status !== prevStatus) {
        throw new ConflictException('Trạng thái tài liệu đã thay đổi bởi người khác; vui lòng tải lại trước khi thao tác.');
      }
      prevApprovedBy = cur.approvedBy !== null && cur.approvedBy !== undefined ? Number(cur.approvedBy) : null;
      prevApprovedAt = cur.approvedAt ? new Date(String(cur.approvedAt)).toISOString() : null;
      prevSha256 = cur.contentSha256 ? String(cur.contentSha256) : null;

      if (prevStatus === 'approved') {
        // Chuyển 2 bước approved -> rejected -> draft để tuân thủ trigger trg_gds_knowledge_published_immutable
        // mà không cần migration mới, đồng thời xóa hiệu lực phê duyệt cũ và giữ nguyên lịch sử.
        const step1 = await req().input('id', sql.BigInt, id).query(`
          UPDATE ${d.tbl('knowledge_version')}
          SET editorial_status='rejected', approved_by=NULL, approved_at=NULL
          WHERE id=@id AND editorial_status='approved';
        `);
        if (step1.rowsAffected[0] !== 1) throw new ConflictException('Xung đột trạng thái khi thu hồi phê duyệt.');
        const step2 = await req().input('id', sql.BigInt, id).query(`
          UPDATE ${d.tbl('knowledge_version')}
          SET editorial_status='draft'
          WHERE id=@id AND editorial_status='rejected';
        `);
        if (step2.rowsAffected[0] !== 1) throw new ConflictException('Xung đột trạng thái khi chuyển về bản nháp.');
      } else {
        const upd = await req().input('id', sql.BigInt, id).query(`
          UPDATE ${d.tbl('knowledge_version')}
          SET editorial_status='draft'
          WHERE id=@id AND editorial_status='review';
        `);
        if (upd.rowsAffected[0] !== 1) throw new ConflictException('Xung đột trạng thái khi thu hồi yêu cầu.');
      }

      const label = prevStatus === 'approved'
        ? `Thu hồi phê duyệt để chỉnh sửa: ${reason}`
        : (m.reviewTrack === 'nhanh'
          ? `Thu hồi khỏi quy trình phê duyệt để chỉnh sửa: ${reason}`
          : `Thu hồi yêu cầu kiểm duyệt để chỉnh sửa: ${reason}`);
      await req()
        .input('id', sql.BigInt, id)
        .input('actor', sql.BigInt, actor.id)
        .input('from', sql.NVarChar(24), prevStatus)
        .input('note', sql.NVarChar(1000), label.slice(0, 1000))
        .query(`
          INSERT INTO ${d.tbl('moderation_event')}(version_id, actor_id, action, from_status, to_status, reason_note, occurred_at)
          VALUES (@id, @actor, 'revise', @from, 'draft', @note, ${d.now});
        `);
    });

    const nowMs = Date.now();
    for (const [tok, entry] of this.undoRecallTokens.entries()) {
      if (entry.expiresAtMs < nowMs - 60_000) this.undoRecallTokens.delete(tok);
    }
    const undoToken =
      typeof globalThis.crypto?.randomUUID === 'function'
        ? globalThis.crypto.randomUUID().replace(/-/g, '')
        : `${nowMs.toString(36)}_${Math.random().toString(36).slice(2, 14)}`;
    const expiresAtMs = nowMs + UNDO_WITHDRAW_SECONDS * 1000;
    this.undoRecallTokens.set(undoToken, {
      versionId: id,
      actorId: actor.id,
      expiresAtMs,
      previousStatus: prevStatus,
      previousApprovedBy: prevApprovedBy,
      previousApprovedAt: prevApprovedAt,
      previousSha256: prevSha256,
    });
    return {
      ok: true,
      status: 'draft',
      previousStatus: prevStatus,
      versionId: id,
      undoToken,
      undoExpiresAt: new Date(expiresAtMs).toISOString(),
      undoTtlSeconds: UNDO_WITHDRAW_SECONDS,
    };
  }

  // Gửi yêu cầu thu hồi phê duyệt khi tài khoản không có quyền thu hồi trực tiếp.
  async requestRecall(raw: string, actor: Identity, body: Record<string, unknown>) {
    if (!hasRole(actor, WRITERS) && !hasRole(actor, REVIEWERS) && !hasRole(actor, ADMIN_ROLE)) {
      throw new ForbiddenException('Bạn không có quyền gửi yêu cầu thu hồi.');
    }
    const id = idOf(raw);
    const reason = text(body.reason, 1000, 'Lý do yêu cầu thu hồi', 10);
    const m = await this.meta(id);
    if (m.status !== 'approved' && m.status !== 'review') {
      throw new ConflictException('Chỉ gửi yêu cầu thu hồi cho tài liệu đang chờ duyệt hoặc đã phê duyệt.');
    }
    const d = this.db.dialect;
    await this.db.request().input('id', sql.BigInt, id).input('actor', sql.BigInt, actor.id)
      .input('from', sql.NVarChar(24), m.status)
      .input('note', sql.NVarChar(1000), `Yêu cầu thu hồi để chỉnh sửa: ${reason}`.slice(0, 1000))
      .query(`
        INSERT INTO ${d.tbl('moderation_event')}(version_id, actor_id, action, from_status, to_status, reason_note, occurred_at)
        VALUES (@id, @actor, 'content_check', @from, @from, @note, ${d.now});
      `);
    return { ok: true, requested: true, versionId: id, status: m.status };
  }

  async undoRecall(raw: string, actor: Identity, body: Record<string, unknown>) {
    const id = idOf(raw);
    const undoToken = typeof body.undoToken === 'string' ? body.undoToken.trim() : '';
    if (!undoToken) throw new BadRequestException('Thiếu mã hoàn tác (undoToken)');
    const tokenEntry = this.undoRecallTokens.get(undoToken);
    if (!tokenEntry || tokenEntry.versionId !== id) {
      throw new ConflictException('Mã hoàn tác không hợp lệ hoặc đã được sử dụng.');
    }
    if (Date.now() > tokenEntry.expiresAtMs) {
      this.undoRecallTokens.delete(undoToken);
      throw new ConflictException('Đã quá 30 giây kể từ khi thu hồi; không còn cho phép hoàn tác nhanh.');
    }
    const d = this.db.dialect;
    await this.db.transaction(async (req) => {
      const curRes = await req().input('id', sql.BigInt, id).query(`
        SELECT editorial_status AS status, ${d.hex64('content_sha256')} AS "contentSha256"
        FROM ${d.tbl('knowledge_version')} ${d.updlock}
        WHERE id=@id ${d.forUpdate};
      `);
      const cur = curRes.recordset[0] as { status?: string; contentSha256?: string | null } | undefined;
      if (!cur) throw new NotFoundException('Không tìm thấy phiên bản nội dung');
      if (cur.status !== 'draft') {
        throw new ConflictException('Không thể hoàn tác vì trạng thái tài liệu đã thay đổi.');
      }
      const curSha = cur.contentSha256 ? String(cur.contentSha256).toLowerCase() : null;
      if (tokenEntry.previousSha256 && curSha && curSha !== tokenEntry.previousSha256.toLowerCase()) {
        throw new ConflictException('Không thể hoàn tác vì bạn đã chỉnh sửa và lưu nội dung mới. Nội dung đã lưu được giữ nguyên.');
      }
      if (tokenEntry.previousStatus === 'approved') {
        if (!tokenEntry.previousApprovedBy || !tokenEntry.previousApprovedAt) {
          throw new ConflictException('Không đủ thông tin phê duyệt trước đó để hoàn tác.');
        }
        await req()
          .input('id', sql.BigInt, id)
          .input('appBy', sql.BigInt, tokenEntry.previousApprovedBy)
          .input('appAt', sql.NVarChar(40), tokenEntry.previousApprovedAt)
          .query(
            d.isPg
              ? `UPDATE knowledge_version SET editorial_status='approved', approved_by=@appBy, approved_at=@appAt::timestamptz WHERE id=@id AND editorial_status='draft';`
              : `UPDATE dbo.knowledge_version SET editorial_status=N'approved', approved_by=@appBy, approved_at=CONVERT(DATETIME2, @appAt, 127) WHERE id=@id AND editorial_status=N'draft';`,
          );
      } else {
        await req().input('id', sql.BigInt, id).query(`
          UPDATE ${d.tbl('knowledge_version')} SET editorial_status='review' WHERE id=@id AND editorial_status='draft';
        `);
      }
      await req()
        .input('id', sql.BigInt, id)
        .input('actor', sql.BigInt, actor.id)
        .input('to', sql.NVarChar(24), tokenEntry.previousStatus)
        .query(`
          INSERT INTO ${d.tbl('moderation_event')}(version_id, actor_id, action, from_status, to_status, reason_note, occurred_at)
          VALUES (@id, @actor, 'revise', 'draft', @to, 'Hoàn tác thu hồi trong vòng 30 giây', ${d.now});
        `);
    });
    this.undoRecallTokens.delete(undoToken);
    return { ok: true, status: tokenEntry.previousStatus, versionId: id };
  }

  // Xóa mềm bản nháp chỉnh sửa (chỉ cho phép với trạng thái draft hoặc rejected và chưa từng công bố).
  // Lưu dưới dạng archived (giữ nguyên nội dung để hỗ trợ hoàn tác 30 giây và lưu nhật ký).
  async deleteDraft(raw: string, actor: Identity, body: Record<string, unknown> = {}) {
    if (!hasRole(actor, WRITERS) && !hasRole(actor, ADMIN_ROLE)) {
      throw new ForbiddenException('Vai trò của bạn không được thực hiện thao tác xóa bản nháp.');
    }
    const id = idOf(raw);
    const d = this.db.dialect;
    let itemId = 0;
    let previousStatus: 'draft' | 'rejected' = 'draft';
    const note = typeof body.reason === 'string' && body.reason.trim()
      ? body.reason.trim().slice(0, 900)
      : 'Xóa bản nháp chỉnh sửa';

    await this.db.transaction(async (req) => {
      const curRes = await req().input('id', sql.BigInt, id).query(`
        SELECT item_id AS "itemId", editorial_status AS status, published_at AS "publishedAt",
               created_by AS "createdBy"
        FROM ${d.tbl('knowledge_version')} ${d.updlock}
        WHERE id=@id ${d.forUpdate};
      `);
      const cur = curRes.recordset[0] as {
        itemId?: number; status?: string; publishedAt?: unknown; createdBy?: number | null;
      } | undefined;
      if (!cur || !cur.itemId) throw new NotFoundException('Không tìm thấy phiên bản nội dung.');
      if (cur.publishedAt) {
        throw new ConflictException('Tuyệt đối không được xóa phiên bản đã từng công bố hoặc lịch sử phiên bản.');
      }
      if (cur.status === 'review' || cur.status === 'approved') {
        throw new ConflictException('Phiên bản đang chờ kiểm duyệt/phê duyệt. Vui lòng thu hồi về Bản nháp trước khi xóa.');
      }
      if (cur.status !== 'draft' && cur.status !== 'rejected') {
        throw new ConflictException('Chỉ được xóa phiên bản đang ở trạng thái Bản nháp hoặc Trả lại chỉnh sửa.');
      }
      if (!hasRole(actor, EDITOR_OVERRIDE) && !hasRole(actor, ADMIN_ROLE) && actor.id !== cur.createdBy) {
        throw new ForbiddenException('Chỉ tác giả, biên tập viên hoặc Admin mới được xóa bản nháp này.');
      }
      itemId = Number(cur.itemId);
      previousStatus = cur.status as 'draft' | 'rejected';

      const upd = await req().input('id', sql.BigInt, id).input('old', sql.NVarChar(24), previousStatus).query(`
        UPDATE ${d.tbl('knowledge_version')}
        SET editorial_status='archived'
        WHERE id=@id AND editorial_status=@old AND published_at IS NULL;
      `);
      if (upd.rowsAffected[0] !== 1) {
        throw new ConflictException('Trạng thái bản nháp đã thay đổi; vui lòng tải lại.');
      }
      await req()
        .input('id', sql.BigInt, id)
        .input('actor', sql.BigInt, actor.id)
        .input('old', sql.NVarChar(24), previousStatus)
        .input('note', sql.NVarChar(1000), note)
        .query(`
          INSERT INTO ${d.tbl('moderation_event')}(version_id, actor_id, action, from_status, to_status, reason_note, occurred_at)
          VALUES (@id, @actor, 'archive', @old, 'archived', @note, ${d.now});
        `);
    });

    const nowMs = Date.now();
    for (const [tok, entry] of this.undoDeleteDraftTokens.entries()) {
      if (entry.expiresAtMs < nowMs - 60_000) this.undoDeleteDraftTokens.delete(tok);
    }
    const undoToken =
      typeof globalThis.crypto?.randomUUID === 'function'
        ? globalThis.crypto.randomUUID().replace(/-/g, '')
        : `${nowMs.toString(36)}_${Math.random().toString(36).slice(2, 14)}`;
    const expiresAtMs = nowMs + UNDO_WITHDRAW_SECONDS * 1000;
    this.undoDeleteDraftTokens.set(undoToken, {
      versionId: id,
      itemId,
      actorId: actor.id,
      expiresAtMs,
      previousStatus,
    });
    return {
      ok: true,
      status: 'archived',
      versionId: id,
      itemId,
      previousStatus,
      undoToken,
      undoExpiresAt: new Date(expiresAtMs).toISOString(),
      undoTtlSeconds: UNDO_WITHDRAW_SECONDS,
    };
  }

  async undoDeleteDraft(raw: string, actor: Identity, body: Record<string, unknown>) {
    if (!hasRole(actor, WRITERS) && !hasRole(actor, ADMIN_ROLE)) {
      throw new ForbiddenException('Vai trò của bạn không được hoàn tác thao tác xóa bản nháp.');
    }
    const id = idOf(raw);
    const undoToken = typeof body.undoToken === 'string' ? body.undoToken.trim() : '';
    if (!undoToken) throw new BadRequestException('Thiếu mã hoàn tác (undoToken).');
    const tokenEntry = this.undoDeleteDraftTokens.get(undoToken);
    if (!tokenEntry || tokenEntry.versionId !== id) {
      throw new ConflictException('Mã hoàn tác không hợp lệ hoặc đã được sử dụng.');
    }
    if (Date.now() > tokenEntry.expiresAtMs) {
      this.undoDeleteDraftTokens.delete(undoToken);
      throw new ConflictException('Đã quá 30 giây kể từ khi xóa bản nháp; không còn cho phép hoàn tác nhanh.');
    }
    const d = this.db.dialect;
    await this.db.transaction(async (req) => {
      await req().input('item', sql.BigInt, tokenEntry.itemId).query(`
        SELECT id FROM ${d.tbl('knowledge_item')} ${d.updlock} WHERE id=@item ${d.forUpdate};
      `);
      const dupRes = await req()
        .input('item', sql.BigInt, tokenEntry.itemId)
        .input('id', sql.BigInt, id)
        .query(`
          SELECT ${d.top1Head} id, version_no AS "versionNo"
          FROM ${d.tbl('knowledge_version')}
          WHERE item_id=@item AND id<>@id AND editorial_status IN ('draft','rejected','review','approved')
          ${d.limit1Tail};
        `);
      if (dupRes.recordset.length) {
        const dup = dupRes.recordset[0] as { id?: number; versionNo?: number };
        throw new ConflictException(
          `Không thể hoàn tác vì tài liệu gốc đã có bản nháp chỉnh sửa mới (#${dup.id} · v${dup.versionNo}).`,
        );
      }
      const curRes = await req().input('id', sql.BigInt, id).query(`
        SELECT editorial_status AS status, published_at AS "publishedAt"
        FROM ${d.tbl('knowledge_version')} ${d.updlock}
        WHERE id=@id ${d.forUpdate};
      `);
      const cur = curRes.recordset[0] as { status?: string; publishedAt?: unknown } | undefined;
      if (!cur || cur.status !== 'archived' || cur.publishedAt) {
        throw new ConflictException('Trạng thái bản nháp đã thay đổi; không thể hoàn tác.');
      }
      await req().input('id', sql.BigInt, id).input('to', sql.NVarChar(24), tokenEntry.previousStatus).query(`
        UPDATE ${d.tbl('knowledge_version')}
        SET editorial_status=@to
        WHERE id=@id AND editorial_status='archived' AND published_at IS NULL;
      `);
      await req()
        .input('id', sql.BigInt, id)
        .input('actor', sql.BigInt, actor.id)
        .input('to', sql.NVarChar(24), tokenEntry.previousStatus)
        .query(`
          INSERT INTO ${d.tbl('moderation_event')}(version_id, actor_id, action, from_status, to_status, reason_note, occurred_at)
          VALUES (@id, @actor, 'revise', 'archived', @to, 'Hoàn tác xóa bản nháp trong vòng 30 giây', ${d.now});
        `);
    });
    this.undoDeleteDraftTokens.delete(undoToken);
    return { ok: true, status: tokenEntry.previousStatus, versionId: id };
  }

  async reject(raw: string, actor: Identity, body: Record<string, unknown>) {
    needRole(actor, REVIEWERS);
    const id = idOf(raw);
    const reason = text(body.reason, 1000, 'Lý do trả lại', 20);
    const m = await this.meta(id);
    if (m.status !== 'review' || m.submittedBy === null) throw new ConflictException('Phải có lịch sử gửi duyệt hợp lệ');
    if (m.reviewTrack === 'nhanh') {
      throw new ConflictException('Tài liệu rủi ro thấp đi thẳng tới Người phê duyệt; Kiểm duyệt viên chỉ xử lý tài liệu cần xác minh');
    }
    samePeople(actor, m.createdBy, m.submittedBy, m.contentCheckedBy ?? null);
    const d = this.db.dialect;
    let prevSha256: string | null = null;
    let prevLastEditedAt: string | null = null;
    await this.db.transaction(async (req) => {
      const cur = await req().input('id', sql.BigInt, id).query(`
        SELECT created_by, editorial_status, ${d.hex64('content_sha256')} AS "contentSha256",
               last_edited_at AS "lastEditedAt"
        FROM ${d.tbl('knowledge_version')} ${d.updlock} WHERE id=@id ${d.forUpdate};
      `);
      const row = cur.recordset[0] as {
        created_by?: number;
        editorial_status?: string;
        contentSha256?: string | null;
        lastEditedAt?: Date | string | null;
      } | undefined;
      const subRes = await req().input('id', sql.BigInt, id).query(`
        SELECT ${d.top1Head} actor_id FROM ${d.tbl('moderation_event')} WHERE version_id=@id AND action='submit' ORDER BY occurred_at DESC, id DESC ${d.limit1Tail};
      `);
      const submitter = subRes.recordset[0]?.actor_id as number | undefined;
      if (!row || row.editorial_status !== 'review') throw new ConflictException('Phải ở trạng thái review');
      if (!isSuperAdmin(actor) && (sameId(row.created_by, actor.id) || sameId(submitter, actor.id))) {
        throw new ForbiddenException(
          `Không được tự kiểm duyệt (tài khoản ID ${actor.id} trùng với ${sameId(row.created_by, actor.id) ? `người tạo ID ${row.created_by}` : `người gửi duyệt ID ${submitter}`}).`,
        );
      }
      prevSha256 = row.contentSha256 ? String(row.contentSha256).toLowerCase() : null;
      prevLastEditedAt = row.lastEditedAt ? new Date(String(row.lastEditedAt)).toISOString() : null;
      const upd = await req().input('id', sql.BigInt, id).query(`
        UPDATE ${d.tbl('knowledge_version')} SET editorial_status='rejected' WHERE id=@id AND editorial_status='review';
      `);
      if (upd.rowsAffected[0] !== 1) throw new ConflictException('Xung đột trạng thái');
      await req().input('id', sql.BigInt, id).input('actor', sql.BigInt, actor.id).input('note', sql.NVarChar(1000), reason).query(`
        INSERT INTO ${d.tbl('moderation_event')}(version_id, actor_id, action, from_status, to_status, reason_note, occurred_at)
        VALUES (@id, @actor, 'reject', 'review', 'rejected', @note, ${d.now});
      `);
    });
    const nowMs = Date.now();
    for (const [tok, entry] of this.undoReturnTokens.entries()) {
      if (entry.expiresAtMs < nowMs - 60_000) this.undoReturnTokens.delete(tok);
    }
    const undoToken = `${id}-${nowMs}-${Math.random().toString(36).slice(2, 12)}`;
    const expiresAtMs = nowMs + UNDO_WITHDRAW_SECONDS * 1000;
    this.undoReturnTokens.set(undoToken, {
      versionId: id,
      actorId: Number(actor.id),
      role: 'reviewer',
      expiresAtMs,
      rejectedAtMs: nowMs,
      previousStatus: 'review',
      previousApprovedBy: null,
      previousApprovedAt: null,
      previousSha256: prevSha256,
      previousLastEditedAt: prevLastEditedAt,
    });
    return {
      ok: true,
      status: 'rejected',
      previousStatus: 'review',
      versionId: id,
      undoToken,
      undoExpiresAt: new Date(expiresAtMs).toISOString(),
      undoSeconds: UNDO_WITHDRAW_SECONDS,
    };
  }

  async approve(raw: string, actor: Identity, body: Record<string,unknown>) {
    needRole(actor, REVIEWERS);
    const id = idOf(raw);
    const note = text(body.reason, 1000, 'Biên bản đối chiếu', 30);
    if (body.verifiedLegal !== true || body.verifiedEvidence !== true) {
      throw new BadRequestException('Phải xác nhận đã đối chiếu căn cứ pháp lý và chứng cứ gốc');
    }
    const m = await this.meta(id);
    if (m.status !== 'review' || m.submittedBy === null) throw new ConflictException('Phải có lịch sử gửi duyệt hợp lệ');
    // Bước 3: Kiểm duyệt viên chỉ xác minh tài liệu rủi ro cao; rủi ro thấp đi thẳng tới Người phê duyệt.
    if (m.reviewTrack === 'nhanh') {
      throw new ConflictException('Tài liệu rủi ro thấp đi thẳng tới Người phê duyệt; Kiểm duyệt viên chỉ xác minh tài liệu cần xác minh');
    }
    samePeople(actor, m.createdBy, m.submittedBy, m.contentCheckedBy ?? null);
    // Core SQL stored procedure performs snapshot/trust checks, scope, author separation
    // and the immutable moderation event; never replace it with a direct UPDATE.
    const d = this.db.dialect;
    await this.db.transaction(async (req) => {
      const subRes = await req().input('id', sql.BigInt, id).query(`
        SELECT ${d.top1Head} actor_id FROM ${d.tbl('moderation_event')} WHERE version_id=@id AND action='submit' ORDER BY occurred_at DESC, id DESC ${d.limit1Tail};
      `);
      const submitter = subRes.recordset[0]?.actor_id as number | undefined;
      if (!submitter) throw new ConflictException('Không có lịch sử gửi duyệt');
      if (!isSuperAdmin(actor) && sameId(submitter, actor.id)) throw new ForbiddenException('Người gửi duyệt không được tự phê duyệt');
      await req()
        .input('id', sql.BigInt, id)
        .input('actor', sql.BigInt, actor.id)
        .input('note', sql.NVarChar(1000), note)
        .query(
          d.isPg
            ? `SELECT usp_approve_knowledge_version(@id, @actor, @note);`
            : `EXEC dbo.usp_approve_knowledge_version @version_id=@id, @reviewer_user_id=@actor, @reason_note=@note;`
        );
    });
    const nowMs = Date.now();
    for (const [tok, entry] of this.undoApproveTokens.entries()) {
      if (entry.expiresAtMs < nowMs - 60_000) this.undoApproveTokens.delete(tok);
    }
    const undoToken = `${id}-${nowMs}-${Math.random().toString(36).slice(2, 12)}`;
    const expiresAtMs = nowMs + UNDO_WITHDRAW_SECONDS * 1000;
    this.undoApproveTokens.set(undoToken, {
      versionId: id,
      actorId: Number(actor.id),
      expiresAtMs,
      approvedAtMs: nowMs,
    });
    return {
      ok: true,
      status: 'approved',
      reviewResult: 'Đạt',
      versionId: id,
      undoToken,
      undoExpiresAt: new Date(expiresAtMs).toISOString(),
      undoSeconds: UNDO_WITHDRAW_SECONDS,
    };
  }

  // Hoàn tác thao tác Thông qua kiểm duyệt trong vòng 30 giây (approved -> review).
  async undoApprove(raw: string, actor: Identity, body: Record<string, unknown>) {
    needRole(actor, REVIEWERS);
    const id = idOf(raw);
    const undoToken = typeof body.undoToken === 'string' ? body.undoToken.trim() : '';
    if (!undoToken) throw new BadRequestException('Thiếu mã hoàn tác (undoToken)');
    const tokenEntry = this.undoApproveTokens.get(undoToken);
    if (!tokenEntry || tokenEntry.versionId !== id) {
      throw new ConflictException('Mã hoàn tác không hợp lệ hoặc đã được sử dụng.');
    }
    if (!isSuperAdmin(actor) && !sameId(actor.id, tokenEntry.actorId)) {
      throw new ForbiddenException('Chỉ Người kiểm duyệt vừa thông qua tài liệu này mới có thể hoàn tác.');
    }
    if (Date.now() > tokenEntry.expiresAtMs) {
      this.undoApproveTokens.delete(undoToken);
      throw new ConflictException('Đã quá 30 giây kể từ khi thông qua kiểm duyệt; không còn cho phép hoàn tác nhanh.');
    }
    const d = this.db.dialect;
    await this.db.transaction(async (req) => {
      const curRes = await req().input('id', sql.BigInt, id).query(`
        SELECT editorial_status AS status, approved_by AS "approvedBy"
        FROM ${d.tbl('knowledge_version')} ${d.updlock}
        WHERE id=@id ${d.forUpdate};
      `);
      const cur = curRes.recordset[0] as { status?: string; approvedBy?: number | string | null } | undefined;
      if (!cur) throw new NotFoundException('Không tìm thấy phiên bản nội dung');
      if (cur.status !== 'approved') {
        throw new ConflictException('Không thể hoàn tác vì tài liệu không còn ở trạng thái Chờ phê duyệt (có thể Người phê duyệt đã xử lý).');
      }
      if (!sameId(cur.approvedBy, actor.id)) {
        throw new ConflictException('Không thể hoàn tác vì thông tin người kiểm duyệt đã thay đổi.');
      }
      const laterRes = await req()
        .input('id', sql.BigInt, id)
        .input('since', sql.NVarChar(40), new Date(tokenEntry.approvedAtMs - 1000).toISOString())
        .query(
          d.isPg
            ? `SELECT id FROM moderation_event WHERE version_id=@id AND action IN ('publish','reject','withdraw','revise') AND occurred_at >= @since::timestamptz LIMIT 1;`
            : `SELECT TOP 1 id FROM dbo.moderation_event WHERE version_id=@id AND action IN (N'publish',N'reject',N'withdraw',N'revise') AND occurred_at >= CONVERT(DATETIME2, @since, 127);`,
        );
      if (laterRes.recordset.length > 0) {
        throw new ConflictException('Không thể hoàn tác vì tài liệu đã phát sinh thao tác xử lý mới.');
      }
      const upd = await req().input('id', sql.BigInt, id).query(`
        UPDATE ${d.tbl('knowledge_version')}
        SET editorial_status='review', approved_by=NULL, approved_at=NULL
        WHERE id=@id AND editorial_status='approved';
      `);
      if (upd.rowsAffected[0] !== 1) throw new ConflictException('Xung đột trạng thái; vui lòng tải lại.');
      await req()
        .input('id', sql.BigInt, id)
        .input('actor', sql.BigInt, actor.id)
        .query(`
          INSERT INTO ${d.tbl('moderation_event')}(version_id, actor_id, action, from_status, to_status, reason_note, occurred_at)
          VALUES (@id, @actor, 'revise', 'approved', 'review', 'Hoàn tác thông qua kiểm duyệt trong vòng 30 giây', ${d.now});
        `);
    });
    this.undoApproveTokens.delete(undoToken);
    return { ok: true, status: 'review', versionId: id };
  }

  // Đọc tiến độ đánh giá bộ tiêu chí kiểm duyệt đã lưu của phiên bản.
  async getReviewProgress(raw: string, actor: Identity) {
    if (!hasRole(actor, REVIEWERS) && !hasRole(actor, PUBLISHERS) && !hasRole(actor, ADMIN_ROLE)) {
      throw new ForbiddenException('Vai trò của bạn không có quyền xem tiến độ kiểm duyệt.');
    }
    const id = idOf(raw);
    const d = this.db.dialect;
    try {
      const res = await this.db.request().input('vid', sql.BigInt, id).query(`
        SELECT ${d.top1Head} r.criteria_json AS "criteriaJson", r.overall_note AS "overallNote",
               r.updated_at AS "updatedAt", r.reviewer_id AS "reviewerId", au.display_name AS "reviewerName"
        FROM ${d.tbl('review_checklist_progress')} r
        LEFT JOIN ${d.tbl('app_user')} au ON au.id = r.reviewer_id
        WHERE r.version_id = @vid
        ORDER BY r.updated_at DESC, r.id DESC ${d.limit1Tail};
      `);
      const row = res.recordset[0] as { criteriaJson?: unknown; overallNote?: string; updatedAt?: unknown; reviewerId?: number; reviewerName?: string } | undefined;
      if (!row) return { criteria: {}, overallNote: '', updatedAt: null, reviewerName: null };
      let criteria: Record<string, unknown> = {};
      if (row.criteriaJson && typeof row.criteriaJson === 'object') criteria = row.criteriaJson as Record<string, unknown>;
      else if (typeof row.criteriaJson === 'string') {
        try { criteria = JSON.parse(row.criteriaJson); } catch { criteria = {}; }
      }
      return {
        criteria,
        overallNote: row.overallNote ?? '',
        updatedAt: row.updatedAt ?? null,
        reviewerId: row.reviewerId ?? null,
        reviewerName: row.reviewerName ?? null,
      };
    } catch {
      return { criteria: {}, overallNote: '', updatedAt: null, reviewerName: null };
    }
  }

  // Lưu tiến độ kiểm duyệt (từng tiêu chí Đạt / Không đạt / Không áp dụng + nhận xét).
  // Không chuyển trạng thái sang Chờ phê duyệt.
  async saveReviewProgress(raw: string, actor: Identity, body: Record<string, unknown>) {
    needRole(actor, REVIEWERS);
    const id = idOf(raw);
    const m = await this.meta(id);
    if (m.status !== 'review') {
      throw new ConflictException('Chỉ được lưu tiến độ kiểm duyệt khi tài liệu đang ở trạng thái Chờ kiểm duyệt.');
    }
    samePeople(actor, m.createdBy, m.submittedBy, m.contentCheckedBy ?? null);
    const criteriaObj = body.criteria && typeof body.criteria === 'object' ? body.criteria : {};
    const criteriaJson = JSON.stringify(criteriaObj);
    const overallNote = typeof body.overallNote === 'string' ? body.overallNote.trim().slice(0, 2000) : '';
    const d = this.db.dialect;
    await this.db.transaction(async (req) => {
      await req()
        .input('vid', sql.BigInt, id)
        .input('rid', sql.BigInt, actor.id)
        .input('json', sql.NVarChar(sql.MAX), criteriaJson)
        .input('note', sql.NVarChar(2000), overallNote || null)
        .query(
          d.isPg
            ? `INSERT INTO review_checklist_progress(version_id, reviewer_id, criteria_json, overall_note, updated_at)
               VALUES (@vid, @rid, @json::jsonb, @note, NOW())
               ON CONFLICT (version_id, reviewer_id)
               DO UPDATE SET criteria_json=EXCLUDED.criteria_json, overall_note=EXCLUDED.overall_note, updated_at=NOW();`
            : `IF EXISTS (SELECT 1 FROM dbo.review_checklist_progress WHERE version_id=@vid AND reviewer_id=@rid)
                 UPDATE dbo.review_checklist_progress SET criteria_json=@json, overall_note=@note, updated_at=SYSUTCDATETIME() WHERE version_id=@vid AND reviewer_id=@rid;
               ELSE
                 INSERT INTO dbo.review_checklist_progress(version_id, reviewer_id, criteria_json, overall_note, updated_at) VALUES (@vid, @rid, @json, @note, SYSUTCDATETIME());`,
        );
    });
    return { ok: true, versionId: id, savedAt: new Date().toISOString() };
  }

  async publish(raw: string, actor: Identity, body: Record<string,unknown>) {
    needRole(actor, PUBLISHERS);
    const id = idOf(raw);
    const reason = text(body.reason, 1000, 'Xác nhận phát hành', 30);
    if (body.verifiedLegal !== true || body.verifiedEvidence !== true || body.publishConfirm !== 'CONG_BO') {
      throw new BadRequestException('Cần kiểm chứng nguồn, căn cứ và gõ chính xác CONG_BO');
    }
    const m = await this.meta(id);
    // Bước 4, luồng nhanh: tài liệu rủi ro thấp chưa qua Kiểm duyệt viên; Người phê duyệt đối chiếu nguồn,
    // phê duyệt và công bố trong cùng một bước.
    if (m.status === 'review' && m.reviewTrack === 'nhanh') return this.publishFastTrack(id, actor, reason, m);
    if (m.status !== 'approved' || m.submittedBy === null) throw new ConflictException('Chỉ phiên bản có lịch sử gửi duyệt và đã approved mới được công bố');
    const isAdminActor = isSuperAdmin(actor);
    const isFastTrack = m.reviewTrack === 'nhanh';
    if (
      !isAdminActor &&
      (sameId(m.createdBy, actor.id) ||
        sameId(m.submittedBy, actor.id) ||
        sameId(m.contentCheckedBy, actor.id) ||
        (!isFastTrack && sameId(m.approvedBy, actor.id)))
    ) {
      throw new ForbiddenException(
        isFastTrack
          ? 'Người công bố phải khác người tạo, đối chiếu và gửi duyệt'
          : 'Người công bố phải khác người tạo, gửi duyệt và phê duyệt',
      );
    }
    // The *existing* SQL stored proc revalidates eligible evidence, scope,
    // effective date, overlap, publisher permissions and publication chronology.
    const d = this.db.dialect;
    await this.db.transaction(async (req) => {
      const cur = await req().input('id', sql.BigInt, id).query(`
        SELECT created_by, approved_by, editorial_status, review_track FROM ${d.tbl('knowledge_version')} ${d.updlock} WHERE id=@id ${d.forUpdate};
      `);
      const row = cur.recordset[0] as { created_by?: number; approved_by?: number; editorial_status?: string; review_track?: string } | undefined;
      const subRes = await req().input('id', sql.BigInt, id).query(`
        SELECT ${d.top1Head} actor_id FROM ${d.tbl('moderation_event')} WHERE version_id=@id AND action='submit' ORDER BY occurred_at DESC, id DESC ${d.limit1Tail};
      `);
      const submitter = subRes.recordset[0]?.actor_id as number | undefined;
      if (!row || row.editorial_status !== 'approved') throw new ConflictException('Phiên bản chưa approved');
      if (!submitter) throw new ConflictException('Không có lịch sử gửi duyệt');
      const rowFast = row.review_track === 'nhanh';
      if (
        !isAdminActor &&
        (sameId(row.created_by, actor.id) ||
          sameId(submitter, actor.id) ||
          (!rowFast && sameId(row.approved_by, actor.id)))
      ) {
        throw new ForbiddenException('Người công bố phải độc lập với người tạo/gửi/phê duyệt');
      }
      await this.supersedePreviousPublished(req, id, actor);
      await req().input('id', sql.BigInt, id).input('actor', sql.BigInt, actor.id).query(
        d.isPg
          ? `SELECT usp_publish_knowledge_version(@id, @actor);`
          : `EXEC dbo.usp_publish_knowledge_version @version_id=@id, @publisher_user_id=@actor;`
      );
      await req().input('id', sql.BigInt, id).input('actor', sql.BigInt, actor.id).input('note', sql.NVarChar(1000), reason).query(`
        INSERT INTO ${d.tbl('moderation_event')}(version_id, actor_id, action, from_status, to_status, reason_note, occurred_at)
        VALUES (@id, @actor, 'publish_note', 'published', 'published', @note, ${d.now});
      `);
      await this.afterPublish(req, id, actor);
    }).catch(publishError);
    return { ok: true, status: 'published', versionId: id, aiIndexUpdated: true };
  }

  private async unverifiedSources(req: () => DbRequest, id: number): Promise<number> {
    const d = this.db.dialect;
    const r = await req().input('id', sql.BigInt, id).query(`
      SELECT COUNT(*) AS n FROM ${d.tbl('knowledge_version_source')} ks
      WHERE ks.version_id=@id AND NOT EXISTS (
        SELECT 1 FROM ${d.tbl('source_verification')} sv
        WHERE sv.source_snapshot_id=ks.snapshot_id AND sv.decision='accepted'
          AND (sv.valid_until IS NULL OR sv.valid_until > ${d.now})
          AND NOT EXISTS (SELECT 1 FROM ${d.tbl('source_verification')} sv2
                          WHERE sv2.source_snapshot_id=sv.source_snapshot_id
                            AND (sv2.verified_at > sv.verified_at OR (sv2.verified_at = sv.verified_at AND sv2.id > sv.id))));
    `);
    return Number(r.recordset[0]?.n ?? 0);
  }

  private async publishFastTrack(
    id: number, actor: Identity, reason: string,
    m: { createdBy: number | null; contentCheckedBy?: number | null; submittedBy: number | null },
  ) {
    if (m.submittedBy === null) throw new ConflictException('Phải có lịch sử gửi duyệt hợp lệ');
    if (!isSuperAdmin(actor) && (sameId(actor.id, m.createdBy) || sameId(actor.id, m.submittedBy) || sameId(actor.id, m.contentCheckedBy))) {
      throw new ForbiddenException('Người phê duyệt phải khác người nhập, đối chiếu và gửi duyệt');
    }
    const d = this.db.dialect;
    await this.db.transaction(async (req) => {
      const cur = await req().input('id', sql.BigInt, id).query(`
        SELECT editorial_status, review_track FROM ${d.tbl('knowledge_version')} ${d.updlock} WHERE id=@id ${d.forUpdate};
      `);
      const row = cur.recordset[0] as { editorial_status?: string; review_track?: string } | undefined;
      if (!row || row.editorial_status !== 'review' || row.review_track !== 'nhanh') {
        throw new ConflictException('Trạng thái đã thay đổi; tải lại trang');
      }
      if (await this.unverifiedSources(req, id)) {
        throw new BadRequestException('Luồng nhanh: mở và đối chiếu từng nguồn với bản gốc (nút "Đối chiếu nguồn này") trước khi công bố');
      }
      await req().input('id', sql.BigInt, id).input('actor', sql.BigInt, actor.id).input('note', sql.NVarChar(1000), reason)
        .query(d.isPg
          ? `SELECT usp_approve_knowledge_version(@id, @actor, @note);`
          : `EXEC dbo.usp_approve_knowledge_version @version_id=@id, @reviewer_user_id=@actor, @reason_note=@note;`);
      await this.supersedePreviousPublished(req, id, actor);
      await req().input('id', sql.BigInt, id).input('actor', sql.BigInt, actor.id).query(d.isPg
        ? `SELECT usp_publish_knowledge_version(@id, @actor);`
        : `EXEC dbo.usp_publish_knowledge_version @version_id=@id, @publisher_user_id=@actor;`);
      await req().input('id', sql.BigInt, id).input('actor', sql.BigInt, actor.id).input('note', sql.NVarChar(1000), reason).query(`
        INSERT INTO ${d.tbl('moderation_event')}(version_id, actor_id, action, from_status, to_status, reason_note, occurred_at)
        VALUES (@id, @actor, 'publish_note', 'published', 'published', @note, ${d.now});
      `);
      await this.afterPublish(req, id, actor);
    }).catch(publishError);
    return { ok: true, status: 'published', versionId: id, aiIndexUpdated: true, fastTrack: true };
  }

  // Bước 4: Người phê duyệt trả lại chỉnh sửa (tài liệu luồng nhanh đang chờ, hoặc bản Kiểm duyệt viên đã xác minh).
  async returnByApprover(raw: string, actor: Identity, body: Record<string, unknown>) {
    needRole(actor, PUBLISHERS);
    const id = idOf(raw);
    const reason = text(body.reason, 1000, 'Lý do trả lại', 20);
    const m = await this.meta(id);
    const fromStatus = m.status;
    if (!(fromStatus === 'approved' || (fromStatus === 'review' && m.reviewTrack === 'nhanh'))) {
      throw new ConflictException('Chỉ trả lại tài liệu đang chờ Người phê duyệt');
    }
    if (!isSuperAdmin(actor) && (sameId(actor.id, m.createdBy) || sameId(actor.id, m.submittedBy) || sameId(actor.id, m.contentCheckedBy))) {
      throw new ForbiddenException('Người phê duyệt phải khác người nhập, đối chiếu và gửi duyệt');
    }
    const d = this.db.dialect;
    let prevApprovedBy: number | null = null;
    let prevApprovedAt: string | null = null;
    let prevSha256: string | null = null;
    let prevLastEditedAt: string | null = null;
    await this.db.transaction(async (req) => {
      const curRes = await req().input('id', sql.BigInt, id).query(`
        SELECT editorial_status AS status, approved_by AS "approvedBy", approved_at AS "approvedAt",
               ${d.hex64('content_sha256')} AS "contentSha256", last_edited_at AS "lastEditedAt"
        FROM ${d.tbl('knowledge_version')} ${d.updlock} WHERE id=@id ${d.forUpdate};
      `);
      const cur = curRes.recordset[0] as {
        status?: string;
        approvedBy?: number | string | null;
        approvedAt?: Date | string | null;
        contentSha256?: string | null;
        lastEditedAt?: Date | string | null;
      } | undefined;
      if (!cur || cur.status !== fromStatus) {
        throw new ConflictException('Trạng thái đã thay đổi; tải lại trang');
      }
      prevApprovedBy = cur.approvedBy !== null && cur.approvedBy !== undefined ? Number(cur.approvedBy) : null;
      prevApprovedAt = cur.approvedAt ? new Date(String(cur.approvedAt)).toISOString() : null;
      prevSha256 = cur.contentSha256 ? String(cur.contentSha256).toLowerCase() : null;
      prevLastEditedAt = cur.lastEditedAt ? new Date(String(cur.lastEditedAt)).toISOString() : null;
      const upd = await req().input('id', sql.BigInt, id).input('from', sql.NVarChar(24), fromStatus).query(`
        UPDATE ${d.tbl('knowledge_version')}
        SET editorial_status='rejected', approved_by=NULL, approved_at=NULL
        WHERE id=@id AND editorial_status=@from;
      `);
      if (upd.rowsAffected[0] !== 1) throw new ConflictException('Trạng thái đã thay đổi; tải lại trang');
      await req().input('id', sql.BigInt, id).input('actor', sql.BigInt, actor.id)
        .input('from', sql.NVarChar(24), fromStatus).input('note', sql.NVarChar(1000), `Người phê duyệt trả lại: ${reason}`)
        .query(`
          INSERT INTO ${d.tbl('moderation_event')}(version_id, actor_id, action, from_status, to_status, reason_note, occurred_at)
          VALUES (@id, @actor, 'reject', @from, 'rejected', @note, ${d.now});
        `);
    });
    const nowMs = Date.now();
    for (const [tok, entry] of this.undoReturnTokens.entries()) {
      if (entry.expiresAtMs < nowMs - 60_000) this.undoReturnTokens.delete(tok);
    }
    const undoToken = `${id}-${nowMs}-${Math.random().toString(36).slice(2, 12)}`;
    const expiresAtMs = nowMs + UNDO_WITHDRAW_SECONDS * 1000;
    this.undoReturnTokens.set(undoToken, {
      versionId: id,
      actorId: Number(actor.id),
      role: 'publisher',
      expiresAtMs,
      rejectedAtMs: nowMs,
      previousStatus: fromStatus as 'review' | 'approved',
      previousApprovedBy: prevApprovedBy,
      previousApprovedAt: prevApprovedAt,
      previousSha256: prevSha256,
      previousLastEditedAt: prevLastEditedAt,
    });
    return {
      ok: true,
      status: 'rejected',
      previousStatus: fromStatus,
      versionId: id,
      undoToken,
      undoExpiresAt: new Date(expiresAtMs).toISOString(),
      undoSeconds: UNDO_WITHDRAW_SECONDS,
    };
  }

  // Hoàn tác thao tác Trả lại chỉnh sửa trong vòng 30 giây (dùng chung cho Người kiểm duyệt & Người phê duyệt).
  async undoReturn(raw: string, actor: Identity, body: Record<string, unknown>) {
    const id = idOf(raw);
    const undoToken = typeof body.undoToken === 'string' ? body.undoToken.trim() : '';
    if (!undoToken) throw new BadRequestException('Thiếu mã hoàn tác (undoToken)');
    const tokenEntry = this.undoReturnTokens.get(undoToken);
    if (!tokenEntry || tokenEntry.versionId !== id) {
      throw new ConflictException('Mã hoàn tác không hợp lệ hoặc đã được sử dụng.');
    }
    if (tokenEntry.role === 'reviewer') needRole(actor, REVIEWERS);
    else needRole(actor, PUBLISHERS);
    if (!isSuperAdmin(actor) && !sameId(actor.id, tokenEntry.actorId)) {
      throw new ForbiddenException('Chỉ người vừa thực hiện thao tác trả lại chỉnh sửa mới có thể hoàn tác.');
    }
    if (Date.now() > tokenEntry.expiresAtMs) {
      this.undoReturnTokens.delete(undoToken);
      throw new ConflictException('Đã quá 30 giây kể từ khi trả lại tài liệu; không còn cho phép hoàn tác nhanh.');
    }
    const d = this.db.dialect;
    await this.db.transaction(async (req) => {
      const curRes = await req().input('id', sql.BigInt, id).query(`
        SELECT editorial_status AS status, ${d.hex64('content_sha256')} AS "contentSha256",
               last_edited_at AS "lastEditedAt"
        FROM ${d.tbl('knowledge_version')} ${d.updlock}
        WHERE id=@id ${d.forUpdate};
      `);
      const cur = curRes.recordset[0] as {
        status?: string;
        contentSha256?: string | null;
        lastEditedAt?: Date | string | null;
      } | undefined;
      if (!cur) throw new NotFoundException('Không tìm thấy phiên bản nội dung');
      if (cur.status !== 'rejected') {
        throw new ConflictException('Không thể hoàn tác vì trạng thái tài liệu đã thay đổi.');
      }
      const curSha = cur.contentSha256 ? String(cur.contentSha256).toLowerCase() : null;
      if (tokenEntry.previousSha256 && curSha && curSha !== tokenEntry.previousSha256.toLowerCase()) {
        throw new ConflictException('Không thể hoàn tác vì Biên tập viên đã chỉnh sửa và lưu nội dung mới.');
      }
      const curLastEditedAt = cur.lastEditedAt ? new Date(String(cur.lastEditedAt)).toISOString() : null;
      if (tokenEntry.previousLastEditedAt && curLastEditedAt && curLastEditedAt !== tokenEntry.previousLastEditedAt) {
        throw new ConflictException('Không thể hoàn tác vì Biên tập viên đã bắt đầu chỉnh sửa tài liệu.');
      }
      const laterRes = await req()
        .input('id', sql.BigInt, id)
        .input('since', sql.NVarChar(40), new Date(tokenEntry.rejectedAtMs - 1000).toISOString())
        .query(
          d.isPg
            ? `SELECT id FROM moderation_event WHERE version_id=@id AND action IN ('submit','revise','content_check') AND occurred_at >= @since::timestamptz LIMIT 1;`
            : `SELECT TOP 1 id FROM dbo.moderation_event WHERE version_id=@id AND action IN (N'submit',N'revise',N'content_check') AND occurred_at >= CONVERT(DATETIME2, @since, 127);`,
        );
      if (laterRes.recordset.length > 0) {
        throw new ConflictException('Không thể hoàn tác vì tài liệu đã phát sinh thao tác xử lý mới.');
      }
      if (tokenEntry.previousStatus === 'approved') {
        if (!tokenEntry.previousApprovedBy || !tokenEntry.previousApprovedAt) {
          throw new ConflictException('Không đủ thông tin phê duyệt trước đó để hoàn tác.');
        }
        await req()
          .input('id', sql.BigInt, id)
          .input('appBy', sql.BigInt, tokenEntry.previousApprovedBy)
          .input('appAt', sql.NVarChar(40), tokenEntry.previousApprovedAt)
          .query(
            d.isPg
              ? `UPDATE knowledge_version SET editorial_status='approved', approved_by=@appBy, approved_at=@appAt::timestamptz WHERE id=@id AND editorial_status='rejected';`
              : `UPDATE dbo.knowledge_version SET editorial_status=N'approved', approved_by=@appBy, approved_at=CONVERT(DATETIME2, @appAt, 127) WHERE id=@id AND editorial_status=N'rejected';`,
          );
      } else {
        await req().input('id', sql.BigInt, id).query(`
          UPDATE ${d.tbl('knowledge_version')} SET editorial_status='review' WHERE id=@id AND editorial_status='rejected';
        `);
      }
      await req()
        .input('id', sql.BigInt, id)
        .input('actor', sql.BigInt, actor.id)
        .input('to', sql.NVarChar(24), tokenEntry.previousStatus)
        .query(`
          INSERT INTO ${d.tbl('moderation_event')}(version_id, actor_id, action, from_status, to_status, reason_note, occurred_at)
          VALUES (@id, @actor, 'revise', 'rejected', @to, 'Hoàn tác thao tác trả lại chỉnh sửa trong vòng 30 giây', ${d.now});
        `);
    });
    this.undoReturnTokens.delete(undoToken);
    return { ok: true, status: tokenEntry.previousStatus, versionId: id };
  }

  // Bước 4: Người phê duyệt thấy tài liệu bị xếp nhầm rủi ro thấp, chuyển cho Kiểm duyệt viên xác minh.
  async transferToReview(raw: string, actor: Identity, body: Record<string, unknown>) {
    needRole(actor, PUBLISHERS);
    const id = idOf(raw);
    const reason = text(body.reason, 1000, 'Lý do chuyển sang xác minh', 15);
    const m = await this.meta(id);
    if (m.status !== 'review' || m.reviewTrack !== 'nhanh') {
      throw new ConflictException('Chỉ chuyển tài liệu luồng nhanh đang chờ Người phê duyệt');
    }
    if (!isSuperAdmin(actor) && (sameId(actor.id, m.createdBy) || sameId(actor.id, m.submittedBy) || sameId(actor.id, m.contentCheckedBy))) {
      throw new ForbiddenException('Người phê duyệt phải khác người nhập, đối chiếu và gửi duyệt');
    }
    const d = this.db.dialect;
    let prevRisk = 'thap';
    await this.db.transaction(async (req) => {
      const curRes = await req().input('id', sql.BigInt, id).query(`
        SELECT risk_level AS "riskLevel" FROM ${d.tbl('knowledge_version')} ${d.updlock} WHERE id=@id ${d.forUpdate};
      `);
      prevRisk = String(curRes.recordset[0]?.riskLevel ?? 'thap');
      const upd = await req().input('id', sql.BigInt, id).input('actor', sql.BigInt, actor.id).query(`
        UPDATE ${d.tbl('knowledge_version')}
        SET risk_level='cao', review_track='xac_minh', classified_by=@actor, classified_at=${d.now}
        WHERE id=@id AND editorial_status='review' AND review_track='nhanh';
      `);
      if (upd.rowsAffected[0] !== 1) throw new ConflictException('Trạng thái đã thay đổi; tải lại trang');
      await req().input('id', sql.BigInt, id).input('actor', sql.BigInt, actor.id)
        .input('note', sql.NVarChar(1000), `cao/xac_minh: Người phê duyệt chuyển sang xác minh: ${reason}`)
        .query(`
          INSERT INTO ${d.tbl('moderation_event')}(version_id, actor_id, action, from_status, to_status, reason_note, occurred_at)
          VALUES (@id, @actor, 'classify', 'review', 'review', @note, ${d.now});
        `);
    });
    const nowMs = Date.now();
    for (const [tok, entry] of this.undoTransferTokens.entries()) {
      if (entry.expiresAtMs < nowMs - 60_000) this.undoTransferTokens.delete(tok);
    }
    const undoToken = `${id}-${nowMs}-${Math.random().toString(36).slice(2, 12)}`;
    const expiresAtMs = nowMs + UNDO_WITHDRAW_SECONDS * 1000;
    this.undoTransferTokens.set(undoToken, {
      versionId: id,
      actorId: Number(actor.id),
      expiresAtMs,
      actionAtMs: nowMs,
      previousStatus: 'review',
      previousTrack: 'nhanh',
      previousRisk: prevRisk,
      previousApprovedBy: null,
      previousApprovedAt: null,
      previousPublisherApprovedBy: null,
      previousPublisherApprovedAt: null,
    });
    return {
      ok: true,
      status: 'review',
      reviewTrack: 'xac_minh',
      versionId: id,
      undoToken,
      undoExpiresAt: new Date(expiresAtMs).toISOString(),
      undoSeconds: UNDO_WITHDRAW_SECONDS,
    };
  }

  // Bước 4: Người phê duyệt yêu cầu xác minh bổ sung (đưa tài liệu đã qua kiểm duyệt về hàng chờ Người kiểm duyệt).
  async requestMoreReview(raw: string, actor: Identity, body: Record<string, unknown>) {
    needRole(actor, PUBLISHERS);
    const id = idOf(raw);
    const reason = text(body.reason, 1000, 'Vấn đề cần xác minh bổ sung', 15);
    const m = await this.meta(id);
    if (m.status !== 'approved') {
      throw new ConflictException('Chỉ yêu cầu xác minh bổ sung đối với tài liệu đang ở trạng thái Chờ phê duyệt hoặc Đã phê duyệt.');
    }
    if (!isSuperAdmin(actor) && (sameId(actor.id, m.createdBy) || sameId(actor.id, m.submittedBy) || sameId(actor.id, m.contentCheckedBy))) {
      throw new ForbiddenException('Người phê duyệt phải khác người nhập, đối chiếu và gửi duyệt');
    }
    const d = this.db.dialect;
    let prevApprovedBy: number | null = null;
    let prevApprovedAt: string | null = null;
    let prevPubApprovedBy: number | null = null;
    let prevPubApprovedAt: string | null = null;
    let prevRisk = 'cao';
    await this.db.transaction(async (req) => {
      const curRes = await req().input('id', sql.BigInt, id).query(`
        SELECT risk_level AS "riskLevel", approved_by AS "approvedBy", approved_at AS "approvedAt",
               publisher_approved_by AS "pubBy", publisher_approved_at AS "pubAt"
        FROM ${d.tbl('knowledge_version')} ${d.updlock} WHERE id=@id ${d.forUpdate};
      `);
      const cur = curRes.recordset[0] as Record<string, unknown> | undefined;
      if (!cur) throw new NotFoundException('Không tìm thấy phiên bản nội dung');
      prevRisk = String(cur.riskLevel ?? 'cao');
      prevApprovedBy = cur.approvedBy !== null && cur.approvedBy !== undefined ? Number(cur.approvedBy) : null;
      prevApprovedAt = cur.approvedAt ? new Date(String(cur.approvedAt)).toISOString() : null;
      prevPubApprovedBy = cur.pubBy !== null && cur.pubBy !== undefined ? Number(cur.pubBy) : null;
      prevPubApprovedAt = cur.pubAt ? new Date(String(cur.pubAt)).toISOString() : null;
      const upd = await req().input('id', sql.BigInt, id).input('actor', sql.BigInt, actor.id).query(`
        UPDATE ${d.tbl('knowledge_version')}
        SET editorial_status='review', review_track='xac_minh', risk_level='cao',
            approved_by=NULL, approved_at=NULL,
            publisher_approved_by=NULL, publisher_approved_at=NULL, publisher_approve_note=NULL,
            classified_by=@actor, classified_at=${d.now}
        WHERE id=@id AND editorial_status='approved';
      `);
      if (upd.rowsAffected[0] !== 1) throw new ConflictException('Trạng thái đã thay đổi; tải lại trang');
      await req().input('id', sql.BigInt, id).input('actor', sql.BigInt, actor.id)
        .input('note', sql.NVarChar(1000), `Yêu cầu xác minh bổ sung: ${reason}`)
        .query(`
          INSERT INTO ${d.tbl('moderation_event')}(version_id, actor_id, action, from_status, to_status, reason_note, occurred_at)
          VALUES (@id, @actor, 'classify', 'approved', 'review', @note, ${d.now});
        `);
    });
    const nowMs = Date.now();
    for (const [tok, entry] of this.undoTransferTokens.entries()) {
      if (entry.expiresAtMs < nowMs - 60_000) this.undoTransferTokens.delete(tok);
    }
    const undoToken = `${id}-${nowMs}-${Math.random().toString(36).slice(2, 12)}`;
    const expiresAtMs = nowMs + UNDO_WITHDRAW_SECONDS * 1000;
    this.undoTransferTokens.set(undoToken, {
      versionId: id,
      actorId: Number(actor.id),
      expiresAtMs,
      actionAtMs: nowMs,
      previousStatus: 'approved',
      previousTrack: 'xac_minh',
      previousRisk: prevRisk,
      previousApprovedBy: prevApprovedBy,
      previousApprovedAt: prevApprovedAt,
      previousPublisherApprovedBy: prevPubApprovedBy,
      previousPublisherApprovedAt: prevPubApprovedAt,
    });
    return {
      ok: true,
      status: 'review',
      reviewTrack: 'xac_minh',
      versionId: id,
      undoToken,
      undoExpiresAt: new Date(expiresAtMs).toISOString(),
      undoSeconds: UNDO_WITHDRAW_SECONDS,
    };
  }

  // Hoàn tác chuyển sang cần xác minh / yêu cầu xác minh bổ sung trong 30 giây.
  async undoTransfer(raw: string, actor: Identity, body: Record<string, unknown>) {
    needRole(actor, PUBLISHERS);
    const id = idOf(raw);
    const undoToken = typeof body.undoToken === 'string' ? body.undoToken.trim() : '';
    if (!undoToken) throw new BadRequestException('Thiếu mã hoàn tác (undoToken)');
    const tokenEntry = this.undoTransferTokens.get(undoToken);
    if (!tokenEntry || tokenEntry.versionId !== id) {
      throw new ConflictException('Mã hoàn tác không hợp lệ hoặc đã được sử dụng.');
    }
    if (!isSuperAdmin(actor) && !sameId(actor.id, tokenEntry.actorId)) {
      throw new ForbiddenException('Chỉ Người phê duyệt vừa chuyển luồng mới có thể hoàn tác.');
    }
    if (Date.now() > tokenEntry.expiresAtMs) {
      this.undoTransferTokens.delete(undoToken);
      throw new ConflictException('Đã quá 30 giây kể từ khi chuyển luồng; không còn cho phép hoàn tác nhanh.');
    }
    const d = this.db.dialect;
    await this.db.transaction(async (req) => {
      const curRes = await req().input('id', sql.BigInt, id).query(`
        SELECT editorial_status AS status, review_track AS "reviewTrack"
        FROM ${d.tbl('knowledge_version')} ${d.updlock} WHERE id=@id ${d.forUpdate};
      `);
      const cur = curRes.recordset[0] as { status?: string; reviewTrack?: string } | undefined;
      if (!cur || cur.status !== 'review' || cur.reviewTrack !== 'xac_minh') {
        throw new ConflictException('Không thể hoàn tác vì trạng thái tài liệu đã thay đổi.');
      }
      if (tokenEntry.previousStatus === 'approved') {
        if (!tokenEntry.previousApprovedBy || !tokenEntry.previousApprovedAt) {
          throw new ConflictException('Không đủ thông tin kiểm duyệt trước đó để hoàn tác.');
        }
        await req()
          .input('id', sql.BigInt, id)
          .input('risk', sql.NVarChar(20), tokenEntry.previousRisk)
          .input('appBy', sql.BigInt, tokenEntry.previousApprovedBy)
          .input('appAt', sql.NVarChar(40), tokenEntry.previousApprovedAt)
          .input('pubBy', sql.BigInt, tokenEntry.previousPublisherApprovedBy)
          .input('pubAt', sql.NVarChar(40), tokenEntry.previousPublisherApprovedAt)
          .query(
            d.isPg
              ? `UPDATE knowledge_version SET editorial_status='approved', risk_level=@risk, approved_by=@appBy, approved_at=@appAt::timestamptz, publisher_approved_by=@pubBy, publisher_approved_at=@pubAt::timestamptz WHERE id=@id AND editorial_status='review';`
              : `UPDATE dbo.knowledge_version SET editorial_status=N'approved', risk_level=@risk, approved_by=@appBy, approved_at=CONVERT(DATETIME2, @appAt, 127), publisher_approved_by=@pubBy, publisher_approved_at=CONVERT(DATETIME2, @pubAt, 127) WHERE id=@id AND editorial_status=N'review';`,
          );
      } else {
        await req()
          .input('id', sql.BigInt, id)
          .input('risk', sql.NVarChar(20), tokenEntry.previousRisk)
          .input('track', sql.NVarChar(24), tokenEntry.previousTrack)
          .query(`
            UPDATE ${d.tbl('knowledge_version')} SET risk_level=@risk, review_track=@track WHERE id=@id AND editorial_status='review';
          `);
      }
      await req()
        .input('id', sql.BigInt, id)
        .input('actor', sql.BigInt, actor.id)
        .input('to', sql.NVarChar(24), tokenEntry.previousStatus)
        .query(`
          INSERT INTO ${d.tbl('moderation_event')}(version_id, actor_id, action, from_status, to_status, reason_note, occurred_at)
          VALUES (@id, @actor, 'revise', 'review', @to, 'Hoàn tác chuyển luồng/yêu cầu xác minh bổ sung trong vòng 30 giây', ${d.now});
        `);
    });
    this.undoTransferTokens.delete(undoToken);
    return { ok: true, status: tokenEntry.previousStatus, reviewTrack: tokenEntry.previousTrack, versionId: id };
  }

  // Bước 4: Người phê duyệt xác nhận Phê duyệt (chuyển sang "Đã phê duyệt", CHƯA công bố công khai).
  async publisherApprove(raw: string, actor: Identity, body: Record<string, unknown>) {
    needRole(actor, PUBLISHERS);
    const id = idOf(raw);
    const note = text(body.reason, 1000, 'Nhận xét phê duyệt', 10);
    if (body.confirmed !== true) {
      throw new BadRequestException('Cần xác nhận tài liệu đủ điều kiện phê duyệt và công bố.');
    }
    const m = await this.meta(id);
    if (!(m.status === 'approved' || (m.status === 'review' && m.reviewTrack === 'nhanh'))) {
      throw new ConflictException('Chỉ phê duyệt tài liệu đang ở trạng thái Chờ phê duyệt.');
    }
    if (!isSuperAdmin(actor) && (sameId(actor.id, m.createdBy) || sameId(actor.id, m.submittedBy) || sameId(actor.id, m.contentCheckedBy))) {
      throw new ForbiddenException('Người phê duyệt phải khác người nhập, đối chiếu và gửi duyệt.');
    }
    const d = this.db.dialect;
    try {
      await this.db.transaction(async (req) => {
        const curRes = await req().input('id', sql.BigInt, id).query(`
          SELECT editorial_status AS status, approved_by AS "approvedBy", review_track AS "reviewTrack",
                 publisher_approved_at AS "pubAt", auto_check_result AS "autoCheck"
          FROM ${d.tbl('knowledge_version')} ${d.updlock} WHERE id=@id ${d.forUpdate};
        `);
        const cur = curRes.recordset[0] as {
          status?: string;
          approvedBy?: number | string | null;
          reviewTrack?: string;
          pubAt?: unknown;
          autoCheck?: string | null;
        } | undefined;
        if (!cur) throw new NotFoundException('Không tìm thấy phiên bản nội dung');
        if (cur.status === 'approved' && cur.pubAt) {
          throw new ConflictException('Tài liệu đã được phê duyệt trước đó.');
        }
        if (cur.autoCheck === 'khong_dat') {
          throw new BadRequestException('Kiểm tra tự động chưa đạt (khong_dat). Hãy sửa nội dung và chạy kiểm tra lại trước khi phê duyệt.');
        }
        if (!isSuperAdmin(actor) && cur.status === 'approved' && sameId(cur.approvedBy, actor.id)) {
          throw new ForbiddenException('Người kiểm duyệt không được tự phê duyệt tài liệu mình đã kiểm duyệt.');
        }
        if (cur.status === 'review' && cur.reviewTrack === 'nhanh') {
          const upd = await req()
            .input('id', sql.BigInt, id)
            .input('actor', sql.BigInt, actor.id)
            .input('note', sql.NVarChar(1000), note)
            .query(
              d.isPg
                ? `UPDATE knowledge_version SET editorial_status='approved', approved_by=@actor, approved_at=NOW(), published_at=NULL, withdrawn_at=NULL, publisher_approved_by=@actor, publisher_approved_at=NOW(), publisher_approve_note=@note WHERE id=@id AND editorial_status='review' AND review_track='nhanh';`
                : `UPDATE dbo.knowledge_version SET editorial_status=N'approved', approved_by=@actor, approved_at=SYSUTCDATETIME(), published_at=NULL, withdrawn_at=NULL, publisher_approved_by=@actor, publisher_approved_at=SYSUTCDATETIME(), publisher_approve_note=@note WHERE id=@id AND editorial_status=N'review' AND review_track=N'nhanh';`,
            );
          if (upd.rowsAffected[0] !== 1) {
            throw new ConflictException('Trạng thái tài liệu vừa thay đổi, vui lòng tải lại trang và thử lại.');
          }
        } else {
          const upd = await req()
            .input('id', sql.BigInt, id)
            .input('actor', sql.BigInt, actor.id)
            .input('note', sql.NVarChar(1000), note)
            .query(
              d.isPg
                ? `UPDATE knowledge_version SET publisher_approved_by=@actor, publisher_approved_at=NOW(), publisher_approve_note=@note WHERE id=@id AND editorial_status='approved' AND publisher_approved_at IS NULL;`
                : `UPDATE dbo.knowledge_version SET publisher_approved_by=@actor, publisher_approved_at=SYSUTCDATETIME(), publisher_approve_note=@note WHERE id=@id AND editorial_status=N'approved' AND publisher_approved_at IS NULL;`,
            );
          if (upd.rowsAffected[0] !== 1) {
            throw new ConflictException('Trạng thái tài liệu vừa thay đổi, vui lòng tải lại trang và thử lại.');
          }
        }
        await req()
          .input('id', sql.BigInt, id)
          .input('actor', sql.BigInt, actor.id)
          .input('from', sql.NVarChar(24), String(cur.status))
          .input('note', sql.NVarChar(1000), `[Phê duyệt] ${note}`.slice(0, 1000))
          .query(`
            INSERT INTO ${d.tbl('moderation_event')}(version_id, actor_id, action, from_status, to_status, reason_note, occurred_at)
            VALUES (@id, @actor, 'approve', @from, 'approved', @note, ${d.now});
          `);
      });
    } catch (err: unknown) {
      if (
        err instanceof BadRequestException ||
        err instanceof ForbiddenException ||
        err instanceof ConflictException ||
        err instanceof NotFoundException
      ) {
        throw err;
      }
      const e = err as { code?: string; detail?: string; message?: string };
      const msg = String(e.message ?? err);
      const detail = String(e.detail ?? '');
      if (detail.includes('56103') || /khong_dat/i.test(msg)) {
        throw new BadRequestException('Kiểm tra tự động chưa đạt (khong_dat). Hãy sửa nội dung và chạy kiểm tra lại trước khi phê duyệt.');
      }
      if (detail.includes('56104') || /self-approval/i.test(msg)) {
        throw new ForbiddenException('Người phê duyệt phải khác người tạo, người gửi duyệt và người đối chiếu.');
      }
      if (e.code === '42703' || /publisher_approved_/i.test(msg)) {
        throw new ConflictException('CSDL chưa có cột publisher_approved_by/at/note. Hãy chạy db/postgres/01_schema_tables.sql trên Supabase.');
      }
      if (e.code === '23514' || /check constraint/i.test(msg)) {
        throw new ConflictException(`Dữ liệu không thỏa ràng buộc CSDL: ${msg}`);
      }
      if (e.code === 'P0001' || detail.startsWith('GDS-')) {
        throw new ConflictException(`Không thể phê duyệt: ${msg}`);
      }
      throw err;
    }
    const nowMs = Date.now();
    for (const [tok, entry] of this.undoPublisherApproveTokens.entries()) {
      if (entry.expiresAtMs < nowMs - 60_000) this.undoPublisherApproveTokens.delete(tok);
    }
    const undoToken = `${id}-${nowMs}-${Math.random().toString(36).slice(2, 12)}`;
    const expiresAtMs = nowMs + UNDO_WITHDRAW_SECONDS * 1000;
    this.undoPublisherApproveTokens.set(undoToken, {
      versionId: id,
      actorId: Number(actor.id),
      expiresAtMs,
      approvedAtMs: nowMs,
    });
    return {
      ok: true,
      status: 'approved',
      publisherApproved: true,
      versionId: id,
      undoToken,
      undoExpiresAt: new Date(expiresAtMs).toISOString(),
      undoSeconds: UNDO_WITHDRAW_SECONDS,
    };
  }

  // Hoàn tác Phê duyệt trong vòng 30 giây (quay lại "Chờ phê duyệt").
  async undoPublisherApprove(raw: string, actor: Identity, body: Record<string, unknown>) {
    needRole(actor, PUBLISHERS);
    const id = idOf(raw);
    const undoToken = typeof body.undoToken === 'string' ? body.undoToken.trim() : '';
    if (!undoToken) throw new BadRequestException('Thiếu mã hoàn tác (undoToken)');
    const tokenEntry = this.undoPublisherApproveTokens.get(undoToken);
    if (!tokenEntry || tokenEntry.versionId !== id) {
      throw new ConflictException('Mã hoàn tác không hợp lệ hoặc đã được sử dụng.');
    }
    if (!isSuperAdmin(actor) && !sameId(actor.id, tokenEntry.actorId)) {
      throw new ForbiddenException('Chỉ Người phê duyệt vừa phê duyệt tài liệu mới có thể hoàn tác.');
    }
    if (Date.now() > tokenEntry.expiresAtMs) {
      this.undoPublisherApproveTokens.delete(undoToken);
      throw new ConflictException('Đã quá 30 giây kể từ khi phê duyệt; không còn cho phép hoàn tác nhanh.');
    }
    const d = this.db.dialect;
    await this.db.transaction(async (req) => {
      const curRes = await req().input('id', sql.BigInt, id).query(`
        SELECT editorial_status AS status, review_track AS "reviewTrack",
               publisher_approved_by AS "pubBy", publisher_approved_at AS "pubAt"
        FROM ${d.tbl('knowledge_version')} ${d.updlock} WHERE id=@id ${d.forUpdate};
      `);
      const cur = curRes.recordset[0] as { status?: string; reviewTrack?: string; pubBy?: number | string | null; pubAt?: unknown } | undefined;
      if (!cur || cur.status !== 'approved' || !cur.pubAt) {
        throw new ConflictException('Không thể hoàn tác vì tài liệu không còn ở trạng thái Đã phê duyệt.');
      }
      if (!sameId(cur.pubBy, actor.id)) {
        throw new ConflictException('Thông tin người phê duyệt đã thay đổi; không thể hoàn tác.');
      }
      const nextStatus = cur.reviewTrack === 'nhanh' ? 'review' : 'approved';
      await req().input('id', sql.BigInt, id).query(
        cur.reviewTrack === 'nhanh'
          ? `UPDATE ${d.tbl('knowledge_version')} SET editorial_status='review', approved_by=NULL, approved_at=NULL, publisher_approved_by=NULL, publisher_approved_at=NULL, publisher_approve_note=NULL WHERE id=@id AND editorial_status='approved';`
          : `UPDATE ${d.tbl('knowledge_version')} SET publisher_approved_by=NULL, publisher_approved_at=NULL, publisher_approve_note=NULL WHERE id=@id AND editorial_status='approved';`,
      );
      await req()
        .input('id', sql.BigInt, id)
        .input('actor', sql.BigInt, actor.id)
        .input('to', sql.NVarChar(24), nextStatus)
        .query(`
          INSERT INTO ${d.tbl('moderation_event')}(version_id, actor_id, action, from_status, to_status, reason_note, occurred_at)
          VALUES (@id, @actor, 'revise', 'approved', @to, 'Hoàn tác phê duyệt trong vòng 30 giây', ${d.now});
        `);
    });
    this.undoPublisherApproveTokens.delete(undoToken);
    return { ok: true, status: 'cho_phe_duyet', versionId: id };
  }

  // Sau khi công bố (cùng giao dịch):
  // 1. Văn bản căn cứ mới nhập cùng bài (còn là bản nháp) được công bố theo cùng người duyệt, người công bố.
  // 2. Quan hệ văn bản chờ (thay thế, bãi bỏ...) được ghi thật; CSDL tự tính lại hiệu lực văn bản cũ.
  private async afterPublish(req: () => DbRequest, id: number, actor: Identity) {
    const d = this.db.dialect;
    const vRes = await req().input('id', sql.BigInt, id).query(`
      SELECT created_by AS "createdBy", approved_by AS "approvedBy", approved_at AS "approvedAt"
      FROM ${d.tbl('knowledge_version')} WHERE id=@id;
    `);
    const v = vRes.recordset[0] as { createdBy: number; approvedBy: number; approvedAt: unknown } | undefined;
    if (!v) return;
    const docs = await req().input('id', sql.BigInt, id).query(`
      SELECT ld.id, ld.editorial_status AS status, ld.entered_by AS "enteredBy"
      FROM ${d.tbl('knowledge_basis_document')} kb JOIN ${d.tbl('legal_document')} ld ON ld.id=kb.legal_document_id
      WHERE kb.knowledge_version_id=@id AND ld.editorial_status IN ('draft','review','approved');
    `);
    // Quản trị được tự duyệt. CSDL cũ còn ràng buộc chặn thì bỏ qua như trước, để việc công bố không bị lỗi.
    let adminSelf = false;
    if (isSuperAdmin(actor)) {
      const old = await req().query(d.isPg
        ? `SELECT count(*)::int AS n FROM pg_constraint WHERE lower(conname) LIKE 'ck_gds_legal_no_self%';`
        : `SELECT COUNT(*) AS n FROM sys.check_constraints WHERE name LIKE N'CK_gds_legal_no_self%';`);
      adminSelf = Number(old.recordset[0]?.n) === 0;
    }
    for (const doc of docs.recordset as Array<{ id: number; status: string; enteredBy: number | null }>) {
      const entered = doc.enteredBy ?? v.createdBy;
      if (!adminSelf && (Number(entered) === Number(v.approvedBy) || Number(entered) === actor.id || Number(v.approvedBy) === actor.id)) continue;
      await req()
        .input('doc', sql.BigInt, doc.id).input('entered', sql.BigInt, entered)
        .input('approver', sql.BigInt, v.approvedBy).input('actor', sql.BigInt, actor.id)
        .query(`
          UPDATE ${d.tbl('legal_document')}
          SET editorial_status='published', entered_by=@entered,
              approved_by=@approver, approved_at=COALESCE(approved_at, ${d.now}),
              published_by=@actor, published_at=${d.now},
              last_checked_by=@actor, last_checked_at=${d.now},
              next_check_at=${d.isPg ? `(CURRENT_DATE + 180)` : `DATEADD(day, 180, CAST(SYSUTCDATETIME() AS DATE))`}
          WHERE id=@doc;
        `);
      await req()
        .input('doc', sql.BigInt, doc.id).input('actor', sql.BigInt, actor.id).input('from', sql.NVarChar(24), doc.status)
        .query(`
          INSERT INTO ${d.tbl('legal_document_event')}(legal_document_id, actor_id, action, from_status, to_status, reason_note, occurred_at)
          VALUES (@doc, @actor, 'publish', @from, 'published', 'Công bố cùng nội dung tri thức dựa trên văn bản này', ${d.now});
        `);
    }

    const has = await req().query(d.isPg
      ? `SELECT to_regclass('pending_document_relation') IS NOT NULL AS "ok";`
      : `SELECT CASE WHEN OBJECT_ID(N'dbo.pending_document_relation', N'U') IS NULL THEN 0 ELSE 1 END AS "ok";`);
    if (has.recordset[0]?.ok === true || Number(has.recordset[0]?.ok) === 1) {
      // Chép thẳng trong CSDL (không đọc ngày ra rồi ghi lại, tránh lệch múi giờ).
      await req().input('id', sql.BigInt, id).query(`
        INSERT INTO ${d.tbl('legal_document_relation')}(from_document_id,to_document_id,relation_kind,effective_on,note)
        SELECT p.from_document_id, p.to_document_id, p.relation_kind, p.effective_on, p.note
        FROM ${d.tbl('pending_document_relation')} p
        WHERE p.version_id=@id AND p.applied_at IS NULL
          AND NOT EXISTS (SELECT 1 FROM ${d.tbl('legal_document_relation')} r
                          WHERE r.from_document_id=p.from_document_id AND r.to_document_id=p.to_document_id
                            AND r.relation_kind=p.relation_kind);
      `);
      await req().input('id', sql.BigInt, id).query(`
        UPDATE ${d.tbl('pending_document_relation')} SET applied_at=${d.now} WHERE version_id=@id AND applied_at IS NULL;
      `);
    }
    await req().query(d.isPg ? `SELECT usp_refresh_legal_validity(NULL);` : `EXEC dbo.usp_refresh_legal_validity @as_of=NULL;`);
  }

  // Đổi lĩnh vực: chỉ Quản trị, Biên tập viên và chỉ với tài liệu chưa từng công bố.
  // Mỗi lĩnh vực có bộ ô riêng nên dữ liệu riêng của lĩnh vực cũ bị xóa.
  async changeDomain(raw: string, actor: Identity, body: Record<string, unknown>) {
    needRole(actor, EDITOR_OVERRIDE);
    const id = idOf(raw);
    const domainCode = String(body.domainCode ?? '').trim().toUpperCase();
    const kind = ({ LEGAL: 'benefit', ADMIN: 'procedure', SCAM: 'scam' } as Record<string, string>)[domainCode];
    if (!kind) throw new BadRequestException('Lĩnh vực không hợp lệ');
    const categoryId = idOf(String(body.categoryId ?? ''));
    const d = this.db.dialect;
    await this.db.transaction(async (req) => {
      const cur = await req().input('id', sql.BigInt, id).query(`
        SELECT kv.item_id AS "itemId", kv.editorial_status AS status, dm.code AS "domainCode"
        FROM ${d.tbl('knowledge_version')} kv
        JOIN ${d.tbl('knowledge_item')} ki ON ki.id=kv.item_id
        JOIN ${d.tbl('domain')} dm ON dm.id=ki.domain_id
        WHERE kv.id=@id;
      `);
      const row = cur.recordset[0] as { itemId: number; status: string; domainCode: string } | undefined;
      if (!row) throw new NotFoundException('Không tìm thấy phiên bản nội dung');
      if (row.domainCode === domainCode) throw new ConflictException('Tài liệu đang thuộc lĩnh vực này');
      const locked = await req().input('item', sql.BigInt, row.itemId).query(`
        SELECT COUNT(*) AS n FROM ${d.tbl('knowledge_version')}
        WHERE item_id=@item AND (editorial_status NOT IN ('draft','rejected') OR published_at IS NOT NULL);
      `);
      if (Number(locked.recordset[0]?.n) > 0) {
        throw new ConflictException('Chỉ đổi được lĩnh vực của bản nháp chưa từng công bố. Hãy tạo tài liệu mới ở lĩnh vực đúng.');
      }
      const cat = await req().input('cat', sql.BigInt, categoryId).input('code', sql.NVarChar(10), domainCode).query(`
        SELECT c.domain_id AS "domainId" FROM ${d.tbl('category')} c
        JOIN ${d.tbl('domain')} dm ON dm.id=c.domain_id WHERE c.id=@cat AND dm.code=@code;
      `);
      const domainId = Number(cat.recordset[0]?.domainId);
      if (!domainId) throw new BadRequestException('Danh mục không thuộc lĩnh vực đã chọn');
      for (const table of ['procedure_step', 'procedure_requirement', 'procedure_fee', 'procedure_office', 'procedure_detail',
        'benefit_condition', 'benefit_detail', 'scam_indicator', 'scam_detail']) {
        await req().input('item', sql.BigInt, row.itemId).query(
          `DELETE FROM ${d.tbl(table)} WHERE version_id IN (SELECT id FROM ${d.tbl('knowledge_version')} WHERE item_id=@item);`);
      }
      await req().input('item', sql.BigInt, row.itemId).query(`DELETE FROM ${d.tbl('item_category')} WHERE item_id=@item;`);
      await req().input('item', sql.BigInt, row.itemId).input('dom', sql.BigInt, domainId).input('kind', sql.NVarChar(20), kind)
        .query(`UPDATE ${d.tbl('knowledge_item')} SET domain_id=@dom, kind=@kind WHERE id=@item;`);
      await req().input('item', sql.BigInt, row.itemId).input('cat', sql.BigInt, categoryId).input('dom', sql.BigInt, domainId)
        .query(`INSERT INTO ${d.tbl('item_category')}(item_id, category_id, domain_id, is_primary) VALUES (@item, @cat, @dom, ${d.isPg ? 'TRUE' : '1'});`);
      await req().input('item', sql.BigInt, row.itemId).query(`
        UPDATE ${d.tbl('knowledge_version')}
        SET auto_check_result=NULL, auto_check_note=NULL, auto_checked_at=NULL,
            risk_level=NULL, review_track=NULL, classified_by=NULL, classified_at=NULL
        WHERE item_id=@item;
      `);
      await req().input('id', sql.BigInt, id).input('actor', sql.BigInt, actor.id).input('from', sql.NVarChar(24), row.status)
        .input('note', sql.NVarChar(1000), `Đổi lĩnh vực: ${row.domainCode} -> ${domainCode}`).query(`
          INSERT INTO ${d.tbl('moderation_event')}(version_id, actor_id, action, from_status, to_status, reason_note, occurred_at)
          VALUES (@id, @actor, 'edit', @from, @from, @note, ${d.now});
        `);
    });
    return { versionId: id, domainCode };
  }

  async withdraw(raw: string, actor: Identity, body: Record<string, unknown>) {
    needRole(actor, EMERGENCY_WITHDRAW);
    const id = idOf(raw);
    const reasonText = text(body.reason, 980, 'Lý do gỡ công bố', 15);
    const reason = hasRole(actor, PUBLISHERS) ? reasonText : `[Gỡ khẩn cấp] ${reasonText}`;
    // Người phê duyệt quyết định gỡ công bố; Quản trị chỉ gỡ khi khẩn cấp và phải xác nhận rõ.
    if (!hasRole(actor, PUBLISHERS) && body.emergency !== true) {
      throw new BadRequestException('Quản trị chỉ gỡ công bố khi khẩn cấp: tích xác nhận "Gỡ khẩn cấp"');
    }
    const m = await this.meta(id);
    if (m.status !== 'published') {
      throw new ConflictException('Chỉ phiên bản đang công bố (published) mới được gỡ công bố');
    }
    const d = this.db.dialect;
    let snapshot: WithdrawSnapshot | null = null;
    await this.db.transaction(async (req) => {
      const snapRes = await req().input('id', sql.BigInt, id).query(`
        SELECT ${d.top1Head} title, summary, body_markdown AS "bodyMarkdown",
               effective_from AS "effectiveFrom", effective_to AS "effectiveTo",
               ${d.hex64('content_sha256')} AS "contentSha256"
        FROM ${d.tbl('knowledge_version')} WHERE id=@id ${d.limit1Tail};
      `);
      const s = snapRes.recordset[0] as Record<string, unknown> | undefined;
      if (s && s.title !== undefined) {
        const fmtDate = (v: unknown): string | null => {
          if (!v) return null;
          if (v instanceof Date) {
            return `${v.getFullYear()}-${String(v.getMonth() + 1).padStart(2, '0')}-${String(v.getDate()).padStart(2, '0')}`;
          }
          const str = String(v).slice(0, 10);
          return /^\d{4}-\d{2}-\d{2}$/.test(str) ? str : null;
        };
        snapshot = {
          title: String(s.title ?? ''),
          summary: String(s.summary ?? ''),
          bodyMarkdown: String(s.bodyMarkdown ?? ''),
          effectiveFrom: fmtDate(s.effectiveFrom),
          effectiveTo: fmtDate(s.effectiveTo),
          contentSha256: s.contentSha256 ? String(s.contentSha256) : null,
        };
      }
      await req()
        .input('id', sql.BigInt, id)
        .input('actor', sql.BigInt, actor.id)
        .input('reason', sql.NVarChar(1000), reason)
        .query(
          d.isPg
            ? `SELECT usp_withdraw_knowledge_version(@id, @actor, @reason);`
            : `EXEC dbo.usp_withdraw_knowledge_version @version_id=@id, @publisher_user_id=@actor, @reason=@reason;`
        );
    });
    // Đóng đề xuất gỡ đang chờ (nếu có). Tách khỏi giao dịch gỡ để CSDL chưa chạy tệp 19 vẫn gỡ được.
    try {
      await this.db.request().input('id', sql.BigInt, id).input('actor', sql.BigInt, actor.id)
        .input('note', sql.NVarChar(1000), reason).query(`
          UPDATE ${d.tbl('withdraw_proposal')}
          SET proposal_status='accepted', decided_by=@actor, decided_at=${d.now}, decision_note=@note
          WHERE version_id=@id AND proposal_status='pending';
        `);
    } catch { /* bảng withdraw_proposal chưa có (chưa chạy tệp 19) */ }
    const nowMs = Date.now();
    for (const [tok, entry] of this.undoWithdrawTokens.entries()) {
      if (entry.expiresAtMs < nowMs - 60_000) this.undoWithdrawTokens.delete(tok);
    }
    const undoToken =
      typeof globalThis.crypto?.randomUUID === 'function'
        ? globalThis.crypto.randomUUID().replace(/-/g, '')
        : `${nowMs.toString(36)}_${Math.random().toString(36).slice(2, 14)}`;
    const expiresAtMs = nowMs + UNDO_WITHDRAW_SECONDS * 1000;
    this.undoWithdrawTokens.set(undoToken, {
      versionId: id,
      actorId: actor.id,
      expiresAtMs,
      withdrawnAtMs: nowMs,
      snapshot,
      editedWhileWithdrawn: false,
    });
    return {
      ok: true,
      status: 'withdrawn',
      versionId: id,
      aiIndexUpdated: true,
      undoToken,
      undoExpiresAt: new Date(expiresAtMs).toISOString(),
      undoTtlSeconds: UNDO_WITHDRAW_SECONDS,
    };
  }

  // Bước 5: Biên tập viên hoặc Kiểm duyệt viên đề xuất gỡ một bài đang công bố. Bài vẫn hiển thị
  // cho tới khi Người phê duyệt gỡ hoặc bấm "Không gỡ".
  async proposeWithdraw(raw: string, actor: Identity, body: Record<string, unknown>) {
    needRole(actor, WITHDRAW_PROPOSERS);
    const id = idOf(raw);
    const reasonKind = String(body.reasonKind ?? '').trim();
    if (!WITHDRAW_REASON_KINDS.has(reasonKind)) throw new BadRequestException('Chọn lý do đề xuất gỡ');
    const reason = text(body.reason, 1000, 'Mô tả vấn đề', 15);
    const d = this.db.dialect;
    const proposalId = await this.db.transaction(async (req) => {
      const cur = await req().input('id', sql.BigInt, id).query(`
        SELECT editorial_status AS status, withdrawn_at AS "withdrawnAt"
        FROM ${d.tbl('knowledge_version')} WHERE id=@id;
      `);
      const row = cur.recordset[0] as { status?: string; withdrawnAt?: unknown } | undefined;
      if (!row) throw new NotFoundException('Không tìm thấy phiên bản');
      if (row.status !== 'published' || row.withdrawnAt) {
        throw new ConflictException('Chỉ đề xuất gỡ bài đang công bố');
      }
      const dup = await req().input('id', sql.BigInt, id).query(`
        SELECT COUNT(*) AS n FROM ${d.tbl('withdraw_proposal')} WHERE version_id=@id AND proposal_status='pending';
      `);
      if (Number(dup.recordset[0]?.n ?? 0) > 0) {
        throw new ConflictException('Bài này đã có đề xuất gỡ đang chờ Người phê duyệt');
      }
      const ins = await req().input('id', sql.BigInt, id).input('actor', sql.BigInt, actor.id)
        .input('kind', sql.NVarChar(20), reasonKind).input('note', sql.NVarChar(1000), reason)
        .query(d.isPg
          ? `INSERT INTO withdraw_proposal(version_id, proposed_by, reason_kind, reason_note)
             VALUES (@id, @actor, @kind, @note) RETURNING id;`
          : `INSERT INTO dbo.withdraw_proposal(version_id, proposed_by, reason_kind, reason_note)
             OUTPUT INSERTED.id VALUES (@id, @actor, @kind, @note);`);
      await req().input('id', sql.BigInt, id).input('actor', sql.BigInt, actor.id)
        .input('note', sql.NVarChar(1000), `Đề xuất gỡ (${reasonKind}): ${reason}`).query(`
          INSERT INTO ${d.tbl('moderation_event')}(version_id, actor_id, action, from_status, to_status, reason_note, occurred_at)
          VALUES (@id, @actor, 'propose_withdraw', 'published', 'published', @note, ${d.now});
        `);
      return Number(ins.recordset[0]?.id);
    });
    return { ok: true, proposalId, versionId: id, status: 'pending' };
  }

  // Danh sách đề xuất gỡ đang chờ (chỉ bài còn công bố).
  async listWithdrawProposals(actor: Identity) {
    needRole(actor, new Set(['publisher', 'admin']));
    const d = this.db.dialect;
    const r = await this.db.request().query(`
      SELECT wp.id, wp.version_id AS "versionId", ki.business_code AS "businessCode", kv.title,
             wp.reason_kind AS "reasonKind", wp.reason_note AS "reasonNote", wp.created_at AS "createdAt",
             au.display_name AS "proposedByName", wp.proposed_by AS "proposedBy"
      FROM ${d.tbl('withdraw_proposal')} wp
      JOIN ${d.tbl('knowledge_version')} kv ON kv.id=wp.version_id
      JOIN ${d.tbl('knowledge_item')} ki ON ki.id=kv.item_id
      LEFT JOIN ${d.tbl('app_user')} au ON au.id=wp.proposed_by
      WHERE wp.proposal_status='pending' AND kv.editorial_status='published' AND kv.withdrawn_at IS NULL
      ORDER BY wp.created_at, wp.id;
    `);
    return { items: r.recordset };
  }

  // Người phê duyệt quyết định không gỡ: ghi lý do, đề xuất đóng lại.
  async declineWithdrawProposal(raw: string, actor: Identity, body: Record<string, unknown>) {
    needRole(actor, PUBLISHERS);
    const proposalId = idOf(raw);
    const reason = text(body.reason, 1000, 'Lý do không gỡ', 15);
    const d = this.db.dialect;
    await this.db.transaction(async (req) => {
      const cur = await req().input('pid', sql.BigInt, proposalId).query(`
        SELECT version_id AS "versionId", proposed_by AS "proposedBy", proposal_status AS status
        FROM ${d.tbl('withdraw_proposal')} WHERE id=@pid;
      `);
      const row = cur.recordset[0] as { versionId?: number; proposedBy?: number; status?: string } | undefined;
      if (!row) throw new NotFoundException('Không tìm thấy đề xuất');
      if (row.status !== 'pending') throw new ConflictException('Đề xuất này đã được xử lý');
      if (!isSuperAdmin(actor) && Number(row.proposedBy) === actor.id) throw new ForbiddenException('Không tự quyết định đề xuất của chính mình');
      const upd = await req().input('pid', sql.BigInt, proposalId).input('actor', sql.BigInt, actor.id)
        .input('note', sql.NVarChar(1000), reason).query(`
          UPDATE ${d.tbl('withdraw_proposal')}
          SET proposal_status='declined', decided_by=@actor, decided_at=${d.now}, decision_note=@note
          WHERE id=@pid AND proposal_status='pending';
        `);
      if (upd.rowsAffected[0] !== 1) throw new ConflictException('Đề xuất này đã được xử lý');
      await req().input('id', sql.BigInt, Number(row.versionId)).input('actor', sql.BigInt, actor.id)
        .input('note', sql.NVarChar(1000), `Không gỡ: ${reason}`).query(`
          INSERT INTO ${d.tbl('moderation_event')}(version_id, actor_id, action, from_status, to_status, reason_note, occurred_at)
          VALUES (@id, @actor, 'decline_withdraw', 'published', 'published', @note, ${d.now});
        `);
    });
    return { ok: true, proposalId, status: 'declined' };
  }

  async undoWithdraw(raw: string, actor: Identity, body: Record<string, unknown>) {
    needRole(actor, EMERGENCY_WITHDRAW);
    const id = idOf(raw);
    const undoToken = typeof body.undoToken === 'string' ? body.undoToken.trim() : '';
    if (!undoToken) {
      throw new BadRequestException('Thiếu mã hoàn tác (undoToken)');
    }
    const tokenEntry = this.undoWithdrawTokens.get(undoToken);
    if (!tokenEntry || tokenEntry.versionId !== id) {
      throw new ConflictException('Mã hoàn tác không hợp lệ hoặc đã được sử dụng');
    }
    if (Date.now() > tokenEntry.expiresAtMs) {
      this.undoWithdrawTokens.delete(undoToken);
      throw new ConflictException('Đã quá 30 giây kể từ khi gỡ; muốn công bố lại phải tạo phiên bản cập nhật và duyệt lại');
    }
    const d = this.db.dialect;
    let preservedDraftVersionId: number | null = null;
    let preservedDraftVersionNo: number | null = null;
    await this.db.transaction(async (req) => {
      const curRes = await req().input('id', sql.BigInt, id).query(`
        SELECT kv.id, kv.item_id AS "itemId", kv.version_no AS "versionNo",
               kv.editorial_status AS status, kv.withdrawn_at AS "withdrawnAt",
               kv.approved_at AS "approvedAt", kv.approved_by AS "approvedBy",
               kv.effective_from AS "effectiveFrom", kv.effective_to AS "effectiveTo",
               kv.title, kv.summary, kv.body_markdown AS "bodyMarkdown",
               ${
                 d.isPg
                   ? `EXTRACT(EPOCH FROM (clock_timestamp() - kv.withdrawn_at))`
                   : `DATEDIFF(SECOND, kv.withdrawn_at, SYSUTCDATETIME())`
               } AS "elapsedSeconds"
        FROM ${d.tbl('knowledge_version')} kv ${d.updlock}
        WHERE kv.id=@id ${d.forUpdate};
      `);
      const cur = curRes.recordset[0] as {
        id: number; itemId: number; versionNo: number; status: string;
        withdrawnAt: unknown; approvedAt: unknown; approvedBy: number | null;
        effectiveFrom: unknown; effectiveTo?: unknown;
        title?: string; summary?: string; bodyMarkdown?: string;
        elapsedSeconds: number;
      } | undefined;
      if (!cur) throw new NotFoundException('Không tìm thấy phiên bản nội dung');
      if (cur.status !== 'published' || !cur.withdrawnAt) {
        throw new ConflictException('Phiên bản này không ở trạng thái vừa gỡ công bố');
      }
      // Cho dư 2 giây cho độ trễ mạng giữa trình duyệt và máy chủ.
      if (Number(cur.elapsedSeconds ?? 999) > UNDO_WITHDRAW_SECONDS + 2) {
        throw new ConflictException('Đã quá 30 giây kể từ khi gỡ; muốn công bố lại phải tạo phiên bản cập nhật và duyệt lại');
      }
      if (!cur.approvedAt || !cur.approvedBy || !cur.effectiveFrom) {
        throw new ConflictException('Phiên bản không còn đủ điều kiện công bố để hoàn tác');
      }
      const newerRes = await req()
        .input('itemId', sql.BigInt, cur.itemId)
        .input('verNo', sql.Int, cur.versionNo)
        .query(`
          SELECT ${d.top1Head} id FROM ${d.tbl('knowledge_version')}
          WHERE item_id=@itemId AND version_no>@verNo ${d.limit1Tail};
        `);
      if (newerRes.recordset.length) {
        throw new ConflictException('Không thể hoàn tác vì đã có phiên bản mới hơn được tạo');
      }

      const snap = tokenEntry.snapshot;
      const contentChanged = Boolean(
        snap && (
          String(cur.title ?? '') !== snap.title ||
          String(cur.summary ?? '') !== snap.summary ||
          String(cur.bodyMarkdown ?? '') !== snap.bodyMarkdown
        ),
      );
      const shouldPreserveDraft = Boolean(snap && (tokenEntry.editedWhileWithdrawn || contentChanged));
      if (shouldPreserveDraft && snap) {
        const maxRes = await req().input('item', sql.BigInt, Number(cur.itemId)).query(`
          SELECT COALESCE(MAX(version_no), 0) + 1 AS "nextNo" FROM ${d.tbl('knowledge_version')} WHERE item_id=@item;
        `);
        const nextNo = Number(maxRes.recordset[0]?.nextNo ?? Number(cur.versionNo) + 1);
        const curBody = String(cur.bodyMarkdown ?? snap.bodyMarkdown);
        const verRes = await req()
          .input('item', sql.BigInt, Number(cur.itemId))
          .input('vno', sql.Int, nextNo)
          .input('title', sql.NVarChar(2000), String(cur.title ?? snap.title))
          .input('summary', sql.NVarChar(2000), String(cur.summary ?? snap.summary))
          .input('body', sql.NVarChar(sql.MAX), curBody)
          .input('sup', sql.BigInt, id)
          .input('actor', sql.BigInt, actor.id)
          .query(
            d.isPg
              ? `INSERT INTO knowledge_version(item_id,version_no,title,summary,body_markdown,editorial_status,effective_from,effective_to,supersedes_version_id,content_sha256,created_by,created_at)
                 VALUES (@item,@vno,@title,@summary,@body,'draft',
                         (SELECT effective_from FROM knowledge_version WHERE id=@sup),
                         (SELECT effective_to FROM knowledge_version WHERE id=@sup),
                         @sup,${d.sha256Utf8('@body')},@actor,NOW()) RETURNING id;`
              : `INSERT INTO dbo.knowledge_version(item_id,version_no,title,summary,body_markdown,editorial_status,effective_from,effective_to,supersedes_version_id,content_sha256,created_by,created_at)
                 VALUES (@item,@vno,@title,@summary,@body,N'draft',
                         (SELECT effective_from FROM dbo.knowledge_version WHERE id=@sup),
                         (SELECT effective_to FROM dbo.knowledge_version WHERE id=@sup),
                         @sup,${d.sha256Utf8('@body')},@actor,SYSUTCDATETIME());
                 SELECT CONVERT(BIGINT,SCOPE_IDENTITY()) AS id;`,
          );
        preservedDraftVersionId = Number(verRes.recordset[0]?.id ?? 0) || null;
        preservedDraftVersionNo = nextNo;
        if (preservedDraftVersionId) {
          await req().input('oldId', sql.BigInt, id).input('newId', sql.BigInt, preservedDraftVersionId).query(`
            INSERT INTO ${d.tbl('knowledge_basis_document')}(knowledge_version_id, legal_document_id, basis_role)
            SELECT @newId, legal_document_id, basis_role FROM ${d.tbl('knowledge_basis_document')} WHERE knowledge_version_id=@oldId;
          `);
          await req().input('oldId', sql.BigInt, id).input('newId', sql.BigInt, preservedDraftVersionId).query(`
            INSERT INTO ${d.tbl('item_scope')}(version_id, scope_kind, admin_unit_id, scope_note)
            SELECT @newId, scope_kind, admin_unit_id, scope_note FROM ${d.tbl('item_scope')} WHERE version_id=@oldId;
          `);
          await req().input('oldId', sql.BigInt, id).input('newId', sql.BigInt, preservedDraftVersionId).query(`
            INSERT INTO ${d.tbl('knowledge_version_source')}(version_id, snapshot_id, evidence_role, locator)
            SELECT @newId, snapshot_id, evidence_role, locator FROM ${d.tbl('knowledge_version_source')} WHERE version_id=@oldId;
          `);
          await req().input('oldId', sql.BigInt, id).input('newId', sql.BigInt, preservedDraftVersionId).query(`
            INSERT INTO ${d.tbl('procedure_detail')}(version_id, procedure_code, eligibility_note, processing_time_text, result_description)
            SELECT @newId, procedure_code, eligibility_note, processing_time_text, result_description FROM ${d.tbl('procedure_detail')} WHERE version_id=@oldId;
          `);
          await req().input('oldId', sql.BigInt, id).input('newId', sql.BigInt, preservedDraftVersionId).query(`
            INSERT INTO ${d.tbl('procedure_step')}(version_id, step_no, step_title, instruction)
            SELECT @newId, step_no, step_title, instruction FROM ${d.tbl('procedure_step')} WHERE version_id=@oldId;
          `);
          await req().input('oldId', sql.BigInt, id).input('newId', sql.BigInt, preservedDraftVersionId).query(`
            INSERT INTO ${d.tbl('procedure_requirement')}(version_id, requirement_no, document_type_id, quantity, is_required, condition_note)
            SELECT @newId, requirement_no, document_type_id, quantity, is_required, condition_note FROM ${d.tbl('procedure_requirement')} WHERE version_id=@oldId;
          `);
          await req().input('oldId', sql.BigInt, id).input('newId', sql.BigInt, preservedDraftVersionId).query(`
            INSERT INTO ${d.tbl('procedure_fee')}(version_id, fee_kind, amount, currency_code, pricing_rule)
            SELECT @newId, fee_kind, amount, currency_code, pricing_rule FROM ${d.tbl('procedure_fee')} WHERE version_id=@oldId;
          `);
          await req().input('oldId', sql.BigInt, id).input('newId', sql.BigInt, preservedDraftVersionId).query(`
            INSERT INTO ${d.tbl('procedure_office')}(version_id, organization_id, office_role, submission_channel, instructions)
            SELECT @newId, organization_id, office_role, submission_channel, instructions FROM ${d.tbl('procedure_office')} WHERE version_id=@oldId;
          `);
          await req().input('oldId', sql.BigInt, id).input('newId', sql.BigInt, preservedDraftVersionId).query(`
            INSERT INTO ${d.tbl('benefit_detail')}(version_id, beneficiary_group, entitlement_text, claim_guidance)
            SELECT @newId, beneficiary_group, entitlement_text, claim_guidance FROM ${d.tbl('benefit_detail')} WHERE version_id=@oldId;
          `);
          await req().input('oldId', sql.BigInt, id).input('newId', sql.BigInt, preservedDraftVersionId).query(`
            INSERT INTO ${d.tbl('benefit_condition')}(version_id, condition_no, condition_text, condition_type)
            SELECT @newId, condition_no, condition_text, condition_type FROM ${d.tbl('benefit_condition')} WHERE version_id=@oldId;
          `);
          await req().input('oldId', sql.BigInt, id).input('newId', sql.BigInt, preservedDraftVersionId).query(`
            INSERT INTO ${d.tbl('scam_detail')}(version_id, severity, mechanism, warning_signs, immediate_actions, reporting_guidance)
            SELECT @newId, severity, mechanism, warning_signs, immediate_actions, reporting_guidance FROM ${d.tbl('scam_detail')} WHERE version_id=@oldId;
          `);
          await req().input('oldId', sql.BigInt, id).input('newId', sql.BigInt, preservedDraftVersionId).query(`
            INSERT INTO ${d.tbl('scam_indicator')}(version_id, indicator_no, indicator_kind, description)
            SELECT @newId, indicator_no, indicator_kind, description FROM ${d.tbl('scam_indicator')} WHERE version_id=@oldId;
          `);
          await req().input('ver', sql.BigInt, preservedDraftVersionId).input('actor', sql.BigInt, actor.id)
            .input('note', sql.NVarChar(1000), `Bảo toàn nội dung đã chỉnh sửa khi hoàn tác gỡ công bố phiên bản #${id} dưới dạng bản nháp v${nextNo}`)
            .query(`
              INSERT INTO ${d.tbl('moderation_event')}(version_id, actor_id, action, from_status, to_status, reason_note, occurred_at)
              VALUES (@ver, @actor, 'create', 'draft', 'draft', @note, ${d.now});
            `);
        }

        // Khôi phục nguyên trạng nội dung gốc trước khi gỡ và đưa về trạng thái công bố.
        await req()
          .input('id', sql.BigInt, id)
          .input('title', sql.NVarChar(2000), snap.title)
          .input('summary', sql.NVarChar(1600), snap.summary)
          .input('body', sql.NVarChar(sql.MAX), snap.bodyMarkdown)
          .input('effFrom', sql.Date, snap.effectiveFrom)
          .input('effTo', sql.Date, snap.effectiveTo)
          .query(`
            UPDATE ${d.tbl('knowledge_version')}
            SET title=@title, summary=@summary, body_markdown=@body,
                effective_from=COALESCE(@effFrom, effective_from),
                effective_to=@effTo,
                content_sha256=${d.sha256Utf8('@body')},
                withdrawn_at=NULL
            WHERE id=@id AND editorial_status='published' AND withdrawn_at IS NOT NULL;
          `);
      } else {
        await req().input('id', sql.BigInt, id).query(`
          UPDATE ${d.tbl('knowledge_version')}
          SET withdrawn_at=NULL
          WHERE id=@id AND editorial_status='published' AND withdrawn_at IS NOT NULL;
        `);
      }

      const undoNote = preservedDraftVersionId
        ? `Hoàn tác gỡ công bố trong vòng 30 giây; bảo toàn nội dung chỉnh sửa thành bản nháp #${preservedDraftVersionId} (v${preservedDraftVersionNo})`
        : 'Hoàn tác gỡ công bố trong vòng 30 giây';
      await req()
        .input('id', sql.BigInt, id)
        .input('actor', sql.BigInt, actor.id)
        .input('note', sql.NVarChar(1000), undoNote)
        .query(`
          INSERT INTO ${d.tbl('moderation_event')}(version_id, actor_id, action, from_status, to_status, reason_note, occurred_at)
          VALUES (@id, @actor, 'undo_withdraw', 'withdrawn', 'published', @note, ${d.now});
        `);
    });
    this.undoWithdrawTokens.delete(undoToken);
    // Gỡ nhầm thì đề xuất gỡ vừa được đóng theo lần gỡ đó quay lại chờ quyết định.
    try {
      await this.db.request().input('id', sql.BigInt, id).query(`
        UPDATE ${d.tbl('withdraw_proposal')}
        SET proposal_status='pending', decided_by=NULL, decided_at=NULL, decision_note=NULL
        WHERE version_id=@id AND proposal_status='accepted'
          AND decided_at >= ${d.isPg ? `NOW() - INTERVAL '${UNDO_WITHDRAW_SECONDS + 10} seconds'` : `DATEADD(SECOND, -${UNDO_WITHDRAW_SECONDS + 10}, SYSUTCDATETIME())`};
      `);
    } catch { /* bảng withdraw_proposal chưa có (chưa chạy tệp 19) */ }
    return {
      ok: true,
      status: 'published',
      versionId: id,
      aiIndexUpdated: true,
      preservedDraftVersionId,
      preservedDraftVersionNo,
    };
  }

  // Khi công bố phiên bản mới, tự động chuyển mọi phiên bản đang công bố cũ của cùng tài liệu gốc
  // vào lịch sử phiên bản (gỡ hiển thị, không xóa dữ liệu hay lịch sử kiểm duyệt/phê duyệt).
  private async supersedePreviousPublished(req: () => DbRequest, newVersionId: number, actor: Identity) {
    const d = this.db.dialect;
    const itemRes = await req().input('id', sql.BigInt, newVersionId).query(`
      SELECT item_id AS "itemId", version_no AS "versionNo"
      FROM ${d.tbl('knowledge_version')} WHERE id=@id;
    `);
    const cur = itemRes.recordset[0] as { itemId?: number; versionNo?: number } | undefined;
    if (!cur?.itemId) return;
    const prevRes = await req()
      .input('item', sql.BigInt, Number(cur.itemId))
      .input('id', sql.BigInt, newVersionId)
      .query(`
        SELECT id, version_no AS "versionNo"
        FROM ${d.tbl('knowledge_version')}
        WHERE item_id=@item AND id<>@id AND editorial_status='published' AND withdrawn_at IS NULL;
      `);
    for (const prev of prevRes.recordset as Array<{ id: number; versionNo: number }>) {
      const reason = `Thay thế bởi phiên bản mới v${cur.versionNo ?? ''} (#${newVersionId}) khi công bố`;
      await req()
        .input('id', sql.BigInt, Number(prev.id))
        .input('actor', sql.BigInt, actor.id)
        .input('reason', sql.NVarChar(1000), reason)
        .query(
          d.isPg
            ? `SELECT usp_withdraw_knowledge_version(@id, @actor, @reason);`
            : `EXEC dbo.usp_withdraw_knowledge_version @version_id=@id, @publisher_user_id=@actor, @reason=@reason;`,
        );
    }
  }

  async createNewVersion(raw: string, actor: Identity) {
    if (!hasRole(actor, WRITERS) && !hasRole(actor, ADMIN_ROLE)) {
      throw new ForbiddenException('Vai trò của bạn không được thực hiện thao tác này');
    }
    const id = idOf(raw);
    const d = this.db.dialect;
    return this.db.transaction(async (req) => {
      const srcRes = await req().input('id', sql.BigInt, id).query(`
        SELECT ${d.top1Head} item_id AS "itemId", title, summary, body_markdown AS "bodyMarkdown",
               effective_from AS "effectiveFrom", effective_to AS "effectiveTo",
               editorial_status AS status
        FROM ${d.tbl('knowledge_version')}
        WHERE id=@id ${d.limit1Tail};
      `);
      const src = srcRes.recordset[0] as {
        itemId?: number; title?: string; summary?: string; bodyMarkdown?: string;
        effectiveFrom?: string | Date | null; effectiveTo?: string | Date | null; status?: string;
      } | undefined;
      if (!src || !src.itemId) throw new NotFoundException('Không tìm thấy phiên bản gốc');
      if (!['published', 'archived'].includes(src.status ?? '')) {
        throw new ConflictException('Chỉ tạo phiên bản mới từ bản đã công bố hoặc đã gỡ công bố');
      }

      // Khóa dòng tài liệu gốc để chống tạo trùng bản nháp khi nhiều người bấm cùng lúc.
      await req().input('item', sql.BigInt, Number(src.itemId)).query(`
        SELECT id FROM ${d.tbl('knowledge_item')} ${d.updlock} WHERE id=@item ${d.forUpdate};
      `);
      const workingRes = await req().input('item', sql.BigInt, Number(src.itemId)).query(`
        SELECT ${d.top1Head} id, version_no AS "versionNo", editorial_status AS status
        FROM ${d.tbl('knowledge_version')}
        WHERE item_id=@item AND editorial_status IN ('draft','rejected','review','approved')
        ORDER BY version_no DESC, id DESC ${d.limit1Tail};
      `);
      const working = workingRes.recordset[0] as { id?: number; versionNo?: number; status?: string } | undefined;
      if (working?.id) {
        throw new ConflictException(
          `Đã tồn tại phiên bản chỉnh sửa #${working.id} (v${working.versionNo} · ${working.status}) đang xử lý. Không thể tạo thêm bản nháp trùng lặp.`,
        );
      }

      const maxRes = await req().input('item', sql.BigInt, Number(src.itemId)).query(`
        SELECT COALESCE(MAX(version_no), 0) + 1 AS "nextNo" FROM ${d.tbl('knowledge_version')} WHERE item_id=@item;
      `);
      const nextNo = Number(maxRes.recordset[0]?.nextNo ?? 2);
      const shaText = `${src.title}\n${src.summary}\n${src.bodyMarkdown}`.slice(0, 4000);
      // Ngày hiệu lực chép thẳng trong CSDL (thư viện pg trả DATE dạng Date, String(...) ra "Thu Jan 01").

      const verRes = await req()
        .input('item', sql.BigInt, Number(src.itemId))
        .input('vno', sql.Int, nextNo)
        .input('title', sql.NVarChar(2000), String(src.title ?? ''))
        .input('summary', sql.NVarChar(2000), String(src.summary ?? ''))
        .input('body', sql.NVarChar(sql.MAX), String(src.bodyMarkdown ?? ''))
        .input('sup', sql.BigInt, id)
        .input('shaText', sql.NVarChar(4000), shaText)
        .input('actor', sql.BigInt, actor.id)
        .query(
          d.isPg
            ? `INSERT INTO knowledge_version(item_id,version_no,title,summary,body_markdown,editorial_status,effective_from,effective_to,supersedes_version_id,content_sha256,created_by,created_at)
               VALUES (@item,@vno,@title,@summary,@body,'draft',
                       (SELECT effective_from FROM knowledge_version WHERE id=@sup),
                       (SELECT effective_to FROM knowledge_version WHERE id=@sup),
                       @sup,sha256(convert_to(@shaText,'UTF8')),@actor,NOW()) RETURNING id;`
            : `INSERT INTO dbo.knowledge_version(item_id,version_no,title,summary,body_markdown,editorial_status,effective_from,effective_to,supersedes_version_id,content_sha256,created_by,created_at)
               VALUES (@item,@vno,@title,@summary,@body,N'draft',
                       (SELECT effective_from FROM dbo.knowledge_version WHERE id=@sup),
                       (SELECT effective_to FROM dbo.knowledge_version WHERE id=@sup),
                       @sup,HASHBYTES('SHA2_256',@shaText),@actor,SYSUTCDATETIME());
               SELECT CONVERT(BIGINT,SCOPE_IDENTITY()) AS id;`
        );
      const newVersionId = Number(verRes.recordset[0]?.id ?? 0);

      await req().input('oldId', sql.BigInt, id).input('newId', sql.BigInt, newVersionId).query(`
        INSERT INTO ${d.tbl('knowledge_basis_document')}(knowledge_version_id, legal_document_id, basis_role)
        SELECT @newId, legal_document_id, basis_role FROM ${d.tbl('knowledge_basis_document')} WHERE knowledge_version_id=@oldId;
      `);
      await req().input('oldId', sql.BigInt, id).input('newId', sql.BigInt, newVersionId).query(`
        INSERT INTO ${d.tbl('item_scope')}(version_id, scope_kind, admin_unit_id, scope_note)
        SELECT @newId, scope_kind, admin_unit_id, scope_note FROM ${d.tbl('item_scope')} WHERE version_id=@oldId;
      `);
      // Chép nguồn chứng cứ: thiếu thì phiên bản cập nhật không bao giờ phê duyệt được.
      await req().input('oldId', sql.BigInt, id).input('newId', sql.BigInt, newVersionId).query(`
        INSERT INTO ${d.tbl('knowledge_version_source')}(version_id, snapshot_id, evidence_role, locator)
        SELECT @newId, snapshot_id, evidence_role, locator FROM ${d.tbl('knowledge_version_source')} WHERE version_id=@oldId;
      `);
      // Copy domain-specific detail tables so updating a version preserves full structured metadata.
      await req().input('oldId', sql.BigInt, id).input('newId', sql.BigInt, newVersionId).query(`
        INSERT INTO ${d.tbl('procedure_detail')}(version_id, procedure_code, eligibility_note, processing_time_text, result_description, structured_meta)
        SELECT @newId, procedure_code, eligibility_note, processing_time_text, result_description, structured_meta FROM ${d.tbl('procedure_detail')} WHERE version_id=@oldId;
      `);
      await req().input('oldId', sql.BigInt, id).input('newId', sql.BigInt, newVersionId).query(`
        INSERT INTO ${d.tbl('procedure_step')}(version_id, step_no, step_title, instruction)
        SELECT @newId, step_no, step_title, instruction FROM ${d.tbl('procedure_step')} WHERE version_id=@oldId;
      `);
      await req().input('oldId', sql.BigInt, id).input('newId', sql.BigInt, newVersionId).query(`
        INSERT INTO ${d.tbl('procedure_requirement')}(version_id, requirement_no, document_type_id, quantity, is_required, condition_note)
        SELECT @newId, requirement_no, document_type_id, quantity, is_required, condition_note FROM ${d.tbl('procedure_requirement')} WHERE version_id=@oldId;
      `);
      await req().input('oldId', sql.BigInt, id).input('newId', sql.BigInt, newVersionId).query(`
        INSERT INTO ${d.tbl('procedure_fee')}(version_id, fee_kind, amount, currency_code, pricing_rule)
        SELECT @newId, fee_kind, amount, currency_code, pricing_rule FROM ${d.tbl('procedure_fee')} WHERE version_id=@oldId;
      `);
      await req().input('oldId', sql.BigInt, id).input('newId', sql.BigInt, newVersionId).query(`
        INSERT INTO ${d.tbl('procedure_office')}(version_id, organization_id, office_role, submission_channel, instructions)
        SELECT @newId, organization_id, office_role, submission_channel, instructions FROM ${d.tbl('procedure_office')} WHERE version_id=@oldId;
      `);
      await req().input('oldId', sql.BigInt, id).input('newId', sql.BigInt, newVersionId).query(`
        INSERT INTO ${d.tbl('benefit_detail')}(version_id, beneficiary_group, entitlement_text, claim_guidance)
        SELECT @newId, beneficiary_group, entitlement_text, claim_guidance FROM ${d.tbl('benefit_detail')} WHERE version_id=@oldId;
      `);
      await req().input('oldId', sql.BigInt, id).input('newId', sql.BigInt, newVersionId).query(`
        INSERT INTO ${d.tbl('benefit_condition')}(version_id, condition_no, condition_text, condition_type)
        SELECT @newId, condition_no, condition_text, condition_type FROM ${d.tbl('benefit_condition')} WHERE version_id=@oldId;
      `);
      await req().input('oldId', sql.BigInt, id).input('newId', sql.BigInt, newVersionId).query(`
        INSERT INTO ${d.tbl('scam_detail')}(version_id, severity, mechanism, warning_signs, immediate_actions, reporting_guidance)
        SELECT @newId, severity, mechanism, warning_signs, immediate_actions, reporting_guidance FROM ${d.tbl('scam_detail')} WHERE version_id=@oldId;
      `);
      await req().input('oldId', sql.BigInt, id).input('newId', sql.BigInt, newVersionId).query(`
        INSERT INTO ${d.tbl('scam_indicator')}(version_id, indicator_no, indicator_kind, description)
        SELECT @newId, indicator_no, indicator_kind, description FROM ${d.tbl('scam_indicator')} WHERE version_id=@oldId;
      `);
      await req()
        .input('ver', sql.BigInt, newVersionId)
        .input('actor', sql.BigInt, actor.id)
        .input('note', sql.NVarChar(1000), `Tạo phiên bản mới v${nextNo} từ phiên bản #${id} để chỉnh sửa/cập nhật`)
        .query(`
          INSERT INTO ${d.tbl('moderation_event')}(version_id, actor_id, action, from_status, to_status, reason_note, occurred_at)
          VALUES (@ver, @actor, 'create', 'draft', 'draft', @note, ${d.now});
        `);

      return { ok: true, versionId: newVersionId, versionNo: nextNo, status: 'draft', supersedesVersionId: id };
    });
  }

  // Bước 2-3: kiểm tra tự động bằng thủ tục trong CSDL (usp_run_auto_check), cộng kiểm tra đủ dữ liệu
  // để duyệt, rồi phân loại rủi ro. Ghi người phân loại (classified_by) đúng ràng buộc CSDL.
  async runAutoCheck(
    rawId: string,
    actor: Identity,
    classify: (input: Record<string, unknown>) => { riskLevel: 'thap' | 'cao'; reviewTrack: 'nhanh' | 'xac_minh'; reasons: string[] },
  ) {
    needRole(actor, WRITERS);
    const id = idOf(rawId);
    const m = await this.meta(id);
    if (m.status === 'rejected') {
      throw new ConflictException('Bản bị trả lại: hãy sửa theo góp ý và bấm "Lưu bản nháp" trước, rồi kiểm tra lại');
    }
    if (m.status !== 'draft') throw new ConflictException('Chỉ kiểm tra tự động bản nháp');
    if (!hasRole(actor, EDITOR_OVERRIDE) && actor.id !== m.createdBy) {
      throw new ForbiddenException('Chỉ tác giả hoặc biên tập viên có quyền kiểm tra bản nháp này');
    }
    const d = this.db.dialect;
    return this.db.transaction(async (req) => {
      await req().input('id', sql.BigInt, id).input('actor', sql.BigInt, actor.id).query(
        d.isPg
          ? `SELECT * FROM usp_run_auto_check(@id, @actor);`
          : `EXEC dbo.usp_run_auto_check @version_id=@id, @actor_user_id=@actor;`,
      );
      const after = await req().input('id', sql.BigInt, id).query(`
        SELECT kv.auto_check_result AS result, kv.auto_check_note AS note, kv.effective_from AS "effectiveFrom",
               dm.code AS "domainCode"
        FROM ${d.tbl('knowledge_version')} kv
        JOIN ${d.tbl('knowledge_item')} ki ON ki.id=kv.item_id
        JOIN ${d.tbl('domain')} dm ON dm.id=ki.domain_id
        WHERE kv.id=@id;
      `);
      const row = after.recordset[0] as { result: string; note: string | null; effectiveFrom: unknown; domainCode: string };
      let result = String(row.result || 'khong_dat');
      let note = String(row.note ?? '');
      const missing = await this.missingForApproval(req, id);
      if (missing.length) {
        result = 'khong_dat';
        note = `LỖI: Còn thiếu ${missing.join(', ')}; ${note}`.slice(0, 2000);
        await req().input('id', sql.BigInt, id).input('r', sql.NVarChar(16), result).input('n', sql.NVarChar(2000), note)
          .query(`UPDATE ${d.tbl('knowledge_version')} SET auto_check_result=@r, auto_check_note=@n WHERE id=@id;`);
      }

      const src = await req().input('id', sql.BigInt, id).query(`
        SELECT COALESCE(ss.captured_url, s.canonical_url) AS url, s.trust_tier AS tier
        FROM ${d.tbl('knowledge_version_source')} kvs
        JOIN ${d.tbl('source_snapshot')} ss ON ss.id=kvs.snapshot_id
        JOIN ${d.tbl('source')} s ON s.id=ss.source_id
        WHERE kvs.version_id=@id ORDER BY s.trust_tier, kvs.snapshot_id;
      `);
      const sources = src.recordset as Array<{ url: string | null; tier: number }>;
      const pend = await req().query(d.isPg
        ? `SELECT to_regclass('pending_document_relation') IS NOT NULL AS "ok";`
        : `SELECT CASE WHEN OBJECT_ID(N'dbo.pending_document_relation', N'U') IS NULL THEN 0 ELSE 1 END AS "ok";`);
      let affectedCount = 0;
      if (pend.recordset[0]?.ok === true || Number(pend.recordset[0]?.ok) === 1) {
        const c = await req().input('id', sql.BigInt, id).query(
          `SELECT COUNT(*) AS n FROM ${d.tbl('pending_document_relation')} WHERE version_id=@id AND applied_at IS NULL;`);
        affectedCount = Number(c.recordset[0]?.n ?? 0);
      }
      const unit = await req().input('id', sql.BigInt, id).query(
        `SELECT COUNT(*) AS n FROM ${d.tbl('item_scope')} WHERE version_id=@id AND scope_kind='unit';`);
      const eff = row.effectiveFrom instanceof Date
        ? `${row.effectiveFrom.getFullYear()}-${String(row.effectiveFrom.getMonth() + 1).padStart(2, '0')}-${String(row.effectiveFrom.getDate()).padStart(2, '0')}`
        : String(row.effectiveFrom ?? '').slice(0, 10);
      // Ở bản nháp, nguồn luôn "chưa xác minh" (Kiểm duyệt viên xác minh ở bước sau), nên cảnh báo này
      // không tính khi phân loại; mọi cảnh báo khác vẫn đẩy bài sang luồng xác minh.
      // Văn bản căn cứ nhập mới cùng bài (còn bản nháp, chưa có hiệu lực xác định) được công bố cùng bài ở bước 4,
      // nên cảnh báo "căn cứ chưa công bố" khi đó không phải dấu hiệu rủi ro. Căn cứ đã công bố mà hết hiệu lực một phần
      // hoặc chưa xác định hiệu lực thì vẫn tính.
      const basisRisk = await req().input('id', sql.BigInt, id).query(`
        SELECT COUNT(*) AS n FROM ${d.tbl('knowledge_basis_document')} kb
        JOIN ${d.tbl('legal_document')} ld ON ld.id=kb.legal_document_id
        WHERE kb.knowledge_version_id=@id
          AND (ld.validity_status='het_hieu_luc_mot_phan'
               OR (ld.editorial_status='published' AND ld.validity_status='chua_xac_dinh'));
      `);
      let otherWarnings = note.replace(/^.*?CẢNH BÁO:\s*/s, '').replace('Có nguồn chưa được xác minh hoặc đã hết hạn xác minh;', '');
      if (!Number(basisRisk.recordset[0]?.n ?? 0)) {
        otherWarnings = otherWarnings.replace('Căn cứ pháp lý hết hiệu lực một phần, chưa xác định hiệu lực hoặc chưa được công bố;', '');
      }
      otherWarnings = otherWarnings.trim();
      const statusForRisk = result === 'canh_bao' && !otherWarnings ? 'dat' : result;
      const risk = classify({
        domainCode: row.domainCode,
        sourceUrl: sources[0]?.url ?? '',
        isStateSource: sources.length > 0 && sources.some(x => Number(x.tier) <= 2),
        autoCheckStatus: statusForRisk,
        affectedCount,
        effectiveFrom: eff,
        scopeOutsideHcm: Number(unit.recordset[0]?.n ?? 0) > 0,
        today: new Date().toISOString().slice(0, 10),
      });
      // Còn cảnh báo hoặc lỗi thì không bao giờ đi luồng nhanh (cùng quy tắc với usp_classify_knowledge_version).
      const riskLevel = statusForRisk === 'dat' ? risk.riskLevel : 'cao';
      const reviewTrack = riskLevel === 'cao' ? 'xac_minh' : risk.reviewTrack;
      await req().input('id', sql.BigInt, id).input('risk', sql.NVarChar(20), riskLevel)
        .input('track', sql.NVarChar(20), reviewTrack).input('actor', sql.BigInt, actor.id)
        .query(`
          UPDATE ${d.tbl('knowledge_version')}
          SET risk_level=@risk, review_track=@track, classified_by=@actor, classified_at=${d.now}
          WHERE id=@id;
        `);
      await req().input('ver', sql.BigInt, id).input('actor', sql.BigInt, actor.id)
        .input('note', sql.NVarChar(1000), `${riskLevel}/${reviewTrack}: ${risk.reasons.join('; ')}`.slice(0, 1000))
        .query(`
          INSERT INTO ${d.tbl('moderation_event')}(version_id, actor_id, action, from_status, to_status, reason_note, occurred_at)
          VALUES (@ver, @actor, 'classify', 'draft', 'draft', @note, ${d.now});
        `);
      return {
        report: { passed: result !== 'khong_dat', status: result, note, missing },
        risk: { ...risk, riskLevel, reviewTrack },
        saved: { versionId: id, riskLevel, reviewTrack, autoCheckResult: result },
      };
    });
  }

  // Đồng bộ phân loại rủi ro & phân luồng cho các phiên bản 'review' cũ bị thiếu review_track hoặc risk_level.
  // An toàn, idempotent, tái sử dụng đúng classify() từ AutoCheckService.
  // Không thay đổi nội dung, phiên bản, người tạo, lịch sử chỉnh sửa hoặc thời gian gửi duyệt ban đầu.
  async syncUnroutedReviewVersions(
    actor: Identity,
    classify: (input: Record<string, unknown>) => { riskLevel: 'thap' | 'cao'; reviewTrack: 'nhanh' | 'xac_minh'; reasons: string[] },
  ) {
    if (!hasRole(actor, REVIEWERS) && !hasRole(actor, PUBLISHERS) && !hasRole(actor, ADMIN_ROLE)) {
      throw new ForbiddenException('Chỉ Kiểm duyệt viên, Người phê duyệt hoặc Admin mới được đồng bộ phân luồng.');
    }
    const d = this.db.dialect;
    const rowsRes = await this.db.request().query(`
      SELECT kv.id, kv.effective_from AS "effectiveFrom", dm.code AS "domainCode",
             kv.review_track AS "reviewTrack", kv.risk_level AS "riskLevel",
             kv.auto_check_result AS "autoCheckResult", kv.auto_check_note AS "autoCheckNote"
      FROM ${d.tbl('knowledge_version')} kv
      JOIN ${d.tbl('knowledge_item')} ki ON ki.id = kv.item_id AND ki.deleted_at IS NULL
      JOIN ${d.tbl('domain')} dm ON dm.id = ki.domain_id
      WHERE kv.editorial_status = 'review'
        AND (kv.review_track IS NULL OR kv.review_track = '' OR kv.risk_level IS NULL OR kv.risk_level = '')
      ORDER BY kv.id ASC;
    `);
    const rows = rowsRes.recordset as Array<{
      id: number | string;
      effectiveFrom: unknown;
      domainCode: string;
      reviewTrack: string | null;
      riskLevel: string | null;
      autoCheckResult: string | null;
      autoCheckNote: string | null;
    }>;
    let fastTrack = 0;
    let verifyTrack = 0;
    const details: Array<{ versionId: number; riskLevel: string; reviewTrack: string; reason: string }> = [];

    for (const r of rows) {
      const id = Number(r.id);
      let riskLevel: 'thap' | 'cao' = 'cao';
      let reviewTrack: 'nhanh' | 'xac_minh' = 'xac_minh';
      let reason = '';
      let autoResult = r.autoCheckResult || 'canh_bao';
      let autoNote = r.autoCheckNote || '';

      await this.db.transaction(async (req) => {
        // Kiểm tra hoạt động kiểm duyệt trước đó — nếu có thì giữ nguyên luồng xác minh để bảo toàn kết quả.
        const actRes = await req().input('id', sql.BigInt, id).query(`
          SELECT COUNT(*) AS n FROM ${d.tbl('moderation_event')}
          WHERE version_id=@id AND action IN ('approve','reject','content_check');
        `);
        const progRes = await req().input('id', sql.BigInt, id).query(`
          SELECT COUNT(*) AS n FROM ${d.tbl('review_checklist_progress')} WHERE version_id=@id;
        `).catch(() => ({ recordset: [{ n: 0 }] }));
        const hasReviewActivity = Number(actRes.recordset[0]?.n ?? 0) > 0 || Number(progRes.recordset[0]?.n ?? 0) > 0;

        if (hasReviewActivity) {
          riskLevel = 'cao';
          reviewTrack = 'xac_minh';
          reason = 'Đã có hoạt động kiểm duyệt trước đó — giữ nguyên luồng cần xác minh để bảo toàn kết quả.';
        } else {
          try {
            const missing = await this.missingForApproval(req, id);
            if (missing.length > 0) {
              riskLevel = 'cao';
              reviewTrack = 'xac_minh';
              autoResult = 'khong_dat';
              reason = `Thiếu thông tin bắt buộc (${missing.join(', ')}) — không chuyển thẳng sang phê duyệt.`;
              autoNote = `LỖI: Còn thiếu ${missing.join(', ')}`;
            } else {
              const srcRes = await req().input('id', sql.BigInt, id).query(`
                SELECT COALESCE(ss.captured_url, s.canonical_url) AS url, s.trust_tier AS tier
                FROM ${d.tbl('knowledge_version_source')} kvs
                JOIN ${d.tbl('source_snapshot')} ss ON ss.id=kvs.snapshot_id
                JOIN ${d.tbl('source')} s ON s.id=ss.source_id
                WHERE kvs.version_id=@id ORDER BY s.trust_tier, kvs.snapshot_id;
              `);
              const sources = srcRes.recordset as Array<{ url: string | null; tier: number }>;
              const unitRes = await req().input('id', sql.BigInt, id).query(
                `SELECT COUNT(*) AS n FROM ${d.tbl('item_scope')} WHERE version_id=@id AND scope_kind='unit';`,
              );
              const eff = r.effectiveFrom instanceof Date
                ? `${r.effectiveFrom.getFullYear()}-${String(r.effectiveFrom.getMonth() + 1).padStart(2, '0')}-${String(r.effectiveFrom.getDate()).padStart(2, '0')}`
                : String(r.effectiveFrom ?? '').slice(0, 10);
              const risk = classify({
                domainCode: r.domainCode,
                sourceUrl: sources[0]?.url ?? '',
                trustTier: Number(sources[0]?.tier ?? 3),
                autoCheckStatus: 'dat',
                effectiveFrom: eff || null,
                affectedDocumentCount: 0,
                scopeOutsideHcm: Number(unitRes.recordset[0]?.n ?? 0) > 0,
                today: new Date().toISOString().slice(0, 10),
              });
              riskLevel = risk.riskLevel;
              reviewTrack = riskLevel === 'cao' ? 'xac_minh' : risk.reviewTrack;
              autoResult = reviewTrack === 'nhanh' ? 'dat' : 'canh_bao';
              reason = (risk.reasons || []).join('; ') || (reviewTrack === 'nhanh'
                ? 'Nguồn chính thức, dữ liệu đầy đủ, không phát hiện dấu hiệu rủi ro.'
                : 'Cần xác minh bổ sung trước khi chuyển phê duyệt.');
              autoNote = `Đồng bộ phân luồng tự động: ${reason}`.slice(0, 2000);
            }
          } catch (err) {
            riskLevel = 'cao';
            reviewTrack = 'xac_minh';
            autoResult = 'canh_bao';
            reason = `Chưa đủ cơ sở đánh giá tự động (${err instanceof Error ? err.message : String(err)}) — chuyển sang luồng xác minh.`;
            autoNote = reason.slice(0, 2000);
          }
        }

        await req()
          .input('id', sql.BigInt, id)
          .input('risk', sql.NVarChar(20), riskLevel)
          .input('track', sql.NVarChar(24), reviewTrack)
          .input('res', sql.NVarChar(16), autoResult)
          .input('note', sql.NVarChar(2000), autoNote)
          .input('actor', sql.BigInt, actor.id)
          .query(`
            UPDATE ${d.tbl('knowledge_version')}
            SET risk_level=@risk, review_track=@track,
                auto_check_result=@res, auto_check_note=@note,
                classified_by=@actor, classified_at=${d.now}
            WHERE id=@id AND editorial_status='review';
          `);
        await req()
          .input('id', sql.BigInt, id)
          .input('actor', sql.BigInt, actor.id)
          .input('note', sql.NVarChar(1000), `${riskLevel}/${reviewTrack}: Đồng bộ phân luồng dữ liệu cũ: ${reason}`.slice(0, 1000))
          .query(`
            INSERT INTO ${d.tbl('moderation_event')}(version_id, actor_id, action, from_status, to_status, reason_note, occurred_at)
            VALUES (@id, @actor, 'classify', 'review', 'review', @note, ${d.now});
          `);
      });

      const finalTrack: string = reviewTrack;
      if (finalTrack === 'nhanh') fastTrack++;
      else verifyTrack++;
      details.push({ versionId: id, riskLevel, reviewTrack, reason });
    }

    return { ok: true, totalFound: rows.length, updated: details.length, fastTrack, verifyTrack, details };
  }
}
