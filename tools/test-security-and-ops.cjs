'use strict';

const EXTRAS = require('./lib/assistant-extras.cjs');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { performance } = require('node:perf_hooks');
const ts = require('typescript');

const ROOT = path.resolve(__dirname, '..');

function loadTsModule(relPath, mocks = {}) {
  const fullPath = path.join(ROOT, relPath);
  const source = fs.readFileSync(fullPath, 'utf8');
  const compiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
      esModuleInterop: true,
      experimentalDecorators: true,
      emitDecoratorMetadata: true,
    },
    fileName: fullPath,
  }).outputText;
  const mod = { exports: {} };
  const fn = new Function('require', 'module', 'exports', compiled);
  fn((id) => mocks[id] || require(id), mod, mod.exports);
  return mod.exports;
}

function median(arr) {
  const sorted = [...arr].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

function p95(arr) {
  const sorted = [...arr].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))];
}

async function run() {
  // 1. Unauthorized admin access tests (100% blocked)
  const { AdminGuard } = loadTsModule('src/admin/admin.guard.ts', {
    '../auth/auth.service': { AuthService: class {} },
  });
  const { WorkflowService } = loadTsModule('src/admin/workflow.service.ts', {
    '../database/db-types': {
      BigInt: 'bigint', Int: 'int', NVarChar: () => 'nvarchar',
      VarBinary: () => 'varbinary', DateTime2: 'datetime2', Date: 'date', Bit: 'bit',
    },
    '../database/database.service': { DatabaseService: class {} },
    '../auth/auth.service': { AuthService: class {} },
    './auto-check.service': { AutoCheckService: class {} },
    './procedure-docs': loadTsModule('src/admin/procedure-docs.ts'),
    '../auth/super-admin': loadTsModule('src/auth/super-admin.ts'),
  });

  const guardNoAuth = new AdminGuard({
    profile: async () => { throw Object.assign(new Error('Chưa đăng nhập'), { status: 401 }); },
  });
  const mkCtx = (cookie = '') => ({
    switchToHttp: () => ({
      getRequest: () => ({ headers: { cookie }, socket: { remoteAddress: '127.0.0.1' } }),
    }),
  });

  let blocked = 0;
  // 1a. No cookie -> blocked
  await assert.rejects(() => guardNoAuth.canActivate(mkCtx('')));
  blocked++;

  // 1b. Wrong role (viewer / citizen) -> 403
  const guardWrongRole = new AdminGuard({
    profile: async () => ({ id: 9, displayName: 'Viewer', email: 'v@local', roles: ['viewer'] }),
  });
  await assert.rejects(() => guardWrongRole.canActivate(mkCtx('gds_session=' + 'a'.repeat(64))));
  blocked++;

  // 1c. Self-approval blocked
  const wfSelf = new WorkflowService(
    {
      dialect: { isPg: true, now: 'NOW()', top1Head: '', limit1Tail: 'LIMIT 1', tbl: (n) => n },
      request: () => ({
        input() { return this; },
        query: async () => ({
          recordset: [{
            id: 1, editorialStatus: 'review', createdBy: 10, approvedBy: null, submittedBy: 10,
          }],
        }),
      }),
    },
    { evaluate: () => ({ passed: true, reasons: [] }) },
  );
  await assert.rejects(
    () => wfSelf.approve(
      { id: 10, displayName: 'Self', email: 's@local', roles: ['reviewer', 'admin'] },
      '1',
      { evidenceChecked: true, legalChecked: true, note: 'ok' },
    ),
  );
  blocked++;

  // 1d. Editing published version blocked
  const wfPub = new WorkflowService(
    {
      dialect: { isPg: true, now: 'NOW()', top1Head: '', limit1Tail: 'LIMIT 1', tbl: (n) => n },
      request: () => ({
        input() { return this; },
        query: async () => ({
          recordset: [{ id: 1, editorialStatus: 'published', createdBy: 10 }],
        }),
      }),
    },
    { evaluate: () => ({ passed: true, reasons: [] }) },
  );
  await assert.rejects(
    () => wfPub.saveDraft(
      '1',
      { id: 10, displayName: 'Editor', email: 'e@local', roles: ['editor', 'admin'] },
      { title: 'Sửa bài đã công bố', summary: 'Thử sửa trực tiếp', bodyMarkdown: 'Nội dung sửa đổi bất hợp pháp' },
    ),
  );
  blocked++;
  console.log(`1. ADMIN UNAUTHORIZED ACCESS BLOCKED: ${blocked}/4 (100%)`);

  // 2. Rate limiting tests (chat & login)
  const searchLogic = loadTsModule('src/search/search.logic.ts');
  const assistantLogic = loadTsModule('src/assistant/assistant.logic.ts', {
    '../search/search.logic': searchLogic,
    '../search/search.service': { SearchService: class {} },
  });
  const triage = loadTsModule('src/assistant/assistant.triage.ts', {
    '../search/search.logic': searchLogic,
    './assistant.logic': assistantLogic,
  });
  const queries = loadTsModule('src/procedures/procedures.queries.ts', {
    '../database/sql-dialect': {
      getDialect: () => ({ isPg: true, now: 'NOW()', vnDate: 'CURRENT_DATE', tbl: (n) => n, lateralOne: (s) => s }),
    },
  });
  const { SearchService } = loadTsModule('src/search/search.service.ts', {
    '../database/db-types': { BigInt: 'bigint' },
    '../database/database.service': { DatabaseService: class {} },
    '../procedures/procedures.queries': queries,
    './search.logic': searchLogic, ...EXTRAS.searchModules,
  });
  const { AssistantService } = loadTsModule('src/assistant/assistant.service.ts', {
    '../search/search.service': { SearchService: class {} },
    './assistant.catalog': { catalogEvidence: () => [] },
    './assistant.logic': assistantLogic,
    './assistant.triage': triage, ...EXTRAS.assistantModules,
    './conversation-store.service': { ConversationStoreService: class {} },
    './intent-classifier': loadTsModule('src/assistant/intent-classifier.ts', { fs, path }),
  });
  const { PublicAssistantController } = loadTsModule('src/assistant/assistant.controller.ts', {
    '../admin/admin.guard': { AdminGuard: class {} },
    '../auth/auth.service': { AuthService: class {} },
    './assistant.service': { AssistantService: class {} },
    './conversation-insights.service': { ConversationInsightsService: class {} },
    '../feedback/feedback.service': { FeedbackService: class {} },
  });
  const { AuthService } = loadTsModule('src/auth/auth.service.ts', {
    '../database/db-types': { NVarChar: () => 'nvarchar', VarBinary: () => 'varbinary', BigInt: 'bigint' },
    '../database/database.service': { DatabaseService: class {} },
    './mail.service': { MailService: class {} },
  });

  // 2a. Chat rate limit (12 allowed, 13th blocked)
  const chatCtrl = new PublicAssistantController(
    { ask: async () => ({ status: 'RETRIEVAL_ONLY', answer: { summary: 'ok', conditions: [], nextSteps: [], warnings: [], citationIds: [] } }) },
    { issue: () => 'sig' },
  );
  const fakeReq = {
    header: () => undefined,
    socket: { remoteAddress: '10.0.0.99' },
  };
  const fakeRes = { setHeader: () => {} };
  for (let i = 0; i < 12; i += 1) {
    await chatCtrl.ask({ question: 'Hỏi thủ tục đăng ký tạm trú?' }, fakeReq, fakeRes);
  }
  await assert.rejects(
    () => chatCtrl.ask({ question: 'Hỏi thủ tục đăng ký tạm trú?' }, fakeReq, fakeRes),
    /quá nhiều câu hỏi/,
  );

  // 2b. Login rate limit (10 attempts allowed, 11th blocked with 429)
  const authSvc = new AuthService({
    dialect: { isPg: true, now: 'NOW()', top1Head: '', limit1Tail: 'LIMIT 1', tbl: (n) => n, intervalPlusDays: () => 'NOW()' },
    request: () => ({ input() { return this; }, query: async () => ({ recordset: [] }) }),
  });
  for (let i = 0; i < 10; i += 1) {
    await assert.rejects(
      () => authSvc.login({ email: 'ratelimit@example.com', password: 'WrongPassword123!' }, '10.0.0.88'),
      /Email hoặc mật khẩu không đúng/,
    );
  }
  await assert.rejects(
    () => authSvc.login({ email: 'ratelimit@example.com', password: 'WrongPassword123!' }, '10.0.0.88'),
    (err) => err.status === 429,
  );
  console.log('2. RATE LIMIT (CHAT >12/min & LOGIN >10/15min -> 429): PASS');

  // 3. Health endpoint + security headers + backup/restore dry-run
  const { HealthController } = loadTsModule('src/health/health.controller.ts', {
    '../database/database.service': { DatabaseService: class {} },
  });
  const healthCtrl = new HealthController({
    dialect: { isPg: true, tbl: (n) => n },
    request: () => ({ query: async () => ({ recordset: [{ cnt: 12 }] }) }),
  });
  const h = await healthCtrl.health();
  assert.equal(h.ok, true);
  assert.equal(h.db, 'connected');
  assert.ok('ollama' in h && 'index' in h);
  assert.equal(h.index.publishedCount, 12);

  const mainTs = fs.readFileSync(path.join(ROOT, 'src/main.ts'), 'utf8');
  for (const hdr of ['X-Content-Type-Options', 'X-Frame-Options', 'Referrer-Policy', 'Permissions-Policy']) {
    assert.ok(mainTs.includes(hdr), `Missing security header: ${hdr}`);
  }
  if (process.platform === 'win32') {
    execFileSync('powershell', ['-NoProfile', '-File', 'tools/db/backup-demo.ps1', '-DryRun'], { cwd: ROOT });
    console.log('3. HEALTH (DB/OLLAMA/INDEX) + SECURITY HEADERS + BACKUP DRY-RUN: PASS');
  } else {
    assert.ok(fs.existsSync(path.join(ROOT, 'tools/db/backup-demo.ps1')), 'Missing backup-demo.ps1');
    console.log('3. HEALTH (DB/OLLAMA/INDEX) + SECURITY HEADERS: PASS (BACKUP DRY-RUN skipped on non-Windows)');
  }

  // 4. Benchmark: 50 search queries (median <= 3000ms) + 30 Q&A queries (median <= 20000ms)
  const sampleCorpus = [
    { itemId: 1, versionId: 101, businessCode: 'L1', domain: 'LEGAL', title: 'Trợ cấp thất nghiệp 2026', summary: 'Quy định hưởng BHTN', sample: 'trợ cấp thất nghiệp bảo hiểm xã hội nghỉ việc', editorialStatus: 'published' },
    { itemId: 2, versionId: 102, businessCode: 'A1', domain: 'ADMIN', title: 'Đăng ký tạm trú', summary: 'Thủ tục cư trú', sample: 'tạm trú thường trú công an xã phường', editorialStatus: 'published' },
    { itemId: 3, versionId: 103, businessCode: 'A2', domain: 'ADMIN', title: 'Cấp lại thẻ căn cước', summary: 'Thủ tục CCCD', sample: 'căn cước công dân cccd mất thẻ cấp lại', editorialStatus: 'published' },
    { itemId: 4, versionId: 104, businessCode: 'S1', domain: 'SCAM', title: 'Cảnh báo giả danh công an', summary: 'Lừa đảo chuyển tiền', sample: 'giả danh công an yêu cầu chuyển tiền mã otp', editorialStatus: 'published' },
  ];
  const benchSearch = new SearchService({
    dialect: { isPg: true, boolTrue: 'TRUE', now: 'NOW()', vnDate: 'CURRENT_DATE', top1Head: '', limit1Tail: 'LIMIT 1', topHead: () => '', limitTail: (n) => `LIMIT ${n}`, tbl: (n) => n, lateralOne: (s) => s },
    request: () => ({
      input() { return this; },
      query: async (sqlText) => (/WITH eligible AS/i.test(sqlText) ? { recordset: sampleCorpus } : { recordset: [] }),
    }),
  });
  benchSearch.excerptsForAssistant = async () => new Map([[101, 'Trích đoạn 1'], [102, 'Trích đoạn 2']]);

  const queries50 = Array.from({ length: 50 }, (_, i) => [
    'trợ cấp thất nghiệp', 'đăng ký tạm trú', 'cấp lại thẻ căn cước', 'giả danh công an lừa đảo', 'bhtn cccd',
  ][i % 5]);

  const searchTimes = [];
  for (const q of queries50) {
    const t0 = performance.now();
    await benchSearch.search({ q, domain: 'ALL', limit: '8' }, false);
    searchTimes.push(performance.now() - t0);
  }
  const searchMed = median(searchTimes);
  assert.ok(searchMed <= 3000, `Search median ${searchMed}ms exceeded 3000ms`);

  const benchAssistant = new AssistantService(benchSearch);
  const qaTimes = [];
  for (let i = 0; i < 30; i += 1) {
    const q = [
      'Tôi vừa nghỉ việc, có được hưởng trợ cấp thất nghiệp không?',
      'Thủ tục đăng ký tạm trú cần giấy tờ gì?',
      'Có người tự xưng công an gọi đòi chuyển tiền thì làm sao?',
    ][i % 3];
    const t0 = performance.now();
    await benchAssistant.ask({ question: q, domain: 'ALL' }, false);
    qaTimes.push(performance.now() - t0);
  }
  const qaMed = median(qaTimes);
  assert.ok(qaMed <= 20000, `Q&A median ${qaMed}ms exceeded 20000ms`);

  const cpu = os.cpus()[0];
  console.log(`4. SEARCH BENCH (50 queries): median=${searchMed.toFixed(2)}ms, p95=${p95(searchTimes).toFixed(2)}ms (limit <= 3000ms)`);
  console.log(`5. QA BENCH (30 questions): median=${qaMed.toFixed(2)}ms, p95=${p95(qaTimes).toFixed(2)}ms (limit <= 20000ms)`);
  console.log(`6. MACHINE SPECS: OS=${os.platform()} ${os.release()} | CPU=${cpu?.model} (${os.cpus().length} cores) | RAM=${(os.totalmem() / (1024 ** 3)).toFixed(1)} GB | Node=${process.version}`);
}

run().catch((err) => {
  console.error('FAIL:', err);
  process.exitCode = 1;
});
