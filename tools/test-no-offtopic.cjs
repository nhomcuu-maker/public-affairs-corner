'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const root = path.resolve(__dirname, '..');
function load(rel, deps = {}) {
  const code = ts.transpileModule(fs.readFileSync(path.join(root, rel), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const m = { exports: {} };
  new Function('require', 'module', 'exports', code)((id) => {
    if (id in deps) return deps[id];
    throw new Error('Unexpected import: ' + id);
  }, m, m.exports);
  return m.exports;
}

const searchLogic = load('src/search/search.logic.ts');
const triage = load('src/assistant/assistant.triage.ts', { '../search/search.logic': searchLogic });

const offTopicEvidence = {
  title: 'Quy định về seri tiền mới in và phát hành tiền',
  summary: 'Ngân hàng Nhà nước quy định quản lý seri tiền mới in.',
  excerpt: 'Chi tiết về quản lý seri tiền mới in tại kho bạc.',
  domain: 'LEGAL',
  sourceStatus: 'accepted',
  editorialStatus: 'published',
};

const offTopicQuestions = [
  'Chủ nhà trọ không trả tiền cọc thì làm thế nào?',
  'Thủ tục sang tên xe máy cũ',
  'Mức phạt nồng độ cồn xe máy hiện nay là bao nhiêu?',
  'tiền cọc thuê nhà',
];

for (const q of offTopicQuestions) {
  assert.equal(triage.evidenceMatchesQuestion(q, offTopicEvidence), false, `evidenceMatchesQuestion must reject: ${q}`);
  assert.equal(triage.gdsEvidenceFits(q, offTopicEvidence), false, `gdsEvidenceFits must reject: ${q}`);
}

const validPairs = [
  ['Đăng ký tạm trú online như thế nào?', { title: 'Thủ tục đăng ký tạm trú trực tuyến', summary: 'Đăng ký tạm trú qua VNeID', excerpt: 'Hướng dẫn đăng ký tạm trú.', domain: 'ADMIN', sourceStatus: 'accepted', editorialStatus: 'published' }],
  ['Cấp đổi thẻ căn cước ở đâu?', { title: 'Thủ tục cấp, đổi, cấp lại thẻ Căn cước', summary: 'Cấp thẻ CCCD', excerpt: 'Nộp hồ sơ tại cơ quan công an.', domain: 'ADMIN', sourceStatus: 'accepted', editorialStatus: 'published' }],
  ['Đăng ký khai sinh cho con mới sinh', { title: 'Thủ tục liên thông đăng ký khai sinh', summary: 'Đăng ký khai sinh cho trẻ', excerpt: 'Thủ tục khai sinh trực tuyến.', domain: 'ADMIN', sourceStatus: 'accepted', editorialStatus: 'published' }],
  ['Điều kiện hưởng trợ cấp thất nghiệp', { title: 'Luật Việc làm: Quyền lợi trợ cấp thất nghiệp', summary: 'Điều kiện hưởng BHTN', excerpt: 'Người lao động đóng BHTN đủ 12 tháng.', domain: 'LEGAL', sourceStatus: 'accepted', editorialStatus: 'published' }],
];

for (const [q, ev] of validPairs) {
  assert.equal(triage.evidenceMatchesQuestion(q, ev), true, `evidenceMatchesQuestion must accept: ${q}`);
  assert.equal(triage.gdsEvidenceFits(q, ev), true, `gdsEvidenceFits must accept: ${q}`);
}

console.log('PASS NO-OFFTOPIC REGRESSION: 4/4 off-topic rejected, 4/4 on-topic preserved.');
