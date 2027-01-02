import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import * as fs from 'node:fs';
import * as path from 'node:path';
import * as sql from '../database/db-types';
import { DatabaseService } from '../database/database.service';
import type { Identity } from '../auth/auth.service';
import { hashPassword } from '../auth/auth.service';
import { isSuperAdmin } from '../auth/super-admin';

const ALLOWED_ROLES = new Set(['user', 'editor', 'reviewer', 'publisher', 'admin']);
const ALLOWED_USER_STATUS = new Set(['active', 'locked']);
const WRITER_ROLES = ['editor'];
const APPROVER_ROLES = ['reviewer', 'publisher'];
const ORGANIZATION_TYPES = new Set(['ministry', 'government_agency', 'local_government', 'service_provider']);

function optionalReason(value: unknown): string | null {
  if (value === undefined || value === null || value === '') return null;
  if (typeof value !== 'string' || value.trim().length > 500) throw new BadRequestException('Lý do tối đa 500 ký tự');
  return value.trim() || null;
}

function ensureId(raw: string, label = 'ID'): number {
  if (!/^[1-9]\d{0,14}$/.test(raw) || !Number.isSafeInteger(Number(raw))) {
    throw new BadRequestException(`${label} không hợp lệ`);
  }
  return Number(raw);
}

function readJsonSafe(filePath: string): unknown | null {
  try {
    if (fs.existsSync(filePath)) {
      return JSON.parse(fs.readFileSync(filePath, 'utf8'));
    }
  } catch {
    // Ignore malformed optional report files.
  }
  return null;
}

@Injectable()
export class AdminManagementService {
  constructor(private readonly db: DatabaseService) {}

