import {
  BadRequestException, ConflictException, ForbiddenException,
  Injectable, NotFoundException,
} from '@nestjs/common';
import * as sql from '../database/db-types';
import { DatabaseService } from '../database/database.service';
import type { Identity } from '../auth/auth.service';

// Thiết kế 21/12/2026: Quản trị (admin) không nhập, kiểm duyệt hay công bố nội dung;
// muốn làm phải được cấp thêm vai trò như mọi người. Ngoại lệ: gỡ công bố khẩn cấp (EMERGENCY_WITHDRAW).
const WRITERS = new Set(['author', 'editor']);
const REVIEWERS = new Set(['reviewer']);
const PUBLISHERS = new Set(['publisher']);
const EMERGENCY_WITHDRAW = new Set(['publisher', 'admin']);
const EDITOR_OVERRIDE = new Set(['editor']);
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
function hasRole(actor: Identity, roles: Set<string>) { return actor.roles.some(role => roles.has(role)); }
function needRole(actor: Identity, roles: Set<string>) {
  if (!hasRole(actor, roles)) throw new ForbiddenException('Vai trò của bạn không được thực hiện thao tác này');
}
function samePeople(
  actor: Identity,
  createdBy: number | null,
  submittedBy: number | null,
  contentCheckedBy: number | null = null,
) {
  if (actor.id === createdBy || actor.id === submittedBy || actor.id === contentCheckedBy) {
    throw new ForbiddenException('Biên tập viên tạo, đối chiếu hoặc gửi duyệt không được tự kiểm duyệt nội dung');
  }
}

@Injectable()
export class WorkflowService {
  private readonly undoWithdrawTokens = new Map<
    string,
    { versionId: number; actorId: number; expiresAtMs: number; withdrawnAtMs: number }
  >();

  constructor(private readonly db: DatabaseService) {}

