/**
 * Đã mất tiền: trả lời đủ ngay từ câu đầu (làm gì, có lấy lại được không), không bắt người dân kể xong mới hướng dẫn.
 * Soạn sẵn, không gọi AI. Không khẳng định nguyên nhân hay cam kết lấy lại được tiền.
 */
import { fold } from '../search/search.logic';
import type { AssistantAnswer } from './assistant.logic';
import { scamGuide, type ScamScenarioId } from './scam-playbook';

const AMOUNT = String.raw`\d[\d.,]*\s*(?:trieu|tr|cu|ty|nghin|ngan|k|dong)\b`;
const LOST = new RegExp(String.raw`\b(?:bi lua|bi gat|lua mat|mat tien|mat (?:het|sach|trang)`
  + String.raw`|(?:mat|bi tru|bi rut|bay|boc hoi)\s+(?:het |sach |hon |gan )?${AMOUNT}`
  + String.raw`|(?:tai khoan|so du)(?:\s+\w+){0,3}?\s+(?:mat|bi tru|bi rut|het sach|ve 0)`
  + String.raw`|(?:tru|rut) (?:het|sach))`);
const MONEY = new RegExp(String.raw`\btien\b|tai khoan|ngan hang|so du|vi dien tu|${AMOUNT}`);
const NOT_LOST = /\b(?:chua|khong)\s+(?:bi\s+)?(?:mat|tru)\b/;
const BANK = /(?:tai khoan|ngan hang|the atm|vi dien tu|momo|zalopay)/;
const RECOVER = /(?:lay lai|doi lai|thu hoi|hoan lai|hoan tien)/;
const ASK = /(?:lay lai|doi lai|thu hoi|hoan lai|hoan tien|lam sao|lam the nao|cach nao|phai lam gi|lam gi bay gio|giai quyet)/;
const NOTHING = /\b(?:khong|ko|k|chang|chua)\s+(?:he\s+)?(?:lam|bam|cai|dua|doc|cung cap|nhap|gui)(?:\s+\w+)?\s+(?:gi|j)\b/;
const CONTACT = /(?:goi|video|link|duong dan|lien ket|\bapp\b|ung dung|tin nhan|nhan tin|ma qr)/;
const SECRET = /(?:\botp\b|ma xac minh|ma xac thuc|mat khau|ma pin)/;
const LEARNING = /^(?:canh bao|thu doan|dau hieu|cach (?:nhan biet|phong tranh)|lam sao (?:de )?(?:nhan biet|phong tranh)|tim hieu|the nao la)/;

/** "đơ" bỏ dấu trùng với "đó", nên dò trên chữ còn dấu; câu gõ không dấu thì đòi có "bị". */
function phoneFroze(question: string): boolean {
  return /(?:đơ|treo máy|bị treo|đứng máy|đen màn hình|tự chạy|tự bấm|mất điều khiển)(?![\p{L}])/iu.test(question.normalize('NFC'))
    && /(?:dien thoai|\bmay\b|man hinh)/.test(fold(question))
    || /(?:dien thoai|\bmay\b)(?:\s+\w+){0,3}?\s+(?:bi do|bi treo|tu chay|tu bam|den man hinh)\b/.test(fold(question));
}

const lostMoney = (folded: string) => LOST.test(folded) && MONEY.test(folded) && !NOT_LOST.test(folded);

export interface MoneyLostReply {
  answer: AssistantAnswer;
  guide: ReturnType<typeof scamGuide>;
  /** Nghi điện thoại bị điều khiển, hoặc câu nối tiếp: phải trả trước các hướng dẫn chung khác. */
  first: boolean;
}

const NO_FEE = 'Không trả “phí lấy lại tiền” cho bất kỳ ai tự nhận là công an, luật sư, hacker hay dịch vụ thu hồi: đó thường là lần lừa tiếp theo.';
const NO_SECRET = 'Không đọc hoặc gửi OTP, mật khẩu, mã PIN cho bất kỳ ai, kể cả người tự xưng nhân viên ngân hàng gọi lại.';
const CHANCE = 'Lấy lại được hay không tùy tiền đã bị rút đi chưa, nên báo càng sớm càng tốt; không ai cam kết chắc chắn được.';
const CALL_BANK = 'GỌI NGAY tổng đài chính thức của ngân hàng (số in sau thẻ) hoặc ra quầy: báo tiền bị chiếm đoạt, yêu cầu khóa tài khoản, thẻ, tra soát và đề nghị ngân hàng phối hợp phong tỏa tài khoản nhận nếu tiền còn. Xin mã tiếp nhận.';
const STATEMENT = 'Xin sao kê hoặc chi tiết từng giao dịch: giờ, số tiền, tài khoản và ngân hàng nhận.';
const REPORT = 'Trình báo công an xã/phường nơi cư trú càng sớm càng tốt, mang căn cước, sao kê, mã tiếp nhận của ngân hàng, số điện thoại và tin nhắn của kẻ gian. Xin giấy biên nhận.';
const KEEP = 'Giữ nguyên lịch sử cuộc gọi, tin nhắn, ảnh chụp màn hình; không xóa.';
const FOLLOW = 'Đến hẹn mà ngân hàng hoặc công an chưa phản hồi thì hỏi lại bằng mã tiếp nhận; có thể gửi khiếu nại bằng văn bản cho ngân hàng.';
const OFFLINE = 'Tắt wifi và dữ liệu di động trên điện thoại đó (hoặc tắt nguồn). Không mở ứng dụng ngân hàng trên máy này nữa; dùng máy khác để gọi.';
const CLEAN = 'Mang điện thoại đến nơi kỹ thuật tin cậy kiểm tra ứng dụng lạ và quyền trợ năng, cân nhắc khôi phục cài đặt gốc (chụp lại bằng chứng trước). Sau đó đổi mật khẩu ngân hàng, email, mạng xã hội từ máy sạch.';

