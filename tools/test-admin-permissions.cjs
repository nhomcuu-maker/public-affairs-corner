'use strict';
// Kiểm thử phân quyền trang quản trị theo thiết kế 21/12/2026 (docs/KIEM_DUYET_VA_TAI_KHOAN.md):
// chỉ Quản trị viên cao nhất (SUPER_ADMIN_EMAIL + vai trò admin) xem/đổi tài khoản, hệ thống;
// không cấp admin cho người khác; đổi quyền phải có lý do và được ghi nhật ký; admin không nhập/duyệt/công bố.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const root = path.resolve(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');

function loadTs(relPath, deps = {}) {
  const out = ts.transpileModule(read(relPath), {
    fileName: relPath,
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, experimentalDecorators: true },
  });
  const mod = { exports: {} };
  new Function('require', 'module', 'exports', out.outputText)((id) => {
    if (id in deps) return deps[id];
    if (id === 'node:fs' || id === 'fs') return fs;
    if (id === 'node:path' || id === 'path') return path;
    throw new Error('Unexpected import: ' + id);
  }, mod, mod.exports);
  return mod.exports;
}

class Forbidden extends Error {}
class BadRequest extends Error {}
const superAdmin = loadTs('src/auth/super-admin.ts');
const { AdminManagementService } = loadTs('src/admin/admin-management.service.ts', {
  '@nestjs/common': {
    BadRequestException: BadRequest,
    ConflictException: class extends Error {},
    ForbiddenException: Forbidden,
    Injectable: () => (x) => x,
    NotFoundException: class extends Error {},
  },
  '../database/db-types': { BigInt: 'bigint', Date: 'date', NVarChar: () => 'nvarchar', Int: 'int', VarBinary: () => 'varbinary' },
  '../database/database.service': { DatabaseService: class {} },
  '../auth/auth.service': { hashPassword: async () => ({ salt: Buffer.alloc(32, 1), hash: Buffer.alloc(64, 2) }) },
  '../auth/super-admin': superAdmin,
});

const queries = [];
const mockReq = () => ({
  input() { return this; },
  async query(q) { queries.push(q); return { recordset: [{ id: 5, total: 1 }], rowsAffected: [1] }; },
});
const mockDb = {
  engine: 'postgres',
  dialect: { isPg: true, now: 'NOW()', top1Head: '', limit1Tail: 'LIMIT 1', topHead: () => '', limitTail: (n) => `LIMIT ${n}`, like: 'ILIKE', tbl: (t) => t },
  request: mockReq,
  transaction: async (fn) => fn(mockReq),
};

let passed = 0;
async function t(name, fn) {
  await fn();
  passed++;
  console.log('PASS  ' + name);
}