  private async meta(id: number) {
    const d = this.db.dialect;
    const r = await this.db.request().input('id', sql.BigInt, id).query(`
      SELECT ${d.top1Head} v.id, v.created_by AS "createdBy",
        v.content_checked_by AS "contentCheckedBy",
        v.editorial_status AS status, v.approved_by AS "approvedBy",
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
      createdBy: number | null; contentCheckedBy?: number | null; status: string; approvedBy: number | null;
      businessCode: string; submittedBy: number | null;
    };
  }

  async createIntake(actor: Identity, body: Record<string, unknown>) {
    needRole(actor, WRITERS);
    const domainCode = typeof body.domainCode === 'string' ? body.domainCode.trim().toUpperCase() : '';
    const kind = DOMAIN_TO_KIND[domainCode];
    if (!kind) throw new BadRequestException('Nhóm phải là LEGAL, ADMIN hoặc SCAM');

    const today = new Date().toISOString().slice(0, 10);
    const businessCode = text(body.businessCode, 60, 'Mã nghiệp vụ', 3);
    const title = text(body.title, 300, 'Tiêu đề', 5);
    const summary = text(body.summary, 2000, 'Tóm tắt', 10);
    const bodyMarkdown = text(body.bodyMarkdown, 20000, 'Nội dung chính', 20);
    const documentNumber = domainCode === 'SCAM' && !body.documentNumber
      ? `CB-${businessCode}`.slice(0, 100)
      : text(body.documentNumber, 100, 'Số hiệu văn bản', 2);
    const documentKind = domainCode === 'SCAM' && !body.documentKind
      ? 'canh_bao'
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
        .input('title', sql.NVarChar(300), title)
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
        .input('title', sql.NVarChar(300), title)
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
          .input('title', sql.NVarChar(300), title)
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
        if (beneficiary || entitlement || claimGuidance) {
          await req()
            .input('ver', sql.BigInt, versionId)
            .input('ben', sql.NVarChar(1000), beneficiary || 'Công dân đủ điều kiện theo quy định')
            .input('ent', sql.NVarChar(4000), entitlement || summary)
            .input('gui', sql.NVarChar(4000), claimGuidance || 'Đối chiếu văn bản gốc trước khi thực hiện')
            .query(`
              INSERT INTO ${d.tbl('benefit_detail')}(version_id,beneficiary_group,entitlement_text,claim_guidance)
              VALUES (@ver,@ben,@ent,@gui);
            `);
        }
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
        const warningSigns = typeof body.warningSigns === 'string' ? body.warningSigns.trim().slice(0, 2000) : '';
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

      // Persist optional risk classification from auto-check
      const riskLevel = typeof body.riskLevel === 'string' && ['thap', 'trung_binh', 'cao'].includes(body.riskLevel) ? body.riskLevel : null;
      const reviewTrack = typeof body.reviewTrack === 'string' && ['nhanh', 'xac_minh'].includes(body.reviewTrack) ? body.reviewTrack : null;
      if (riskLevel && reviewTrack) {
        const finalTrack = riskLevel === 'cao' ? 'xac_minh' : reviewTrack;
        await req()
          .input('ver', sql.BigInt, versionId)
          .input('risk', sql.NVarChar(20), riskLevel)
          .input('track', sql.NVarChar(20), finalTrack)
          .query(`UPDATE ${d.tbl('knowledge_version')} SET risk_level=@risk, review_track=@track WHERE id=@ver;`);
      }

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
        await req()
          .input('fromDoc', sql.BigInt, documentId)
          .input('toDoc', sql.BigInt, targetDocumentId)
          .input('rkind', sql.NVarChar(40), relationKind)
          .input('effOn', sql.Date, effectiveFrom)
          .input('rnote', sql.NVarChar(500), relationNote || null)
          .query(`
            INSERT INTO ${d.tbl('legal_document_relation')}(from_document_id,to_document_id,relation_kind,effective_on,note)
            VALUES (@fromDoc,@toDoc,@rkind,@effOn,@rnote);
          `);
      }

      return { ok: true, itemId, versionId, documentId, status: 'draft' };
    });
  }

  async ensureEditableDraft(raw: string, actor: Identity) {
    needRole(actor, WRITERS);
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
      if (!hasRole(actor, EDITOR_OVERRIDE) && actor.id !== cur.createdBy) {
        throw new ForbiddenException('Chỉ tác giả hoặc biên tập viên có quyền sửa');
      }
      return { ok: true, versionId: Number(cur.id), createdNewDraft: false, reusedExistingDraft: false, sourceVersionId: id };
    }
    const existingRes = await this.db.request().input('itemId', sql.BigInt, cur.itemId).query(`
      SELECT ${d.top1Head} id, created_by AS "createdBy"
      FROM ${d.tbl('knowledge_version')}
      WHERE item_id=@itemId AND editorial_status IN ('draft', 'rejected')
      ORDER BY version_no DESC, id DESC ${d.limit1Tail};
    `);
    const existing = existingRes.recordset[0] as { id: number; createdBy: number | null } | undefined;
    if (existing) {
      if (!hasRole(actor, EDITOR_OVERRIDE) && actor.id !== existing.createdBy) {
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
  // When autoCreateDraft=true is passed for published/approved items, transparently opens/creates a draft version.
  async saveDraft(raw: string, actor: Identity, body: Record<string, unknown>) {
    needRole(actor, WRITERS);
    let id = idOf(raw);
    let createdNewDraft = false;
    const title = text(body.title, 300, 'Tiêu đề', 3);
    const summary = text(body.summary, 1600, 'Tóm tắt', 10);
    const markdown = text(body.bodyMarkdown, 50000, 'Nội dung', 10);
    const effectiveFrom = date(body.effectiveFrom);
    const effectiveTo = body.effectiveTo ? date(body.effectiveTo) : null;
    const original = await this.meta(id);
    if (original.status !== 'draft' && original.status !== 'rejected') {
      if (body.autoCreateDraft === true) {
        const ensured = await this.ensureEditableDraft(String(id), actor);
        id = ensured.versionId;
        createdNewDraft = ensured.createdNewDraft;
      } else {
        throw new ConflictException('Chỉ được chỉnh sửa phiên bản draft hoặc rejected');
      }
    } else if (!hasRole(actor, EDITOR_OVERRIDE) && actor.id !== original.createdBy) {
      throw new ForbiddenException('Chỉ tác giả hoặc biên tập viên có quyền sửa');
    }
    const expectedSha256 = typeof body.expectedSha256 === 'string' ? body.expectedSha256.trim().toLowerCase() : '';
    const d = this.db.dialect;
    await this.db.transaction(async (req) => {
      const cur = await req().input('id', sql.BigInt, id).query(`
        SELECT kv.editorial_status, kv.item_id AS "itemId", ki.kind, d.code AS "domainCode",
               ${d.hex64('kv.content_sha256')} AS "contentSha256"
        FROM ${d.tbl('knowledge_version')} kv
        JOIN ${d.tbl('knowledge_item')} ki ON ki.id=kv.item_id
        JOIN ${d.tbl('domain')} d ON d.id=ki.domain_id
        ${d.updlock}
        WHERE kv.id=@id ${d.forUpdate};
      `);
      const row = cur.recordset[0] as {
        editorial_status?: string; itemId?: number; kind?: string; domainCode?: string; contentSha256?: string;
      } | undefined;
      const old = row?.editorial_status;
      if (!old || !['draft', 'rejected'].includes(old)) {
        throw new ConflictException('Phiên bản đã thay đổi trạng thái; vui lòng tải lại');
      }
      if (expectedSha256 && !createdNewDraft && row?.contentSha256 && String(row.contentSha256).toLowerCase() !== expectedSha256) {
        throw new ConflictException('Nội dung bản nháp đã được người khác cập nhật; vui lòng tải lại trước khi lưu');
      }
      await req()
        .input('id', sql.BigInt, id)
        .input('title', sql.NVarChar(300), title)
        .input('summary', sql.NVarChar(1600), summary)
        .input('body', sql.NVarChar(sql.MAX), markdown)
        .input('effectiveFrom', sql.Date, effectiveFrom)
        .input('effectiveTo', sql.Date, effectiveTo)
        .query(`
          UPDATE ${d.tbl('knowledge_version')}
          SET title=@title, summary=@summary, body_markdown=@body,
              effective_from=@effectiveFrom,
              effective_to=COALESCE(@effectiveTo, effective_to),
              content_sha256=${d.sha256Utf8('@body')},
              editorial_status='draft'
          WHERE id=@id;
        `);

      if (body.categoryId !== undefined && body.categoryId !== null && String(body.categoryId).trim() !== '') {
        const catId = Number(body.categoryId);
        if (Number.isInteger(catId) && catId > 0 && row?.itemId) {
          await req()
            .input('itemId', sql.BigInt, row.itemId)
            .input('catId', sql.BigInt, catId)
            .query(
              d.isPg
                ? `UPDATE item_category SET is_primary=FALSE WHERE item_id=@itemId;
                   INSERT INTO item_category(item_id, category_id, domain_id, is_primary)
                   SELECT @itemId, c.id, c.domain_id, TRUE FROM category c WHERE c.id=@catId
                   ON CONFLICT (item_id, category_id) DO UPDATE SET is_primary=TRUE;`
                : `UPDATE dbo.item_category SET is_primary=0 WHERE item_id=@itemId;
                   IF EXISTS (SELECT 1 FROM dbo.item_category WHERE item_id=@itemId AND category_id=@catId)
                     UPDATE dbo.item_category SET is_primary=1 WHERE item_id=@itemId AND category_id=@catId;
                   ELSE
                     INSERT INTO dbo.item_category(item_id, category_id, domain_id, is_primary)
                     SELECT @itemId, c.id, c.domain_id, 1 FROM dbo.category c WHERE c.id=@catId;`
            )
            .catch(() => {});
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
      } else if (domainCode === 'ADMIN' && (body.procedureCode !== undefined || body.eligibilityNote !== undefined || body.processingTime !== undefined || body.resultDescription !== undefined)) {
        const pcode = typeof body.procedureCode === 'string' ? body.procedureCode.trim().slice(0, 80) : '';
        const elig = typeof body.eligibilityNote === 'string' ? body.eligibilityNote.trim().slice(0, 2000) : '';
        const ptime = typeof body.processingTime === 'string' ? body.processingTime.trim().slice(0, 300) : '';
        const res = typeof body.resultDescription === 'string' ? body.resultDescription.trim().slice(0, 1000) : '';
        const existingProc = await req().input('ver', sql.BigInt, id).query(`SELECT version_id FROM ${d.tbl('procedure_detail')} WHERE version_id=@ver;`);
        if (existingProc.recordset.length) {
          await req().input('ver', sql.BigInt, id).input('pcode', sql.NVarChar(80), pcode).input('elig', sql.NVarChar(2000), elig).input('ptime', sql.NVarChar(300), ptime).input('res', sql.NVarChar(1000), res)
            .query(`UPDATE ${d.tbl('procedure_detail')} SET procedure_code=COALESCE(NULLIF(@pcode,''), procedure_code), eligibility_note=COALESCE(NULLIF(@elig,''), eligibility_note), processing_time_text=COALESCE(NULLIF(@ptime,''), processing_time_text), result_description=COALESCE(NULLIF(@res,''), result_description) WHERE version_id=@ver;`);
        } else {
          await req().input('ver', sql.BigInt, id).input('pcode', sql.NVarChar(80), pcode || `PROC-${id}`).input('elig', sql.NVarChar(2000), elig || 'Theo quy định hiện hành').input('ptime', sql.NVarChar(300), ptime || 'Theo công bố của cơ quan tiếp nhận').input('res', sql.NVarChar(1000), res || 'Kết quả giải quyết thủ tục hành chính')
            .query(`INSERT INTO ${d.tbl('procedure_detail')}(version_id,procedure_code,eligibility_note,processing_time_text,result_description) VALUES (@ver,@pcode,@elig,@ptime,@res);`);
        }
      } else if (domainCode === 'SCAM' && (body.severity !== undefined || body.mechanism !== undefined || body.warningSigns !== undefined || body.immediateActions !== undefined || body.reportingGuidance !== undefined)) {
        const sev = typeof body.severity === 'string' && ['low', 'medium', 'high', 'critical'].includes(body.severity) ? body.severity : '';
        const mech = typeof body.mechanism === 'string' ? body.mechanism.trim().slice(0, 2000) : '';
        const warn = typeof body.warningSigns === 'string' ? body.warningSigns.trim().slice(0, 2000) : '';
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

      await req()
        .input('id', sql.BigInt, id)
        .input('actor', sql.BigInt, actor.id)
        .input('action', sql.NVarChar(30), old === 'rejected' ? 'revise' : 'edit')
        .input('old', sql.NVarChar(24), old)
        .query(`
          INSERT INTO ${d.tbl('moderation_event')}(version_id, actor_id, action, from_status, to_status, reason_note, occurred_at)
          VALUES (@id, @actor, @action, @old, 'draft', 'Chỉnh sửa nội dung bản nháp', ${d.now});
        `);
    });
    return {
      ok: true,
      status: 'draft',
      versionId: id,
      createdNewDraft,
      sourceVersionId: idOf(raw),
    };
  }

  async submit(raw: string, actor: Identity, body: Record<string,unknown>) {
    needRole(actor, WRITERS);
    const id = idOf(raw);
    const note = text(body.reason, 1000, 'Ghi chú gửi duyệt', 15);
    const original = await this.meta(id);
    if (!hasRole(actor, EDITOR_OVERRIDE) && actor.id !== original.createdBy) {
      throw new ForbiddenException('Bạn không được gửi duyệt phiên bản của tác giả khác');
    }
    if (original.status !== 'draft') throw new ConflictException('Chỉ bản draft mới được gửi duyệt');
    const d = this.db.dialect;
    await this.db.transaction(async (req) => {
      const cur = await req().input('id', sql.BigInt, id).query(`
        SELECT editorial_status, title, body_markdown FROM ${d.tbl('knowledge_version')} ${d.updlock} WHERE id=@id ${d.forUpdate};
      `);
      const row = cur.recordset[0] as { editorial_status?: string; title?: string; body_markdown?: string } | undefined;
      if (!row || row.editorial_status !== 'draft') {
        throw new ConflictException('Chỉ bản nháp mới được gửi duyệt');
      }
      if ((row.title ?? '').trim().length < 3 || (row.body_markdown ?? '').trim().length < 10) {
        throw new BadRequestException('Nội dung thiếu tiêu đề hoặc phần trình bày');
      }
      const upd = await req().input('id', sql.BigInt, id).query(`
        UPDATE ${d.tbl('knowledge_version')} SET editorial_status='review' WHERE id=@id AND editorial_status='draft';
      `);
      if (upd.rowsAffected[0] !== 1) throw new ConflictException('Trạng thái bị thay đổi đồng thời');
      await req().input('id', sql.BigInt, id).input('actor', sql.BigInt, actor.id).input('note', sql.NVarChar(1000), note).query(`
        INSERT INTO ${d.tbl('moderation_event')}(version_id, actor_id, action, from_status, to_status, reason_note, occurred_at)
        VALUES (@id, @actor, 'submit', 'draft', 'review', @note, ${d.now});
      `);
    });
    return { ok:true, status:'review', versionId:id };
  }

  async reject(raw: string, actor: Identity, body: Record<string, unknown>) {
    needRole(actor, REVIEWERS);
    const id = idOf(raw);
    const reason = text(body.reason, 1000, 'Lý do trả lại', 20);
    const m = await this.meta(id);
    if (m.status !== 'review' || m.submittedBy === null) throw new ConflictException('Phải có lịch sử gửi duyệt hợp lệ');
    samePeople(actor, m.createdBy, m.submittedBy, m.contentCheckedBy ?? null);
    const d = this.db.dialect;
    await this.db.transaction(async (req) => {
      const cur = await req().input('id', sql.BigInt, id).query(`
        SELECT created_by, editorial_status FROM ${d.tbl('knowledge_version')} ${d.updlock} WHERE id=@id ${d.forUpdate};
      `);
      const row = cur.recordset[0] as { created_by?: number; editorial_status?: string } | undefined;
      const subRes = await req().input('id', sql.BigInt, id).query(`
        SELECT ${d.top1Head} actor_id FROM ${d.tbl('moderation_event')} WHERE version_id=@id AND action='submit' ORDER BY occurred_at DESC, id DESC ${d.limit1Tail};
      `);
      const submitter = subRes.recordset[0]?.actor_id as number | undefined;
      if (!row || row.editorial_status !== 'review') throw new ConflictException('Phải ở trạng thái review');
      if (Number(row.created_by) === actor.id || Number(submitter) === actor.id) {
        throw new ForbiddenException('Không được tự kiểm duyệt');
      }
      const upd = await req().input('id', sql.BigInt, id).query(`
        UPDATE ${d.tbl('knowledge_version')} SET editorial_status='rejected' WHERE id=@id AND editorial_status='review';
      `);
      if (upd.rowsAffected[0] !== 1) throw new ConflictException('Xung đột trạng thái');
      await req().input('id', sql.BigInt, id).input('actor', sql.BigInt, actor.id).input('note', sql.NVarChar(1000), reason).query(`
        INSERT INTO ${d.tbl('moderation_event')}(version_id, actor_id, action, from_status, to_status, reason_note, occurred_at)
        VALUES (@id, @actor, 'reject', 'review', 'rejected', @note, ${d.now});
      `);
    });
    return { ok:true,status:'rejected',versionId:id };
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
      if (Number(submitter) === actor.id) throw new ForbiddenException('Người gửi duyệt không được tự phê duyệt');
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
    return {ok:true,status:'approved',versionId:id};
  }

  async publish(raw: string, actor: Identity, body: Record<string,unknown>) {
    needRole(actor, PUBLISHERS);
    const id = idOf(raw);
    const reason = text(body.reason, 1000, 'Xác nhận phát hành', 30);
    if (body.verifiedLegal !== true || body.verifiedEvidence !== true || body.publishConfirm !== 'CONG_BO') {
      throw new BadRequestException('Cần kiểm chứng nguồn, căn cứ và gõ chính xác CONG_BO');
    }
    const m = await this.meta(id);
    if (m.status !== 'approved' || m.submittedBy === null) throw new ConflictException('Chỉ phiên bản có lịch sử gửi duyệt và đã approved mới được công bố');
    if (m.approvedBy === actor.id || m.createdBy === actor.id || m.submittedBy === actor.id || m.contentCheckedBy === actor.id) {
      throw new ForbiddenException('Người công bố phải khác người tạo, gửi duyệt và phê duyệt');
    }
    // The *existing* SQL stored proc revalidates eligible evidence, scope,
    // effective date, overlap, publisher permissions and publication chronology.
    const d = this.db.dialect;
    await this.db.transaction(async (req) => {
      const cur = await req().input('id', sql.BigInt, id).query(`
        SELECT created_by, approved_by, editorial_status FROM ${d.tbl('knowledge_version')} ${d.updlock} WHERE id=@id ${d.forUpdate};
      `);
      const row = cur.recordset[0] as { created_by?: number; approved_by?: number; editorial_status?: string } | undefined;
      const subRes = await req().input('id', sql.BigInt, id).query(`
        SELECT ${d.top1Head} actor_id FROM ${d.tbl('moderation_event')} WHERE version_id=@id AND action='submit' ORDER BY occurred_at DESC, id DESC ${d.limit1Tail};
      `);
      const submitter = subRes.recordset[0]?.actor_id as number | undefined;
      if (!row || row.editorial_status !== 'approved') throw new ConflictException('Phiên bản chưa approved');
      if (!submitter) throw new ConflictException('Không có lịch sử gửi duyệt');
      if (Number(row.created_by) === actor.id || Number(row.approved_by) === actor.id || Number(submitter) === actor.id) {
        throw new ForbiddenException('Người công bố phải độc lập với người tạo/gửi/phê duyệt');
      }
      await req().input('id', sql.BigInt, id).input('actor', sql.BigInt, actor.id).query(
        d.isPg
          ? `SELECT usp_publish_knowledge_version(@id, @actor);`
          : `EXEC dbo.usp_publish_knowledge_version @version_id=@id, @publisher_user_id=@actor;`
      );
      await req().input('id', sql.BigInt, id).input('actor', sql.BigInt, actor.id).input('note', sql.NVarChar(1000), reason).query(`
        INSERT INTO ${d.tbl('moderation_event')}(version_id, actor_id, action, from_status, to_status, reason_note, occurred_at)
        VALUES (@id, @actor, 'publish_note', 'published', 'published', @note, ${d.now});
      `);
    });
    return { ok: true, status: 'published', versionId: id, aiIndexUpdated: true };
  }

  async withdraw(raw: string, actor: Identity, body: Record<string, unknown>) {
    needRole(actor, EMERGENCY_WITHDRAW);
    const id = idOf(raw);
    const reason = text(body.reason, 1000, 'Lý do gỡ công bố', 15);
    const m = await this.meta(id);
    if (m.status !== 'published') {
      throw new ConflictException('Chỉ phiên bản đang công bố (published) mới được gỡ công bố');
    }
    const d = this.db.dialect;
    await this.db.transaction(async (req) => {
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
    const nowMs = Date.now();
    for (const [tok, entry] of this.undoWithdrawTokens.entries()) {
      if (entry.expiresAtMs < nowMs - 60_000) this.undoWithdrawTokens.delete(tok);
    }
    const undoToken =
      typeof globalThis.crypto?.randomUUID === 'function'
        ? globalThis.crypto.randomUUID().replace(/-/g, '')
        : `${nowMs.toString(36)}_${Math.random().toString(36).slice(2, 14)}`;
    const expiresAtMs = nowMs + 10_000;
    this.undoWithdrawTokens.set(undoToken, {
      versionId: id,
      actorId: actor.id,
      expiresAtMs,
      withdrawnAtMs: nowMs,
    });
    return {
      ok: true,
      status: 'withdrawn',
      versionId: id,
      aiIndexUpdated: true,
      undoToken,
      undoExpiresAt: new Date(expiresAtMs).toISOString(),
      undoTtlSeconds: 10,
    };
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
      throw new ConflictException('Đã hết thời hạn hoàn tác 10 giây; vui lòng thực hiện quy trình phê duyệt để công bố lại');
    }
    const d = this.db.dialect;
    await this.db.transaction(async (req) => {
      const curRes = await req().input('id', sql.BigInt, id).query(`
        SELECT kv.id, kv.item_id AS "itemId", kv.version_no AS "versionNo",
               kv.editorial_status AS status, kv.withdrawn_at AS "withdrawnAt",
               kv.approved_at AS "approvedAt", kv.approved_by AS "approvedBy",
               kv.effective_from AS "effectiveFrom",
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
        effectiveFrom: unknown; elapsedSeconds: number;
      } | undefined;
      if (!cur) throw new NotFoundException('Không tìm thấy phiên bản nội dung');
      if (cur.status !== 'published' || !cur.withdrawnAt) {
        throw new ConflictException('Phiên bản này không ở trạng thái vừa gỡ công bố');
      }
      if (Number(cur.elapsedSeconds ?? 999) > 12) {
        throw new ConflictException('Đã hết thời hạn hoàn tác 10 giây trên máy chủ');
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
      await req().input('id', sql.BigInt, id).query(`
        UPDATE ${d.tbl('knowledge_version')}
        SET withdrawn_at=NULL
        WHERE id=@id AND editorial_status='published' AND withdrawn_at IS NOT NULL;
      `);
      await req()
        .input('id', sql.BigInt, id)
        .input('actor', sql.BigInt, actor.id)
        .query(`
          INSERT INTO ${d.tbl('moderation_event')}(version_id, actor_id, action, from_status, to_status, reason_note, occurred_at)
          VALUES (@id, @actor, 'undo_withdraw', 'withdrawn', 'published', 'Hoàn tác gỡ công bố trong thời hạn 10 giây', ${d.now});
        `);
    });
    this.undoWithdrawTokens.delete(undoToken);
    return { ok: true, status: 'published', versionId: id, aiIndexUpdated: true };
  }

  async createNewVersion(raw: string, actor: Identity) {
    needRole(actor, WRITERS);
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

      const maxRes = await req().input('item', sql.BigInt, Number(src.itemId)).query(`
        SELECT COALESCE(MAX(version_no), 0) + 1 AS "nextNo" FROM ${d.tbl('knowledge_version')} WHERE item_id=@item;
      `);
      const nextNo = Number(maxRes.recordset[0]?.nextNo ?? 2);
      const shaText = `${src.title}\n${src.summary}\n${src.bodyMarkdown}`.slice(0, 4000);
      const effFrom = src.effectiveFrom ? String(src.effectiveFrom).slice(0, 10) : null;
      const effTo = src.effectiveTo ? String(src.effectiveTo).slice(0, 10) : null;

      const verRes = await req()
        .input('item', sql.BigInt, Number(src.itemId))
        .input('vno', sql.Int, nextNo)
        .input('title', sql.NVarChar(300), String(src.title ?? ''))
        .input('summary', sql.NVarChar(2000), String(src.summary ?? ''))
        .input('body', sql.NVarChar(sql.MAX), String(src.bodyMarkdown ?? ''))
        .input('from', sql.Date, effFrom)
        .input('to', sql.Date, effTo)
        .input('sup', sql.BigInt, id)
        .input('shaText', sql.NVarChar(4000), shaText)
        .input('actor', sql.BigInt, actor.id)
        .query(
          d.isPg
            ? `INSERT INTO knowledge_version(item_id,version_no,title,summary,body_markdown,editorial_status,effective_from,effective_to,supersedes_version_id,content_sha256,created_by,created_at)
               VALUES (@item,@vno,@title,@summary,@body,'draft',@from,@to,@sup,sha256(convert_to(@shaText,'UTF8')),@actor,NOW()) RETURNING id;`
            : `INSERT INTO dbo.knowledge_version(item_id,version_no,title,summary,body_markdown,editorial_status,effective_from,effective_to,supersedes_version_id,content_sha256,created_by,created_at)
               VALUES (@item,@vno,@title,@summary,@body,N'draft',@from,@to,@sup,HASHBYTES('SHA2_256',@shaText),@actor,SYSUTCDATETIME());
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
      // Copy domain-specific detail tables so updating a version preserves full structured metadata.
      await req().input('oldId', sql.BigInt, id).input('newId', sql.BigInt, newVersionId).query(`
        INSERT INTO ${d.tbl('procedure_detail')}(version_id, procedure_code, eligibility_note, processing_time_text, result_description)
        SELECT @newId, procedure_code, eligibility_note, processing_time_text, result_description FROM ${d.tbl('procedure_detail')} WHERE version_id=@oldId;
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

  async saveRiskAssessment(
    rawId: string,
    actor: Identity,
    body: { riskLevel?: unknown; reviewTrack?: unknown; summaryNote?: unknown },
  ) {
    needRole(actor, WRITERS);
    const id = idOf(rawId);
    const riskLevel = String(body.riskLevel ?? '').trim();
    const rawTrack = String(body.reviewTrack ?? '').trim();
    if (!['thap', 'trung_binh', 'cao'].includes(riskLevel)) {
      throw new BadRequestException('Mức độ rủi ro phải là thap, trung_binh hoặc cao');
    }
    const reviewTrack = riskLevel === 'cao' ? 'xac_minh' : (['nhanh', 'xac_minh'].includes(rawTrack) ? rawTrack : 'xac_minh');
    const note = typeof body.summaryNote === 'string' && body.summaryNote.trim()
      ? body.summaryNote.trim().slice(0, 1000)
      : `Kiểm tra tự động: rủi ro=${riskLevel}, luồng=${reviewTrack}`;

    const m = await this.meta(id);
    if (!['draft', 'rejected'].includes(m.status)) {
      throw new ConflictException('Chỉ cập nhật kết quả kiểm tra tự động cho bản nháp hoặc bản bị trả lại');
    }
    const d = this.db.dialect;
    await this.db.transaction(async (req) => {
      await req()
        .input('id', sql.BigInt, id)
        .input('risk', sql.NVarChar(20), riskLevel)
        .input('track', sql.NVarChar(20), reviewTrack)
        .query(`UPDATE ${d.tbl('knowledge_version')} SET risk_level=@risk, review_track=@track WHERE id=@id;`);
      await req()
        .input('ver', sql.BigInt, id)
        .input('actor', sql.BigInt, actor.id)
        .input('status', sql.NVarChar(20), m.status)
        .input('note', sql.NVarChar(1000), note)
        .query(`
          INSERT INTO ${d.tbl('moderation_event')}(version_id, actor_id, action, from_status, to_status, reason_note, occurred_at)
          VALUES (@ver, @actor, 'content_check', @status, @status, @note, ${d.now});
        `);
    });
    return { ok: true, versionId: id, riskLevel, reviewTrack };
  }
}
