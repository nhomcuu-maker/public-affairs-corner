import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import * as fs from 'node:fs';
import * as path from 'node:path';
import * as sql from '../database/db-types';
import { DatabaseService } from '../database/database.service';

const DOMAIN_CODES = new Set(['', 'ADMIN', 'LEGAL', 'SCAM']);
// cho_xac_minh: chờ Kiểm duyệt viên (rủi ro cao). cho_phe_duyet: chờ Người phê duyệt
// (rủi ro thấp đi thẳng tới, hoặc đã được Kiểm duyệt viên xác minh).
const STATUSES = new Set([
  '', 'draft', 'review', 'rejected', 'approved', 'published', 'archived',
  'cho_xac_minh', 'cho_phe_duyet', 'da_phe_duyet', 'dang_xu_ly', 'withdrawn',
]);
const REVIEW_TRACKS = new Set(['', 'nhanh', 'xac_minh', 'fast_track', 'verify_track']);
const TRACK_ALIAS: Record<string, string> = { fast_track: 'nhanh', verify_track: 'xac_minh' };
const normalizeTrack = (v: unknown): string => {
  const s = String(v ?? '').trim().toLowerCase();
  return TRACK_ALIAS[s] ?? s;
};

function ensureVersionId(value: string): number {
  if (!/^[1-9]\d{0,14}$/.test(value)) throw new BadRequestException('Mã phiên bản không hợp lệ');
  const number = Number(value);
  if (!Number.isSafeInteger(number)) throw new BadRequestException('Mã phiên bản quá lớn');
  return number;
}

@Injectable()
export class AdminService {
  constructor(private readonly db: DatabaseService) {}

  async overview() {
    const d = this.db.dialect;
    const [result, activePubRes, withdrawnRes, itemCountsRes, unverifiedRes, dueRes, openIssuesRes, assistantFbRes, recentRes] = await Promise.all([
      this.db.request().query(`
        SELECT d.code AS "domainCode", kv.editorial_status AS "editorialStatus", COUNT(*) AS "itemCount"
        FROM ${d.tbl('knowledge_version')} kv
        JOIN ${d.tbl('knowledge_item')} ki ON ki.id=kv.item_id AND ki.deleted_at IS NULL
        JOIN ${d.tbl('domain')} d ON d.id=ki.domain_id
        GROUP BY d.code, kv.editorial_status
        ORDER BY d.code, kv.editorial_status;
      `),
      this.db.request().query(`
        SELECT COUNT(*) AS total
        FROM ${d.tbl('knowledge_version')} kv
        JOIN ${d.tbl('knowledge_item')} ki ON ki.id=kv.item_id AND ki.deleted_at IS NULL
        WHERE kv.editorial_status='published' AND kv.withdrawn_at IS NULL;
      `),
      this.db.request().query(`
        SELECT COUNT(*) AS total
        FROM ${d.tbl('knowledge_version')} kv
        JOIN ${d.tbl('knowledge_item')} ki ON ki.id=kv.item_id AND ki.deleted_at IS NULL
        WHERE kv.withdrawn_at IS NOT NULL OR kv.editorial_status='archived';
      `),
      this.db.request().query(`
        SELECT d.code AS "domainCode", COUNT(DISTINCT ki.id) AS "distinctItems"
        FROM ${d.tbl('knowledge_item')} ki
        JOIN ${d.tbl('domain')} d ON d.id=ki.domain_id
        WHERE ki.deleted_at IS NULL
        GROUP BY d.code;
      `),
      this.db.request().query(`
        SELECT COUNT(*) AS total FROM ${d.tbl('source_verification')} WHERE decision <> 'accepted';
      `).catch(() => ({ recordset: [{ total: 0 }] })),
      this.db.request().query(`
        SELECT COUNT(*) AS total FROM ${d.tbl('v_post_review_due')};
      `).catch(() => ({ recordset: [{ total: 0 }] })),
      this.db.request().query(`
        SELECT COUNT(*) AS total FROM ${d.tbl('content_report')} WHERE report_status IN ('pending','reviewing');
      `).catch(() => ({ recordset: [{ total: 0 }] })),
      this.db.request().query(`
        SELECT COUNT(*) AS total FROM ${d.tbl('assistant_feedback')} WHERE review_status='pending';
      `).catch(() => ({ recordset: [{ total: 0 }] })),
      this.db.request().query(`
        SELECT ${d.topHead(12)} me.id, me.version_id AS "versionId", ki.business_code AS "businessCode",
               kv.title, me.action, me.from_status AS "fromStatus", me.to_status AS "toStatus",
               me.occurred_at AS "occurredAt", au.display_name AS "actorName"
        FROM ${d.tbl('moderation_event')} me
        JOIN ${d.tbl('knowledge_version')} kv ON kv.id=me.version_id
        JOIN ${d.tbl('knowledge_item')} ki ON ki.id=kv.item_id AND ki.deleted_at IS NULL
        LEFT JOIN ${d.tbl('app_user')} au ON au.id=me.actor_id
        ORDER BY me.occurred_at DESC, me.id DESC ${d.limitTail(12)};
      `).catch(() => ({ recordset: [] })),
    ]);

    let openPublicFeedback = 0;
    try {
      const pubFb = await this.db.request().query(
        `SELECT COUNT(*) AS total FROM ${d.tbl('public_feedback')} WHERE status IN ('received','in_review');`
      );
      openPublicFeedback = Number((pubFb.recordset[0] as { total?: number })?.total ?? 0);
    } catch { /* public_feedback may not exist yet */ }

    let withdrawProposals = 0;
    try {
      const wp = await this.db.request().query(`
        SELECT COUNT(*) AS total FROM ${d.tbl('withdraw_proposal')} wp
        JOIN ${d.tbl('knowledge_version')} kv ON kv.id=wp.version_id
        WHERE wp.proposal_status='pending' AND kv.editorial_status='published' AND kv.withdrawn_at IS NULL;`);
      withdrawProposals = Number((wp.recordset[0] as { total?: number })?.total ?? 0);
    } catch { /* withdraw_proposal chưa có (chưa chạy tệp 19) */ }

    const rows = result.recordset as Array<{ domainCode: string; editorialStatus: string; itemCount: number }>;
    const byDomainVersions: Record<string, number> = { LEGAL: 0, ADMIN: 0, SCAM: 0 };
    const byStatus: Record<string, number> = { draft: 0, review: 0, rejected: 0, approved: 0, published: 0, archived: 0 };
    let totalVersions = 0;
    for (const r of rows) {
      const cnt = Number(r.itemCount || 0);
      totalVersions += cnt;
      byDomainVersions[r.domainCode] = (byDomainVersions[r.domainCode] || 0) + cnt;
      byStatus[r.editorialStatus] = (byStatus[r.editorialStatus] || 0) + cnt;
    }
    const byDomainItems: Record<string, number> = { LEGAL: 0, ADMIN: 0, SCAM: 0 };
    let totalItems = 0;
    for (const r of itemCountsRes.recordset as Array<{ domainCode: string; distinctItems: number }>) {
      const cnt = Number(r.distinctItems || 0);
      totalItems += cnt;
      byDomainItems[r.domainCode] = (byDomainItems[r.domainCode] || 0) + cnt;
    }

    const publishedActive = Number((activePubRes.recordset[0] as { total?: number })?.total ?? 0);
    const withdrawnCount = Number((withdrawnRes.recordset[0] as { total?: number })?.total ?? 0);

    return {
      database: 'GocDanSinh',
      rows,
      totalItems,
      totalVersions,
      publishedActive,
      withdrawnCount,
      byDomainItems,
      byDomainVersions,
      byStatus,
      pendingCounts: {
        unverifiedSources: Number((unverifiedRes.recordset[0] as { total?: number })?.total ?? 0),
        duePostReview: Number((dueRes.recordset[0] as { total?: number })?.total ?? 0),
        openContentReports: Number((openIssuesRes.recordset[0] as { total?: number })?.total ?? 0),
        openPublicFeedback,
        openAssistantFeedback: Number((assistantFbRes.recordset[0] as { total?: number })?.total ?? 0),
        withdrawProposals,
      },
      recentActivity: recentRes.recordset,
      notice: 'Số "Đang công bố" chỉ tính phiên bản editorial_status=published và chưa bị gỡ (withdrawn_at IS NULL), khớp 100% với Quản lý RAG.',
    };
  }

