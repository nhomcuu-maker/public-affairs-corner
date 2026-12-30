'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const root = path.resolve(__dirname, '..');

function loadTs(relPath, deps = {}) {
  const code = ts.transpileModule(fs.readFileSync(path.join(root, relPath), 'utf8'), {
    fileName: relPath,
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, experimentalDecorators: true },
    reportDiagnostics: true,
  });
  assert.equal((code.diagnostics || []).filter((d) => d.category === ts.DiagnosticCategory.Error).length, 0);
  const mod = { exports: {} };
  new Function('require', 'module', 'exports', code.outputText)(
    (id) => {
      if (id in deps) return deps[id];
      if (id === 'node:fs' || id === 'fs') return fs;
      if (id === 'node:path' || id === 'path') return path;
      throw new Error('Unexpected import: ' + id);
    },
    mod,
    mod.exports,
  );
  return mod.exports;
}

const dbTypes = { BigInt: 'bigint', Date: 'date', NVarChar: () => 'nvarchar', Int: 'int', VarBinary: () => 'varbinary' };
const { AdminManagementService } = loadTs('src/admin/admin-management.service.ts', {
  '@nestjs/common': {
    BadRequestException: class extends Error {},
    ConflictException: class extends Error {},
    ForbiddenException: class extends Error {},
    Injectable: () => (x) => x,
    NotFoundException: class extends Error {},
  },
  '../database/db-types': dbTypes,
  '../database/database.service': { DatabaseService: class {} },
  '../auth/auth.service': { hashPassword: async () => ({ salt: Buffer.alloc(32, 1), hash: Buffer.alloc(64, 2) }) },
  '../auth/super-admin': loadTs('src/auth/super-admin.ts'),
});

const mockDb = {
  engine: 'postgres',
  dialect: {
    isPg: true,
    now: 'NOW()',
    top1Head: '',
    limit1Tail: 'LIMIT 1',
    topHead: () => '',
    limitTail: (n) => `LIMIT ${n}`,
    like: 'ILIKE',
    tbl: (t) => t,
  },
  request: () => ({ input() { return this; }, async query() { return { recordset: [], rowsAffected: [1] }; } }),
  transaction: async (fn) => fn(() => ({ input() { return this; }, async query() { return { recordset: [{ id: 1, total: 0 }], rowsAffected: [1] }; } })),
};

(async () => {
  const svc = new AdminManagementService(mockDb);
  const reviewer = { id: 2, email: 'rev@test', displayName: 'Reviewer', roles: ['reviewer'] };
  const admin = { id: 1, email: 'gocdansinh@gmail.com', displayName: 'Admin', roles: ['admin'] };
  const author = { id: 3, email: 'auth@test', displayName: 'Author', roles: ['author'] };

  // 1. Non-admin cannot change user roles
  await assert.rejects(() => svc.updateUserRoles('5', reviewer, { roles: ['admin'] }), /Quản trị viên/);
  // Có vai trò admin nhưng không phải tài khoản Quản trị cao nhất: vẫn bị chặn.
  await assert.rejects(() => svc.updateUserRoles('5', { ...admin, id: 9, email: 'admin@test' }, { roles: ['reviewer'] }), /cao nhất/);
  // 2. Admin cannot self-revoke admin role
  await assert.rejects(() => svc.updateUserRoles('1', admin, { roles: ['reviewer'] }), /tự thu hồi/);
  // 3. Admin cannot self-lock
  await assert.rejects(() => svc.updateUserStatus('1', admin, { status: 'locked' }), /tự khóa/);
  // 4. Author cannot submit validity review
  await assert.rejects(() => svc.submitValidityReview(author, { versionId: 1, conclusion: 'con_hieu_luc' }), /Reviewer/);
  // 5. Invalid conclusion rejected
  await assert.rejects(() => svc.submitValidityReview(reviewer, { versionId: 1, conclusion: 'bad_val' }), /không hợp lệ/);
  // 6. JS syntax check for public/js/gds-admin.js
  new Function(fs.readFileSync(path.join(root, 'public/js/gds-admin.js'), 'utf8'));

  console.log('PASS ADMIN CONSOLE SECURITY & SYNTAX: 7/7 checks');
})();