  // --- 5.5 Hiệu lực & hậu kiểm ---
  async submitValidityReview(actor: Identity, body: Record<string, unknown>) {
    if (!actor.roles.some((r) => ['reviewer', 'publisher', 'admin'].includes(r))) {
      throw new ForbiddenException('Chỉ Reviewer, Publisher hoặc Admin mới được lập phiếu rà soát hiệu lực');
    }
    const versionId = ensureId(String(body.versionId ?? ''), 'Mã phiên bản');
    const conclusion = String(body.conclusion ?? '').trim();
    const note = String(body.note ?? '').trim().slice(0, 900);
    if (!['con_hieu_luc', 'het_hieu_luc_mot_phan', 'het_hieu_luc', 'can_cap_nhat'].includes(conclusion)) {
      throw new BadRequestException('Kết luận rà soát hiệu lực không hợp lệ');
    }

    const effectiveFrom = body.effectiveFrom ? String(body.effectiveFrom).trim() : null;
    const effectiveTo = body.effectiveTo ? String(body.effectiveTo).trim() : null;
    for (const dt of [effectiveFrom, effectiveTo]) {
      if (dt && (!/^\d{4}-\d{2}-\d{2}$/.test(dt) || new Date(dt + 'T00:00:00Z').toISOString().slice(0, 10) !== dt)) {
        throw new BadRequestException('Ngày hiệu lực phải theo định dạng YYYY-MM-DD hợp lệ');
      }
    }
    if (effectiveFrom && effectiveTo && effectiveTo <= effectiveFrom) {
      throw new BadRequestException('Ngày hết hiệu lực phải sau ngày hiệu lực');
    }
    if (note.length < 10) {
      throw new BadRequestException('Ghi chú rà soát: cần ít nhất 10 ký tự (đã đối chiếu văn bản nào, kết luận ra sao)');
    }

    const d = this.db.dialect;
    const today = new Date().toISOString().slice(0, 10);
    const verRes = await this.db.request().input('id', sql.BigInt, versionId).query(`
      SELECT ${d.top1Head} id, editorial_status AS status, withdrawn_at AS "withdrawnAt"
      FROM ${d.tbl('knowledge_version')} WHERE id=@id ${d.limit1Tail};
    `);
    if (!verRes.recordset.length) throw new NotFoundException('Không tìm thấy phiên bản nội dung');
    const status = String(verRes.recordset[0].status);
    const fullNote = `[Rà soát hiệu lực: ${conclusion}] ${note}`.trim().slice(0, 1000);

    // Bản nháp: chưa công bố nên sửa thẳng ngày của phiên bản.
    if (status === 'draft' || status === 'rejected') {
      await this.db.transaction(async (req) => {
        if (effectiveFrom || effectiveTo) {
          await req().input('id', sql.BigInt, versionId)
            .input('effFrom', sql.Date, effectiveFrom).input('effTo', sql.Date, effectiveTo)
            .query(`
              UPDATE ${d.tbl('knowledge_version')}
              SET effective_from = COALESCE(@effFrom, effective_from), effective_to = COALESCE(@effTo, effective_to)
              WHERE id=@id;
            `);
        }
        await req().input('ver', sql.BigInt, versionId).input('actor', sql.BigInt, actor.id)
          .input('st', sql.NVarChar(20), status).input('note', sql.NVarChar(1000), fullNote)
          .query(`
            INSERT INTO ${d.tbl('moderation_event')}(version_id, actor_id, action, from_status, to_status, reason_note, occurred_at)
            VALUES (@ver, @actor, 'content_check', @st, @st, @note, ${d.now});
          `);
      });
      return { ok: true, versionId, conclusion, reviewedBy: actor.displayName, reviewedAt: new Date().toISOString() };
    }
    if (status !== 'published') {
      throw new ConflictException('Tài liệu đang trong quy trình duyệt; chờ công bố xong rồi mới lập phiếu rà soát');
    }
    if (verRes.recordset[0].withdrawnAt) {
      throw new ConflictException('Tài liệu đã gỡ công bố; không cần rà soát hiệu lực');
    }

    // Bản đã công bố: nội dung bị khóa (trigger 53005). Ngày hiệu lực là thuộc tính của VĂN BẢN CĂN CỨ,
    // nên ghi vào văn bản căn cứ rồi để CSDL tự tính lại hiệu lực, gửi cảnh báo và đưa vào hàng hậu kiểm.
    const basisRes = await this.db.request().input('id', sql.BigInt, versionId).query(`
      SELECT kb.legal_document_id AS id FROM ${d.tbl('knowledge_basis_document')} kb
      WHERE kb.knowledge_version_id=@id ORDER BY CASE WHEN kb.basis_role='primary' THEN 0 ELSE 1 END, kb.legal_document_id;
    `);
    const basisIds = (basisRes.recordset as Array<{ id: number }>).map(r => Number(r.id));
    const endDate = effectiveTo ?? (conclusion === 'het_hieu_luc' ? today : null);
    if ((effectiveFrom || endDate) && !basisIds.length) {
      throw new BadRequestException('Tài liệu này không có văn bản căn cứ để ghi ngày hiệu lực. Hãy tạo phiên bản cập nhật để sửa ngày.');
    }
    await this.db.transaction(async (req) => {
      if (effectiveFrom || endDate) {
        const primary = basisIds[0];
        const cur = await req().input('doc', sql.BigInt, primary).query(`
          SELECT effective_from AS "effectiveFrom" FROM ${d.tbl('legal_document')} WHERE id=@doc;
        `);
        const curFrom = cur.recordset[0]?.effectiveFrom;
        const curFromIso = curFrom instanceof Date
          ? `${curFrom.getFullYear()}-${String(curFrom.getMonth() + 1).padStart(2, '0')}-${String(curFrom.getDate()).padStart(2, '0')}`
          : (curFrom ? String(curFrom).slice(0, 10) : null);
        const fromCheck = effectiveFrom ?? curFromIso;
        if (endDate && fromCheck && endDate <= fromCheck) {
          throw new BadRequestException(`Ngày hết hiệu lực (${endDate}) phải sau ngày hiệu lực của văn bản căn cứ (${fromCheck})`);
        }
        await req().input('doc', sql.BigInt, primary)
          .input('effFrom', sql.Date, effectiveFrom).input('effTo', sql.Date, endDate)
          .query(`
            UPDATE ${d.tbl('legal_document')}
            SET effective_from = COALESCE(@effFrom, effective_from),
                effective_to = COALESCE(@effTo, effective_to)
            WHERE id=@doc;
          `);
        await req().query(d.isPg ? `SELECT usp_refresh_legal_validity(NULL);` : `EXEC dbo.usp_refresh_legal_validity @as_of=NULL;`);
      }
      // Ghi kết quả hậu kiểm bằng thủ tục của CSDL: "còn phù hợp" hẹn lần sau sau 180 ngày,
      // các kết luận khác đưa bài vào hàng "cần cập nhật" ngay hôm nay.
      const outcome = conclusion === 'con_hieu_luc' ? 'con_phu_hop' : 'can_cap_nhat';
      const next = new Date(Date.now() + 180 * 86400000).toISOString().slice(0, 10);
      await req().input('id', sql.BigInt, versionId).input('actor', sql.BigInt, actor.id)
        .input('outcome', sql.NVarChar(16), outcome).input('next', sql.Date, outcome === 'con_phu_hop' ? next : null)
        .input('note', sql.NVarChar(1000), fullNote)
        .query(d.isPg
          ? `SELECT usp_record_post_review(@id, @actor, @outcome, @next, @note);`
          : `EXEC dbo.usp_record_post_review @version_id=@id, @actor_user_id=@actor, @outcome=@outcome, @next_review_at=@next, @note=@note;`);
    });

    return {
      ok: true, versionId, conclusion,
      updatedLegalDocument: (effectiveFrom || endDate) ? basisIds[0] : null,
      needsWithdraw: conclusion === 'het_hieu_luc',
      reviewedBy: actor.displayName, reviewedAt: new Date().toISOString(),
    };
  }

  async resolvePostReviewReport(rawId: string, actor: Identity, body: Record<string, unknown>) {
    if (!actor.roles.some((r) => ['reviewer', 'publisher', 'admin'].includes(r))) {
      throw new ForbiddenException('Chỉ Reviewer, Publisher hoặc Admin mới được đóng công việc hậu kiểm');
    }
    const id = ensureId(rawId, 'Mã báo cáo');
    const resolutionStatus = String(body.status ?? 'resolved').trim();
    if (!['resolved', 'dismissed', 'reviewing'].includes(resolutionStatus)) {
      throw new BadRequestException('Trạng thái xử lý hậu kiểm không hợp lệ');
    }
    const d = this.db.dialect;
    const res = await this.db.request()
      .input('id', sql.BigInt, id)
      .input('st', sql.NVarChar(20), resolutionStatus)
      .query(`UPDATE ${d.tbl('content_report')} SET report_status=@st WHERE id=@id;`);
    if (Number(res.rowsAffected[0]) !== 1) throw new NotFoundException('Không tìm thấy báo cáo hậu kiểm');
    return { ok: true, id, status: resolutionStatus };
  }