function reply(answer: Omit<AssistantAnswer, 'citationIds'>, scenario: ScamScenarioId, question: string, first: boolean): MoneyLostReply {
  return { answer: { ...answer, citationIds: [] }, guide: { ...scamGuide(scenario, question), urgency: 'KHẨN CẤP' }, first };
}

export function moneyLostReply(question: string, history: string[] = []): MoneyLostReply | null {
  const q = fold(question);
  if (LEARNING.test(q)) return null;
  const earlier = history.slice(-4);
  const lostBefore = earlier.some(x => lostMoney(fold(x)));
  const frozeBefore = earlier.some(phoneFroze);

  if (NOTHING.test(q) && (lostBefore || frozeBefore)) return reply({
    summary: 'Không làm gì mà vẫn mất tiền là chuyện có thể xảy ra: điện thoại có thể đã bị cài phần mềm điều khiển từ trước (qua một đường link hoặc ứng dụng tưởng là bình thường), hoặc thông tin tài khoản đã bị lộ. Chưa đủ cơ sở để khẳng định nguyên nhân; ngân hàng và công an cần kiểm tra. Việc cần làm vẫn là khóa tài khoản và trình báo ngay.',
    warnings: ['Đừng ngại trình báo vì “không biết mình bị lừa thế nào”: hãy kể đúng những gì đã thấy.', NO_SECRET, NO_FEE],
    nextSteps: [OFFLINE, CALL_BANK,
      'Nói rõ với ngân hàng: chủ tài khoản không thực hiện, không cho phép giao dịch này. Yêu cầu kiểm tra thiết bị, thời điểm đăng nhập và cách xác thực giao dịch, trả lời bằng văn bản.',
      STATEMENT, REPORT, CLEAN, FOLLOW],
    conditions: ['Gần đây điện thoại có cài ứng dụng nào từ đường link, tin nhắn, Zalo hoặc được người lạ hướng dẫn không?', 'Ngân hàng đã khóa tài khoản và cấp mã tiếp nhận chưa?'],
  }, 'NGAN_HANG', question, true);

  const froze = phoneFroze(question);
  const videoThenLoss = /video/.test(q) && lostMoney(q) && !/\b(?:chuyen|gui|nap|dong)\b/.test(q);
  if ((froze && (lostMoney(q) || lostBefore || CONTACT.test(q))) || videoThenLoss) return reply({
    summary: 'Cuộc gọi rồi điện thoại đơ, tiền bị mất là dấu hiệu rất đáng ngờ rằng điện thoại đang bị điều khiển. Coi máy đó chưa an toàn: ngắt mạng, dùng máy khác gọi ngân hàng ngay. ' + CHANCE,
    warnings: ['Không đăng nhập ngân hàng trên điện thoại đó, kể cả để “xem còn tiền không”.', NO_SECRET, NO_FEE],
    nextSteps: [OFFLINE, CALL_BANK, STATEMENT, REPORT, KEEP, CLEAN,
      'Báo cho người thân, bạn bè: không chuyển tiền theo tin nhắn gửi từ số hoặc tài khoản của chủ máy.', FOLLOW],
    conditions: ['Đã gọi được ngân hàng và khóa tài khoản chưa?', 'Trước hoặc trong cuộc gọi có cài ứng dụng, bấm link hay bật chia sẻ màn hình không?'],
  }, 'NGAN_HANG', question, true);

  if (SECRET.test(q)) return null;
  const asksNow = lostMoney(q) && ASK.test(q) && (BANK.test(q) || RECOVER.test(q));
  if (asksNow || (lostBefore && RECOVER.test(q))) return reply({
    summary: 'Có thể còn cơ hội giữ lại tiền nếu báo ngân hàng ngay. ' + CHANCE + ' Làm lần lượt các bước dưới đây, ngay hôm nay.',
    warnings: ['Không chuyển thêm bất kỳ khoản nào.', NO_FEE, NO_SECRET],
    nextSteps: [CALL_BANK, STATEMENT,
      'Nếu tiền mất do giao dịch mình không thực hiện, nói rõ với ngân hàng là không cho phép giao dịch đó; nếu tự chuyển vì bị lừa, nói đúng như vậy.',
      REPORT, KEEP,
      'Nếu đã bấm link, cài ứng dụng lạ hoặc điện thoại có biểu hiện bất thường: tắt mạng máy đó và đổi mật khẩu từ máy khác.', FOLLOW],
    conditions: ['Tiền mất vì tự chuyển cho họ, hay tài khoản tự bị trừ?', 'Kẻ gian liên hệ bằng cách nào (gọi, video, tin nhắn, đường link)? Không gửi OTP, mật khẩu hay số tài khoản vào đây.'],
  }, 'CHUYEN_KHOAN', question, false);
  return null;
}