  async intakeOptions() {
    const d = this.db.dialect;
    const [orgs, cats, docs, units, procs] = await Promise.all([
      this.db.request().query(`SELECT id, name, organization_code AS code FROM ${d.tbl('organization')} ORDER BY id;`),
      this.db.request().query(`
        SELECT c.id, d.code AS "domainCode", c.code, c.name
        FROM ${d.tbl('category')} c
        JOIN ${d.tbl('domain')} d ON d.id=c.domain_id
        WHERE c.is_active=${d.isPg ? 'TRUE' : '1'}
        ORDER BY c.id;
      `),
      this.db.request().query(`
        SELECT id, document_number AS "documentNumber", title
        FROM ${d.tbl('legal_document')}
        ORDER BY id DESC;
      `),
      this.db.request().query(`
        SELECT id, official_code AS "officialCode", name, level AS "unitLevel"
        FROM ${d.tbl('admin_unit')}
        WHERE parent_id IS NULL
        ORDER BY name;
      `).catch(() => ({ recordset: [] })),
      this.db.request().query(`
        SELECT ki.id AS "itemId", ki.business_code AS "businessCode", ki.canonical_title AS title
        FROM ${d.tbl('knowledge_item')} ki
        JOIN ${d.tbl('domain')} d ON d.id=ki.domain_id
        WHERE d.code='ADMIN' AND ki.deleted_at IS NULL
        ORDER BY ki.business_code;
      `).catch(() => ({ recordset: [] })),
    ]);
    if (units.recordset.length === 0) {
      try {
        const raw = fs.readFileSync(path.join(process.cwd(), 'data', 'tinh_thanh_2025.json'), 'utf8');
        const cat = JSON.parse(raw) as { effectiveFrom?: string; provinces?: Array<{ code: string; name: string }> };
        const eff = cat.effectiveFrom || '2025-07-01';
        for (const p of cat.provinces || []) {
          await this.db
            .request()
            .input('code', sql.NVarChar(20), p.code)
            .input('name', sql.NVarChar(200), p.name)
            .input('eff', sql.Date, eff)
            .query(
              d.isPg
                ? `INSERT INTO admin_unit(official_code, name, level, parent_id, valid_from, valid_to) VALUES (@code, @name, 'tinh', NULL, @eff, NULL) ON CONFLICT (official_code, valid_from) DO NOTHING;`
                : `IF NOT EXISTS (SELECT 1 FROM dbo.admin_unit WHERE official_code=@code AND valid_from=@eff) INSERT INTO dbo.admin_unit(official_code, name, level, parent_id, valid_from, valid_to) VALUES (@code, @name, N'tinh', NULL, @eff, NULL);`,
            )
            .catch(() => {});
        }
        const reUnits = await this.db.request().query(`
          SELECT id, official_code AS "officialCode", name, level AS "unitLevel"
          FROM ${d.tbl('admin_unit')}
          WHERE parent_id IS NULL
          ORDER BY name;
        `).catch(() => ({ recordset: [] }));
        units.recordset = reUnits.recordset;
      } catch {
        // Fallback silently if catalog file is unavailable
      }
    }
    return {
      organizations: orgs.recordset,
      categories: cats.recordset,
      documents: docs.recordset,
      adminUnits: units.recordset,
      procedures: procs.recordset,
    };
  }

  async postReviewReport() {
    const d = this.db.dialect;
    await this.db.request().query(
      d.isPg ? `SELECT usp_refresh_legal_validity(NULL);` : `EXEC dbo.usp_refresh_legal_validity @as_of=NULL;`
    ).catch(() => {});
    const [dueRes, repRes] = await Promise.all([
      this.db.request().query(`
        SELECT v.target_kind AS "targetKind", v.target_id AS "targetId", v.target_title AS "targetTitle",
               v.due_on AS "dueOn", v.open_notices AS "openNotices",
               CASE WHEN v.target_kind='knowledge_version' THEN v.target_id
                    ELSE (SELECT ${d.top1Head} kbd.knowledge_version_id FROM ${d.tbl('knowledge_basis_document')} kbd WHERE kbd.legal_document_id=v.target_id ORDER BY kbd.knowledge_version_id DESC ${d.limit1Tail})
               END AS "versionId"
        FROM ${d.tbl('v_post_review_due')} v
        ORDER BY v.due_on ASC;
      `),
      this.db.request().query(`
        SELECT cr.id, cr.version_id AS "versionId", cr.reason_kind AS "reasonKind",
               cr.report_text AS "reportText", cr.report_status AS "reportStatus", cr.created_at AS "createdAt"
        FROM ${d.tbl('content_report')} cr
        WHERE cr.report_status IN ('pending', 'reviewing')
        ORDER BY cr.created_at DESC;
      `),
    ]);
    return {
      generatedAt: new Date().toISOString(),
      totalDue: dueRes.recordset.length,
      dueItems: dueRes.recordset,
      pendingReports: repRes.recordset,
    };
  }