  // --- 5.8 Tài khoản & phân quyền ---
  // Chỉ tài khoản Quản trị cao nhất (SUPER_ADMIN_EMAIL, có vai trò admin) được xem và đổi tài khoản, phân quyền, hệ thống.
  private requireAdmin(actor: Identity) {
    if (!isSuperAdmin(actor)) {
      throw new ForbiddenException('Chỉ Quản trị viên cao nhất mới được xem và thực hiện quản lý tài khoản, phân quyền, hệ thống');
    }
  }

  // Ghi nhật ký quản trị tài khoản. Chạy sau khi thao tác đã lưu; nếu CSDL chưa có bảng (chưa chạy tệp nâng cấp) thì báo lại, không làm hỏng thao tác.
  private async logAccountAction(actor: Identity, action: 'roles' | 'status' | 'revoke_sessions', targetId: number,
    before: string | null, after: string | null, reason: string | null): Promise<boolean> {
    const d = this.db.dialect;
    try {
      await this.db.request()
        .input('action', sql.NVarChar(30), action)
        .input('target', sql.BigInt, targetId)
        .input('actor', sql.BigInt, actor.id)
        .input('before', sql.NVarChar(400), before)
        .input('after', sql.NVarChar(400), after)
        .input('reason', sql.NVarChar(500), reason)
        .query(`
          INSERT INTO ${d.tbl('account_admin_log')}(action, target_user_id, actor_id, before_value, after_value, reason_note, occurred_at)
          VALUES (@action, @target, @actor, @before, @after, @reason, ${d.now});
        `);
      return true;
    } catch {
      return false;
    }
  }

