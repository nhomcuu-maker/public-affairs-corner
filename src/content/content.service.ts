import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import * as sql from '../database/db-types';
import { DatabaseService } from '../database/database.service';
import { stripInternalCode } from '../search/search.logic';
import { publicVisibility } from '../procedures/procedures.queries';

/** Trần an toàn cho danh sách công khai. Trước đây là 50 nên hơn 20 văn bản LEGAL không hiện. */
const LIST_LIMIT = 500;
const DOMAINS = ['LEGAL', 'ADMIN', 'SCAM'] as const;
function checkDomain(domain?: string): string {
  if (!domain || !DOMAINS.includes(domain as typeof DOMAINS[number])) {
    throw new BadRequestException('domain must be LEGAL, ADMIN or SCAM');
  }
  return domain;
}
function checkKeyword(q?: string): string {
  if (!q) return '';
  const text = q.trim();
  if (text.length > 80) throw new BadRequestException('Search text is too long');
  return text;
}

@Injectable()
export class ContentService {
  constructor(private readonly db: DatabaseService) {}

  async categories(domain?: string) {
    const d = this.db.dialect;
    const code = checkDomain(domain);
    const result = await this.db.request().input('domain', sql.NVarChar(24), code).query(`
      SELECT c.id, c.code, c.name
      FROM ${d.tbl('category')} AS c
      INNER JOIN ${d.tbl('domain')} AS d ON d.id = c.domain_id
      WHERE d.code = @domain AND d.is_active = ${d.boolTrue} AND c.is_active = ${d.boolTrue}
      ORDER BY c.name;
    `);
    return result.recordset;
  }

