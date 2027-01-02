'use strict';
const EXTRAS = require('./lib/assistant-extras.cjs');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const root = path.resolve(__dirname, '..');
function load(rel, deps = {}) {
  const code = ts.transpileModule(fs.readFileSync(path.join(root, rel), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, experimentalDecorators: true },
  }).outputText;
  const m = { exports: {} };
  new Function('require', 'module', 'exports', code)((id) => {
    if (id in deps) return deps[id];
    if (id === 'fs' || id === 'node:fs') return fs;
    if (id === 'path' || id === 'node:path') return path;
    throw new Error('Unexpected import: ' + id);
  }, m, m.exports);
  return m.exports;
}

const searchLogic = load('src/search/search.logic.ts');
const logic = load('src/assistant/assistant.logic.ts', { '../search/search.logic': searchLogic });
const triage = load('src/assistant/assistant.triage.ts', { '../search/search.logic': searchLogic });
const intentClassifier = load('src/assistant/intent-classifier.ts', { fs, path });
const { AssistantService } = load('src/assistant/assistant.service.ts', {
  '@nestjs/common': { Injectable: () => (x) => x, Logger: class { warn() {} log() {} debug() {} }, ServiceUnavailableException: class extends Error {} },
  '../search/search.service': { SearchService: class {} },
  './assistant.logic': logic,
  './assistant.triage': triage, ...EXTRAS.assistantModules,
  './assistant.catalog': { catalogEvidence: () => [] },
  './conversation-store.service': { ConversationStoreService: class {} },
  './intent-classifier': intentClassifier,
});

(async () => {
  const makeCase = async (row) => {
    const svc = new AssistantService({
      search: async () => ({ results: [row], related: [], links: [], retrieval: 'RULE', intent: 'PROCEDURE', urgentSafety: false, missingInformation: [] }),
      excerptsForAssistant: async () => new Map([[row.versionId, 'Hướng dẫn thủ tục đăng ký tạm trú chi tiết từ nguồn chính thức.']]),
    });
    const res = await svc.ask({ question: 'Thủ tục đăng ký tạm trú online' }, false);
    return res.evidence[0]?.reviewLabel;
  };

  const base = {
    itemId: 1, versionId: 10, businessCode: 'GDS-ADMIN-03-TAM-TRU', domain: 'ADMIN',
    title: 'Thủ tục đăng ký tạm trú trực tuyến', summary: 'Đăng ký tạm trú qua VNeID',
    editorialStatus: 'published',
    sources: [{ title: 'Cổng DVC', url: 'https://dichvucong.gov.vn/x', status: 'accepted' }],
  };

  assert.equal(await makeCase({ ...base, reviewTrack: 'nhanh', approvedByEmail: 'seed-publisher@gocdansinh.local' }), 'Nguồn chính thống – chưa có người đối chiếu');
  assert.equal(await makeCase({ ...base, reviewTrack: 'nhanh', approvedByEmail: 'reviewer.real@local.test' }), 'Phê duyệt nhanh');
  assert.equal(await makeCase({ ...base, reviewTrack: 'xac_minh', approvedByEmail: 'reviewer.real@local.test' }), 'Đã kiểm duyệt');

  // Dạng thật do SearchService.project() trả: cờ seedApproved, không có email người duyệt.
  const projected = (row) => { const { approvedByEmail, ...rest } = row; return { ...rest, ...searchLogic.reviewMeta(row) }; };
  const seedRow = projected({ ...base, reviewTrack: 'nhanh', approvedByEmail: 'seed-publisher@gocdansinh.local' });
  assert.equal(seedRow.seedApproved, true);
  assert.equal('approvedByEmail' in seedRow, false);
  assert.equal(await makeCase(seedRow), 'Nguồn chính thống – chưa có người đối chiếu');
  assert.equal(await makeCase(projected({ ...base, reviewTrack: 'nhanh', approvedByEmail: 'reviewer.real@local.test' })), 'Phê duyệt nhanh');
  assert.equal(await makeCase(projected({ ...base, reviewTrack: 'xac_minh', approvedByEmail: 'reviewer.real@local.test' })), 'Đã kiểm duyệt');
  assert.equal(searchLogic.isSeedApprover(null), false);
  assert.equal(searchLogic.isSeedApprover('seed-x@other.local'), false);

  // project() trong search.service.ts phải gắn reviewMeta, nếu không nhãn sẽ không bao giờ hiện.
  const svcSrc = fs.readFileSync(path.join(root, 'src/search/search.service.ts'), 'utf8');
  assert.match(svcSrc, /const project = [\s\S]{0,600}\.\.\.reviewMeta\(item\)/);

  console.log('PASS REVIEW LABEL VERIFICATION: 9/9 cases (raw rows, projected rows without email, project() wiring).');
})();
