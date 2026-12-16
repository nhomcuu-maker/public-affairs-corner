import {
  BadRequestException, ConflictException, ForbiddenException,
  Injectable, NotFoundException,
} from '@nestjs/common';
import * as sql from '../database/db-types';
import { DatabaseService } from '../database/database.service';
import type { Identity } from '../auth/auth.service';

const WRITERS = new Set(['author', 'editor', 'admin']);
const REVIEWERS = new Set(['reviewer', 'admin']);
const PUBLISHERS = new Set(['publisher', 'admin']);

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
function samePeople(actor: Identity, createdBy: number | null, submittedBy: number | null) {
  if (actor.id === createdBy || actor.id === submittedBy) {
    throw new ForbiddenException('Người tạo hoặc gửi duyệt không được tự kiểm duyệt nội dung');
  }
}

@Injectable()
export class WorkflowService {
  constructor(private readonly db: DatabaseService) {}

  private async meta(id: number) {
    const d = this.db.dialect;
    const r = await this.db.request().input('id', sql.BigInt, id).query(`
      SELECT ${d.top1Head} v.id, v.created_by AS "createdBy",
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
      createdBy: number | null; status: string; approvedBy: number | null;
      businessCode: string; submittedBy: number | null;
    };
  }

  // Preserve the user's existing draft, its evidence links and subtype metadata.
  // Editing only affects 4 header fields and recalculates the body SHA-256 in SQL.
  async saveDraft(raw: string, actor: Identity, body: Record<string, unknown>) {
    needRole(actor, WRITERS);
    const id = idOf(raw);
    const title = text(body.title, 300, 'Tiêu đề', 3);
    const summary = text(body.summary, 1600, 'Tóm tắt', 10);
    const markdown = text(body.bodyMarkdown, 50000, 'Nội dung', 10);
    const effectiveFrom = date(body.effectiveFrom);
    const original = await this.meta(id);
    if (original.status !== 'draft' && original.status !== 'rejected') {
      throw new ConflictException('Chỉ được chỉnh sửa phiên bản draft hoặc rejected');
    }
    if (!hasRole(actor, new Set(['editor','admin'])) && actor.id !== original.createdBy) {
      throw new ForbiddenException('Chỉ tác giả hoặc biên tập viên có quyền sửa');
    }
    const d = this.db.dialect;
    await this.db.transaction(async (req) => {
      const cur = await req().input('id', sql.BigInt, id).query(`
        SELECT editorial_status FROM ${d.tbl('knowledge_version')} ${d.updlock} WHERE id=@id ${d.forUpdate};
      `);
      const old = cur.recordset[0]?.editorial_status as string | undefined;
      if (!old || !['draft', 'rejected'].includes(old)) {
        throw new ConflictException('Phiên bản đã thay đổi trạng thái; vui lòng tải lại');
      }
      await req()
        .input('id', sql.BigInt, id)
        .input('title', sql.NVarChar(300), title)
        .input('summary', sql.NVarChar(1600), summary)
        .input('body', sql.NVarChar(sql.MAX), markdown)
        .input('effectiveFrom', sql.Date, effectiveFrom)
        .query(`
          UPDATE ${d.tbl('knowledge_version')}
          SET title=@title, summary=@summary, body_markdown=@body,
              effective_from=@effectiveFrom,
              content_sha256=${d.sha256Utf8('@body')},
              editorial_status='draft'
          WHERE id=@id;
        `);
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
    return { ok: true, status: 'draft', versionId: id };
  }

  async submit(raw: string, actor: Identity, body: Record<string,unknown>) {
    needRole(actor, WRITERS);
    const id = idOf(raw);
    const note = text(body.reason, 1000, 'Ghi chú gửi duyệt', 15);
    const original = await this.meta(id);
    if (!hasRole(actor, new Set(['editor','admin'])) && actor.id !== original.createdBy) {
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
    samePeople(actor, m.createdBy, m.submittedBy);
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
    samePeople(actor, m.createdBy, m.submittedBy);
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
    if (m.approvedBy === actor.id || m.createdBy === actor.id || m.submittedBy === actor.id) {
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
    return {ok:true,status:'published',versionId:id};
  }
}