  async list(domain?: string, q?: string) {
    const d = this.db.dialect;
    const code = checkDomain(domain);
    const keyword = checkKeyword(q);
    // Escape SQL LIKE metacharacters; all values are bound parameters.
    const pattern = '%' + keyword.replace(/[\\%_\[]/g, (s) => '\\' + s) + '%';
    const result = await this.db.request()
      .input('domain', sql.NVarChar(24), code)
      .input('keyword', sql.NVarChar(80), keyword)
      .input('pattern', sql.NVarChar(250), pattern)
      .query(`
        WITH visible AS (
          SELECT ki.business_code AS "businessCode", ki.kind,
                 kv.id AS "versionId", kv.title, kv.summary,
                 kv.effective_from AS "effectiveFrom",
                 primaryCategory.code AS "primaryCategoryCode",
                 primaryCategory.name AS "primaryCategoryName",
                 ROW_NUMBER() OVER (
                   PARTITION BY ki.id ORDER BY kv.effective_from DESC, kv.version_no DESC, kv.id DESC
                 ) AS rn
          FROM ${d.tbl('knowledge_item')} AS ki
          INNER JOIN ${d.tbl('domain')} AS d ON d.id = ki.domain_id
          INNER JOIN ${d.tbl('knowledge_version')} AS kv ON kv.item_id = ki.id
          ${d.lateralOne(
            'primaryCategory',
            `SELECT c.code, c.name
             FROM ${d.tbl('item_category')} AS ic
             INNER JOIN ${d.tbl('category')} AS c ON c.id = ic.category_id AND c.domain_id = ki.domain_id
             WHERE ic.item_id = ki.id AND ic.is_primary = ${d.boolTrue} AND c.is_active = ${d.boolTrue}
             ORDER BY c.id`
          )}
          WHERE d.code = @domain AND ki.deleted_at IS NULL
            AND (@keyword = '' OR kv.title ${d.like} @pattern ESCAPE '\\'
                 OR kv.summary ${d.like} @pattern ESCAPE '\\')
            ${publicVisibility(d)}
        )
        SELECT ${d.topHead(LIST_LIMIT)} "businessCode", kind, "versionId", title, summary,
               "effectiveFrom", "primaryCategoryCode", "primaryCategoryName"
        FROM visible WHERE rn = 1 ORDER BY title ${d.limitTail(LIST_LIMIT)};
      `);
    return result.recordset;
  }

  async detail(businessCode: string) {
    const d = this.db.dialect;
    if (!/^[A-Za-z0-9_-]{1,100}$/.test(businessCode)) {
      throw new BadRequestException('Invalid business code');
    }
    const result = await this.db.request()
      .input('code', sql.NVarChar(100), businessCode)
      .query(`
        SELECT ${d.top1Head} ki.business_code AS "businessCode", d.code AS domain,
               ki.kind, kv.id AS "versionId", kv.title, kv.summary,
               kv.body_markdown AS "bodyMarkdown",
               kv.effective_from AS "effectiveFrom", kv.effective_to AS "effectiveTo",
               primaryCategory.code AS "primaryCategoryCode",
               primaryCategory.name AS "primaryCategoryName"
        FROM ${d.tbl('knowledge_item')} AS ki
        INNER JOIN ${d.tbl('domain')} AS d ON d.id = ki.domain_id
        INNER JOIN ${d.tbl('knowledge_version')} AS kv ON kv.item_id = ki.id
        ${d.lateralOne(
          'primaryCategory',
          `SELECT c.code, c.name
           FROM ${d.tbl('item_category')} AS ic
           INNER JOIN ${d.tbl('category')} AS c ON c.id = ic.category_id AND c.domain_id = ki.domain_id
           WHERE ic.item_id = ki.id AND ic.is_primary = ${d.boolTrue} AND c.is_active = ${d.boolTrue}
           ORDER BY c.id`
        )}
        WHERE ki.business_code = @code AND ki.deleted_at IS NULL
          ${publicVisibility(d)}
        ORDER BY kv.effective_from DESC, kv.version_no DESC, kv.id DESC
        ${d.limit1Tail};
      `);
    if (!result.recordset.length) throw new NotFoundException('Published content not found');
    const record = result.recordset[0];
    record.bodyMarkdown = stripInternalCode(record.bodyMarkdown);
    // Only show sources that are linked to THIS published version and whose latest
    // independent verification is accepted and still valid. Never expose draft candidates.
    const sources = await this.db.request()
      .input('versionId', sql.BigInt, record.versionId)
      .query(`
        SELECT DISTINCT s.title, COALESCE(ss.captured_url, s.canonical_url) AS url
        FROM ${d.tbl('knowledge_version_source')} AS kvs
        JOIN ${d.tbl('source_snapshot')} AS ss ON ss.id = kvs.snapshot_id
        JOIN ${d.tbl('source')} AS s ON s.id = ss.source_id
        ${d.lateralOne(
          'verification',
          `SELECT sv.decision, sv.valid_until
           FROM ${d.tbl('source_verification')} AS sv
           WHERE sv.source_snapshot_id = ss.id
           ORDER BY sv.verified_at DESC, sv.id DESC`
        )}
        WHERE kvs.version_id = @versionId
          AND verification.decision = 'accepted'
          AND (verification.valid_until IS NULL
               OR verification.valid_until > ${d.now})
          AND s.canonical_url LIKE 'https://%'
        ORDER BY s.title;
      `);
    let validity: {
      status: string;
      label: string;
      notice: string | null;
      relatedDocuments: Array<{
        documentNumber: string;
        title: string;
        relationKind: string;
        effectiveOn: string;
        businessCode: string | null;
        url: string | null;
      }>;
    } = { status: 'con_hieu_luc', label: 'Còn hiệu lực', notice: null, relatedDocuments: [] };

    try {
      const valRes = await this.db.request().input('versionId', sql.BigInt, record.versionId).query(`
        SELECT ld.id AS "docId", ld.validity_status AS "validityStatus",
               fd.document_number AS "newDocNumber", fd.title AS "newTitle",
               fd.official_status_note AS "newStatusNote",
               r.relation_kind AS "relationKind", r.effective_on AS "effectiveOn",
               (SELECT ${d.top1Head} ki2.business_code
                FROM ${d.tbl('knowledge_basis_document')} kbd2
                JOIN ${d.tbl('knowledge_version')} kv2 ON kv2.id = kbd2.knowledge_version_id
                JOIN ${d.tbl('knowledge_item')} ki2 ON ki2.id = kv2.item_id
                WHERE kbd2.legal_document_id = fd.id AND kv2.editorial_status = 'published' AND ki2.deleted_at IS NULL
                ORDER BY kv2.id DESC ${d.limit1Tail}) AS "newBusinessCode"
        FROM ${d.tbl('knowledge_basis_document')} kbd
        JOIN ${d.tbl('legal_document')} ld ON ld.id = kbd.legal_document_id
        LEFT JOIN ${d.tbl('legal_document_relation')} r ON r.to_document_id = ld.id
        LEFT JOIN ${d.tbl('legal_document')} fd ON fd.id = r.from_document_id
        WHERE kbd.knowledge_version_id = @versionId
        ORDER BY r.effective_on DESC, fd.id DESC;
      `);
      const vRows = valRes.recordset as Array<{
        validityStatus?: string;
        newDocNumber?: string | null;
        newTitle?: string | null;
        newStatusNote?: string | null;
        relationKind?: string | null;
        effectiveOn?: string | Date | null;
        newBusinessCode?: string | null;
      }>;
      if (vRows.length) {
        let st = vRows[0].validityStatus || 'con_hieu_luc';
        const hasPartialRel = vRows.some((r) =>
          ['sua_doi', 'bo_sung', 'thay_the_mot_phan', 'bai_bo_mot_phan'].includes(String(r.relationKind ?? ''))
        );
        if (st === 'con_hieu_luc' && hasPartialRel) {
          st = 'het_hieu_luc_mot_phan';
        }
        const labels: Record<string, string> = {
          het_hieu_luc: 'Hết hiệu lực / Đã được thay thế',
          ngung_hieu_luc: 'Ngưng hiệu lực',
          het_hieu_luc_mot_phan: 'Đã sửa đổi / hết hiệu lực một phần',
          chua_xac_dinh: 'Chưa xác định hiệu lực',
          con_hieu_luc: 'Còn hiệu lực',
        };
        const related = vRows
          .filter((r) => r.newDocNumber)
          .map((r) => {
            const urlMatch = String(r.newStatusNote ?? '').match(/https:\/\/[^\s]+/);
            return {
              documentNumber: String(r.newDocNumber),
              title: String(r.newTitle ?? ''),
              relationKind: String(r.relationKind ?? ''),
              effectiveOn: r.effectiveOn ? String(r.effectiveOn).slice(0, 10) : '',
              businessCode: r.newBusinessCode ? String(r.newBusinessCode) : null,
              url: urlMatch ? urlMatch[0] : null,
            };
          });
        let notice: string | null = null;
        if (st === 'het_hieu_luc' || st === 'ngung_hieu_luc') {
          notice = 'Văn bản này đã hết hiệu lực hoặc được thay thế; vui lòng xem văn bản mới bên dưới.';
        } else if (st === 'het_hieu_luc_mot_phan') {
          notice = 'Văn bản này đã được sửa đổi/bổ sung một phần; cần đối chiếu kèm văn bản sửa đổi bên dưới.';
        }
        validity = { status: st, label: labels[st] ?? st, notice, relatedDocuments: related };
      }
    } catch {
      // Older schema without validity_status column; keep default.
    }

    let relatedItems: Array<{ businessCode: string; domain: string; title: string; relationKind: string }> = [];
    try {
      const relRes = await this.db.request().input('versionId', sql.BigInt, record.versionId).query(`
        SELECT DISTINCT ki2.business_code AS "businessCode", d2.code AS domain,
               kv2.title, kr.relationship_type AS "relationKind"
        FROM ${d.tbl('knowledge_version')} kv1
        JOIN ${d.tbl('knowledge_relationship')} kr
          ON kr.from_item_id = kv1.item_id OR kr.to_item_id = kv1.item_id
        JOIN ${d.tbl('knowledge_item')} ki2
          ON ki2.id = CASE WHEN kr.from_item_id = kv1.item_id THEN kr.to_item_id ELSE kr.from_item_id END
         AND ki2.deleted_at IS NULL
        JOIN ${d.tbl('domain')} d2 ON d2.id = ki2.domain_id
        JOIN ${d.tbl('knowledge_version')} kv2
          ON kv2.item_id = ki2.id AND kv2.editorial_status = 'published' AND kv2.withdrawn_at IS NULL
        WHERE kv1.id = @versionId
        ORDER BY d2.code, kv2.title;
      `);
      relatedItems = (relRes.recordset as Array<Record<string, unknown>>).map((r) => ({
        businessCode: String(r.businessCode ?? ''),
        domain: String(r.domain ?? ''),
        title: String(r.title ?? ''),
        relationKind: String(r.relationKind ?? ''),
      }));
    } catch {
      // Schema without knowledge_relationship or mock; keep empty.
    }

    let media: {
      thumbnailUrl: string;
      altText: string;
      caption: string;
      sourceCredit: string;
      licenseInfo: string;
      isCoverDocument: boolean;
      inlineImages: Array<{ src: string; altText: string; caption: string; sourceCredit: string }>;
    } | null = null;
    try {
      const mRes = await this.db.request().input('vid', sql.BigInt, record.versionId).query(`
        SELECT file_asset_id AS "fileAssetId", external_url AS "externalUrl",
               media_role AS "mediaRole", alt_text AS "altText", caption,
               source_credit AS "sourceCredit", license_info AS "licenseInfo",
               is_cover_document AS "isCoverDocument"
        FROM ${d.tbl('knowledge_version_media')}
        WHERE version_id = @vid
        ORDER BY media_role DESC, sort_order ASC, id ASC;
      `);
      const mRows = mRes.recordset as Array<Record<string, unknown>>;
      const thumbRow = mRows.find((r) => r.mediaRole === 'thumbnail');
      const inlineImages = mRows
        .filter((r) => r.mediaRole === 'inline')
        .map((r) => ({
          src: r.fileAssetId ? `/api/media/file/${r.fileAssetId}` : String(r.externalUrl ?? ''),
          altText: String(r.altText ?? ''),
          caption: String(r.caption ?? ''),
          sourceCredit: String(r.sourceCredit ?? ''),
        }))
        .filter((x) => x.src);
      if (thumbRow) {
        media = {
          thumbnailUrl: thumbRow.fileAssetId ? `/api/media/file/${thumbRow.fileAssetId}` : String(thumbRow.externalUrl ?? ''),
          altText: String(thumbRow.altText ?? ''),
          caption: String(thumbRow.caption ?? ''),
          sourceCredit: String(thumbRow.sourceCredit ?? ''),
          licenseInfo: String(thumbRow.licenseInfo ?? ''),
          isCoverDocument: Boolean(thumbRow.isCoverDocument),
          inlineImages,
        };
      } else if (inlineImages.length) {
        media = {
          thumbnailUrl: '',
          altText: '',
          caption: '',
          sourceCredit: '',
          licenseInfo: '',
          isCoverDocument: false,
          inlineImages,
        };
      }
    } catch {
      // Schema without M15 media table; client resolves image automatically via 5-tier fallback.
    }

    return {
      ...record,
      sources: sources.recordset,
      validity,
      relatedItems,
      ...(media ? { media, thumbnailUrl: media.thumbnailUrl || undefined, thumbnailAlt: media.altText || undefined } : {}),
    };
  }

  async reportError(businessCode: string, body: Record<string, unknown>) {
    if (!/^[A-Za-z0-9_-]{1,100}$/.test(businessCode)) {
      throw new BadRequestException('Invalid business code');
    }
    const ALLOWED_REASONS = new Set(['incorrect', 'outdated', 'missing_source', 'unclear', 'unsafe', 'other']);
    const reasonKind = typeof body.reasonKind === 'string' ? body.reasonKind.trim() : '';
    if (!ALLOWED_REASONS.has(reasonKind)) {
      throw new BadRequestException('Lý do báo sai không hợp lệ');
    }
    const reportText = typeof body.reportText === 'string' ? body.reportText.trim() : '';
    if (reportText.length < 10 || reportText.length > 500) {
      throw new BadRequestException('Mô tả báo sai phải từ 10 đến 500 ký tự');
    }
    const digitsOnly = reportText.replace(/[\s.\-()]/g, '');
    if (/\d{9,}/.test(digitsOnly) || /[^\s@]+@[^\s@]+\.[^\s@]+/.test(reportText)) {
      throw new BadRequestException('Không nhập số điện thoại, CCCD hoặc email cá nhân vào phản ánh');
    }

    const d = this.db.dialect;
    const found = await this.db.request().input('code', sql.NVarChar(100), businessCode).query(`
      SELECT ${d.top1Head} kv.id AS "versionId"
      FROM ${d.tbl('knowledge_item')} ki
      JOIN ${d.tbl('knowledge_version')} kv ON kv.item_id = ki.id
      WHERE ki.business_code = @code AND ki.deleted_at IS NULL
        ${publicVisibility(d)}
      ORDER BY kv.effective_from DESC, kv.version_no DESC, kv.id DESC
      ${d.limit1Tail};
    `);
    const versionId = Number(found.recordset[0]?.versionId ?? 0);
    if (!versionId) throw new NotFoundException('Published content not found');

    const ins = await this.db.request()
      .input('vid', sql.BigInt, versionId)
      .input('reason', sql.NVarChar(30), reasonKind)
      .input('txt', sql.NVarChar(500), reportText)
      .query(
        d.isPg
          ? `INSERT INTO content_report(version_id, reason_kind, report_text, report_status, created_at)
             VALUES (@vid, @reason, @txt, 'pending', NOW()) RETURNING id;`
          : `INSERT INTO dbo.content_report(version_id, reason_kind, report_text, report_status, created_at)
             VALUES (@vid, @reason, @txt, N'pending', SYSUTCDATETIME());
             SELECT CONVERT(BIGINT, SCOPE_IDENTITY()) AS id;`
      );
    return { ok: true, reportId: Number(ins.recordset[0]?.id ?? 0), status: 'pending' };
  }
}