  async listUsers(actor: Identity, query: { q?: string; role?: string; status?: string }) {
    this.requireAdmin(actor);
    const q = (query.q ?? '').trim();
    const role = (query.role ?? '').trim().toLowerCase();
    const status = (query.status ?? '').trim().toLowerCase();
    if (role && !ALLOWED_ROLES.has(role)) throw new BadRequestException('Vai trò lọc không hợp lệ');
    if (status && !ALLOWED_USER_STATUS.has(status)) throw new BadRequestException('Trạng thái tài khoản lọc không hợp lệ');

    const d = this.db.dialect;
    const pattern = '%' + q.replace(/~/g, '~~').replace(/%/g, '~%').replace(/_/g, '~_').replace(/\[/g, '~[') + '%';

    const [usersRes, rolesRes, allRolesRes] = await Promise.all([
      this.db.request()
        .input('needle', sql.NVarChar(220), pattern)
        .input('status', sql.NVarChar(20), status)
        .query(`
          SELECT ${d.topHead(100)} u.id, u.display_name AS "displayName", u.email,
                 u.account_status AS "accountStatus", u.created_at AS "createdAt"
          FROM ${d.tbl('app_user')} u
          WHERE (@status='' OR u.account_status=@status)
            AND (@needle='%%' OR u.email ${d.like} @needle ESCAPE '~' OR u.display_name ${d.like} @needle ESCAPE '~')
          ORDER BY u.id DESC ${d.limitTail(100)};
        `),
      this.db.request().query(`
        SELECT ur.user_id AS "userId", r.role_code AS "roleCode", ur.granted_at AS "grantedAt"
        FROM ${d.tbl('user_role')} ur
        JOIN ${d.tbl('role')} r ON r.id = ur.role_id;
      `),
      this.db.request().query(`SELECT id, role_code AS "roleCode", role_name AS "roleName" FROM ${d.tbl('role')} WHERE role_code IN ('user','editor','reviewer','publisher','admin') ORDER BY id;`),
    ]);

    const rolesByUser = new Map<number, string[]>();
    for (const r of rolesRes.recordset as Array<{ userId: number; roleCode: string }>) {
      const uid = Number(r.userId);
      const list = rolesByUser.get(uid) ?? [];
      list.push(r.roleCode);
      rolesByUser.set(uid, list);
    }

    let items = (usersRes.recordset as Array<{ id: number; displayName: string; email: string; accountStatus: string; createdAt: string }>)
      .map((u) => ({
        ...u,
        roles: rolesByUser.get(Number(u.id)) ?? [],
      }));

    if (role === 'user') {
      items = items.filter((u) => u.roles.includes('user') || u.roles.length === 0);
    } else if (role) {
      items = items.filter((u) => u.roles.includes(role));
    }

    return { items, availableRoles: allRolesRes.recordset };
  }

  async createUser(actor: Identity, body: Record<string, unknown>) {
    this.requireAdmin(actor);
    const displayName = typeof body.displayName === 'string' ? body.displayName.trim() : '';
    if (displayName.length < 2 || displayName.length > 180) {
      throw new BadRequestException('Họ tên cần từ 2 đến 180 ký tự');
    }
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    if (email.length < 6 || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new BadRequestException('Email không hợp lệ');
    }
    if (email.endsWith('@example.invalid')) {
      throw new BadRequestException('Không thể tạo email mẫu (@example.invalid)');
    }
    const rawPassword = typeof body.password === 'string' ? body.password : '';
    if (rawPassword.length < 6 || rawPassword.length > 128) {
      throw new BadRequestException('Mật khẩu cần từ 6 đến 128 ký tự');
    }
    const accountStatus = body.accountStatus !== undefined && String(body.accountStatus).trim() !== ''
      ? String(body.accountStatus).trim().toLowerCase()
      : 'active';
    if (!ALLOWED_USER_STATUS.has(accountStatus)) {
      throw new BadRequestException('Trạng thái tài khoản phải là active hoặc locked');
    }
    const rolesRaw = Array.isArray(body.roles)
      ? body.roles.map((r) => String(r).trim().toLowerCase()).filter(Boolean)
      : ['user'];
    const uniqueRoles = Array.from(new Set(rolesRaw.length ? rolesRaw : ['user']));
    for (const r of uniqueRoles) {
      if (!ALLOWED_ROLES.has(r)) throw new BadRequestException(`Vai trò "${r}" không hợp lệ`);
      if (r === 'admin') {
        throw new ForbiddenException('Không được cấp vai trò Admin khi tạo tài khoản mới: hệ thống chỉ có một Quản trị viên cao nhất');
      }
    }
    const reason = optionalReason(body.reason);
    const conflict = uniqueRoles.some((r) => WRITER_ROLES.includes(r)) && uniqueRoles.some((r) => APPROVER_ROLES.includes(r));

    const { salt, hash } = await hashPassword(rawPassword);
    const d = this.db.dialect;

    let createdId: number;
    try {
      createdId = await this.db.transaction(async (req) => {
        const dup = await req()
          .input('email', sql.NVarChar(254), email)
          .query(`SELECT ${d.top1Head} id FROM ${d.tbl('app_user')} WHERE LOWER(email)=LOWER(@email) ${d.limit1Tail};`);
        if (dup.recordset.length) {
          throw new ConflictException('Email này đã tồn tại trong hệ thống');
        }

        let newId: number;
        if (d.isPg) {
          const uRes = await req()
            .input('name', sql.NVarChar(180), displayName)
            .input('email', sql.NVarChar(254), email)
            .input('st', sql.NVarChar(20), accountStatus)
            .query(`
              INSERT INTO app_user (display_name, email, account_status, created_at)
              VALUES (@name, @email, @st, NOW())
              RETURNING id;
            `);
          newId = Number(uRes.recordset[0].id);
        } else {
          const uRes = await req()
            .input('name', sql.NVarChar(180), displayName)
            .input('email', sql.NVarChar(254), email)
            .input('st', sql.NVarChar(20), accountStatus)
            .query(`
              INSERT INTO ${d.tbl('app_user')} (display_name, email, account_status, created_at)
              VALUES (@name, @email, @st, SYSUTCDATETIME());
              SELECT CONVERT(BIGINT, SCOPE_IDENTITY()) AS id;
            `);
          newId = Number(uRes.recordset[0].id);
        }

        await req()
          .input('uid', sql.BigInt, newId)
          .input('salt', sql.VarBinary(32), salt)
          .input('hash', sql.VarBinary(64), hash)
          .query(`
            INSERT INTO ${d.tbl('auth_credential')} (user_id, password_salt, password_hash)
            VALUES (@uid, @salt, @hash);
          `);

        for (const rc of uniqueRoles) {
          await req()
            .input('uid', sql.BigInt, newId)
            .input('rc', sql.NVarChar(40), rc)
            .query(`
              INSERT INTO ${d.tbl('user_role')} (user_id, role_id, granted_at)
              SELECT @uid, id, ${d.now} FROM ${d.tbl('role')} WHERE role_code=@rc;
            `);
        }
        return newId;
      });
    } catch (err) {
      if (err instanceof ConflictException || err instanceof BadRequestException || err instanceof ForbiddenException) {
        throw err;
      }
      const e = err as { message?: string; code?: string };
      if (e.code === '23505' || /2601|2627|23505|duplicate|unique/i.test(String(e.message ?? ''))) {
        throw new ConflictException('Email này đã tồn tại trong hệ thống');
      }
      throw err;
    }

    const logged = await this.logAccountAction(
      actor,
      'roles',
      createdId,
      '(tạo mới)',
      uniqueRoles.join(','),
      reason || 'Admin tạo tài khoản trực tiếp',
    );
    return {
      ok: true,
      id: createdId,
      email,
      displayName,
      accountStatus,
      roles: uniqueRoles,
      logged,
      warning: conflict
        ? 'Tài khoản này vừa có vai trò nhập bài vừa có vai trò duyệt. Hệ thống vẫn chặn tự duyệt bài do chính họ nhập, nhưng nên giữ mỗi người một vai trò chính.'
        : undefined,
      message: `Đã tạo tài khoản ${email} thành công. Người dùng có thể đăng nhập ngay.`,
    };
  }

  async updateUserRoles(rawUserId: string, actor: Identity, body: Record<string, unknown>) {
    this.requireAdmin(actor);
    const targetId = ensureId(rawUserId, 'Mã tài khoản');
    const rolesRaw = Array.isArray(body.roles) ? body.roles.map((r) => String(r).trim().toLowerCase()) : null;
    if (!rolesRaw) throw new BadRequestException('Danh sách vai trò không hợp lệ');
    const uniqueRoles = Array.from(new Set(rolesRaw));
    for (const r of uniqueRoles) {
      if (!ALLOWED_ROLES.has(r)) throw new BadRequestException(`Vai trò "${r}" không hợp lệ`);
    }
    const actorId = Number(actor.id);
    if (targetId === actorId && !uniqueRoles.includes('admin')) {
      throw new ForbiddenException('Không được tự thu hồi quyền Admin của chính mình');
    }
    if (targetId !== actorId && uniqueRoles.includes('admin')) {
      throw new ForbiddenException('Không được cấp vai trò Admin cho tài khoản khác: hệ thống chỉ có một Quản trị viên cao nhất');
    }
    const reason = typeof body.reason === 'string' ? body.reason.trim() : '';
    if (reason.length < 10 || reason.length > 500) {
      throw new BadRequestException('Cần ghi lý do đổi quyền (từ 10 đến 500 ký tự)');
    }
    const conflict = uniqueRoles.some((r) => WRITER_ROLES.includes(r)) && uniqueRoles.some((r) => APPROVER_ROLES.includes(r));

    const d = this.db.dialect;
    return this.db.transaction(async (req) => {
      const userRes = await req().input('id', sql.BigInt, targetId).query(`
        SELECT ${d.top1Head} id, email FROM ${d.tbl('app_user')} WHERE id=@id ${d.limit1Tail};
      `);
      if (!userRes.recordset.length) throw new NotFoundException('Không tìm thấy tài khoản');
      const beforeRes = await req().input('id', sql.BigInt, targetId).query(`
        SELECT r.role_code AS "roleCode" FROM ${d.tbl('user_role')} ur
        JOIN ${d.tbl('role')} r ON r.id=ur.role_id WHERE ur.user_id=@id;
      `);
      const beforeRoles = (beforeRes.recordset as Array<{ roleCode: string }>).map((x) => x.roleCode).sort();

      // Ensure at least one active admin remains
      if (!uniqueRoles.includes('admin')) {
        const otherAdmins = await req().input('id', sql.BigInt, targetId).query(`
          SELECT COUNT(DISTINCT u.id) AS total
          FROM ${d.tbl('app_user')} u
          JOIN ${d.tbl('user_role')} ur ON ur.user_id=u.id
          JOIN ${d.tbl('role')} r ON r.id=ur.role_id AND r.role_code='admin'
          WHERE u.id <> @id AND u.account_status='active';
        `);
        if (Number(otherAdmins.recordset[0]?.total ?? 0) === 0) {
          throw new ConflictException('Không thể gỡ quyền Admin cuối cùng đang hoạt động trong hệ thống');
        }
      }

      if (uniqueRoles.includes('admin')) {
        await req().query(
          d.isPg
            ? `INSERT INTO role(role_code, role_name) VALUES ('admin','Quản trị viên hệ thống') ON CONFLICT (role_code) DO NOTHING;`
            : `IF NOT EXISTS (SELECT 1 FROM dbo.role WHERE role_code='admin') INSERT INTO dbo.role(role_code, role_name) VALUES ('admin', N'Quản trị viên hệ thống');`
        );
      }

      await req().input('id', sql.BigInt, targetId).query(`DELETE FROM ${d.tbl('user_role')} WHERE user_id=@id;`);
      for (const rc of uniqueRoles) {
        await req().input('uid', sql.BigInt, targetId).input('rc', sql.NVarChar(40), rc).query(`
          INSERT INTO ${d.tbl('user_role')}(user_id, role_id, granted_at)
          SELECT @uid, id, ${d.now} FROM ${d.tbl('role')} WHERE role_code=@rc;
        `);
      }

      return { userId: targetId, roles: uniqueRoles, beforeRoles };
    }).then(async (done) => {
      const logged = await this.logAccountAction(actor, 'roles', targetId, done.beforeRoles.join(',') || 'user',
        [...done.roles].sort().join(',') || 'user', reason);
      return {
        ok: true,
        userId: done.userId,
        roles: done.roles,
        logged,
        warning: conflict
          ? 'Tài khoản này vừa có vai trò nhập bài vừa có vai trò duyệt. Hệ thống vẫn chặn duyệt bài do chính họ nhập, nhưng nên giữ mỗi người một vai trò chính.'
          : undefined,
      };
    });
  }

  async updateUserStatus(rawUserId: string, actor: Identity, body: Record<string, unknown>) {
    this.requireAdmin(actor);
    const targetId = ensureId(rawUserId, 'Mã tài khoản');
    const status = String(body.status ?? '').trim().toLowerCase();
    if (!ALLOWED_USER_STATUS.has(status)) throw new BadRequestException('Trạng thái phải là active hoặc locked');
    const actorId = Number(actor.id);
    if (targetId === actorId && status === 'locked') {
      throw new ForbiddenException('Không thể tự khóa tài khoản của chính mình');
    }
    const reason = optionalReason(body.reason);
    const d = this.db.dialect;
    return this.db.transaction(async (req) => {
      if (status === 'locked') {
        const otherAdmins = await req().input('id', sql.BigInt, targetId).query(`
          SELECT COUNT(DISTINCT u.id) AS total
          FROM ${d.tbl('app_user')} u
          JOIN ${d.tbl('user_role')} ur ON ur.user_id=u.id
          JOIN ${d.tbl('role')} r ON r.id=ur.role_id AND r.role_code='admin'
          WHERE u.id <> @id AND u.account_status='active';
        `);
        const isTargetAdmin = await req().input('id', sql.BigInt, targetId).query(`
          SELECT COUNT(*) AS total FROM ${d.tbl('user_role')} ur
          JOIN ${d.tbl('role')} r ON r.id=ur.role_id AND r.role_code='admin' WHERE ur.user_id=@id;
        `);
        if (Number(isTargetAdmin.recordset[0]?.total ?? 0) > 0 && Number(otherAdmins.recordset[0]?.total ?? 0) === 0) {
          throw new ConflictException('Không thể khóa tài khoản Admin cuối cùng đang hoạt động');
        }
      }
      const res = await req().input('id', sql.BigInt, targetId).input('st', sql.NVarChar(20), status).query(`
        UPDATE ${d.tbl('app_user')} SET account_status=@st WHERE id=@id;
      `);
      if (Number(res.rowsAffected[0]) !== 1) throw new NotFoundException('Không tìm thấy tài khoản');
      if (status === 'locked') {
        await req().input('id', sql.BigInt, targetId).query(`
          UPDATE ${d.tbl('auth_session')} SET revoked_at=${d.now} WHERE user_id=@id AND revoked_at IS NULL;
        `).catch(() => {});
      }
      return { ok: true, userId: targetId, accountStatus: status };
    }).then(async (done) => {
      const logged = await this.logAccountAction(actor, 'status', targetId, null, status, reason);
      return { ...done, logged };
    });
  }

  async revokeUserSessions(rawUserId: string, actor: Identity) {
    this.requireAdmin(actor);
    const targetId = ensureId(rawUserId, 'Mã tài khoản');
    const d = this.db.dialect;
    await this.db.request().input('id', sql.BigInt, targetId).query(`
      UPDATE ${d.tbl('auth_session')} SET revoked_at=${d.now} WHERE user_id=@id AND revoked_at IS NULL;
    `);
    const logged = await this.logAccountAction(actor, 'revoke_sessions', targetId, null, null, null);
    return { ok: true, userId: targetId, message: 'Đã thu hồi toàn bộ phiên đăng nhập', logged };
  }

  // --- 5.9 Quản lý hệ thống ---
  async systemOverview(actor: Identity) {
    this.requireAdmin(actor);
    const d = this.db.dialect;
    const [categories, adminUnits, organizations, logs, accountLogs] = await Promise.all([
      this.db.request().query(`
        SELECT c.id, d.code AS "domainCode", c.code, c.name, c.is_active AS "isActive"
        FROM ${d.tbl('category')} c
        JOIN ${d.tbl('domain')} d ON d.id=c.domain_id
        ORDER BY d.code, c.id;
      `),
      this.db.request().query(`
        SELECT id, official_code AS "officialCode", name, level AS "unitLevel"
        FROM ${d.tbl('admin_unit')}
        WHERE parent_id IS NULL
        ORDER BY name;
      `).catch(() => ({ recordset: [] })),
      this.db.request().query(`
        SELECT id, name, organization_type AS "orgKind"
        FROM ${d.tbl('organization')}
        ORDER BY id;
      `).catch(() => ({ recordset: [] })),
      this.db.request().query(`
        SELECT ${d.topHead(40)} me.id, me.version_id AS "versionId", ki.business_code AS "businessCode",
               me.action, me.from_status AS "fromStatus", me.to_status AS "toStatus",
               me.reason_note AS "reasonNote", me.occurred_at AS "occurredAt", au.display_name AS "actorName"
        FROM ${d.tbl('moderation_event')} me
        JOIN ${d.tbl('knowledge_version')} kv ON kv.id=me.version_id
        JOIN ${d.tbl('knowledge_item')} ki ON ki.id=kv.item_id
        LEFT JOIN ${d.tbl('app_user')} au ON au.id=me.actor_id
        ORDER BY me.occurred_at DESC, me.id DESC ${d.limitTail(40)};
      `).catch(() => ({ recordset: [] })),
      this.db.request().query(`
        SELECT ${d.topHead(40)} l.id, l.action, l.before_value AS "beforeValue", l.after_value AS "afterValue",
               l.reason_note AS "reasonNote", l.occurred_at AS "occurredAt",
               ac.display_name AS "actorName", tg.email AS "targetEmail"
        FROM ${d.tbl('account_admin_log')} l
        LEFT JOIN ${d.tbl('app_user')} ac ON ac.id=l.actor_id
        LEFT JOIN ${d.tbl('app_user')} tg ON tg.id=l.target_user_id
        ORDER BY l.occurred_at DESC, l.id DESC ${d.limitTail(40)};
      `).then((r) => ({ recordset: r.recordset, ready: true })).catch(() => ({ recordset: [], ready: false })),
    ]);
    return {
      database: { engine: this.db.engine, connected: true },
      aiConfigured: Boolean(process.env.AI_MODEL?.trim()),
      aiProvider: process.env.AI_PROVIDER?.toLowerCase() === 'ollama' ? 'ollama-local' : (process.env.AI_PROVIDER || 'none'),
      categories: categories.recordset,
      adminUnits: adminUnits.recordset,
      organizations: organizations.recordset,
      logs: logs.recordset,
      accountLogs: accountLogs.recordset,
      accountLogReady: accountLogs.ready,
    };
  }

  async toggleCategory(rawId: string, actor: Identity, isActive: boolean) {
    this.requireAdmin(actor);
    const id = ensureId(rawId, 'Mã danh mục');
    const d = this.db.dialect;
    const val = d.isPg ? (isActive ? 'TRUE' : 'FALSE') : (isActive ? '1' : '0');
    const res = await this.db.request().input('id', sql.BigInt, id).query(`UPDATE ${d.tbl('category')} SET is_active=${val} WHERE id=@id;`);
    if (Number(res.rowsAffected[0]) !== 1) throw new NotFoundException('Không tìm thấy danh mục');
    return { ok: true, id, isActive };
  }

  // Thêm cơ quan còn thiếu khi đang nhập liệu. Mã GDS_ORG_THEM_N_ là nơi nhận hồ sơ, GDS_ORG_THEM_K_ là loại khác;
  // giao diện dựa vào tiền tố này để đưa cơ quan vào đúng danh sách chọn.
  async createOrganization(actor: Identity, body: Record<string, unknown>) {
    this.requireAdmin(actor);
    const clean = (v: unknown) => String(v ?? '').normalize('NFC').replace(/\s+/g, ' ').trim();
    const name = clean(body.name);
    if (name.length < 5 || name.length > 200) throw new BadRequestException('Tên cơ quan cần từ 5 đến 200 ký tự');
    const type = String(body.organizationType ?? '');
    if (!ORGANIZATION_TYPES.has(type)) throw new BadRequestException('Loại cơ quan không hợp lệ');
    const d = this.db.dialect;
    const all = await this.db.request().query(`SELECT name FROM ${d.tbl('organization')};`);
    const key = name.toLocaleLowerCase('vi');
    const same = all.recordset.find((r: { name?: unknown }) => clean(r.name).toLocaleLowerCase('vi') === key);
    if (same) throw new ConflictException(`Cơ quan "${clean(same.name)}" đã có trong danh mục`);
    const code = `GDS_ORG_THEM_${body.receiving === true ? 'N' : 'K'}_${globalThis.crypto.randomUUID().replace(/-/g, '').slice(0, 12).toUpperCase()}`;
    await this.db.request()
      .input('code', sql.NVarChar(64), code).input('name', sql.NVarChar(200), name).input('type', sql.NVarChar(40), type)
      .query(`INSERT INTO ${d.tbl('organization')}(organization_code, name, organization_type) VALUES (@code, @name, @type);`);
    const row = await this.db.request().input('code', sql.NVarChar(64), code)
      .query(`SELECT id FROM ${d.tbl('organization')} WHERE organization_code=@code;`);
    return { id: Number(row.recordset[0]?.id), name, code };
  }

  // --- Thùng rác ---
  // Xóa bài = đánh dấu knowledge_item.deleted_at: mọi nơi đọc đã lọc cột này nên bài biến khỏi web,
  // tìm kiếm, trợ lý và danh sách quản trị. Không xóa dòng nào, nên khôi phục được và giữ lịch sử.
  async trashItem(actor: Identity, rawVersionId: string, body: Record<string, unknown>) {
    this.requireAdmin(actor);
    const versionId = ensureId(rawVersionId, 'Mã phiên bản');
    const reason = String(body.reason ?? '').trim();
    if (reason.length < 10 || reason.length > 500) throw new BadRequestException('Lý do xóa cần từ 10 đến 500 ký tự');
    return this.setTrashed(actor, versionId, true, reason);
  }

  async restoreItem(actor: Identity, rawVersionId: string) {
    this.requireAdmin(actor);
    return this.setTrashed(actor, ensureId(rawVersionId, 'Mã phiên bản'), false, 'Khôi phục từ Thùng rác');
  }

  private async setTrashed(actor: Identity, versionId: number, trash: boolean, reason: string) {
    const d = this.db.dialect;
    let itemId = 0;
    await this.db.transaction(async (req) => {
      const cur = await req().input('v', sql.BigInt, versionId).query(`
        SELECT kv.item_id AS "itemId", kv.editorial_status AS status, ki.deleted_at AS "deletedAt"
        FROM ${d.tbl('knowledge_version')} kv
        JOIN ${d.tbl('knowledge_item')} ki ON ki.id=kv.item_id
        WHERE kv.id=@v;
      `);
      const row = cur.recordset[0] as { itemId?: number; status?: string; deletedAt?: unknown } | undefined;
      if (!row?.itemId) throw new NotFoundException('Không tìm thấy bài');
      itemId = Number(row.itemId);
      const upd = await req().input('i', sql.BigInt, itemId).query(`
        UPDATE ${d.tbl('knowledge_item')} SET deleted_at=${trash ? d.now : 'NULL'}
        WHERE id=@i AND deleted_at IS ${trash ? '' : 'NOT '}NULL;
      `);
      if (upd.rowsAffected[0] !== 1) {
        throw new ConflictException(trash ? 'Bài đã nằm trong Thùng rác' : 'Bài không nằm trong Thùng rác');
      }
      await req()
        .input('v', sql.BigInt, versionId).input('a', sql.BigInt, actor.id)
        .input('act', sql.NVarChar(24), trash ? 'archive' : 'revise')
        .input('s', sql.NVarChar(24), String(row.status))
        .input('n', sql.NVarChar(1000), `${trash ? 'Xóa bài (Thùng rác)' : 'Khôi phục bài'}: ${reason}`)
        .query(`
          INSERT INTO ${d.tbl('moderation_event')}(version_id, actor_id, action, from_status, to_status, reason_note, occurred_at)
          VALUES (@v, @a, @act, @s, @s, @n, ${d.now});
        `);
    });
    return { ok: true, itemId, versionId, deleted: trash };
  }

  async listTrash(actor: Identity) {
    this.requireAdmin(actor);
    const d = this.db.dialect;
    const res = await this.db.request().query(`
      SELECT ki.business_code AS "businessCode", dm.code AS "domainCode", ki.deleted_at AS "deletedAt",
             kv.id AS "versionId", kv.title
      FROM ${d.tbl('knowledge_item')} ki
      JOIN ${d.tbl('domain')} dm ON dm.id=ki.domain_id
      JOIN ${d.tbl('knowledge_version')} kv
        ON kv.id=(SELECT MAX(x.id) FROM ${d.tbl('knowledge_version')} x WHERE x.item_id=ki.id)
      WHERE ki.deleted_at IS NOT NULL
      ORDER BY ki.deleted_at DESC;
    `);
    return { items: res.recordset };
  }

  // --- 5.6 Quản lý RAG ---
  async ragOverview() {
    const d = this.db.dialect;
    const [indexStatsRes, docsRes] = await Promise.all([
      this.db.request().query(`
        SELECT
          COUNT(*) FILTER (WHERE kv.editorial_status='published' AND kv.withdrawn_at IS NULL) AS "publishedVersions",
          COUNT(*) FILTER (WHERE kv.editorial_status IN ('draft','review','rejected','approved')) AS "nonPublicVersions",
          COUNT(*) FILTER (WHERE kv.editorial_status='published' AND kv.withdrawn_at IS NULL AND (kv.effective_to IS NULL OR kv.effective_to >= CURRENT_DATE)) AS "eligiblePublicIndex"
        FROM ${d.tbl('knowledge_version')} kv
        JOIN ${d.tbl('knowledge_item')} ki ON ki.id=kv.item_id AND ki.deleted_at IS NULL;
      `).catch(() => ({ recordset: [{ publishedVersions: 0, nonPublicVersions: 0, eligiblePublicIndex: 0 }] })),
      this.db.request().query(`
        SELECT ${d.topHead(50)} kv.id AS "versionId", ki.business_code AS "businessCode", d.code AS "domainCode",
               kv.title, kv.editorial_status AS "editorialStatus", kv.effective_from AS "effectiveFrom",
               kv.effective_to AS "effectiveTo", kv.published_at AS "publishedAt"
        FROM ${d.tbl('knowledge_version')} kv
        JOIN ${d.tbl('knowledge_item')} ki ON ki.id=kv.item_id AND ki.deleted_at IS NULL
        JOIN ${d.tbl('domain')} d ON d.id=ki.domain_id
        ORDER BY kv.published_at DESC NULLS LAST, kv.id DESC ${d.limitTail(50)};
      `).catch(() => ({ recordset: [] })),
    ]);

    const root = process.cwd();
    const evalSummary = readJsonSafe(path.join(root, 'data/eval100/experiment_eval_summary.json'));
    const devSummary = readJsonSafe(path.join(root, 'data/eval100/experiment_dev_summary.json'));
    const intentModel = readJsonSafe(path.join(root, 'data/training/intent-model.json')) as Record<string, unknown> | null;

    let lawRagFiles: string[] = [];
    const processedDir = path.join(root, 'data/law_rag/processed');
    try {
      if (fs.existsSync(processedDir)) {
        lawRagFiles = fs.readdirSync(processedDir).slice(0, 50);
      }
    } catch { /* ignore */ }

    return {
      indexStats: indexStatsRes.recordset[0] ?? { publishedVersions: 0, nonPublicVersions: 0, eligiblePublicIndex: 0 },
      documents: docsRes.recordset,
      lawRagFiles,
      intentModelMetrics: intentModel ? {
        version: intentModel.version,
        trainedAt: intentModel.trainedAt,
        vocabSize: intentModel.vocabSize,
        trainDocs: intentModel.trainDocs,
        metrics: intentModel.metrics,
      } : null,
      evalSummary,
      devSummary,
    };
  }
}
