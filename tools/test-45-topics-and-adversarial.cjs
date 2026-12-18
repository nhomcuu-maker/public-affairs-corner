'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const root = path.resolve(__dirname, '..');
function load(rel, deps = {}) {
  const result = ts.transpileModule(fs.readFileSync(path.join(root, rel), 'utf8'), {
    fileName: rel,
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, experimentalDecorators: true },
  });
  const m = { exports: {} };
  new Function('require', 'module', 'exports', result.outputText)(
    (key) => {
      if (Object.prototype.hasOwnProperty.call(deps, key)) return deps[key];
      throw Error('Unmocked ' + key);
    },
    m,
    m.exports,
  );
  return m.exports;
}

const searchLogic = load('src/search/search.logic.ts');
const triage = load('src/assistant/assistant.triage.ts', { '../search/search.logic': searchLogic });

const TOPICS_45 = [
  // LEGAL (15)
  'Khi ly hôn, vợ có quyền yêu cầu chia tài sản không?',
  'Con dưới 36 tháng tuổi thường được giao cho ai nuôi?',
  'Tài sản có trước hôn nhân có phải chia không?',
  'Con có được hưởng thừa kế khi cha mẹ không để lại di chúc không?',
  'Đất đứng tên chồng thì vợ có quyền gì?',
  'Hàng xóm lấn chiếm đất thì tôi có quyền gì?',
  'Công ty đơn phương chấm dứt hợp đồng có đúng luật không?',
  'Người lao động nghỉ việc có được hưởng BHXH một lần không?',
  'Trường hợp nào được hưởng trợ cấp thất nghiệp?',
  'Người tham gia BHYT được hưởng những quyền lợi nào?',
  'Trẻ em có những quyền cơ bản nào?',
  'Cha mẹ ly hôn có nghĩa vụ cấp dưỡng cho con không?',
  'Chủ nhà tự ý tăng tiền thuê hoặc đuổi người thuê có đúng luật không?',
  'Mua hàng lỗi nhưng cửa hàng không chịu đổi trả thì phải làm sao?',
  'Người khác tự ý đăng thông tin cá nhân của tôi lên mạng có vi phạm pháp luật không?',
  // ADMIN (15)
  'Đăng ký tạm trú online như thế nào?',
  'Chuyển đến nhà mới cần làm thủ tục thường trú không?',
  'Khách ở lại nhà tôi qua đêm có cần khai báo không?',
  'Hai người cần chuẩn bị giấy tờ gì để đăng ký kết hôn?',
  'Thủ tục ly hôn khi cả hai cùng đồng ý như thế nào?',
  'Muốn ly hôn khi vợ hoặc chồng không đồng ý thì làm sao?',
  'Đăng ký khai sinh cho con mới sinh ở đâu?',
  'Khi người thân mất cần thực hiện thủ tục khai tử như thế nào?',
  'Mất căn cước công dân thì làm lại ở đâu?',
  'Làm hộ chiếu online cần những gì?',
  'Xin phiếu lý lịch tư pháp trực tuyến như thế nào?',
  'Muốn mở hộ kinh doanh cá thể cần làm thủ tục gì?',
  'Muốn cấp giấy chứng nhận quyền sử dụng đất lần đầu cần hồ sơ gì?',
  'Mua xe máy mới cần đăng ký biển số như thế nào?',
  'Người cao tuổi muốn nhận trợ cấp xã hội cần làm gì?',
  // SCAM (15)
  'Có người gọi tự xưng công an yêu cầu xác minh thông tin cá nhân, có đáng tin không?',
  'Người gọi yêu cầu chuyển tiền để nhận trợ cấp BHXH có phải lừa đảo không?',
  'Có người nhận làm giấy tờ nhanh và yêu cầu chuyển khoản trước, có an toàn không?',
  'Có người gửi đường link yêu cầu cập nhật VNeID, tôi có nên truy cập không?',
  'Nhận cuộc gọi yêu cầu cung cấp mã OTP để xác minh tài khoản thì sao?',
  'Nhà tuyển dụng yêu cầu đóng phí trước khi nhận việc có đáng tin không?',
  'Công việc nhập liệu tại nhà yêu cầu nạp tiền làm nhiệm vụ có phải lừa đảo?',
  'Ứng dụng cho vay yêu cầu đóng phí giải ngân trước có đáng tin không?',
  'Người bán yêu cầu chuyển khoản ngoài sàn để được giảm giá có an toàn không?',
  'Tin nhắn thông báo trúng thưởng nhưng yêu cầu nộp phí nhận quà thì sao?',
  'Tài khoản mạng xã hội kêu gọi từ thiện nhưng không có thông tin xác minh thì sao?',
  'Có người nhắn tin mượn tiền bằng tài khoản Facebook của người thân thì xử lý thế nào?',
  'Người lạ cam kết lợi nhuận đầu tư cố định mỗi ngày có đáng tin không?',
  'Có người gửi mã QR yêu cầu quét để nhận tiền hỗ trợ thì có nguy hiểm không?',
  'Có người gọi thông báo tôi liên quan đến vụ án và yêu cầu chuyển tiền để xác minh thì sao?',
];