(async () => {
  delete process.env.SUPER_ADMIN_EMAIL;
  const svc = new AdminManagementService(mockDb);
  const top = { id: 1, email: 'GocDanSinh@gmail.com', displayName: 'QT', roles: ['admin'] };
  const otherAdmin = { id: 2, email: 'khac@example.invalid', displayName: 'Admin khác', roles: ['admin'] };
  const reviewer = { id: 3, email: 'rev@example.invalid', displayName: 'KDV', roles: ['reviewer'] };
  const reason = 'Phân công kiểm duyệt viên theo quy trình 5 bước';

  await t('isSuperAdmin: cần cả vai trò admin và đúng email (không phân biệt hoa thường)', () => {
    assert.equal(superAdmin.isSuperAdmin(top), true);
    assert.equal(superAdmin.isSuperAdmin({ ...top, roles: ['reviewer'] }), false);
    assert.equal(superAdmin.isSuperAdmin(otherAdmin), false);
    assert.equal(superAdmin.isSuperAdmin(null), false);
  });
  await t('SUPER_ADMIN_EMAIL đổi được tài khoản Quản trị cao nhất', () => {
    process.env.SUPER_ADMIN_EMAIL = 'khac@example.invalid';
    assert.equal(superAdmin.isSuperAdmin(otherAdmin), true);
    assert.equal(superAdmin.isSuperAdmin(top), false);
    delete process.env.SUPER_ADMIN_EMAIL;
  });
  await t('Kiểm duyệt viên và admin khác không xem được danh sách tài khoản', async () => {
    await assert.rejects(() => svc.listUsers(reviewer, {}), Forbidden);
    await assert.rejects(() => svc.listUsers(otherAdmin, {}), Forbidden);
    await svc.listUsers(top, {});
  });
  await t('Chỉ Quản trị cao nhất xem được tổng quan hệ thống và nhật ký', async () => {
    await assert.rejects(() => svc.systemOverview(reviewer), Forbidden);
    await assert.rejects(() => svc.systemOverview(otherAdmin), Forbidden);
    const o = await svc.systemOverview(top);
    assert.ok(Array.isArray(o.accountLogs));
  });
  await t('Admin khác không đổi quyền, khóa tài khoản, thu hồi phiên được', async () => {
    await assert.rejects(() => svc.updateUserRoles('5', otherAdmin, { roles: ['reviewer'], reason }), Forbidden);
    await assert.rejects(() => svc.updateUserStatus('5', otherAdmin, { status: 'locked' }), Forbidden);
    await assert.rejects(() => svc.revokeUserSessions('5', otherAdmin), Forbidden);
  });
  await t('Không cấp vai trò admin cho tài khoản khác', async () => {
    await assert.rejects(() => svc.updateUserRoles('5', top, { roles: ['admin'], reason }), /Không được cấp vai trò Admin/);
  });
  await t('Không tự gỡ admin của chính mình', async () => {
    await assert.rejects(() => svc.updateUserRoles('1', top, { roles: ['reviewer'], reason }), /tự thu hồi/);
  });
  await t('Đổi quyền phải có lý do từ 10 ký tự', async () => {
    await assert.rejects(() => svc.updateUserRoles('5', top, { roles: ['reviewer'] }), /lý do/);
    await assert.rejects(() => svc.updateUserRoles('5', top, { roles: ['reviewer'], reason: 'ngắn' }), /lý do/);
  });
  await t('Đổi quyền hợp lệ được ghi nhật ký account_admin_log', async () => {
    queries.length = 0;
    const r = await svc.updateUserRoles('5', top, { roles: ['reviewer'], reason });
    assert.equal(r.ok, true);
    assert.equal(r.logged, true);
    assert.equal(r.warning, undefined);
    assert.ok(queries.some((q) => q.includes('INSERT INTO account_admin_log')));
  });
  await t('Cảnh báo khi một người vừa nhập bài vừa duyệt', async () => {
    const r = await svc.updateUserRoles('5', top, { roles: ['editor', 'reviewer'], reason });
    assert.match(r.warning || '', /vừa có vai trò nhập bài vừa có vai trò duyệt/);
  });
  await t('Khóa tài khoản được ghi nhật ký', async () => {
    queries.length = 0;
    const r = await svc.updateUserStatus('5', top, { status: 'locked', reason: 'Thành viên rời nhóm' });
    assert.equal(r.logged, true);
    assert.ok(queries.some((q) => q.includes('INSERT INTO account_admin_log')));
  });

  await t('Admin tạo tài khoản mới thành công trong 1 transaction; chặn non-admin, chặn gán admin, chặn email trùng', async () => {
    const localQueries = [];
    let existing = false;
    const reqFactory = () => {
      const inputs = {};
      return {
        input(k, _t, v) { inputs[k] = v; return this; },
        async query(text) {
          localQueries.push(text);
          if (/FROM app_user WHERE LOWER\(email\)/.test(text)) return { recordset: existing ? [{ id: 99 }] : [], rowsAffected: [existing ? 1 : 0] };
          if (/INSERT INTO app_user/.test(text)) return { recordset: [{ id: 42 }], rowsAffected: [1] };
          if (/INSERT INTO auth_credential/.test(text)) { assert.equal(inputs.uid, 42); return { recordset: [], rowsAffected: [1] }; }
          if (/INSERT INTO user_role/.test(text)) return { recordset: [], rowsAffected: [1] };
          if (/INSERT INTO account_admin_log/.test(text)) return { recordset: [], rowsAffected: [1] };
          return { recordset: [], rowsAffected: [1] };
        },
      };
    };
    const createSvc = new AdminManagementService({ ...mockDb, request: reqFactory, transaction: async (fn) => fn(reqFactory) });
    await assert.rejects(() => createSvc.createUser(reviewer, { displayName: 'NV A', email: 'nva@gocdansinh.local', password: 'secret', roles: ['editor'] }), Forbidden);
    await assert.rejects(() => createSvc.createUser(otherAdmin, { displayName: 'NV A', email: 'nva@gocdansinh.local', password: 'secret', roles: ['editor'] }), Forbidden);
    await assert.rejects(() => createSvc.createUser(top, { displayName: 'NV A', email: 'nva@gocdansinh.local', password: 'secret', roles: ['admin'] }), Forbidden);
    existing = true;
    await assert.rejects(() => createSvc.createUser(top, { displayName: 'NV A', email: 'nva@gocdansinh.local', password: 'secret', roles: ['editor'] }), /tồn tại/);
    existing = false;
    const r = await createSvc.createUser(top, { displayName: 'NV A', email: 'NVA@GocDanSinh.Local', password: 'secret', roles: ['editor'] });
    assert.equal(r.ok, true);
    assert.equal(r.id, 42);
    assert.equal(r.email, 'nva@gocdansinh.local');
    assert.deepEqual(r.roles, ['editor']);
    assert.ok(localQueries.some((q) => q.includes('INSERT INTO auth_credential')));
    assert.ok(localQueries.some((q) => q.includes('INSERT INTO user_role')));
    assert.ok(localQueries.some((q) => q.includes('INSERT INTO account_admin_log')));
  });

  await t('Admin có toàn quyền; các vai trò khác vẫn tách quyền nghiêm ngặt', () => {
    const wf = read('src/admin/workflow.service.ts');
    assert.ok(wf.includes("const WRITERS = new Set(['editor', 'admin']);"));
    assert.ok(wf.includes("const REVIEWERS = new Set(['reviewer', 'admin']);"));
    assert.ok(wf.includes("const PUBLISHERS = new Set(['publisher', 'admin']);"));
    assert.ok(wf.includes("const EMERGENCY_WITHDRAW = new Set(['publisher', 'admin']);"));
    assert.equal((wf.match(/needRole\(actor, EMERGENCY_WITHDRAW\)/g) || []).length, 2);
    const ev = read('src/admin/evidence-intake.service.ts');
    assert.ok(ev.includes("const WRITERS = new Set(['editor', 'admin']);"));
    assert.ok(ev.includes("const REVIEWERS = new Set(['reviewer', 'admin']);"));
    assert.ok(ev.includes("const PUBLISHERS = new Set(['publisher', 'admin']);"));
  });
  await t('API và giao diện nối đúng', () => {
    const ctl = read('src/admin/admin-management.controller.ts');
    assert.ok(ctl.includes('this.mgmt.listUsers(await this.auth.profile(getToken(req)), query)'));
    assert.ok(ctl.includes('this.mgmt.systemOverview(await this.auth.profile(getToken(req)))'));
    assert.ok(read('src/admin/admin-diagnostics.service.ts').includes('if (!isSuperAdmin(actor)) throw new ForbiddenException'));
    assert.ok(read('src/auth/auth.controller.ts').includes('canManageUsers:isSuperAdmin(user)'));
    const js = read('public/js/gds-admin.js');
    assert.ok(js.includes('applyMenuPermissions();'));
    assert.ok(js.includes('JSON.stringify({ roles: chosen, reason })'));
    assert.ok(read('public/admin.html').includes('id="sysAccountLogsBody"'));
  });
  await t('Hai hệ CSDL đều có bảng account_admin_log', () => {
    assert.ok(read('db/postgres/01_schema_tables.sql').includes('CREATE TABLE IF NOT EXISTS account_admin_log'));
    assert.ok(read('sql/15_Quan_Tri_Tai_Khoan_Va_5_Vai_Tro.sql').includes('CREATE TABLE dbo.account_admin_log'));
  });

  console.log(`ADMIN PERMISSIONS: ${passed}/${passed} PASS`);
})().catch((e) => { console.error('FAIL', e); process.exit(1); });