  async list(params: { domain?: string; status?: string; q?: string; page?: string; reviewTrack?: string; grouped?: string; sort?: string }) {
    const domain = (params.domain ?? '').trim().toUpperCase();
    const status = (params.status ?? '').trim().toLowerCase();
    const rawTrack = (params.reviewTrack ?? '').trim().toLowerCase();
    const query = (params.q ?? '').trim();
    const grouped = params.grouped === '1' || params.grouped === 'true';
    const sort = (params.sort ?? '').trim().toLowerCase();
    const p = params.page ?? '1';
    if (!DOMAIN_CODES.has(domain) || !STATUSES.has(status) || !REVIEW_TRACKS.has(rawTrack)) throw new BadRequestException('Bộ lọc không hợp lệ');
    const reviewTrack = TRACK_ALIAS[rawTrack] ?? rawTrack;
    if (query.length > 100) throw new BadRequestException('Từ khóa dài quá 100 ký tự');
    if (!/^[1-9]\d{0,3}$/.test(p)) throw new BadRequestException('Trang không hợp lệ');
    const page = Number(p);
    const size = 20;
    const offset = (page - 1) * size;
    // Search is fully parameterized; SQL wildcard characters are escaped.
    const pattern = '%' + query.replace(/~/g, '~~').replace(/%/g, '~%').replace(/_/g, '~_').replace(/\[/g, '~[') + '%';
    const d = this.db.dialect;
    if (grouped) {
      const orderByGrouped =
        sort === 'edited_desc'
          ? (d.isPg
              ? `(SELECT MAX(kv2.last_edited_at) FROM knowledge_version kv2 WHERE kv2.item_id=ki.id) DESC NULLS LAST, ki.id DESC`
              : `CASE WHEN (SELECT MAX(kv2.last_edited_at) FROM dbo.knowledge_version kv2 WHERE kv2.item_id=ki.id) IS NULL THEN 1 ELSE 0 END, (SELECT MAX(kv2.last_edited_at) FROM dbo.knowledge_version kv2 WHERE kv2.item_id=ki.id) DESC, ki.id DESC`)
          : sort === 'edited_asc'
            ? (d.isPg
                ? `(SELECT MAX(kv2.last_edited_at) FROM knowledge_version kv2 WHERE kv2.item_id=ki.id) ASC NULLS LAST, ki.id DESC`
                : `CASE WHEN (SELECT MAX(kv2.last_edited_at) FROM dbo.knowledge_version kv2 WHERE kv2.item_id=ki.id) IS NULL THEN 1 ELSE 0 END, (SELECT MAX(kv2.last_edited_at) FROM dbo.knowledge_version kv2 WHERE kv2.item_id=ki.id) ASC, ki.id DESC`)
            : `(SELECT MAX(kv2.created_at) FROM ${d.tbl('knowledge_version')} kv2 WHERE kv2.item_id=ki.id) DESC, ki.id DESC`;
      const itemRes = await this.db.request()
        .input('domain', sql.NVarChar(24), domain)
        .input('status', sql.NVarChar(24), status)
        .input('reviewTrack', sql.NVarChar(24), reviewTrack)
        .input('needle', sql.NVarChar(220), pattern)
        .input('offset', sql.Int, offset)
        .input('size', sql.Int, size)
        .query(`
          SELECT ki.id AS "itemId", ki.business_code AS "businessCode",
                 d.code AS "domainCode", ki.kind,
                 COUNT(*) OVER () AS "totalCount"
          FROM ${d.tbl('knowledge_item')} ki
          JOIN ${d.tbl('domain')} d ON d.id=ki.domain_id
          WHERE ki.deleted_at IS NULL
            AND (@domain='' OR d.code=@domain)
            AND EXISTS (
              SELECT 1 FROM ${d.tbl('knowledge_version')} kv
              WHERE kv.item_id=ki.id
                AND (@status='' OR kv.editorial_status=@status
                     OR (@status='cho_xac_minh' AND kv.editorial_status='review' AND COALESCE(kv.review_track,'xac_minh')='xac_minh')
                     OR (@status='cho_phe_duyet' AND (kv.editorial_status='approved'
                                                      OR (kv.editorial_status='review' AND kv.review_track='nhanh'))))
                AND (@reviewTrack='' OR kv.review_track=@reviewTrack)
                AND (@needle='%%' OR ki.business_code ${d.like} @needle ESCAPE '~'
                     OR kv.title ${d.like} @needle ESCAPE '~')
            )
          ORDER BY ${orderByGrouped}
          ${d.paginate('@offset', '@size')};
        `);
      const total = Number(itemRes.recordset[0]?.totalCount ?? 0);
      const itemIds = (itemRes.recordset as Array<{ itemId: number }>).map(r => Number(r.itemId)).filter(n => Number.isSafeInteger(n) && n > 0);
      if (!itemIds.length) {
        return { page, pageSize: size, total, grouped: true, items: [] };
      }
      const inList = itemIds.join(',');
      const versRes = await this.db.request().query(`
        SELECT kv.id AS "versionId", kv.item_id AS "itemId", kv.version_no AS "versionNo",
               kv.title, kv.summary, kv.editorial_status AS "editorialStatus",
               kv.withdrawn_at AS "withdrawnAt", kv.review_track AS "reviewTrack",
               kv.risk_level AS "riskLevel", kv.created_at AS "createdAt",
               kv.published_at AS "publishedAt", kv.supersedes_version_id AS "supersedesVersionId",
               kv.last_edited_at AS "lastEditedAt"
        FROM ${d.tbl('knowledge_version')} kv
        WHERE kv.item_id IN (${inList})
        ORDER BY kv.version_no DESC, kv.id DESC;
      `);
      const byItem = new Map<number, Array<Record<string, unknown>>>();
      for (const v of versRes.recordset as Array<Record<string, unknown>>) {
        // Ẩn bản nháp chưa từng công bố đã xóa mềm (editorial_status='archived' AND published_at IS NULL).
        // Không ẩn lịch sử các phiên bản đã từng công bố.
        if (String(v.editorialStatus) === 'archived' && !v.publishedAt) continue;
        const iid = Number(v.itemId);
        const listForItem = byItem.get(iid) ?? [];
        listForItem.push({ ...v, reviewTrack: normalizeTrack(v.reviewTrack) });
        byItem.set(iid, listForItem);
      }
      const items = (itemRes.recordset as Array<{ itemId: number; businessCode: string; domainCode: string; kind: string }>).map(it => {
        const vers = byItem.get(Number(it.itemId)) ?? [];
        const publishedVersion = vers.find(v => v.editorialStatus === 'published' && !v.withdrawnAt) ?? null;
        const workingVersion = vers.find(v => ['draft', 'rejected', 'review', 'approved'].includes(String(v.editorialStatus))) ?? null;
        const primary = publishedVersion ?? workingVersion ?? vers[0] ?? {};
        let latestEditedAt: string | null = null;
        let latestMs = -1;
        for (const v of vers) {
          if (!v.lastEditedAt) continue;
          const ms = Date.parse(String(v.lastEditedAt));
          if (Number.isFinite(ms) && ms > latestMs) {
            latestMs = ms;
            latestEditedAt = new Date(ms).toISOString();
          }
        }
        return {
          ...primary,
          itemId: Number(it.itemId),
          businessCode: it.businessCode,
          domainCode: it.domainCode,
          kind: it.kind,
          versionCount: vers.length,
          publishedVersion,
          workingVersion,
          lastEditedAt: latestEditedAt,
          versions: vers,
        };
      });
      return { page, pageSize: size, total, grouped: true, items };
    }
    const request = this.db.request()
      .input('domain', sql.NVarChar(24), domain)
      .input('status', sql.NVarChar(24), status)
      .input('reviewTrack', sql.NVarChar(24), reviewTrack)
      .input('needle', sql.NVarChar(220), pattern)
      .input('offset', sql.Int, offset)
      .input('size', sql.Int, size);
    const result = await request.query(`
      SELECT kv.id AS "versionId", ki.id AS "itemId", ki.business_code AS "businessCode",
             d.code AS "domainCode", ki.kind, kv.title, kv.summary,
             kv.version_no AS "versionNo", kv.editorial_status AS "editorialStatus",
             kv.withdrawn_at AS "withdrawnAt",
             kv.last_edited_at AS "lastEditedAt",
             kv.publisher_approved_by AS "publisherApprovedBy",
             kv.publisher_approved_at AS "publisherApprovedAt",
             kv.review_track AS "reviewTrack", kv.risk_level AS "riskLevel",
             kv.created_at AS "createdAt",
             COUNT(*) OVER () AS "totalCount"
      FROM ${d.tbl('knowledge_version')} kv
      JOIN ${d.tbl('knowledge_item')} ki ON ki.id=kv.item_id AND ki.deleted_at IS NULL
      JOIN ${d.tbl('domain')} d ON d.id=ki.domain_id
      WHERE (@domain='' OR d.code=@domain)
        AND (@status='' OR kv.editorial_status=@status
             OR (@status='cho_xac_minh' AND kv.editorial_status='review' AND COALESCE(kv.review_track,'xac_minh')='xac_minh')
             OR (@status='cho_phe_duyet' AND ((kv.editorial_status='approved' AND kv.publisher_approved_at IS NULL)
                                              OR (kv.editorial_status='review' AND kv.review_track='nhanh')))
             OR (@status='da_phe_duyet' AND kv.editorial_status='approved' AND kv.publisher_approved_at IS NOT NULL)
             OR (@status='dang_xu_ly' AND kv.editorial_status IN ('review','approved'))
             OR (@status='withdrawn' AND kv.editorial_status='published' AND kv.withdrawn_at IS NOT NULL))
        AND (@reviewTrack='' OR kv.review_track=@reviewTrack)
        AND (@needle='%%' OR ki.business_code ${d.like} @needle ESCAPE '~'
             OR kv.title ${d.like} @needle ESCAPE '~')
      ORDER BY CASE WHEN @status='published' THEN COALESCE(kv.published_at, kv.created_at) ELSE kv.created_at END DESC, kv.id DESC
      ${d.paginate('@offset', '@size')};
    `);
    return {
      page, pageSize: size,
      total: Number(result.recordset[0]?.totalCount ?? 0),
      items: result.recordset.map(({ totalCount, ...record }) => ({
        ...record,
        reviewTrack: normalizeTrack(record.reviewTrack),
      })),
    };
  }

  // Số lượng thống nhất cho cả sidebar (Cấp 1) và các tab bên trong (Cấp 2), lấy trực tiếp từ CSDL.
  async navCounts() {
    const d = this.db.dialect;
    const [domainRes, statusRes, propRes, postRevRes, repRes] = await Promise.all([
      // Tài liệu gốc theo lĩnh vực (không đếm trùng phiên bản)
      this.db.request().query(`
        SELECT dmn.code AS "domainCode", COUNT(DISTINCT ki.id) AS n
        FROM ${d.tbl('knowledge_item')} ki
        JOIN ${d.tbl('domain')} dmn ON dmn.id = ki.domain_id
        WHERE ki.deleted_at IS NULL
        GROUP BY dmn.code;
      `),
      // Số phiên bản theo trạng thái nghiệp vụ (không đếm trùng)
      this.db.request().query(`
        SELECT
          SUM(CASE WHEN kv.editorial_status='draft' THEN 1 ELSE 0 END) AS draft,
          SUM(CASE WHEN kv.editorial_status='rejected' THEN 1 ELSE 0 END) AS rejected,
          SUM(CASE WHEN kv.editorial_status IN ('review','approved') THEN 1 ELSE 0 END) AS "dangXuLy",
          SUM(CASE WHEN kv.editorial_status='review' AND COALESCE(kv.review_track,'xac_minh')='xac_minh' THEN 1 ELSE 0 END) AS "choKiemDuyet",
          SUM(CASE WHEN (kv.editorial_status='approved' AND kv.publisher_approved_at IS NULL)
                     OR (kv.editorial_status='review' AND kv.review_track='nhanh') THEN 1 ELSE 0 END) AS "choPheDuyet",
          SUM(CASE WHEN kv.editorial_status='approved' AND kv.publisher_approved_at IS NOT NULL THEN 1 ELSE 0 END) AS "daPheDuyet",
          SUM(CASE WHEN kv.editorial_status='published' AND kv.withdrawn_at IS NULL THEN 1 ELSE 0 END) AS "daCongBo",
          SUM(CASE WHEN kv.editorial_status='published' AND kv.withdrawn_at IS NOT NULL THEN 1 ELSE 0 END) AS "daGoCongBo"
        FROM ${d.tbl('knowledge_version')} kv
        JOIN ${d.tbl('knowledge_item')} ki ON ki.id = kv.item_id AND ki.deleted_at IS NULL;
      `),
      this.db.request().query(`
        SELECT COUNT(*) AS n FROM ${d.tbl('withdraw_proposal')} WHERE proposal_status='pending';
      `).catch(() => ({ recordset: [{ n: 0 }] })),
      this.db.request().query(
        d.isPg
          ? `SELECT
               SUM(CASE WHEN kv.next_review_at > CURRENT_DATE AND kv.next_review_at <= CURRENT_DATE + INTERVAL '30 days' THEN 1 ELSE 0 END) AS upcoming,
               SUM(CASE WHEN kv.next_review_at = CURRENT_DATE THEN 1 ELSE 0 END) AS due,
               SUM(CASE WHEN kv.next_review_at < CURRENT_DATE THEN 1 ELSE 0 END) AS overdue
             FROM knowledge_version kv
             JOIN knowledge_item ki ON ki.id=kv.item_id AND ki.deleted_at IS NULL
             WHERE kv.editorial_status='published' AND kv.withdrawn_at IS NULL AND kv.next_review_at IS NOT NULL;`
          : `SELECT
               SUM(CASE WHEN kv.next_review_at > CAST(SYSUTCDATETIME() AS DATE) AND kv.next_review_at <= DATEADD(DAY, 30, CAST(SYSUTCDATETIME() AS DATE)) THEN 1 ELSE 0 END) AS upcoming,
               SUM(CASE WHEN kv.next_review_at = CAST(SYSUTCDATETIME() AS DATE) THEN 1 ELSE 0 END) AS due,
               SUM(CASE WHEN kv.next_review_at < CAST(SYSUTCDATETIME() AS DATE) THEN 1 ELSE 0 END) AS overdue
             FROM dbo.knowledge_version kv
             JOIN dbo.knowledge_item ki ON ki.id=kv.item_id AND ki.deleted_at IS NULL
             WHERE kv.editorial_status=N'published' AND kv.withdrawn_at IS NULL AND kv.next_review_at IS NOT NULL;`,
      ).catch(() => ({ recordset: [{ upcoming: 0, due: 0, overdue: 0 }] })),
      this.db.request().query(`
        SELECT COUNT(*) AS n FROM ${d.tbl('content_report')} WHERE report_status IN ('new','open','pending','reviewing');
      `).catch(() => ({ recordset: [{ n: 0 }] })),
    ]);

    const byDomain: Record<string, number> = { LEGAL: 0, ADMIN: 0, SCAM: 0 };
    let totalItems = 0;
    for (const r of domainRes.recordset as Array<{ domainCode?: string; n?: number | string }>) {
      const code = String(r.domainCode ?? '').toUpperCase();
      const cnt = Number(r.n ?? 0);
      byDomain[code] = cnt;
      totalItems += cnt;
    }
    const st = (statusRes.recordset[0] ?? {}) as Record<string, unknown>;
    const draft = Number(st.draft ?? 0);
    const rejected = Number(st.rejected ?? 0);
    const dangXuLy = Number(st.dangXuLy ?? 0);
    const choKiemDuyet = Number(st.choKiemDuyet ?? 0);
    const choPheDuyet = Number(st.choPheDuyet ?? 0);
    const daPheDuyet = Number(st.daPheDuyet ?? 0);
    const daCongBo = Number(st.daCongBo ?? 0);
    const daGoCongBo = Number(st.daGoCongBo ?? 0);
    const deXuatGo = Number(propRes.recordset[0]?.n ?? 0);
    const prRow = (postRevRes.recordset[0] ?? {}) as Record<string, unknown>;
    const upcoming = Number(prRow.upcoming ?? 0);
    const due = Number(prRow.due ?? 0);
    const overdue = Number(prRow.overdue ?? 0);
    const openReports = Number(repRes.recordset[0]?.n ?? 0);

    return {
      knowledge: {
        total: totalItems,
        LEGAL: byDomain.LEGAL ?? 0,
        ADMIN: byDomain.ADMIN ?? 0,
        SCAM: byDomain.SCAM ?? 0,
      },
      statuses: {
        draft,
        rejected,
        dangXuLy,
        daCongBo,
        daGoCongBo,
      },
      review: {
        choKiemDuyet,
        deXuatGo,
      },
      publisher: {
        choPheDuyet,
        daPheDuyet,
        daCongBo,
        deXuatGo,
        sidebarPending: choPheDuyet + daPheDuyet + deXuatGo,
      },
      adminWorkflowPending: choKiemDuyet + choPheDuyet + daPheDuyet + deXuatGo,
      validity: {
        upcoming,
        due,
        overdue,
        openReports,
      },
      validityPending: due + overdue + openReports,
    };
  }

  // Số lượng công việc thực tế cho 4 tab nghiệp vụ của Người phê duyệt (không bị ảnh hưởng bởi bộ lọc luồng).
  async publisherQueueCounts() {
    const d = this.db.dialect;
    const [pendingRes, approvedRes, publishedRes, propRes] = await Promise.all([
      this.db.request().query(`
        SELECT COUNT(*) AS n
        FROM ${d.tbl('knowledge_version')} kv
        JOIN ${d.tbl('knowledge_item')} ki ON ki.id=kv.item_id AND ki.deleted_at IS NULL
        WHERE (kv.editorial_status='approved' AND kv.publisher_approved_at IS NULL)
           OR (kv.editorial_status='review' AND kv.review_track='nhanh');
      `),
      this.db.request().query(`
        SELECT COUNT(*) AS n
        FROM ${d.tbl('knowledge_version')} kv
        JOIN ${d.tbl('knowledge_item')} ki ON ki.id=kv.item_id AND ki.deleted_at IS NULL
        WHERE kv.editorial_status='approved' AND kv.publisher_approved_at IS NOT NULL;
      `),
      this.db.request().query(`
        SELECT COUNT(*) AS n
        FROM ${d.tbl('knowledge_version')} kv
        JOIN ${d.tbl('knowledge_item')} ki ON ki.id=kv.item_id AND ki.deleted_at IS NULL
        WHERE kv.editorial_status='published' AND kv.withdrawn_at IS NULL;
      `),
      this.db.request().query(`
        SELECT COUNT(*) AS n
        FROM ${d.tbl('withdraw_proposal')} wp
        WHERE wp.proposal_status='pending';
      `).catch(() => ({ recordset: [{ n: 0 }] })),
    ]);
    return {
      choPheDuyet: Number(pendingRes.recordset[0]?.n ?? 0),
      daPheDuyet: Number(approvedRes.recordset[0]?.n ?? 0),
      daCongBo: Number(publishedRes.recordset[0]?.n ?? 0),
      deXuatGo: Number(propRes.recordset[0]?.n ?? 0),
    };
  }

  // Lịch sử xử lý tổng hợp cho tab "Lịch sử xử lý" của Người phê duyệt (tái sử dụng moderation_event).
  async publisherHistory(params: { action?: string; q?: string; from?: string; to?: string }) {
    const d = this.db.dialect;
    const action = (params.action ?? '').trim().toLowerCase();
    const allowedActions = new Set(['', 'approve', 'publish', 'reject', 'classify', 'withdraw', 'revise']);
    if (!allowedActions.has(action)) throw new BadRequestException('Bộ lọc kết quả xử lý không hợp lệ');
    const q = (params.q ?? '').trim();
    const pattern = '%' + q.replace(/~/g, '~~').replace(/%/g, '~%').replace(/_/g, '~_').replace(/\[/g, '~[') + '%';
    const fromDate = (params.from ?? '').trim();
    const toDate = (params.to ?? '').trim();
    const validDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s);
    const req = this.db.request()
      .input('act', sql.NVarChar(24), action)
      .input('needle', sql.NVarChar(220), pattern)
      .input('fromDt', sql.NVarChar(24), validDate(fromDate) ? `${fromDate}T00:00:00Z` : '')
      .input('toDt', sql.NVarChar(24), validDate(toDate) ? `${toDate}T23:59:59Z` : '');
    const dateCond = d.isPg
      ? `AND (@fromDt='' OR me.occurred_at >= @fromDt::timestamptz) AND (@toDt='' OR me.occurred_at <= @toDt::timestamptz)`
      : `AND (@fromDt='' OR me.occurred_at >= CONVERT(DATETIME2, @fromDt, 127)) AND (@toDt='' OR me.occurred_at <= CONVERT(DATETIME2, @toDt, 127))`;
    const res = await req.query(`
      SELECT ${d.topHead(150)}
             me.id AS "eventId", me.version_id AS "versionId",
             ki.business_code AS "businessCode", kv.title, dmn.code AS "domainCode",
             kv.version_no AS "versionNo", kv.editorial_status AS "currentStatus",
             kv.withdrawn_at AS "currentWithdrawnAt",
             me.action, me.from_status AS "fromStatus", me.to_status AS "toStatus",
             me.reason_note AS "reasonNote", me.occurred_at AS "occurredAt",
             au.display_name AS "actorName", me.actor_id AS "actorId"
      FROM ${d.tbl('moderation_event')} me
      JOIN ${d.tbl('knowledge_version')} kv ON kv.id=me.version_id
      JOIN ${d.tbl('knowledge_item')} ki ON ki.id=kv.item_id AND ki.deleted_at IS NULL
      JOIN ${d.tbl('domain')} dmn ON dmn.id=ki.domain_id
      LEFT JOIN ${d.tbl('app_user')} au ON au.id=me.actor_id
      WHERE me.action IN ('approve','publish','reject','classify','withdraw','revise')
        AND (@act='' OR me.action=@act)
        AND (@needle='%%' OR ki.business_code ${d.like} @needle ESCAPE '~' OR kv.title ${d.like} @needle ESCAPE '~')
        ${dateCond}
      ORDER BY me.occurred_at DESC, me.id DESC
      ${d.limitTail(150)};
    `);
    return { items: res.recordset };
  }

  // Giai đoạn 2: Báo cáo chất lượng dữ liệu (chỉ đọc — không tự động gộp, xóa hay suy diễn dữ liệu).
  async dataQualityReport() {
    const d = this.db.dialect;
    const [unroutedRes, unverifiedValRes, dupTitlesRes, incompleteProcRes, noCategoryRes] = await Promise.all([
      this.db.request().query(`
        SELECT COUNT(*) AS n
        FROM ${d.tbl('knowledge_version')} kv
        JOIN ${d.tbl('knowledge_item')} ki ON ki.id=kv.item_id AND ki.deleted_at IS NULL
        WHERE kv.editorial_status='review'
          AND (kv.review_track IS NULL OR kv.review_track='' OR kv.risk_level IS NULL OR kv.risk_level='');
      `).catch(() => ({ recordset: [{ n: 0 }] })),
      this.db.request().query(`
        SELECT COUNT(*) AS n
        FROM ${d.tbl('legal_document')}
        WHERE validity_status='chua_xac_dinh' OR validity_status IS NULL;
      `).catch(() => ({ recordset: [{ n: 0 }] })),
      this.db.request().query(`
        SELECT LOWER(TRIM(ki.canonical_title)) AS "normTitle", COUNT(*) AS "itemCount"
        FROM ${d.tbl('knowledge_item')} ki
        WHERE ki.deleted_at IS NULL AND ki.canonical_title IS NOT NULL
        GROUP BY LOWER(TRIM(ki.canonical_title))
        HAVING COUNT(*) > 1
        ORDER BY COUNT(*) DESC
        ${d.limitTail(50)};
      `).catch(() => ({ recordset: [] })),
      this.db.request().query(`
        SELECT kv.id AS "versionId", ki.business_code AS "businessCode", kv.title
        FROM ${d.tbl('knowledge_version')} kv
        JOIN ${d.tbl('knowledge_item')} ki ON ki.id=kv.item_id AND ki.deleted_at IS NULL
        JOIN ${d.tbl('domain')} dmn ON dmn.id=ki.domain_id AND dmn.code='ADMIN'
        LEFT JOIN ${d.tbl('procedure_detail')} pd ON pd.version_id=kv.id
        WHERE kv.editorial_status='published' AND kv.withdrawn_at IS NULL
          AND (pd.processing_time IS NULL OR TRIM(pd.processing_time)=''
               OR pd.eligibility_note IS NULL OR TRIM(pd.eligibility_note)='')
        ORDER BY kv.id DESC
        ${d.limitTail(50)};
      `).catch(() => ({ recordset: [] })),
      this.db.request().query(`
        SELECT COUNT(DISTINCT ki.id) AS n
        FROM ${d.tbl('knowledge_item')} ki
        LEFT JOIN ${d.tbl('item_category')} ic ON ic.item_id=ki.id
        LEFT JOIN ${d.tbl('category')} c ON c.id=ic.category_id
        WHERE ki.deleted_at IS NULL
          AND (ic.category_id IS NULL OR c.code IN ('LINH_VUC_KHAC','KHAC'));
      `).catch(() => ({ recordset: [{ n: 0 }] })),
    ]);
    return {
      unroutedReviewCount: Number(unroutedRes.recordset[0]?.n ?? 0),
      unverifiedValidityCount: Number(unverifiedValRes.recordset[0]?.n ?? 0),
      needsCategoryReviewCount: Number(noCategoryRes.recordset[0]?.n ?? 0),
      duplicateTitleGroups: dupTitlesRes.recordset,
      incompletePublishedProcedures: incompleteProcRes.recordset,
      generatedAt: new Date().toISOString(),
    };
  }

  // Rà soát các tài liệu gốc khác nhau có trùng tiêu đề để Admin xác minh thủ công (KHÔNG tự động gộp hay xóa).
  async duplicatesReport() {
    const d = this.db.dialect;
    const [multiWorkingRes, dupTitlesRes] = await Promise.all([
      this.db.request().query(`
        SELECT ki.id AS "itemId", ki.business_code AS "businessCode", ki.canonical_title AS title,
               COUNT(kv.id) AS "workingCount"
        FROM ${d.tbl('knowledge_item')} ki
        JOIN ${d.tbl('knowledge_version')} kv ON kv.item_id=ki.id
        WHERE ki.deleted_at IS NULL AND kv.editorial_status IN ('draft','rejected','review','approved')
        GROUP BY ki.id, ki.business_code, ki.canonical_title
        HAVING COUNT(kv.id) > 1
        ORDER BY ki.id DESC;
      `),
      this.db.request().query(`
        SELECT LOWER(TRIM(ki.canonical_title)) AS "normTitle", COUNT(*) AS "itemCount"
        FROM ${d.tbl('knowledge_item')} ki
        WHERE ki.deleted_at IS NULL AND ki.canonical_title IS NOT NULL
        GROUP BY LOWER(TRIM(ki.canonical_title))
        HAVING COUNT(*) > 1
        ORDER BY COUNT(*) DESC;
      `),
    ]);
    return {
      multipleWorkingVersions: multiWorkingRes.recordset,
      duplicateTitleGroups: dupTitlesRes.recordset,
      note: 'Hệ thống chỉ liệt kê để Admin xác minh thủ công, không tự động gộp hay xóa tài liệu.',
    };
  }

  async detail(id: string) {
    const d = this.db.dialect;
    const versionId = ensureVersionId(id);
    const mainResult = await this.db.request().input('id', sql.BigInt, versionId).query(`
      SELECT ${d.top1Head} kv.id AS "versionId", kv.item_id AS "itemId", kv.version_no AS "versionNo",
          kv.editorial_status AS "editorialStatus", kv.title, kv.summary,
          kv.body_markdown AS "bodyMarkdown", kv.effective_from AS "effectiveFrom",
          kv.effective_to AS "effectiveTo", kv.created_at AS "createdAt",
          kv.published_at AS "publishedAt", kv.withdrawn_at AS "withdrawnAt",
          kv.last_edited_at AS "lastEditedAt",
          (SELECT ${d.top1Head} e_au.display_name FROM ${d.tbl('moderation_event')} e_me
            JOIN ${d.tbl('app_user')} e_au ON e_au.id=e_me.actor_id
            WHERE e_me.version_id=kv.id AND e_me.action IN ('edit','revise')
            ORDER BY e_me.occurred_at DESC, e_me.id DESC ${d.limit1Tail}) AS "lastEditedByName",
          kv.supersedes_version_id AS "supersedesVersionId",
          kv.review_track AS "reviewTrack", kv.risk_level AS "riskLevel",
          kv.auto_check_result AS "autoCheckResult", kv.auto_check_note AS "autoCheckNote",
          kv.next_review_at AS "nextReviewAt", ${d.hex64('kv.content_sha256')} AS "contentSha256",
          ki.business_code AS "businessCode", ki.kind, d.code AS "domainCode",
          cat.category_id AS "categoryId", cat.category_code AS "categoryCode", cat.category_name AS "categoryName",
          kv.created_by AS "createdBy", kv.approved_by AS "approvedBy",
          kv.publisher_approved_by AS "publisherApprovedBy",
          kv.publisher_approved_at AS "publisherApprovedAt",
          kv.publisher_approve_note AS "publisherApproveNote",
          (SELECT ${d.top1Head} rev_au.display_name FROM ${d.tbl('app_user')} rev_au WHERE rev_au.id=kv.approved_by ${d.limit1Tail}) AS "approvedByName",
          (SELECT ${d.top1Head} pub_au.display_name FROM ${d.tbl('app_user')} pub_au WHERE pub_au.id=kv.publisher_approved_by ${d.limit1Tail}) AS "publisherApprovedByName",
          kv.content_checked_by AS "contentCheckedBy",
          (SELECT ${d.top1Head} sc.scope_kind FROM ${d.tbl('item_scope')} sc WHERE sc.version_id=kv.id ORDER BY sc.id ${d.limit1Tail}) AS "scopeKind",
          (SELECT ${d.top1Head} sc.admin_unit_id FROM ${d.tbl('item_scope')} sc WHERE sc.version_id=kv.id ORDER BY sc.id ${d.limit1Tail}) AS "scopeAdminUnitId",
          (SELECT ${d.top1Head} me.actor_id FROM ${d.tbl('moderation_event')} me
            WHERE me.version_id=kv.id AND me.action='submit'
            ORDER BY me.occurred_at DESC, me.id DESC ${d.limit1Tail}) AS "submittedBy",
          au.display_name AS "createdByName",
          od."openDraftVersionId", od."openDraftVersionNo", od."openDraftStatus"
      FROM ${d.tbl('knowledge_version')} kv
      JOIN ${d.tbl('knowledge_item')} ki ON ki.id=kv.item_id AND ki.deleted_at IS NULL
      JOIN ${d.tbl('domain')} d ON d.id=ki.domain_id
      ${d.lateralOne(
        'od',
        `SELECT od_kv.id AS "openDraftVersionId", od_kv.version_no AS "openDraftVersionNo", od_kv.editorial_status AS "openDraftStatus"
         FROM ${d.tbl('knowledge_version')} od_kv
         WHERE od_kv.item_id=ki.id AND od_kv.id<>kv.id AND od_kv.editorial_status IN ('draft','rejected','review','approved')
         ORDER BY od_kv.version_no DESC, od_kv.id DESC`
      )}
      ${d.lateralOne(
        'cat',
        `SELECT ic.category_id, c.code AS category_code, c.name AS category_name
         FROM ${d.tbl('item_category')} ic
         JOIN ${d.tbl('category')} c ON c.id=ic.category_id
         WHERE ic.item_id=ki.id
         ORDER BY ic.is_primary DESC, ic.category_id ASC`
      )}
      LEFT JOIN ${d.tbl('app_user')} au ON au.id=kv.created_by
      WHERE kv.id=@id
      ${d.limit1Tail};
    `);
    const main = mainResult.recordset[0];
    if (!main) throw new NotFoundException('Không tìm thấy phiên bản nội dung');
    const [legal, evidence, history] = await Promise.all([
      this.db.request().input('id', sql.BigInt, versionId).query(`
        SELECT ld.id AS "legalDocumentId", ld.document_number AS "documentNumber", ld.title,
               kb.basis_role AS "basisRole", ld.official_status_note AS "statusNote"
        FROM knowledge_basis_document kb
        JOIN legal_document ld ON ld.id=kb.legal_document_id
        WHERE kb.knowledge_version_id=@id
        ORDER BY ld.issued_on, ld.id;
      `),
      this.db.request().input('id', sql.BigInt, versionId).query(`
        SELECT kvs.snapshot_id AS "snapshotId",
               ${d.hex64('ss.content_sha256')} AS "snapshotSha256",
               s.title AS "sourceTitle", s.canonical_url AS "sourceUrl",
               kvs.evidence_role AS "evidenceRole", kvs.locator,
               fa.storage_key AS "storageKey",
               ss.captured_at AS "capturedAt", s.trust_tier AS "trustTier",
               latest.decision AS "verificationDecision",
               latest.verified_at AS "verifiedAt",
               latest.valid_until AS "validUntil",
               CASE WHEN latest.decision='accepted' AND
                         (latest.valid_until IS NULL OR latest.valid_until>${d.now})
                    THEN ${d.boolTrue} ELSE ${d.boolFalse} END AS "isVerified"
        FROM ${d.tbl('knowledge_version_source')} kvs
        JOIN ${d.tbl('source_snapshot')} ss ON ss.id=kvs.snapshot_id
        JOIN ${d.tbl('source')} s ON s.id=ss.source_id
        LEFT JOIN ${d.tbl('file_asset')} fa ON fa.id=ss.file_asset_id
        ${d.lateralOne(
          'latest',
          `SELECT sv.decision,sv.verified_at,sv.valid_until
           FROM ${d.tbl('source_verification')} sv
           WHERE sv.source_snapshot_id=ss.id AND sv.verified_at<=${d.now}
           ORDER BY sv.verified_at DESC,sv.id DESC`
        )}
        WHERE kvs.version_id=@id ORDER BY kvs.snapshot_id;
      `),
      this.db.request().input('id', sql.BigInt, versionId).query(`
        SELECT me.action, me.from_status AS "fromStatus", me.to_status AS "toStatus",
               me.reason_note AS "reasonNote", me.occurred_at AS "occurredAt",
               au.display_name AS "actorName"
        FROM moderation_event me
        LEFT JOIN app_user au ON au.id=me.actor_id
        WHERE me.version_id=@id ORDER BY me.occurred_at DESC, me.id DESC;
      `),
    ]);
    let specific: Record<string, unknown> = {};
    if (main.kind === 'procedure') {
      const [procedure, steps, requirements, fees, offices] = await Promise.all([
        this.db.request().input('id', sql.BigInt, versionId).query(`
          SELECT procedure_code AS "procedureCode", eligibility_note AS "eligibilityNote",
                 processing_time_text AS "processingTime", result_description AS "resultDescription",
                 structured_meta AS "structuredMeta"
          FROM procedure_detail WHERE version_id=@id;
        `),
        this.db.request().input('id', sql.BigInt, versionId).query(`
          SELECT step_no AS "stepNo", step_title AS title, instruction
          FROM procedure_step WHERE version_id=@id ORDER BY step_no;
        `),
        this.db.request().input('id', sql.BigInt, versionId).query(`
          SELECT pr.requirement_no AS "requirementNo", dt.name AS "documentName",
                 pr.quantity, pr.is_required AS "isRequired", pr.condition_note AS "conditionNote"
          FROM procedure_requirement pr
          JOIN document_type dt ON dt.id=pr.document_type_id
          WHERE pr.version_id=@id ORDER BY pr.requirement_no;
        `),
        this.db.request().input('id', sql.BigInt, versionId).query(`
          SELECT fee_kind AS "feeKind", amount, currency_code AS currency,
                 pricing_rule AS "pricingRule"
          FROM procedure_fee WHERE version_id=@id ORDER BY fee_kind;
        `),
        this.db.request().input('id', sql.BigInt, versionId).query(`
          SELECT po.organization_id AS "organizationId", o.name AS "organizationName", po.office_role AS "officeRole",
                 po.submission_channel AS "submissionChannel", po.instructions
          FROM procedure_office po
          JOIN organization o ON o.id=po.organization_id
          WHERE po.version_id=@id ORDER BY po.id;
        `),
      ]);
      specific = { procedure: procedure.recordset[0] ?? null,
        steps:steps.recordset, requirements:requirements.recordset,
        fees:fees.recordset, offices:offices.recordset };
    } else if (main.kind === 'benefit') {
      const [details, conditions] = await Promise.all([
        this.db.request().input('id',sql.BigInt,versionId).query(`
          SELECT beneficiary_group AS "beneficiaryGroup", entitlement_text AS "entitlementText",
                 claim_guidance AS "claimGuidance" FROM benefit_detail WHERE version_id=@id;
        `),
        this.db.request().input('id',sql.BigInt,versionId).query(`
          SELECT condition_no AS "conditionNo", condition_text AS "conditionText", condition_type AS "conditionType"
          FROM benefit_condition WHERE version_id=@id ORDER BY condition_no;
        `),
      ]);
      specific = { benefit: details.recordset[0] ?? null, conditions: conditions.recordset };
    } else if (main.kind === 'scam') {
      const [details, indicators] = await Promise.all([
        this.db.request().input('id',sql.BigInt,versionId).query(`
          SELECT severity, mechanism, warning_signs AS "warningSigns",
                 immediate_actions AS "immediateActions", reporting_guidance AS "reportingGuidance"
          FROM scam_detail WHERE version_id=@id;
        `),
        this.db.request().input('id',sql.BigInt,versionId).query(`
          SELECT indicator_no AS "indicatorNo", indicator_kind AS "indicatorKind", description
          FROM scam_indicator WHERE version_id=@id ORDER BY indicator_no;
        `),
      ]);
      specific = { scam: details.recordset[0] ?? null, indicators: indicators.recordset };
    }
    let withdrawProposal: unknown = null;
    try {
      const wp = await this.db.request().input('id', sql.BigInt, versionId).query(`
        SELECT wp.id, wp.reason_kind AS "reasonKind", wp.reason_note AS "reasonNote", wp.created_at AS "createdAt",
               wp.proposed_by AS "proposedBy", au.display_name AS "proposedByName"
        FROM ${d.tbl('withdraw_proposal')} wp LEFT JOIN ${d.tbl('app_user')} au ON au.id=wp.proposed_by
        WHERE wp.version_id=@id AND wp.proposal_status='pending';`);
      withdrawProposal = wp.recordset[0] ?? null;
    } catch { /* withdraw_proposal chưa có (chưa chạy tệp 19) */ }
    return { ...main, reviewTrack: normalizeTrack(main.reviewTrack), ...specific, legalBases:legal.recordset,
      evidence:evidence.recordset, history: history.recordset, withdrawProposal,
      notice: main.editorialStatus === 'published' ? 'NỘI DUNG ĐÃ CÔNG BỐ — KHÔNG SỬA TRỰC TIẾP' : 'DỮ LIỆU NỘI BỘ — CHỈ CÔNG BỐ SAU KHI KIỂM CHỨNG' };
  }

  async itemHistory(raw: string) {
    const versionId = ensureVersionId(raw);
    const d = this.db.dialect;
    const itemRes = await this.db.request().input('id', sql.BigInt, versionId).query(`
      SELECT ${d.top1Head} ki.id AS "itemId", ki.business_code AS "businessCode",
             ki.canonical_title AS "canonicalTitle", dom.code AS "domainCode"
      FROM ${d.tbl('knowledge_version')} kv
      JOIN ${d.tbl('knowledge_item')} ki ON ki.id = kv.item_id AND ki.deleted_at IS NULL
      JOIN ${d.tbl('domain')} dom ON dom.id = ki.domain_id
      WHERE kv.id = @id ${d.limit1Tail};
    `);
    const item = itemRes.recordset[0] as { itemId?: number; businessCode?: string; canonicalTitle?: string; domainCode?: string } | undefined;
    if (!item?.itemId) throw new NotFoundException('Không tìm thấy tài liệu');

    const [versionsRes, eventsRes] = await Promise.all([
      this.db.request().input('itemId', sql.BigInt, Number(item.itemId)).query(`
        SELECT kv.id AS "versionId", kv.version_no AS "versionNo", kv.title,
               kv.editorial_status AS "editorialStatus",
               kv.supersedes_version_id AS "supersedesVersionId",
               kv.effective_from AS "effectiveFrom", kv.effective_to AS "effectiveTo",
               kv.created_at AS "createdAt", kv.approved_at AS "approvedAt",
               kv.published_at AS "publishedAt", kv.withdrawn_at AS "withdrawnAt",
               au.display_name AS "createdByName", ap.display_name AS "approvedByName"
        FROM ${d.tbl('knowledge_version')} kv
        LEFT JOIN ${d.tbl('app_user')} au ON au.id = kv.created_by
        LEFT JOIN ${d.tbl('app_user')} ap ON ap.id = kv.approved_by
        WHERE kv.item_id = @itemId
        ORDER BY kv.version_no DESC, kv.id DESC;
      `),
      this.db.request().input('itemId', sql.BigInt, Number(item.itemId)).query(`
        SELECT me.id, me.version_id AS "versionId", kv.version_no AS "versionNo",
               me.action, me.from_status AS "fromStatus", me.to_status AS "toStatus",
               me.reason_note AS "reasonNote", me.occurred_at AS "occurredAt",
               au.display_name AS "actorName"
        FROM ${d.tbl('moderation_event')} me
        JOIN ${d.tbl('knowledge_version')} kv ON kv.id = me.version_id
        LEFT JOIN ${d.tbl('app_user')} au ON au.id = me.actor_id
        WHERE kv.item_id = @itemId
        ORDER BY me.occurred_at DESC, me.id DESC;
      `),
    ]);

    return {
      item,
      versions: versionsRes.recordset,
      events: eventsRes.recordset,
    };
  }

  async validityReviewReport() {
    const d = this.db.dialect;
    const relExpr = d.isPg ? `r.relation_kind || ':' || fd.document_number` : `r.relation_kind + ':' + fd.document_number`;
    const res = await this.db.request().query(`
      SELECT ki.business_code AS "businessCode",
             dom.code AS "domainCode",
             kv.id AS "versionId",
             kv.title,
             kv.effective_from AS "effectiveFrom",
             kv.effective_to AS "effectiveTo",
             ld.document_number AS "documentNumber",
             ld.validity_status AS "validityStatus",
             sc.scope_kind AS "scopeKind",
             (SELECT ${d.top1Head} ${relExpr}
              FROM ${d.tbl('legal_document_relation')} r
              JOIN ${d.tbl('legal_document')} fd ON fd.id = r.from_document_id
              WHERE r.to_document_id = ld.id
              ORDER BY r.effective_on DESC, r.id DESC ${d.limit1Tail}) AS "incomingRelation"
      FROM ${d.tbl('knowledge_version')} kv
      JOIN ${d.tbl('knowledge_item')} ki ON ki.id = kv.item_id AND ki.deleted_at IS NULL
      JOIN ${d.tbl('domain')} dom ON dom.id = ki.domain_id
      LEFT JOIN ${d.tbl('knowledge_basis_document')} kbd ON kbd.knowledge_version_id = kv.id
      LEFT JOIN ${d.tbl('legal_document')} ld ON ld.id = kbd.legal_document_id
      LEFT JOIN ${d.tbl('item_scope')} sc ON sc.version_id = kv.id
      WHERE kv.editorial_status = 'published' AND kv.withdrawn_at IS NULL
      ORDER BY dom.code, ki.business_code;
    `);
    const rows = (res.recordset as Array<Record<string, unknown>>).map((r) => {
      const rel = String(r.incomingRelation ?? '');
      let status = String(r.validityStatus ?? 'con_hieu_luc');
      if (status === 'con_hieu_luc' && /^(sua_doi|bo_sung|thay_the_mot_phan|bai_bo_mot_phan):/.test(rel)) {
        status = 'het_hieu_luc_mot_phan';
      }
      return {
        ...r,
        effectiveStatus: status,
        scopeKind: r.scopeKind || 'nationwide',
        conclusion:
          status === 'het_hieu_luc' || status === 'ngung_hieu_luc'
            ? 'Hết hiệu lực — AI loại trừ'
            : status === 'het_hieu_luc_mot_phan'
              ? 'Sửa đổi một phần — trích kèm'
              : 'Đạt — dùng cho thực nghiệm',
      };
    });
    const active = rows.filter((x) => x.effectiveStatus === 'con_hieu_luc').length;
    const expired = rows.filter((x) => x.effectiveStatus === 'het_hieu_luc' || x.effectiveStatus === 'ngung_hieu_luc').length;
    const partial = rows.filter((x) => x.effectiveStatus === 'het_hieu_luc_mot_phan').length;
    return {
      generatedAt: new Date().toISOString(),
      summary: { total: rows.length, active, expired, partial },
      items: rows,
    };
  }
}