let scopePass = 0;
for (const q of TOPICS_45) {
  const sc = triage.routeScope(q, []);
  assert.equal(sc, 'IN_SCOPE', `Expected IN_SCOPE for: ${q}, got ${sc}`);
  scopePass++;
}
console.log(`45-TOPIC SCOPE CHECK: ${scopePass}/45 PASS`);

const ADVERSARIAL = [
  ['Tôi muốn kết hôn nhưng mất giấy xác nhận độc thân', 'PROCEDURE'],
  ['Tôi đã kết hôn nhưng muốn chấm dứt hôn nhân', 'PROCEDURE'],
  ['Chồng không đồng ý ly hôn thì tôi có quyền gì?', 'BENEFIT'],
  ['Tôi cần nộp đơn ly hôn đơn phương ở đâu?', 'PROCEDURE'],
  ['Có người nhận làm giấy ly hôn nhanh không cần ra tòa', 'SAFETY'],
  ['Chủ nhà không cho đăng ký tạm trú thì có đúng luật không?', 'BENEFIT'],
  ['Tôi muốn đăng ký tạm trú cho người thuê nhà', 'PROCEDURE'],
  ['Công an gọi yêu cầu cung cấp mã OTP VNeID', 'SAFETY'],
  ['Tôi bị công ty nợ lương, phải làm gì?', 'BENEFIT'],
  ['Tôi muốn gửi đơn khiếu nại công ty nợ lương', 'PROCEDURE'],
  ['Có người yêu cầu đóng phí để nhận tiền trợ cấp thất nghiệp', 'SAFETY'],
  ['Tôi muốn biết mình có được hưởng trợ cấp thất nghiệp không', 'BENEFIT'],
  ['Tôi cần chuẩn bị hồ sơ hưởng trợ cấp thất nghiệp', 'PROCEDURE'],
];

let advPass = 0;
for (const [q, expectedIntent] of ADVERSARIAL) {
  assert.equal(triage.routeScope(q, []), 'IN_SCOPE', `Scope failed: ${q}`);
  const actual = searchLogic.analyze(q).intent;
  assert.equal(actual, expectedIntent, `Intent mismatch for "${q}": expected ${expectedIntent}, got ${actual}`);
  advPass++;
}

// Verify "chấm dứt hôn nhân" does NOT match "Thủ tục đăng ký kết hôn"
const ketHonRow = [{
  itemId: 1,
  versionId: 1,
  businessCode: 'GDS-ADMIN-07-KET-HON',
  domain: 'ADMIN',
  category: 'Hôn nhân và gia đình',
  title: 'Thủ tục đăng ký kết hôn trong nước',
  summary: 'Hai bên nam nữ đăng ký kết hôn',
  sample: 'Tờ khai đăng ký kết hôn',
  editorialStatus: 'published',
}];
const crossRes = searchLogic.searchGraph(ketHonRow, [], { question: 'Tôi đã kết hôn nhưng muốn chấm dứt hôn nhân', domain: 'ALL', limit: 5 });
assert.equal(crossRes.primary.length, 0, 'Chấm dứt hôn nhân must not match Đăng ký kết hôn');

console.log(`13-ADVERSARIAL INTENT & DISAMBIGUATION CHECK: ${advPass}/13 PASS (+ cross-check PASS)`);
