'use strict';

const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const ts = require('typescript');

const base = path.resolve(__dirname, '..');

function loadTs(relPath, extraMocks = {}) {
  const full = path.join(base, relPath);
  const src = fs.readFileSync(full, 'utf8');
  const out = ts.transpileModule(src, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
    },
  }).outputText;
  const mod = { exports: {} };
  const mocks = {
    '@nestjs/common': {
      BadRequestException: class BadRequestException extends Error { constructor(m) { super(m); this.status = 400; } },
      ConflictException: class ConflictException extends Error { constructor(m) { super(m); this.status = 409; } },
      ForbiddenException: class ForbiddenException extends Error { constructor(m) { super(m); this.status = 403; } },
      NotFoundException: class NotFoundException extends Error { constructor(m) { super(m); this.status = 404; } },
      Injectable: () => () => {},
      Logger: class { log(){} warn(){} error(){} },
    },
    'crypto': require('node:crypto'),
    'node:fs': require('node:fs'),
    'node:path': require('node:path'),
    '../database/db-types': {
      BigInt: 'BigInt', Int: 'Int', NVarChar: () => 'NVarChar', Date: 'Date', MAX: -1, Bit: 'Bit',
    },
    '../database/database.service': { DatabaseService: class {} },
    '../auth/auth.service': {},
    '../auth/super-admin': {
      isSuperAdmin: (a) => Boolean(a && (a.roles || []).includes('admin') && String(a.email || '').toLowerCase() === 'gocdansinh@gmail.com'),
    },
    ...extraMocks,
  };
  const customRequire = (name) => {
    if (Object.prototype.hasOwnProperty.call(mocks, name)) return mocks[name];
    if (name === './procedure-docs') return loadTs('src/admin/procedure-docs.ts');
    if (name === './link-content') return loadTs('src/admin/link-content.ts');
    if (name === 'node:dns/promises' || name === 'node:net') return require(name);
    throw new Error(`Unexpected import in test-admin-upgrade: ${name}`);
  };
  vm.runInNewContext(out, {
    module: mod,
    exports: mod.exports,
    require: customRequire,
    console,
    Buffer,
    Date,
    Math,
    URL,
    AbortController,
    fetch,
    setTimeout,
    clearTimeout,
    globalThis,
    process,
  });
  return mod.exports;
}

const pgDialect = {
  isPg: true,
  top1Head: '',
  limit1Tail: 'LIMIT 1',
  topHead: () => '',
  limitTail: (n) => `LIMIT ${n}`,
  updlock: '',
  forUpdate: 'FOR UPDATE',
  now: 'NOW()',
  like: 'ILIKE',
  boolTrue: 'TRUE',
  boolFalse: 'FALSE',
  tbl: (t) => t,
  hex64: (col) => `encode(${col}, 'hex')`,
  sha256Utf8: (param) => `digest(${param}, 'sha256')`,
  paginate: (off, sz) => `OFFSET ${off} LIMIT ${sz}`,
  lateralOne: (alias, q) => `LEFT JOIN LATERAL (${q} LIMIT 1) ${alias} ON TRUE`,
};

function makeReqRunner(handler) {
  const inputs = {};
  const reqObj = {
    input(k, _t, v) { inputs[k] = v; return reqObj; },
    async query(sql) { return handler(sql, { ...inputs }); },
  };
  return reqObj;
}

