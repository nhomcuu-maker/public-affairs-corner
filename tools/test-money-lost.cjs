'use strict';
// Ba câu người dùng hỏi thật ngày 02/01/2027 và các câu không được bắt nhầm.
const assert = require('node:assert/strict');
const { moneyLostReply } = require('./lib/assistant-extras.cjs').moneyLost;

const q1 = 'Trợ lý ơi, bạn tôi vừa bị lừa 100 triệu trong tài khoản ngân hàng, vậy bạn tôi làm cách nào để lấy lại được tiền';
const q2 = 'bạn tôi kể là họ gọi video call cho bạn tôi, sau đó điện thoại đơ, ít phút sau tài khoản mất sạch 100 củ';
const q3 = 'bạn tôi ko làm gì hết';

const a1 = moneyLostReply(q1);
assert.ok(a1 && a1.answer.nextSteps.length >= 5);
assert.match(a1.answer.nextSteps[0], /GỌI NGAY/);
assert.match(a1.answer.summary, /không ai cam kết/);

const a2 = moneyLostReply(q2, [q1]);
assert.equal(a2.first, true);
assert.match(a2.answer.nextSteps[0], /Tắt wifi/);
assert.equal(a2.guide.urgency, 'KHẨN CẤP');

const a3 = moneyLostReply(q3, [q1, q2]);
assert.equal(a3.first, true);
assert.match(a3.answer.summary, /Không làm gì mà vẫn mất tiền/);

assert.ok(moneyLostReply('dien thoai bi do sau khi nghe goi la, mat tien trong tai khoan'));
assert.ok(moneyLostReply('vậy có lấy lại được tiền không', [q2]));

for (const q of [
  'tôi bị lừa 2 triệu', 'tôi đi làm hộ chiếu', 'tôi chưa mất tiền, làm sao để phòng tránh',
  'dấu hiệu lừa đảo gọi video là gì', 'nộp hồ sơ ở đó mất bao nhiêu tiền', 'điện thoại đó mua bao nhiêu tiền',
]) assert.equal(moneyLostReply(q), null, q);
assert.equal(moneyLostReply(q3), null, 'không có ngữ cảnh mất tiền');
console.log('PASS test-money-lost');
