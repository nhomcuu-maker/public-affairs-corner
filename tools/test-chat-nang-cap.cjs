'use strict';
// Kiểm thử: che thông tin nhạy cảm, khuôn JSON, chọn đoạn liên quan (29/12/2026). Không cần mạng hay CSDL.
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const ts = require('typescript');
const root = path.resolve(__dirname, '..');
function compile(f, deps = {}) {
  const out = ts.transpileModule(fs.readFileSync(path.join(root, f), 'utf8'),
    { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const mod = { exports: {} };
  new Function('require', 'module', 'exports', out)(s => { if (s in deps) return deps[s]; throw new Error('unexpected ' + s); }, mod, mod.exports);
  return mod.exports;
}
const search = compile('src/search/search.logic.ts');
const logic = compile('src/assistant/assistant.logic.ts', { '../search/search.logic': search });
let n = 0;
const test = (ten, fn) => { fn(); console.log('PASS ' + (++n) + ': ' + ten); };

test('che OTP, mật khẩu, số viết cách nhau', () => {
  for (const [vao, bi_mat] of [['mã OTP là 123456', '123456'], ['otp: 123456', '123456'], ['mã xác thực của tôi là 9988', '9988'],
    ['mật khẩu của tôi là Abc@123', 'Abc@123'], ['password: qwe12345', 'qwe12345'], ['CCCD 079 123 456 789', '456 789'],
    ['số thẻ 9704 0000 0000 0018', '0018'], ['gọi 0912 345 678', '345']])
    assert.ok(!logic.redactSecrets(vao).includes(bi_mat), vao + ' => ' + logic.redactSecrets(vao));
});
test('không che nhầm câu hỏi bình thường', () => {
  for (const cau of ['Quên mật khẩu VNeID thì làm sao?', 'Đổi mật khẩu là được không?', 'Lộ mã OTP thì làm gì?',
    'Lệ phí 12.000.000 đồng theo Nghị định 356/2025/NĐ-CP', 'Đóng bảo hiểm từ 2019 đến 2025 được mấy tháng?', 'Thủ tục 1.014748 nộp ở đâu?'])
    assert.equal(logic.redactSecrets(cau), cau);
});
test('khuôn JSON chặt chỉ dùng với Groq', () => {
  const chat = logic.answerResponseFormat('https://api.groq.com/openai/v1', 'qwen/qwen3.8-27b');
  assert.equal(chat.type, 'json_schema');
  assert.equal(chat.json_schema.strict, true);
  assert.deepEqual(chat.json_schema.schema.required, Object.keys(chat.json_schema.schema.properties));
  assert.equal(logic.answerResponseFormat('http://127.0.0.1:11434/v1', 'qwen2.5').type, 'json_object');
  assert.equal(logic.answerResponseFormat('https://api.openai.com/v1', 'mo-hinh').type, 'json_object');
});
const dai = ['Luật thử nghiệm.', ...Array.from({ length: 60 }, (_, i) => 'Điều ' + (i + 1) + '. Quy định chung về hành chính số ' + (i + 1) + ' của cơ quan.'),
  'Điều 61. Thời hạn hưởng trợ cấp thất nghiệp', 'Thời hạn được tính theo số tháng đã đóng.'].join('\n');
test('tài liệu ngắn giữ nguyên', () => assert.equal(search.pickPassages('Ngắn gọn.', 'trợ cấp thất nghiệp', 600), 'Ngắn gọn.'));
test('tài liệu dài: lấy được điều khoản ở cuối, không vượt giới hạn', () => {
  const ra = search.pickPassages(dai, 'thời hạn hưởng trợ cấp thất nghiệp', 600);
  assert.ok(ra.includes('Điều 61') && ra.includes('số tháng đã đóng'), ra);
  assert.ok(ra.startsWith('Luật thử nghiệm.') && ra.length <= 600);
});
test('không khớp từ nào thì lấy phần đầu như cũ', () => assert.equal(search.pickPassages(dai, 'zzz qqq', 600), dai.slice(0, 600)));
test('gõ đủ dấu "gia cảnh" không bị hiểu thành "giả danh"', () => {
  const p = search.analyze('Giảm trừ gia cảnh thuế thu nhập cá nhân áp dụng thế nào?');
  assert.equal(p.urgentSafety, false);
  assert.deepEqual(p.missingInformation, []);
  assert.equal(search.analyze('Có người gia danh công an đòi chuyển tiền').urgentSafety, true);
});
test('điều kiện trong tài liệu không bị xếp thành câu cần hỏi lại', () => {
  const ra = logic.retrievalFallback('Điều kiện hưởng trợ cấp thất nghiệp là gì?', [{ id: 'S1', domain: 'ADMIN', title: 'Trợ cấp', summary: '',
    excerpt: '[Điều kiện] Đóng đủ 12 tháng.\n[Giấy tờ phải nộp] Đơn đề nghị' }], false);
  assert.deepEqual(ra.conditions, []);
  assert.deepEqual(ra.eligibility, ['Đóng đủ 12 tháng.']);
  assert.deepEqual(ra.documents, ['Đơn đề nghị']);
});
console.log('CHAT NANG CAP: ' + n + '/' + n + ' PASS');