async function run() {
  let passed = 0;
  async function t(name, fn) {
    await fn();
    passed++;
    console.log(`  PASS: ${name}`);
  }

  const { AdminManagementService } = loadTs('src/admin/admin-management.service.ts');
  const { AdminService } = loadTs('src/admin/admin.service.ts');
  const { WorkflowService } = loadTs('src/admin/workflow.service.ts');
  const { AdminDiagnosticsService } = loadTs('src/admin/admin-diagnostics.service.ts', {
    './admin.service': { AdminService },
    './workflow.service': { WorkflowService },
  });

  // 1. System Overview uses level & organization_type (fixes HTTP 500)
  await t('SystemOverview queries level & organization_type without 500', async () => {
    const queries = [];
    const db = {
      dialect: pgDialect,
      request: () => makeReqRunner((q) => {
        queries.push(q);
        assert.doesNotMatch(q, /unit_level|org_kind/);
        return { recordset: [{ id: 1, name: 'Test', level: 'tinh', organizationType: 'co_quan_nha_nuoc' }], rowsAffected: [1] };
      }),
    };
    const svc = new AdminManagementService(db);
    const res = await svc.systemOverview({ id: 1, displayName: 'Admin', email: 'gocdansinh@gmail.com', roles: ['admin'] });
    assert.ok(Array.isArray(res.adminUnits));
    assert.ok(Array.isArray(res.organizations));
    assert.ok(queries.some((q) => q.includes('level AS')));
    assert.ok(queries.some((q) => q.includes('organization_type')));
  });

  // 2. Overview distinguishes publishedActive vs withdrawnCount + list normalizes reviewTrack
  await t('Overview counts & reviewTrack normalization', async () => {
    const db = {
      dialect: pgDialect,
      request: () => makeReqRunner((q) => {
        if (q.includes('GROUP BY d.code, kv.editorial_status')) {
          return { recordset: [{ domainCode: 'ADMIN', editorialStatus: 'published', itemCount: 127 }] };
        }
        if (q.includes('kv.withdrawn_at IS NULL')) {
          return { recordset: [{ total: 126 }] };
        }
        if (q.includes("kv.withdrawn_at IS NOT NULL OR kv.editorial_status='archived'")) {
          return { recordset: [{ total: 1 }] };
        }
        if (q.includes('COUNT(*) OVER ()')) {
          return {
            recordset: [{
              versionId: 10, businessCode: 'ADMIN-1', domainCode: 'ADMIN', kind: 'procedure',
              title: 'Test', summary: 'Sum', versionNo: 1, editorialStatus: 'published',
              reviewTrack: 'fast_track', riskLevel: 'thap', createdAt: new Date().toISOString(), totalCount: 1,
            }],
          };
        }
        return { recordset: [{ cnt: 0 }], rowsAffected: [1] };
      }),
    };
    const svc = new AdminService(db);
    const ov = await svc.overview();
    assert.equal(ov.publishedActive, 126);
    assert.equal(ov.withdrawnCount, 1);
    const list = await svc.list({});
    assert.equal(list.items[0].reviewTrack, 'nhanh');
  });

  // 3. WorkflowService: ensureEditableDraft + saveDraft optimistic concurrency + withdraw/undoWithdraw 30s TTL
  const adminActor = { id: 1, displayName: 'Admin', email: 'gocdansinh@gmail.com', roles: ['admin', 'editor', 'publisher'] };
  await t('Withdraw returns 30s undoToken and undoWithdraw restores published', async () => {
    let withdrawnAt = null;
    const events = [];
    const db = {
      dialect: pgDialect,
      request: () => makeReqRunner((q) => {
        if (q.includes('FROM knowledge_version v')) {
          return { recordset: [{ id: 55, createdBy: 2, status: 'published', approvedBy: 3, businessCode: 'DOC-55', submittedBy: 2 }] };
        }
        return { recordset: [], rowsAffected: [1] };
      }),
      transaction: async (fn) => {
        const txReq = () => makeReqRunner((q, inp) => {
          if (q.includes('usp_withdraw_knowledge_version')) {
            withdrawnAt = new Date().toISOString();
            events.push({ action: 'withdraw', id: inp.id });
            return { recordset: [], rowsAffected: [1] };
          }
          if (q.includes('elapsedSeconds')) {
            return {
              recordset: [{
                id: 55, itemId: 10, versionNo: 1, status: 'published',
                withdrawnAt, approvedAt: new Date().toISOString(), approvedBy: 3,
                effectiveFrom: '2025-01-01', elapsedSeconds: 2.5,
              }],
            };
          }
          if (q.includes('version_no>@verNo')) return { recordset: [] };
          if (q.includes('SET withdrawn_at=NULL')) {
            withdrawnAt = null;
            return { recordset: [], rowsAffected: [1] };
          }
          if (q.includes('INSERT INTO moderation_event')) {
            events.push({ action: 'undo_withdraw', id: inp.id });
            return { recordset: [], rowsAffected: [1] };
          }
          return { recordset: [], rowsAffected: [1] };
        });
        return fn(txReq);
      },
    };
    const wf = new WorkflowService(db);
    const wd = await wf.withdraw('55', adminActor, { reason: 'Hết hiệu lực cần kiểm tra lại' });
    assert.equal(wd.ok, true);
    assert.equal(wd.undoTtlSeconds, 30);
    assert.ok(wd.undoToken);
    assert.ok(withdrawnAt);

    // Invalid token rejected
    await assert.rejects(() => wf.undoWithdraw('55', adminActor, { undoToken: 'bad-token' }), /không hợp lệ/);

    // Valid token within 1 minute succeeds
    const undone = await wf.undoWithdraw('55', adminActor, { undoToken: wd.undoToken });
    assert.equal(undone.ok, true);
    assert.equal(undone.status, 'published');
    assert.equal(withdrawnAt, null);
    assert.ok(events.some((e) => e.action === 'undo_withdraw'));

    // Replay rejected
    await assert.rejects(() => wf.undoWithdraw('55', adminActor, { undoToken: wd.undoToken }), /không hợp lệ/);
  });

  await t('UndoWithdraw rejects when backend elapsed time > 30 seconds', async () => {
    const db = {
      dialect: pgDialect,
      request: () => makeReqRunner(() => ({
        recordset: [{ id: 56, createdBy: 2, status: 'published', approvedBy: 3, businessCode: 'DOC-56', submittedBy: 2 }],
      })),
      transaction: async (fn) => fn(() => makeReqRunner((q) => {
        if (q.includes('elapsedSeconds')) {
          return {
            recordset: [{
              id: 56, itemId: 11, versionNo: 1, status: 'published',
              withdrawnAt: new Date(Date.now() - 40000).toISOString(),
              approvedAt: new Date().toISOString(), approvedBy: 3,
              effectiveFrom: '2025-01-01', elapsedSeconds: 40,
            }],
          };
        }
        return { recordset: [], rowsAffected: [1] };
      })),
    };
    const wf = new WorkflowService(db);
    const wd = await wf.withdraw('56', adminActor, { reason: 'Gỡ tạm thời để rà soát' });
    await assert.rejects(() => wf.undoWithdraw('56', adminActor, { undoToken: wd.undoToken }), /quá 30 giây/i);
  });

  // 4. Real local HTTP server test for AdminDiagnosticsService.checkUrlStatus
  await t('Link checker reads the page: right article, wrong article, soft 404, home redirect, blocked', async () => {
    const title = 'Cảnh báo giả danh nhân viên giao hàng thu tiền';
    const filler = '<p>Nội dung giới thiệu chung của cổng thông tin. </p>'.repeat(20);
    const pages = {
      '/dung': `<title>${title}</title><h1>${title}</h1>${filler}`,
      '/khac': `<title>Lịch tiếp công dân quý một</title>${filler}`,
      '/nhac': `<title>25 kịch bản thường gặp</title>${filler}<p>${title}</p>`,
      '/mem404': '<title>404 không tìm thấy trang</title><h1>404</h1>',
      '/rong': '<title>Cổng Dịch vụ công</title><div id="app"></div>',
      '/': `<title>Trang chủ</title>${filler}`,
      '/luat': `<title>Luật số 74/2025/QH15</title>${filler}`,
    };
    const srv = http.createServer((req, res) => {
      const go = { '/redir': '/dung', '/ve-trang-chu': '/' }[req.url];
      if (go) { res.writeHead(302, { Location: go }); res.end(); return; }
      if (req.url === '/forbidden') { res.writeHead(403); res.end(); return; }
      if (!pages[req.url]) { res.writeHead(404); res.end(); return; }
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(pages[req.url]);
    });
    await new Promise((resolve) => srv.listen(0, '127.0.0.1', resolve));
    const port = srv.address().port;
    try {
      const diag = new AdminDiagnosticsService({ dialect: pgDialect }, {}, {});
      const local = `http://127.0.0.1:${port}`;
      // Mặc định không cho máy chủ gọi vào địa chỉ nội bộ.
      assert.equal((await diag.checkUrlStatus(`${local}/dung`, [title])).status, 'INVALID_URL');
      diag.isBlockedHost = async () => false;
      const status = async (path, expected = title) => (await diag.checkUrlStatus(`${local}${path}`, [expected])).status;
      assert.equal(await status('/dung'), 'NON_HTTPS'); // đúng bài nhưng http://
      assert.equal(await status('/redir'), 'NON_HTTPS');
      assert.equal(await status('/luat', 'Luật Việc làm 74/2025/QH15'), 'NON_HTTPS');
      assert.equal(await status('/khac'), 'MISMATCH');
      assert.equal(await status('/nhac'), 'PARTIAL');
      assert.equal(await status('/mem404'), 'SOFT_404');
      assert.equal(await status('/rong'), 'UNREADABLE');
      assert.equal(await status('/ve-trang-chu'), 'WRONG_PAGE');
      assert.equal(await status('/'), 'HOMEPAGE');
      assert.equal(await status('/forbidden'), 'RESTRICTED_403');
      assert.equal(await status('/missing'), 'BROKEN_404');
      assert.equal((await diag.checkUrlStatus('not-a-valid-url')).status, 'INVALID_URL');
    } finally {
      srv.close();
    }
  });

  // 5. Smart Issue Detection across LEGAL, ADMIN, SCAM + apply + dismiss
  await t('Smart Issue Detection flags domain/validity/technical issues and supports dismiss', async () => {
    const mockAdmin = {
      async detail() {
        return {
          versionId: 77,
          businessCode: 'ADM-77',
          domainCode: 'ADMIN',
          editorialStatus: 'draft',
          title: '', // empty NOT NULL field
          summary: 'Ngắn',
          bodyMarkdown: 'Chưa đủ chi tiết',
          effectiveFrom: null,
          effectiveTo: null,
          categoryId: null,
          evidence: [],
          legalBases: [],
          procedure: null,
          steps: [],
          requirements: [],
        };
      },
    };
    const mockDb = {
      dialect: pgDialect,
      request: () => makeReqRunner(() => ({ recordset: [], rowsAffected: [1] })),
    };
    const diag = new AdminDiagnosticsService(mockDb, mockAdmin, {});
    const res = await diag.getIssues('77');
    assert.ok(res.criticalCount >= 1); // missing evidence / title
    assert.ok(res.issues.some((i) => i.code === 'TECH_MISSING_TITLE' && i.tab === 'content' && i.fieldKey === 'title'));
    assert.ok(res.issues.some((i) => i.code === 'VAL_MISSING_EFFECTIVE_FROM' && i.suggestedPatch?.effectiveFrom));
    assert.ok(res.issues.some((i) => i.code === 'ADM_MISSING_STEPS'));

    await diag.dismissIssue('77', adminActor, { issueCode: 'TECH_MISSING_TITLE', reason: 'Đã kiểm tra tiêu đề theo mẫu' });
    const res2 = await diag.getIssues('77');
    const dismissed = res2.issues.find((i) => i.code === 'TECH_MISSING_TITLE');
    assert.equal(dismissed.dismissed, true);
  });

  // 6. Static UI verification for new Admin Upgrade elements
  await t('Admin HTML/CSS/JS contain 7-tab detail, 1-minute restore banner, RBAC modal, and zero DOM hazards', async () => {
    const html = fs.readFileSync(path.join(base, 'public/admin.html'), 'utf8');
    const css = fs.readFileSync(path.join(base, 'public/css/gds-admin.css'), 'utf8');
    const js = fs.readFileSync(path.join(base, 'public/js/gds-admin.js'), 'utf8');

    for (const id of ['undoBanner', 'detailTabs', 'validityVersionSelect', 'btnRagResync', 'userRoleModal', 'kmBatchBar']) {
      assert.ok(html.includes(`id="${id}"`), `Missing #${id} in admin.html`);
    }
    for (const cls of ['.undo-banner', '.editor-split', '.sticky-action-bar', '.issue-card', '.role-checklist']) {
      assert.ok(css.includes(cls), `Missing ${cls} in gds-admin.css`);
    }
    for (const fn of ['startUndoCountdown', 'undo-withdraw', 'renderDetailTab', 'links/check', 'links/update', 'issues/apply', 'rag/resync', 'openUserRoleModal']) {
      assert.ok(js.includes(fn), `Missing ${fn} in gds-admin.js`);
    }
    assert.doesNotMatch(js, /innerHTML|localStorage|sessionStorage/);
  });

  console.log(`\nALL ${passed} ADMIN UPGRADE TESTS PASSED.`);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
