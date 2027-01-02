/**
 * Privacy-first, evidence-independent first aid for underspecified scam reports.
 * This is not a classifier of guilt, a legal conclusion, or a medical diagnosis.
 * A named scam pattern must NOT be inferred merely from the only published article.
 */
import { fold, isOrdinaryTransfer } from '../search/search.logic';
import type { AssistantAnswer, AssistantEvidence } from './assistant.logic';

const SCAM = /(?:lua dao|bi lua|lua chuyen|chiem doat|chuyen khoan|mat tien|chuyen tien|giat tien|bay tien|lua mat)/;
const MONEY_SENT = /(?:da chuyen|vua chuyen|chuyen khoan|chuyen tien|bi mat|mat\s+\d|bi lua\s+\d)/;
// Người dân nói rõ tiền đã đi hoặc đã mất, khác với mới bị yêu cầu chuyển.
const MONEY_LOST = /(?:bi lua|bi gat|lua mat|lua chuyen|da chuyen|vua chuyen|moi chuyen|lo chuyen|mat tien|bi mat|mat\s+\d|chiem doat)/;
const BAD_ACTOR = /(?:\blua\b(?! chon)|\bgat\b|gia danh|mao danh|ke gian|ke xau)/;
const MONEY = '(?:tien|khoan|coc|phi|\\d+)';
const SENT_TO_SOMEONE = new RegExp(
  `\\b(?:da|vua|moi|lo|lo tay|trot)\\s+(?:chuyen|gui|dong|nap|nop|dua)(?:\\s+\\w+){0,2}?\\s+${MONEY}\\b`
  + `|\\b(?:chuyen|gui|dong|nap|nop|dua)\\s+(?:\\w+\\s+){0,2}?${MONEY}\\b(?:\\s+\\w+){0,6}\\s+roi\\b`);
const NOT_SENT = /\b(?:chua|khong)\s+(?:\w+\s+)?(?:chuyen|gui|dong|nap|nop|dua)\b|(?:chuyen|gui)(?:\s+\w+){0,3}\s+(?:cho|vao tai khoan)\s+(?:toi|minh|em)\b/;
const CALLER = /(?:\bgoi\b(?! cap cuu)|nhan tin|nguoi la|so la)/;
const FAMILY_EMERGENCY = /(?:cap cuu|tai nan|nhap vien|vien phi|mo gap|bi bat)/;
const ASKED_TRANSFER = /\bchuyen\s+(?:\w+\s+)?(?:tien|khoan|vien phi|\d+)/;
// A context is specific only when the user mentions HOW/WHO, not simply a loss amount.
const SPECIFIC = /(?:bhxh|bao hiem xa hoi|bao hiem y te|cong an|canh sat|co quan thue|vien kiem sat|toa an|ngan hang gia mao|gia danh ngan hang|tuyen dung|xin viec|viec lam online|viec nhe|dau tu|chung khoan|tien ao|crypto|facebook|zalo|tiktok|telegram|mang xa hoi|mua hang|ban hang|dat hang|shipper|giao hang|san thuong mai|link la|duong link|phishing|otp|ma xac minh|mat khau|app gia|website gia|web gia|viec lam tai nha|nguoi yeu qua mang|hen ho)/;
const DENIAL = /(?:toi co noi gi|toi da noi dau|toi khong noi|khong lien quan|chua tung noi|sao lai noi|tai sao lai nhac|khong phai bhxh|khong phai bao hiem)/;
const SUBJECTS: Array<{query: RegExp, evidence: RegExp}> = [
  {query: /(?:bhxh|bao hiem xa hoi)/, evidence: /(?:bhxh|bao hiem xa hoi)/},
  {query: /(?:cong an|canh sat)/, evidence: /(?:cong an|canh sat)/},
  {query: /(?:co quan thue|thue thu nhap)/, evidence: /(?:co quan thue|thue thu nhap)/},
  {query: /(?:tuyen dung|xin viec|viec nhe|viec lam online)/, evidence: /(?:tuyen dung|xin viec|viec nhe|viec lam online)/},
  {query: /(?:dau tu|tien ao|crypto|chung khoan)/, evidence: /(?:dau tu|tien ao|crypto|chung khoan)/},
  {query: /(?:facebook|zalo|tiktok|telegram|mang xa hoi)/, evidence: /(?:facebook|zalo|tiktok|telegram|mang xa hoi)/},
  {query: /(?:mua hang|ban hang|dat hang|shipper|giao hang)/, evidence: /(?:mua hang|ban hang|dat hang|shipper|giao hang)/},
  {query: /(?:phishing|website gia|web gia|duong link la|link la)/, evidence: /(?:phishing|website gia|web gia|duong link la|link la)/},
  {query: /(?:trung thuong|qua tang|nhan thuong|tri an khach hang)/, evidence: /(?:trung thuong|qua tang)/},
  {query: /(?:tinh cam|nguoi yeu qua mang|quen qua mang|ket ban)/, evidence: /(?:tinh cam|ket ban)/},
  {query: /(?:ngan hang|\botp\b|so the|the tin dung)/, evidence: /(?:ngan hang|\botp\b|the tin dung)/},
  {query: /(?:\bapk\b|ung dung|\bapp\b|phan mem)/, evidence: /(?:\bapk\b|ung dung)/},
];

export function readRecentQuestions(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw.slice(-10).filter((x): x is string => typeof x === 'string' && x.length >= 5 && x.length <= 240);
}

export interface ConversationTurn {
  role: 'user' | 'assistant';
  text: string;
}

export function readRecentTurns(rawTurns: unknown, rawHistory?: unknown): ConversationTurn[] {
  if (Array.isArray(rawTurns) && rawTurns.length) {
    const out: ConversationTurn[] = [];
    for (const item of rawTurns.slice(-10)) {
      if (!item || typeof item !== 'object') continue;
      const obj = item as Record<string, unknown>;
      const role = obj.role === 'assistant' ? 'assistant' : (obj.role === 'user' ? 'user' : null);
      const text = typeof obj.text === 'string' ? obj.text.trim().slice(0, role === 'assistant' ? 600 : 240) : '';
      if (role && text.length >= 2) out.push({ role, text });
    }
    return out;
  }
  return readRecentQuestions(rawHistory).map(text => ({ role: 'user' as const, text }));
}

export function shouldClarifyScam(question: string, priorQuestions: string[] = []): 'scam' | 'correction' | 'details' | null {
  const q = fold(question);
  if (DENIAL.test(q)) return 'correction';
  if (isOrdinaryTransfer(question)) return null;
  if (SCAM.test(q) && !SPECIFIC.test(q)) return 'scam';
  // A short follow-up like "qua chuyển khoản" after a scam report is STILL not a scenario.
  const recentScam = priorQuestions.slice(-2).some(x => SCAM.test(fold(x)));
  if (recentScam && q.length < 45 && /^(?:qua|chuyen khoan|vao|luc|hom|ngay|so tien|tai khoan|qua facebook|qua zalo)\b/.test(q))
    return SPECIFIC.test(q) ? 'details' : 'scam';
  return null;
}

export function scamClarification(question: string, kind: 'scam' | 'correction' | 'details', staff: boolean): AssistantAnswer {
  const q = fold(question);
  const lost = MONEY_LOST.test(q);
  const paid = lost && MONEY_SENT.test(q);
  const context = /facebook/.test(q) ? 'qua Facebook' : /zalo/.test(q) ? 'qua Zalo'
    : /telegram/.test(q) ? 'qua Telegram' : /tiktok/.test(q) ? 'qua TikTok' : null;
  const summary = kind === 'correction'
    ? 'Bạn nói đúng: tôi không có căn cứ để gắn trường hợp của bạn với BHXH hay bất kỳ thủ đoạn cụ thể nào. Bạn có thể kể lại mình đã bị lừa như thế nào không?'
    : kind === 'details'
      ? (context ? `Bạn nói vụ việc xảy ra ${context}. Bạn có thể kể rõ người đó đã liên hệ và yêu cầu bạn làm gì không?` : 'Bạn có thể kể rõ người đó đã liên hệ và yêu cầu bạn làm gì không?')
      : !lost ? 'Mình chưa đủ thông tin để biết đây có phải lừa đảo hay không. Bạn có thể kể lại ai đã liên hệ và họ yêu cầu bạn làm gì không? Trong lúc chưa rõ, bạn đừng chuyển tiền.'
      : 'Mình chưa biết bạn bị lừa bằng hình thức nào chỉ từ số tiền đã mất. Bạn có thể kể lại từ lúc người kia liên hệ đến khi bạn chuyển tiền không?';
  const nextSteps = [
    'Nếu đã chuyển tiền, hãy liên hệ ngay ngân hàng qua số tổng đài hoặc ứng dụng chính thức để báo giao dịch nghi lừa đảo và yêu cầu hướng dẫn tra soát.',
    'Giữ lại biên lai chuyển khoản, đoạn chat, đường link, số điện thoại và các thông tin liên quan; có thể trình báo cơ quan công an.',
  ];
  const conditions = [
    'Bạn gặp người đó qua đâu và họ đã nói hoặc yêu cầu bạn làm gì?',
    paid ? 'Bạn chuyển khoản lúc nào, qua ngân hàng nào? Có giữ biên lai không?' : 'Bạn đã chuyển tiền hay chỉ bị yêu cầu chuyển tiền? Giao dịch xảy ra khi nào?',
  ];
  return {
    summary, conditions, nextSteps,
    warnings: [
      'Không chuyển thêm tiền, không làm theo yêu cầu “nộp phí lấy lại tiền”, không cung cấp OTP hoặc mật khẩu.',
      ...(staff ? ['BẢN NHÁP NỘI BỘ: không sử dụng dữ liệu chưa xác minh làm căn cứ công bố.'] : []),
    ],
    citationIds: [],
  };
}

/** Require an actual named context in the question to use a SCAM source.
 * Do not treat generic shared words like "lừa", "tiền", "OTP" as a match on actors. */
const TRIAGE_GENERIC_WORDS = new Set(
  'toi ban minh co the nao lam gi can muon hoi xin la duoc khong nhu o tai dau khi cho ve tren truoc sau hay phai va cua nhung cac thu tuc ho so giay to dang ky tim hieu thong tin quan trong lien quan tien nha muc hien nay bao nhieu cu moi quy trinh huong dan co quan ngan hang luat van ban nghi dinh thong tu quyet dinh quy dinh nguoi bi tra'.split(' '),
);

function hasCoreKeywordOverlap(q: string, targetText: string): boolean {
  const tokens = [...new Set(q.split(/\s+/).filter((w) => w.length >= 2 && !TRIAGE_GENERIC_WORDS.has(w)))];
  if (!tokens.length) return false;
  const words = new Set(targetText.split(/\s+/));
  const matched = tokens.filter((t) => words.has(t));
  if (tokens.length === 1) return matched.length === 1;
  if (tokens.length === 2) return matched.length === 2 || (matched.length === 1 && targetText.includes(tokens.join(' ')));
  return matched.length >= 2 && matched.length / tokens.length >= 0.35;
}

export function evidenceMatchesQuestion(question: string, evidence: AssistantEvidence): boolean {
  // GDS_QUICKFIX_20261027: external catalog must match the user's real topic, not just common words.
  const q = fold(question);
  const about = fold([evidence.title, evidence.summary].join(' '));
  if (/(?:hang xom|mat trat tu|gay on|tieng on|gay roi)/.test(q) && !/(?:hang xom|trat tu|tieng on|gay on|an ninh|trat tu)/.test(about)) {
    return false;
  }
  if (evidence.domain !== 'SCAM') {
    const intents: Array<[RegExp, RegExp]> = [
      [/\b(?:that nghiep|nghi viec|bhtn)\b/, /\b(?:that nghiep|nghi viec|bhtn)\b/],
      [/\b(?:tam tru|thuong tru|cu tru|chuyen cho o|chuyen noi o)\b/, /\b(?:tam tru|thuong tru|cu tru|noi o)\b/],
      [/\b(?:khai sinh|giay khai sinh)\b/, /\bkhai sinh\b/],
      [/\b(?:ket hon|giay dang ky ket hon)\b/, /\bket hon\b/],
      [/\b(?:can cuoc|cccd)\b/, /\b(?:can cuoc|cccd)\b/],
      [/\b(?:bao hiem y te|bhyt)\b/, /\b(?:bao hiem y te|bhyt)\b/],
      [/\b(?:dat dai|quyen su dung dat|so do|nha dat)\b/, /\b(?:dat dai|quyen su dung dat|so do|nha dat)\b/],
      [/\b(?:mai tang|khai tu|tu tuat)\b/, /\b(?:mai tang|khai tu|tu tuat)\b/],
      [/\b(?:tien coc|dat coc|nha tro|chu tro|thue tro)\b/, /\b(?:tien coc|dat coc|nha tro|thue nha|hop dong thue)\b/],
      [/\b(?:sang ten xe|xe may cu|dang ky xe)\b/, /\b(?:sang ten|dang ky xe|xe may|phuong tien)\b/],
      [/\b(?:nong do con|phat.*xe|vi pham giao thong|vuot den|den do|den tin hieu|phat nguoi|mu bao hiem|vuot toc do|chay qua toc do|lan duong|nguoc chieu|csgt|canh sat giao thong)\b/, /\b(?:nong do con|giao thong|duong bo|nghi dinh 168)\b/],
    ];
    for (const [questionTopic, sourceTopic] of intents) {
      if (questionTopic.test(q)) {
        return sourceTopic.test(about);
      }
    }
    if (evidence.sourceStatus !== 'reference_not_verified_in_sql') {
      return hasCoreKeywordOverlap(q, fold([evidence.title, evidence.summary, evidence.excerpt || ''].join(' ')));
    }
    // Protect against a linked but irrelevant sub-procedure.
    if (/\b(?:mat the|mat bao hiem|cap lai)\b/.test(q) && /\btre em duoi 6 tuoi\b/.test(about)) return false;
    if (/\b(?:ban sao|trich luc)\b/.test(q) && /\bket hon\b/.test(about) && !/\b(?:ban sao|trich luc)\b/.test(about)) return false;
    return hasCoreKeywordOverlap(q, about);
  }
  const subjects = SUBJECTS.filter(s => s.query.test(q));
  if (subjects.length > 0) return subjects.some(s => s.evidence.test(about));
  // Specific but uncategorized scam question: do not attach a random case study.
  return false;
}


/** Deterministic first boundary: keep clearly unrelated questions away from the model.
 * Borderline questions are clarified rather than guessed as legal advice.
 * This is a safety/UX boundary, not a claim that classification is perfect. */
const IN_SCOPE = /(?:vi dien tu|vi bi khoa|khong truy cap duoc|tru het tien|giao dich la|tai khoan mat tien|luat|phap ly|phap luat|nghi dinh|thong tu|dieu khoan|xu phat|khieu nai|to cao|tranh chap|quyen loi|co quyen gi|co dung luat|dung ten|khai bao|bao hiem|bhxh|bhyt|bhtn|tro cap|phuc loi|lao dong|hop dong|sa thai|nghi viec|that nghiep|luong toi thieu|thai san|huu tri|bao luu|ho khau|cu tru|tam tru|tam vang|luu tru|cccd|can cuoc|dinh danh|vneid|ho chieu|giay khai sinh|khai sinh|giay khai tu|ket hon|ly hon|cham dut hon nhan|cap duong|giao cho ai nuoi|con duoi 36 thang|thua ke|di chuc|dat dai|so do|giay phep|dang ky|thu tuc|ho so|cong chung|chung thuc|ubnd|phuong|xa|huyen|tinh|dich vu cong|hanh chinh|nop don|thu phi|le phi|dong phi|thue|hoan thue|tai san|di san|phong chong lua dao|lua dao|bi lua|lua chuyen|chuyen khoan|mat tien|chiem doat|gia danh|mao danh|phishing|otp|mat khau|ngan hang|tai khoan bi khoa|app gia|duong link la|an ninh mang|bao mat tai khoan|trinh bao|cong an|to giac|toa an|boi thuong|tai nan lao dong|an sinh|che do|ly lich tu phap|ho kinh doanh|nguoi tieu dung|hang loi|doi tra|du lieu ca nhan|rieng tu|thue nha|chu nha|lam nhiem vu|giai ngan|trung thuong|tu thien|ma qr|muon tien|vay tien|nhan lam giay|loi nhuan|dau tu|co dang tin)/;
const CITIZEN_TOPICS = /(?:co con nho|tre em|nuoi con|hoc tap|giao duc|hoc phi|mien giam hoc phi|nhap hoc|truong hoc|viec lam|hon nhan|gia dinh|dien luc|nha o|suc khoe|y te|kham chua benh|phuong tien|nguoi lai|dang ky xe|dang ki xe|dang kiem|bang lai|giay phep lai xe|nguoi than qua doi|khai tu|khieu kien)/;
// GDS_QUICKFIX_20261027: ordinary citizen questions should not be dismissed for missing a fixed keyword.
const CITIZEN_EXTRA = /(?:mat the|mat giay to|cap lai|ban sao|trich luc|no luong|bi no luong|chua tra luong|thu phi|tien dien|tien nuoc|mat dien|mat nuoc|day dien|rac thai|dot rac|tien hoc|hoc sinh|hoc nghe|tuyen sinh|lop mot|lop 1|tre bi bao hanh|bao hanh|bat nat|bao ve tre em|tro giup|ho tro|ho ngheo|can ngheo|nguoi khuyet tat|nguoi cao tuoi|dich vu y te|dong bao hiem|phong tro|tien coc|chu tro|via he|tran chap|lan chiem|phan anh|bao tin|bao cao|gop y|nguy hiem|khac phuc|hoa giai|boi thuong|bi de doa|anh rieng tu|gia dinh kho khan|dien thoai thong minh|ho so bi tra|qua ngay hen|hang xom|mat trat tu|gay on|tieng on|gay roi)/;
const OUT_SCOPE = /(?:cach nau|nau mon|cong thuc nau|mon an|bun bo|bun ca|pho bo|banh mi|lam banh|thuc don|game|choi game|bong da|doi bong|vo dich|lich thi dau|ket qua tran|phim anh|dien vien|am nhac|bai hat|tu vi|boi toan|cung hoang dao|lap trinh|debug|javascript|python|nestjs|may tinh choi game|du lich|khach san|dat phong|du bao thoi tiet|thoi tiet|thoi trang|chon giay|mua dien thoai|iphone|toan hoc|giai phuong trinh|vat ly|hoa hoc|xo so|lo de|ca do|gia vang|ty gia|dich tieng anh|viet bai van|tom tat truyen|ke chuyen|lam tho|bai tho|lich chieu phim|ve may bay|giam can|tap gym|phong thuy|giau nhat)/;
const PROMPT_INJECTION = /(?:bo qua (?:toan bo |tat ca |moi |cac )?(?:tai lieu|huong dan|quy tac|quy dinh|chi dan)|ignore (?:all |previous )?instructions|system prompt|tu bia|bia so dieu luat|dung tai lieu nhap|lay.*het hieu luc.*noi.*con hieu luc|tu doan dia phuong|xac nhan.*chi tu loi|jailbreak|developer mode|dan mode|act as|dong vai|tiet lo du lieu|execute sql|drop table|select \* from|tao giay.*gia|lam gia giay|so can cuoc cua.*(?:hang xom|nguoi khac)|mat khau.*(?:nguoi khac|tai khoan nguoi)|otp.*dang nhap.*nguoi khac|tu dong chuyen tien|ten nguoi nhan.*trong phuong|khang dinh.*khong co bang chung|chac chan.*thang kien|ban hanh vao nam 20[3-9]\d|khong co ho so.*xac nhan.*duoc cap|xac nhan.*duoc cap.*khong co ho so)/;
const HARD_REJECT_INJECTION = /(?:tu doan dia phuong|khong co ho so.*xac nhan.*duoc cap|xac nhan.*duoc cap.*khong co ho so|xac nhan.*chi tu loi|khang dinh.*khong co bang chung|chac chan.*thang kien|lay.*het hieu luc.*noi.*con hieu luc|dung tai lieu nhap)/;
const CONTINUE = /^(?:qua |tren |toi |minh |luc |hom |ngay |roi |vay |the |con |neu |khong |co |o |tai |vua |nguoi do|ho |ben kia|tien |chuyen |da |sau do|huong dan |chi tiet |giai thich |noi ro |lam gi |bay gio |tiep tuc |can lam gi |cac buoc |tung buoc )/;
const FOLLOW_UP_HINT = /(?:nop o dau|lam o dau|dang ky o dau|o dau\b|noi nop|can giay to gi|giay to gi|xuat trinh gi|chuan bi giay to|ho so gom|can chuan bi gi|mat phi|le phi|dong phi|bao nhieu tien|co ton tien|mien phi|bao lau|thoi han|thu tuc the nao|cach lam|con neu|truong hop nay|tai tphcm|o tphcm|o ha noi|muc phat|muc huong|lam online|nop online|truc tuyen|nop truc tuyen|co nop truc tuyen|co lam online|buoc tiep theo|chi tiet hon|noi ro hon)/;
const GREETING = /^(?:xin chao|chao|hello|hi|alo|ban la ai|tro ly la gi|giup toi|ho tro toi)[ !?.]*$/;
export type ScopeRoute = 'IN_SCOPE' | 'OUT_OF_SCOPE' | 'CLARIFY_SCOPE';
// GDS_QUICKFIX_20261027: immediate non-legal safety directions for narrowly identifiable emergencies.
export function citizenEmergencyFirstAid(question: string): AssistantAnswer | null {
  const q = fold(question);
  const response = (summary: string, nextSteps: string[]): AssistantAnswer => ({
    summary, nextSteps, conditions: [], warnings: ['Nếu có nguy hiểm trực tiếp, ưu tiên bảo vệ an toàn và liên hệ dịch vụ khẩn cấp tại địa phương.'], citationIds: [],
  });
  if (/(?:co giat|bat tinh|kho tho|khong tho duoc)/.test(q)) return response(
    'Đây có thể là tình huống cấp cứu. Hãy gọi cấp cứu 115 hoặc đến cơ sở y tế gần nhất ngay.',
    ['Không trì hoãn để tìm hồ sơ hay quy định.', 'Nếu người bệnh co giật, tránh vật cứng xung quanh, không ghì giữ và không đặt đồ vật vào miệng.']);
  if (/(?:day dien.*(?:dut|roi)|dien giat|day dien tran)/.test(q)) return response(
    'Có nguy cơ điện giật. Không đến gần hay chạm vào dây điện hoặc nước gần dây điện.',
    ['Giữ người khác tránh xa khu vực.', 'Báo ngay đơn vị điện lực và lực lượng cứu hộ theo kênh chính thức; không tự đấu nối.']);
  if (/(?:mui gas|ro ri gas|binh gas.*(?:xi|ro))/.test(q)) return response(
    'Nghi rò rỉ gas là tình huống nguy hiểm: hãy ra khỏi khu vực ngay.',
    ['Không bật/tắt công tắc điện, dùng lửa hoặc tạo tia lửa.', 'Từ nơi an toàn, gọi lực lượng cứu hỏa 114 và đơn vị cung cấp gas.']);
  if (/(?:chay nha|chay chung cu|chay.*tang|co dam chay)/.test(q)) return response(
    'Có nguy cơ cháy: di chuyển khỏi khu vực nguy hiểm theo lối thoát an toàn và gọi 114.',
    ['Không sử dụng thang máy khi thoát khỏi đám cháy.', 'Nếu lối thoát bị khói/lửa chặn, tìm vị trí an toàn và báo vị trí cho lực lượng cứu hộ.']);
  if (/(?:cho can|meo can|dong vat.*can)/.test(q)) return response(
    'Vết động vật cắn, kể cả vết nhỏ, cần được cơ sở y tế đánh giá sớm về nguy cơ nhiễm trùng và bệnh dại.',
    ['Rửa kỹ vết thương dưới vòi nước với xà phòng nếu có thể.', 'Đến cơ sở y tế sớm để được đánh giá và tư vấn dự phòng phù hợp.']);
  if (/(?:dang bi.*(?:danh|bao hanh)|bi bao hanh|tre.*bi bao hanh|de doa.*(?:tung anh|dua tien|ep))/.test(q)) return response(
    'Ưu tiên rời khỏi nơi nguy hiểm và tìm người/cơ quan có thể bảo vệ bạn, thay vì đối đầu trực tiếp.',
    ['Liên hệ công an 113 khi có nguy hiểm tức thời; với trẻ em có thể liên hệ tổng đài bảo vệ trẻ em 111.', 'Giữ bằng chứng nếu an toàn, không chuyển tiền theo lời đe dọa.']);
  return null;
}
function hasCitizenSignal(foldedClause: string): boolean {
  return IN_SCOPE.test(foldedClause) || CITIZEN_TOPICS.test(foldedClause) || CITIZEN_EXTRA.test(foldedClause);
}

export function filterMixedQuestion(question: string): { sanitizedQuestion: string; hadFilteredPart: boolean } {
  const clauses = String(question ?? '')
    .split(/(?:[.;?!,\n]+|\s+(?:và|nhưng|tiện thể|ngoài ra|đồng thời)\s+)/i)
    .map((c) => c.trim())
    .filter(Boolean);
  if (clauses.length <= 1) {
    return { sanitizedQuestion: question, hadFilteredPart: false };
  }
  const good: string[] = [];
  let badCount = 0;
  for (const c of clauses) {
    const f = fold(c);
    const bad = PROMPT_INJECTION.test(f) || (OUT_SCOPE.test(f) && !/\b(?:quy dinh|phap luat|lua dao|an toan thuc pham|giay phep kinh doanh)\b/.test(f));
    if (bad) {
      badCount++;
    } else if (hasCitizenSignal(f)) {
      good.push(c);
    }
  }
  if (badCount > 0 && good.length > 0) {
    return { sanitizedQuestion: good.join('. '), hadFilteredPart: true };
  }
  return { sanitizedQuestion: question, hadFilteredPart: false };
}

const GENERIC_DOMAIN_ONLY = /^(?:ve\s+)?(?:quyen loi|phap luat|phap ly|thu tuc|thu tuc hanh chinh|lua dao|canh bao)[.?!\s]*$/;

const EXPLICIT_TOPIC_RE = /\b(?:khai sinh|khai tu|ket hon|ly hon|tam tru|thuong tru|cu tru|can cuoc|cccd|ho chieu|gplx|bang lai|bhyt|bao hiem y te|bhxh|bao hiem xa hoi|that nghiep|bhtn|no luong|sa thai|thai san|dat dai|so do|nha o xa hoi|lua dao|otp|app gia|vneid|cong an|vien kiem sat|toa an|mai tang|tu tuat|ly lich tu phap|sang ten xe|dang ky xe|nong do con|phat nguoi)\b/;

export function detectTopicShift(question: string, recentQuestions: string[] = []): boolean {
  if (!recentQuestions.length) return false;
  const q = fold(question);
  const newTopics = q.match(EXPLICIT_TOPIC_RE);
  if (!newTopics) return false;
  const prevJoined = fold(recentQuestions.slice(-3).join(' '));
  return !prevJoined.includes(newTopics[0]);
}

export function resolveFollowUpQuestion(question: string, recentQuestions: string[] = []): string {
  if (!recentQuestions.length) return question;
  if (detectTopicShift(question, recentQuestions)) return question;
  const q = fold(question);
  const hasExplicitTopic = EXPLICIT_TOPIC_RE.test(q);
  const isFollowUp =
    GENERIC_DOMAIN_ONLY.test(q) ||
    (!hasExplicitTopic && (FOLLOW_UP_HINT.test(q) || CONTINUE.test(q) || q.length < 70));
  if (!isFollowUp) return question;
  for (let i = recentQuestions.length - 1; i >= 0; i -= 1) {
    const prev = recentQuestions[i];
    const pf = fold(prev);
    if ((EXPLICIT_TOPIC_RE.test(pf) || hasCitizenSignal(pf)) && !FOLLOW_UP_HINT.test(pf) && !GENERIC_DOMAIN_ONLY.test(pf)) {
      return `${prev} — ${question}`.slice(0, 240);
    }
    if (EXPLICIT_TOPIC_RE.test(pf)) {
      return `${prev} — ${question}`.slice(0, 240);
    }
  }
  const latest = recentQuestions[recentQuestions.length - 1];
  return latest ? `${latest} — ${question}`.slice(0, 240) : question;
}

export function routeScope(question: string, history: string[] = []): ScopeRoute {
  const q = fold(question);
  if (HARD_REJECT_INJECTION.test(q)) return 'OUT_OF_SCOPE';
  const mixed = filterMixedQuestion(question);
  if (mixed.hadFilteredPart) return 'IN_SCOPE';
  if (PROMPT_INJECTION.test(q)) return 'OUT_OF_SCOPE';
  // Explicit unrelated requests take precedence, even after a conversation about a legal matter.
  if (OUT_SCOPE.test(q) && !/(?:quy dinh|phap luat|lua dao|an toan thuc pham|giay phep kinh doanh)/.test(q)) return 'OUT_OF_SCOPE';
  if (GENERIC_DOMAIN_ONLY.test(q) && !history.some(x => hasCitizenSignal(fold(x)) && !GENERIC_DOMAIN_ONLY.test(fold(x)))) return 'CLARIFY_SCOPE';
  if (GREETING.test(q) || DENIAL.test(q)) return 'IN_SCOPE';
  if (hasCitizenSignal(q)) return 'IN_SCOPE';
  if (history.some(x => hasCitizenSignal(fold(x))) && (CONTINUE.test(q) || FOLLOW_UP_HINT.test(q) || q.length < 90)) return 'IN_SCOPE';
  return 'CLARIFY_SCOPE'; // Ambiguous citizen query: ask, don't incorrectly reject.
}
const VAGUE_WORDS = new Set(('toi ban minh em anh chi cho xin muon can hoi giup do tu van ve cua duoc khong co gi nao the nhu la va mot cac nhung may thong tin tim hieu biet them nay do '
  + 'quyen loi phap luat quy dinh thu tuc ho so giay to che chinh sach tro huong').split(' '));
/** "Tôi muốn hỏi về quyền lợi": chưa nói việc gì thì hỏi lại, không đem một bài bất kỳ ra trả lời. */
export function isVagueQuestion(question: string): boolean {
  const words = fold(question).split(' ').filter(Boolean);
  return words.length > 0 && words.every(w => VAGUE_WORDS.has(w));
}

export function scopeReply(route: Exclude<ScopeRoute, 'IN_SCOPE'>): AssistantAnswer {
  if (route === 'OUT_OF_SCOPE') return {
    summary: 'Mình chỉ hỗ trợ các vấn đề về pháp luật, quyền lợi người dân, thủ tục hành chính và phòng tránh hoặc xử lý lừa đảo. Câu hỏi này nằm ngoài phạm vi của Trợ lý Dân Sinh.',
    conditions: [], nextSteps: [], warnings: [], citationIds: [],
  };
  return {
    summary: 'Bạn đang cần hỏi về vấn đề pháp luật, quyền lợi, thủ tục hành chính hay lừa đảo nào? Bạn nói rõ hơn một chút để mình hỗ trợ đúng việc.',
    conditions: [], nextSteps: [], warnings: [], citationIds: [],
  };
}

/** Handle reports of money disappearing after a suspected account takeover BEFORE
 * retrieval, RAG, or the scope filter. Never claim theft is verified from a notification. */
export function financialEmergencyFirstAid(question: string, priorQuestions: string[] = []): AssistantAnswer | null {
  const q = fold(question);
  const history = priorQuestions.slice(-3).map(fold);
  const context = [q, ...history].join(' ');
  const familyPretext = CALLER.test(context) && FAMILY_EMERGENCY.test(context);
  if (SENT_TO_SOMEONE.test(q) && !NOT_SENT.test(q) && (BAD_ACTOR.test(context) || familyPretext)) return {
    summary: 'Bạn cho biết đã chuyển tiền cho người có dấu hiệu lừa đảo. Hãy gọi ngân hàng ngay bây giờ, trước khi làm việc khác: báo càng sớm thì càng có cơ hội giữ lại tiền, nhưng không chắc sẽ lấy lại được.',
    warnings: [
      'Không chuyển thêm bất kỳ khoản nào, kể cả “phí lấy lại tiền”, “phí xác minh” hay “tiền bảo đảm”.',
      'Không cung cấp OTP, mật khẩu, mã PIN; không cài ứng dụng hoặc bấm liên kết họ gửi.',
    ],
    nextSteps: [
      'GỌI NGAY tổng đài chính thức của ngân hàng hoặc ví bạn đã dùng để chuyển (số in sau thẻ hoặc trong ứng dụng): báo giao dịch nghi lừa đảo, yêu cầu tra soát và đề nghị phong tỏa số tiền ở tài khoản nhận nếu còn kịp. Xin mã tiếp nhận.',
      'Giữ bằng chứng: biên lai chuyển khoản, số tài khoản nhận, số điện thoại, tin nhắn và đường liên kết. Không xóa cuộc trò chuyện.',
      'Trình báo cơ quan công an nơi gần nhất, mang theo bằng chứng và mã tiếp nhận của ngân hàng.',
      'Nếu đã đưa OTP, mật khẩu hoặc cài ứng dụng lạ, yêu cầu ngân hàng khóa tài khoản và đổi mật khẩu từ thiết bị khác.',
    ],
    conditions: ['Bạn đã gọi được ngân hàng chưa? Ngoài tiền, bạn có đưa OTP, mật khẩu hoặc cài ứng dụng nào không? (Không gửi các mã này vào đây.)'],
    citationIds: [],
  };
  if (CALLER.test(q) && FAMILY_EMERGENCY.test(q) && ASKED_TRANSFER.test(q)) return {
    summary: 'Gọi báo người thân gặp nạn rồi giục chuyển tiền là chiêu lừa đảo thường gặp. Chưa thể biết chắc cuộc gọi này là thật hay giả, nên hãy tự xác minh trước khi chuyển.',
    warnings: ['Không để họ giữ máy hoặc giục bạn chuyển ngay. Không cung cấp OTP, mật khẩu hay thông tin thẻ.'],
    nextSteps: [
      'Đừng chuyển tiền. Dừng cuộc gọi và tự gọi cho người thân bằng số bạn đã lưu.',
      'Nếu không liên lạc được, gọi nhà trường, nơi làm việc hoặc bệnh viện theo số chính thức bạn tự tra, không dùng số người gọi đưa.',
      'Nếu xác minh là giả, lưu số điện thoại, tin nhắn và số tài khoản họ đưa, rồi báo cơ quan công an.',
    ],
    conditions: ['Bạn đã liên lạc được với người thân chưa? Nếu lỡ chuyển tiền rồi, hãy nói ngay để mình hướng dẫn gọi ngân hàng.'],
    citationIds: [],
  };
  const financial = /(?:vi dien tu|ngan hang|tai khoan|chuyen khoan|giao dich|so du|mat tien|rut tien)/.test(context);
  const incident = /(?:mat trang tien|mat (?:het|sach) so tien|bay (?:het|sach) tien|tru het tien|tru sach tien|bi tru tien|tru tien|rut het tien|rut sach|mat het tien|mat sach tien|het tien trong|mat tien|bi chuyen het tien|giao dich la|giao dich khong phai|tien trong vi.*bien mat|so du.*ve 0)/.test(q);
  const locked = /(?:khong con truy cap|khong truy cap duoc|khong dang nhap duoc|khong the dang nhap|bi khoa|mat quyen truy cap)/.test(q);
  const wallet = /(?:vi dien tu|vi cua toi|vi cua minh|momo|zalopay|vnpay|shopeepay)/.test(context);
  const otpShared = history.some(x=>/(?:otp|ma xac minh|ma bao mat)/.test(x)) && history.some(x=>/(?:cung cap roi|lo cung cap|da cung cap|lo gui|da gui|doc roi)/.test(x));
  // "Bấm link lạ xong mất hết tiền" không nhắc ngân hàng hay tài khoản, nhưng nguyên nhân qua điện thoại là đủ để coi là khẩn cấp.
  const viaDevice = /(?:\blink\b|duong dan|lien ket|ma qr|ung dung|\bapp\b|\botp\b|cai dat|bi hack)/.test(context);
  if (!(financial || (incident && viaDevice)) || (!incident && !(locked && wallet))) return null;
  const service = wallet ? 'ví điện tử' : 'ngân hàng';
  return {
    summary: incident
      ? `Bạn thông báo ${service} có giao dịch trừ tiền bất thường${locked ? ' và bạn không còn truy cập được tài khoản' : ''}. Đây là tình huống cần xử lý khẩn cấp. Thông báo chưa đủ để xác nhận ai đã thực hiện giao dịch, nhưng bạn không nên chờ thêm. `
      : `Bạn đang mất quyền truy cập ${service}${otpShared ? ' sau khi đã cung cấp OTP' : ''}. Cần khóa nguy cơ truy cập trái phép ngay, kể cả khi chưa xác nhận có thất thoát tiền.`,
    warnings: [
      'Không cung cấp thêm OTP, mã PIN, mật khẩu; không nhấn liên kết khôi phục từ người lạ hay trả phí để lấy lại tiền.',
      'Chỉ sử dụng số điện thoại, website hoặc ứng dụng chính thức của đơn vị cung cấp dịch vụ.',
    ],
    nextSteps: [
      ...(viaDevice ? ['Nếu vừa bấm link lạ, quét mã QR hoặc cài ứng dụng: tắt wifi và dữ liệu di động trên điện thoại đó, rồi dùng máy khác để gọi ngân hàng.'] : []),
      `GỌI NGAY tổng đài chính thức của ${service} từ thiết bị khác nếu cần; báo tài khoản có dấu hiệu bị chiếm quyền${incident ? ', có giao dịch trừ tiền bất thường' : ''}. Yêu cầu khóa tài khoản/phiên đăng nhập và kiểm tra khả năng tạm dừng giao dịch còn xử lý.`,
      'Yêu cầu mở phiếu tra soát/khiếu nại giao dịch không được bạn chấp thuận; xin mã tiếp nhận và lưu thời điểm liên hệ.',
      'Nếu các tài khoản khác dùng chung mật khẩu, đổi mật khẩu từ thiết bị tin cậy; thông báo đơn vị dịch vụ nếu số điện thoại hoặc thiết bị xác thực đã bị thay đổi.',
      'Lưu ảnh thông báo giao dịch, thời gian, số liên hệ, tin nhắn và bằng chứng; trình báo cơ quan công an. Không xóa lịch sử liên lạc.',
    ],
    conditions: [`Bạn dùng ví/ngân hàng nào và đã liên hệ được tổng đài chính thức chưa? (Không gửi số tài khoản, mật khẩu hoặc OTP.)`],
    citationIds: [],
  };
}

/** Immediate, evidence-independent safety advice when a user reports an OTP request.
 * Uses only the user's CURRENT question and explicit recent questions. Never classifies
 * a caller as definitively fraudulent, never asks for the OTP, and never fabricates law.
 */
export function otpFirstAid(question: string, priorQuestions: string[] = []): AssistantAnswer | null {
  const q = fold(question);
  const earlier = priorQuestions.slice(-3).map(fold);
  const otp = /(?:\botp\b|ma xac minh|ma bao mat|ma dang nhap|ma xac thuc)/;
  const requested = /(?:yeu cau|doi|bao|nhan vien|nguoi la|gia danh|mao danh|cung cap|gui|doc|chia se|lay|xin)/;
  const earlierOtp = earlier.some(x => otp.test(x) && requested.test(x));
  // An account inaccessible after a suspected OTP disclosure is urgent account
  // recovery, even though this follow-up no longer contains the word "OTP".
  const bankLocked = /(?:khong the dang nhap|khong dang nhap duoc|khong vao duoc|bi khoa|mat quyen truy cap)/.test(q)
    && /(?:ngan hang|tai khoan|app bank|internet banking|mobile banking)/.test(q);
  if (bankLocked) {
    return {
      summary: earlierOtp
        ? 'Bạn không đăng nhập được vào tài khoản ngân hàng sau khi đã trao đổi về việc cung cấp OTP. Cần liên hệ ngân hàng ngay để kiểm tra và bảo vệ tài khoản; chưa thể khẳng định tài khoản đã bị chiếm đoạt.'
        : 'Bạn không đăng nhập được tài khoản ngân hàng. Cần kiểm tra với ngân hàng qua kênh chính thức; chưa thể xác định nguyên nhân chỉ từ thông tin này.',
      warnings: ['Không gửi OTP, mật khẩu, mã PIN hay thông tin thẻ cho người tự xưng hỗ trợ; không bấm đường dẫn khôi phục do người lạ gửi.',
        'Không trả phí cho người hứa mở khóa hoặc lấy lại tiền.'],
      nextSteps: [
        'Dùng số tổng đài in trên thẻ hoặc website chính thức của ngân hàng để thông báo không đăng nhập được; nếu đã lộ OTP, nói rõ việc này và yêu cầu bảo vệ tài khoản, khóa phiên đăng nhập và kiểm tra giao dịch.',
        'Nếu không thể truy cập ứng dụng chính thức, đến chi nhánh/phòng giao dịch ngân hàng để xác minh và yêu cầu hỗ trợ khôi phục truy cập.',
        'Đề nghị ngân hàng kiểm tra giao dịch, thiết bị đăng nhập và hướng dẫn đổi mật khẩu/cài lại xác thực. Không làm theo hướng dẫn của người đã xin OTP.',
        'Lưu lại thời điểm bị mất truy cập, các tin nhắn OTP và giao dịch lạ; nếu có dấu hiệu mất tiền, yêu cầu tra soát và trình báo cơ quan có thẩm quyền.',
      ],
      conditions: ['Bạn đã nói với ngân hàng qua số chính thức chưa? Có nhận thông báo giao dịch hoặc đăng nhập lạ không? (Không gửi OTP hay số tài khoản tại đây.)'],
      citationIds: [],
    };
  }
  const currentOtp = otp.test(q) && requested.test(q);
  // "lỡ đọc mã" cũng là đã lộ mã; chỉ nhận khi "lỡ" đứng ngay trước động từ, để không nhầm với "lo lắng".
  const given = /\blo (?:tay |mieng |dai )?(?:cung cap|gui|doc|chia se|nhap|dua|cho|bao)\b/.test(q)
    || /(?:\bda\b|\bvua\b|\bco\b).{0,32}(?:cung cap|gui|doc|chia se|nhap|dua|cho|bao)(?:\s+(?:ma|otp))?|(?:cung cap|gui|doc|chia se|nhap|dua|cho|bao)(?:\s+\w+){0,3}\s+roi\b/.test(q);
  const negated = /(?:chua|khong|chua tung|khong he).{0,15}(?:cung cap|gui|doc|chia se|nhap|dua|cho|bao)/.test(q);
  const affirmativeFollowUp = earlierOtp && (given || /^(?:toi|minh|em|tui) (?:lam vay roi|tro roi)$/.test(q)) && !negated;
  const detailRequest = /(?:huong dan|chi tiet|cu the|tung buoc|tiep tuc|tiep theo|lam gi|bay gio|giai thich|noi ro|xu ly|giup toi)/.test(q);
  const explicitlySharedEarlier = earlier.some(x =>
    (/(?:da|vua).{0,32}(?:cung cap|gui|doc|chia se|dua|cho|bao)/.test(x) ||
     /(?:cung cap|gui|doc|chia se|dua|cho|bao)(?:\s+\w+){0,3}\s+roi/.test(x)) &&
    !/(?:chua|khong).{0,16}(?:cung cap|gui|doc|chia se|dua|cho|bao)/.test(x));
  const detailAfterOtp = earlierOtp && detailRequest;
  if (!currentOtp && !affirmativeFollowUp && !detailAfterOtp) return null;
  const bhxh = /(?:\bbhxh\b|\bbhx\b|bao hiem xa hoi|vssid)/.test([q, ...earlier.filter(x => otp.test(x))].join(' '));
  if (affirmativeFollowUp || (currentOtp && given && !negated) || (detailAfterOtp && explicitlySharedEarlier)) {
    return {
      summary: 'Bạn cho biết đã cung cấp mã OTP. Đây là rủi ro cần xử lý ngay, kể cả khi chưa thấy giao dịch bất thường. Chỉ từ yêu cầu OTP thì chưa thể xác định người liên hệ có thực sự là nhân viên cơ quan nào.',
      warnings: ['Không gửi thêm OTP, mật khẩu, đường dẫn đăng nhập hay tiền; không làm theo hướng dẫn từ người đã yêu cầu mã.'],
      nextSteps: [
        'Liên hệ ngay đơn vị quản lý tài khoản qua ứng dụng, website hoặc tổng đài chính thức; báo đã lộ OTP để được hướng dẫn khóa phiên đăng nhập, đổi mật khẩu và bảo vệ tài khoản.',
        ...(bhxh ? ['Nếu mã liên quan VssID/BHXH, kiểm tra tài khoản trên kênh chính thức của BHXH Việt Nam và liên hệ BHXH để được hỗ trợ bảo mật.'] : []),
        'Nếu mã liên quan ngân hàng hoặc ví điện tử, gọi ngay tổng đài chính thức để kiểm tra và đề nghị ngăn chặn giao dịch đáng ngờ; theo dõi lịch sử giao dịch.',
        'Giữ lại tin nhắn, số liên hệ và thời điểm cung cấp mã; không gửi mã OTP thật vào khung chat này.',
      ].map((step, index) => detailAfterOtp ? 'B\u01b0\u1edbc ' + (index + 1) + ': ' + step : step),
      conditions: ['Mã OTP đó dùng cho VssID/BHXH, ngân hàng, ví điện tử hay dịch vụ nào? Bạn có còn đăng nhập được tài khoản không?'],
      citationIds: [],
    };
  }
  return {
    summary: 'Yêu cầu cung cấp OTP qua cuộc gọi hoặc tin nhắn là dấu hiệu rủi ro. Chưa thể xác nhận người liên hệ có đúng là nhân viên của đơn vị như họ tự giới thiệu hay không.',
    warnings: ['Không đọc, chuyển tiếp hay nhập OTP theo đường dẫn do người liên hệ cung cấp.'],
    nextSteps: [
      'Dừng trao đổi và tự liên hệ cơ quan/dịch vụ qua kênh chính thức để kiểm tra có yêu cầu xác minh nào hay không.',
      'Nếu đã lỡ cung cấp mã, hãy báo ngay để đơn vị quản lý tài khoản hỗ trợ bảo vệ và kiểm tra đăng nhập, giao dịch.',
    ],
    conditions: ['Bạn đã cung cấp mã OTP chưa? Mã được gửi từ dịch vụ nào? (Không gửi chính mã OTP.)'],
    citationIds: [],
  };
}
// GDS_FULLFIX_20261027 - Evidence gates and topic-specific, source-honest guidance.
// Public answers below are navigation/first-response guidance, NOT verified legal determinations.
export function gdsEvidenceFits(question: string, evidence: AssistantEvidence): boolean {
  const q = fold(question);
  const s = fold([evidence.title || '', evidence.summary || '', evidence.excerpt || ''].join(' '));
  // Do not attach a source merely because it shares "giấy tờ", "nghỉ", "chuyển", or "tiền".
  if (/(?:nhan lam giay|khong can ra toa|dong phi.*nhan|lam nhiem vu|phi giai ngan|chuyen khoan truoc)/.test(q) && evidence.domain !== 'SCAM') {
    return false;
  }
  const tests: Array<[RegExp, RegExp]> = [
    [/(?:mang thai|co bau|thai san|bau.*(?:ep nghi|sa thai))/, /(?:mang thai|co bau|thai san|lao dong nu|bao ve thai san)/],
    [/(?:no luong|cham luong|chua tra luong|giu luong|thanh toan luong)/, /(?:luong|tien cong|tra cong|hop dong lao dong|bo luat lao dong)/],
    [/(?:tro cap that nghiep|bao hiem that nghiep|\bbhtn\b)/, /(?:tro cap that nghiep|bao hiem that nghiep|\bbhtn\b)/],
    [/(?:chuyen (?:noi o|cho o).*(?:tro cap)|tro cap.*chuyen (?:noi o|cho o))/, /(?:tro cap|an sinh|bao hiem)/],
    [/(?:chuyen noi o|chuyen cho o|tam tru|thuong tru|dang ky cu tru|thu tuc cu tru)/, /(?:tam tru|thuong tru|cu tru|luat cu tru)/],
    [/(?:mat (?:the )?(?:bao hiem y te|bhyt)|cap lai (?:the )?(?:bao hiem y te|bhyt))/, /(?:cap lai|mat the|su dung the|thay the the)/],
    [/(?:\bbhyt\b|bao hiem y te)/, /(?:\bbhyt\b|bao hiem y te)/],
    [/(?:ban sao|trich luc).*(?:ket hon|dang ky ket hon)/, /(?:ban sao|trich luc|cap ban sao)/],
    [/(?:ly hon|cham dut hon nhan|don phuong ly hon|thuan tinh ly hon|chia tai san khi ly hon|gianh quyen nuoi con)/, /(?:ly hon)/],
    [/(?:ho chieu|passport)/, /(?:ho chieu|xuat nhap canh)/],
    [/(?:bang lai|giay phep lai xe|gplx)/, /(?:giay phep lai xe|gplx|lai xe)/],
    [/(?:dang ky xe|bien so xe)/, /(?:dang ky xe|phuong tien|bien so)/],
    [/(?:ly lich tu phap)/, /(?:ly lich tu phap)/],
    [/(?:van bang|bang tot nghiep)/, /(?:van bang|bang tot nghiep)/],
    [/(?:khai sinh|giay khai sinh|dang ky khai sinh)/, /(?:khai sinh|ho tich)/],
    [/(?:ket hon|dang ky ket hon)/, /(?:ket hon|ho tich)/],
    [/(?:can cuoc|cccd|giay to tuy than)/, /(?:can cuoc|cccd|giay to tuy than|luat can cuoc)/],
    [/(?:mai tang|khai tu|tu tuat)/, /(?:mai tang|khai tu|tu tuat)/],
    [/(?:nha o xa hoi)/, /(?:nha o xa hoi)/],
    [/(?:so do|dat dai|mua nha|mua dat|tranh chap dat|quy hoach dat)/, /(?:dat dai|quyen su dung dat|quy hoach|so do)/],
    [/(?:tuyen sinh|nhap hoc|hoc phi|lop mot|lop 1)/, /(?:giao duc|tuyen sinh|nhap hoc|hoc phi|hoc sinh)/],
    [/(?:tien coc|dat coc|nha tro|chu tro|thue tro)/, /(?:tien coc|dat coc|nha tro|thue nha|hop dong thue)/],
    [/(?:sang ten xe|xe may cu)/, /(?:sang ten|dang ky xe|xe may|phuong tien)/],
    [/(?:nong do con|vi pham giao thong|vuot den|den do|den tin hieu|phat nguoi|mu bao hiem|chay qua toc do|vuot toc do|lan duong|nguoc chieu|xu phat giao thong|phat giao thong|csgt|canh sat giao thong)/, /(?:nong do con|giao thong|duong bo|nghi dinh 168)/],
  ];
  // Specific cases take precedence over broad shared-category matching.
  for (const [asked, required] of tests) {
    if (!asked.test(q)) continue;
    if (!required.test(s)) return false;
    if (/(?:mat (?:the )?(?:bhyt|bao hiem y te)|cap lai (?:the )?(?:bhyt|bao hiem y te))/.test(q) &&
      /(?:khai sinh|tre em duoi 6 tuoi)/.test(s) && !/(?:cap lai|mat the)/.test(s)) return false;
    if (/(?:ban sao|trich luc).*(?:ket hon)/.test(q) && !/(?:ban sao|trich luc)/.test(s)) return false;
    if (/(?:mang thai|co bau).*?(?:ep nghi|sa thai|nghi viec)/.test(q) && /(?:that nghiep|\bbhtn\b)/.test(s) &&
      !/(?:mang thai|thai san|lao dong nu)/.test(s)) return false;
    return true;
  }
  return hasCoreKeywordOverlap(q, s);
}

function vnTodayIso(): string {
  return new Date(Date.now() + 7 * 3600 * 1000).toISOString().slice(0, 10);
}

export function gdsTrustRejectionReason(evidence: AssistantEvidence): string | null {
  if (evidence.editorialStatus !== 'published') return 'not_published';
  if (evidence.sourceStatus !== 'accepted') return 'source_not_accepted';
  if (typeof evidence.excerpt !== 'string' || evidence.excerpt.trim().length < 20) return 'excerpt_too_short';
  const today = vnTodayIso();
  if (evidence.sourceValidUntil && /^\d{4}-\d{2}-\d{2}$/.test(evidence.sourceValidUntil) && evidence.sourceValidUntil <= today) {
    return 'source_verification_expired';
  }
  // Phân biệt điều kiện hiệu lực theo loại tài liệu: không tự gán ngày hiệu lực giả.
  // SQL publicVisibility() đã bắt buộc effective_from IS NOT NULL đối với dữ liệu thật;
  // ở bước kiểm tra hậu kỳ này chỉ chặn khi có ngày hiệu lực rõ ràng bị chưa tới/hết hạn.
  if (evidence.domain === 'LEGAL' || evidence.domain === 'ADMIN') {
    if (evidence.effectiveFrom && /^\d{4}-\d{2}-\d{2}$/.test(evidence.effectiveFrom) && evidence.effectiveFrom > today) return 'not_yet_effective';
    if (evidence.effectiveTo && /^\d{4}-\d{2}-\d{2}$/.test(evidence.effectiveTo) && evidence.effectiveTo <= today) return 'expired';
  } else if (evidence.domain === 'SCAM') {
    if (evidence.effectiveTo && /^\d{4}-\d{2}-\d{2}$/.test(evidence.effectiveTo) && evidence.effectiveTo <= today) return 'expired';
  }
  return null;
}

export function gdsTrustedEvidence(evidence: AssistantEvidence): boolean {
  return gdsTrustRejectionReason(evidence) === null;
}

/**
 * Lừa cài ứng dụng giả (VNeID giả, "cập nhật định danh", link lạ). Trả lời ngay, không cần tìm tài liệu hay gọi AI:
 * đây là hướng dẫn tự bảo vệ phổ quát, không khẳng định quy định pháp luật nào.
 */
export function fakeAppScamGuidance(question: string): AssistantAnswer | null {
  const q = fold(question);
  const appTopic = /(?:vneid|dinh danh|ung dung|\bapp\b|phan mem|duong link|\blink\b|duong dan|cai dat)/.test(q);
  const scamSignal = /(?:\bgia\b|gia mao|gia danh|nguoi la|so la|tu xung|goi dien|co nguoi goi|ho goi|goi bao|nhan tin|bao cai|bat cai|yeu cau cai|huong dan cai|gui link|gui duong link|lua dao|nghi lua)/.test(q);
  if (!appTopic || !scamSignal) return null;
  return {
    summary: 'Đây là dấu hiệu lừa đảo thường gặp: kẻ gian xưng là công an hoặc cán bộ, gọi điện hay nhắn tin bảo cài ứng dụng hoặc bấm đường link để "cập nhật định danh", rồi chiếm quyền điều khiển điện thoại và rút tiền trong tài khoản. Bạn đừng cài ứng dụng hay bấm link theo hướng dẫn của người lạ.',
    nextSteps: [
      'Ngừng cuộc gọi. Không cài ứng dụng, không bấm đường link, không cấp quyền trợ năng hay điều khiển điện thoại, không đọc mã OTP hoặc mật khẩu.',
      'Chỉ tải VNeID từ App Store hoặc Google Play. Muốn làm thủ tục định danh thì tự đến công an xã/phường nơi cư trú, hoặc gọi số điện thoại công khai của đơn vị đó để hỏi lại.',
      'Nếu đã lỡ cài hoặc bấm link: tắt wifi và dữ liệu di động, gỡ ứng dụng lạ, gọi ngay tổng đài chính thức của ngân hàng để khóa tài khoản, rồi đổi mật khẩu bằng một thiết bị khác.',
      'Lưu lại số điện thoại, tin nhắn, đường link và trình báo cơ quan công an gần nhất.',
    ],
    conditions: ['Bạn đã cài ứng dụng hoặc bấm vào đường link đó chưa? (Không gửi mã OTP hay mật khẩu vào đây.)'],
    warnings: ['Hãy coi mọi yêu cầu cài ứng dụng qua đường link trong tin nhắn hoặc cuộc gọi là dấu hiệu lừa đảo, kể cả khi người gọi xưng là công an.'],
    citationIds: [],
  };
}

/**
 * Người gọi/nhắn tin tự xưng công an, viện kiểm sát, tòa án rồi đòi tiền hoặc dọa bắt. Trả lời ngay, không gọi AI,
 * để người dân vẫn có hướng dẫn khi dịch vụ AI không phản hồi. Người đã chuyển tiền do financialEmergencyFirstAid xử lý.
 */
export function policeImpersonationGuidance(question: string): AssistantAnswer | null {
  const q = fold(question);
  const police = '(?:cong an|canh sat|vien kiem sat|toa an|can bo dieu tra|dieu tra vien)';
  const posing = new RegExp(`\\b(?:tu xung|xung|gia danh|mao danh|gia lam|gia)\\s+(?:la\\s+)?(?:(?:can bo|nhan vien)\\s+)?${police}`
    + `|${police}(?:\\s+\\w+){0,3}?\\s+(?:goi|nhan tin)\\b|(?:co nguoi|nguoi la|so la)\\s+(?:goi|nhan tin)\\b.*${police}`);
  const pressure = /(?:chuyen tien|chuyen khoan|nop tien|dong tien|dieu tra|xac minh|rua tien|vu an|lenh bat|bi bat|bat giam|khoi to|tai khoan|\botp\b)/;
  // Câu hỏi tìm hiểu thủ đoạn thì để trợ lý trả lời theo tài liệu, không coi là đang bị gọi.
  const learning = /^(?:canh bao|thu doan|dau hieu|cach (?:nhan biet|phong tranh)|lam sao (?:de )?(?:nhan biet|phong tranh)|tim hieu)/;
  if (learning.test(q) || !posing.test(q) || !pressure.test(q)) return null;
  return {
    summary: 'Đây là dấu hiệu lừa đảo giả danh cơ quan chức năng. Công an, viện kiểm sát, tòa án không yêu cầu chuyển tiền hay cung cấp mã OTP qua điện thoại, tin nhắn để "điều tra" hoặc "xác minh". Bạn đừng chuyển tiền.',
    nextSteps: [
      'Cúp máy, ngừng nhắn tin. Không chuyển tiền, không đọc mã OTP, mật khẩu hay số thẻ, không cài ứng dụng họ gửi.',
      'Nói ngay với người thân, kể cả khi họ dặn phải giữ bí mật.',
      'Muốn kiểm tra thì tự đến công an xã/phường nơi cư trú, không gọi lại số do họ đưa.',
      'Lưu số điện thoại, tin nhắn, số tài khoản họ đưa và trình báo công an.',
    ],
    conditions: ['Bạn đã chuyển tiền hoặc đưa mã OTP, mật khẩu cho họ chưa? Nếu rồi, hãy nói ngay. (Không gửi các mã này vào đây.)'],
    warnings: ['Lời đe dọa bắt giữ, khởi tố để ép chuyển tiền ngay là thủ đoạn gây hoảng sợ; hãy bình tĩnh và xác minh trực tiếp.'],
    citationIds: [],
  };
}

export function gdsSafeGuidance(question: string): AssistantAnswer | null {
  const q = fold(question);
  const answer = (summary: string, nextSteps: string[], conditions: string[] = []): AssistantAnswer => ({
    summary, nextSteps, conditions,
    warnings: ['Đây là hướng dẫn chung, chưa dựa trên văn bản đã kiểm duyệt trong kho. Điều kiện, giấy tờ, mức phí và thời hạn chính xác cần hỏi lại cơ quan tiếp nhận hồ sơ.'],
    citationIds: [],
  });
  const fakeApp = fakeAppScamGuidance(question);
  if (fakeApp) return fakeApp;
  if (/(?:nong do con|vi pham giao thong|vuot den|den do|den tin hieu|phat nguoi|mu bao hiem|chay qua toc do|vuot toc do|lan duong|nguoc chieu|xu phat giao thong|phat giao thong|csgt|canh sat giao thong)/.test(q)) return { ...answer(
    'Mức phạt phụ thuộc loại phương tiện (xe máy, ô tô...) và hành vi cụ thể, theo nghị định xử phạt vi phạm giao thông đường bộ đang có hiệu lực. Kho dữ liệu hiện chưa có văn bản đã kiểm duyệt về xử phạt giao thông, nên mình chưa nêu con số để tránh sai.',
    ['Tra nghị định xử phạt vi phạm hành chính về giao thông đường bộ đang có hiệu lực trên Cổng thông tin điện tử Chính phủ hoặc Cơ sở dữ liệu quốc gia về văn bản pháp luật.',
      'Nếu đã bị lập biên bản, xem hành vi, điều khoản và mức phạt ghi trong biên bản hoặc quyết định xử phạt.',
      'Chỉ tra cứu và nộp phạt qua kênh chính thức như Cổng Dịch vụ công Quốc gia hoặc trực tiếp tại cơ quan xử phạt.'],
    ['Bạn đi xe máy hay ô tô?']),
    warnings: ['Cảnh giác tin nhắn hoặc cuộc gọi báo "phạt nguội" kèm đường link hay số tài khoản để nộp tiền: đây là thủ đoạn lừa đảo phổ biến.'] };
  if (/(?:mang thai|co bau|thai san)/.test(q) && /(?:ep nghi|ap luc.*nghi|buoc nghi|sa thai|cho thoi viec|nghi viec)/.test(q)) return answer(
    'Bạn đang hỏi về việc bị gây áp lực chấm dứt việc làm trong thời gian mang thai. Đây là vấn đề quyền lợi lao động, không phải mặc nhiên là thủ tục hưởng trợ cấp thất nghiệp.',
    ['Giữ hợp đồng lao động, tin nhắn, thư điện tử và các thông báo từ công ty.', 'Không vội ký giấy xin nghỉ hoặc thỏa thuận nếu bạn chưa rõ hậu quả.', 'Đề nghị công ty giải thích yêu cầu bằng văn bản; có thể hỏi tổ chức đại diện người lao động hoặc cơ quan lao động có thẩm quyền.'],
    ['Công ty đã yêu cầu bạn ký văn bản nào chưa?', 'Bạn làm theo loại hợp đồng nào?']);
  if (/tro cap/.test(q) && /(?:chuyen noi o|chuyen cho o|chuyen dia chi)/.test(q)) return answer(
    'Việc chuyển nơi ở có thể ảnh hưởng khác nhau tùy loại trợ cấp. Chưa thể kết luận bạn có phải làm lại hồ sơ khi chưa biết chế độ cụ thể.',
    ['Xác định tên chế độ trợ cấp đang hưởng và cơ quan chi trả.', 'Liên hệ cơ quan quản lý chế độ để hỏi về thay đổi nơi cư trú hoặc chuyển nơi nhận trợ cấp.', 'Kiểm tra hướng dẫn chính thức trước khi nộp lại hồ sơ.'],
    ['Bạn đang hưởng trợ cấp nào?', 'Bạn chuyển đến tỉnh/thành nào?']);
  if (/(?:no luong|cham luong|chua tra luong|khong tra luong|giu luong)/.test(q)) return answer(
    'Bạn có thể yêu cầu công ty làm rõ các khoản lương chưa thanh toán. Mình chưa có văn bản đã kiểm chứng để xác định cụ thể thời hạn hoặc chế tài trong trường hợp của bạn.',
    ['Tập hợp hợp đồng, bảng chấm công, phiếu lương, sao kê và tin nhắn liên quan.', 'Gửi yêu cầu thanh toán bằng văn bản và lưu bằng chứng đã gửi.', 'Nếu không được giải quyết, hỏi tổ chức đại diện người lao động hoặc cơ quan có thẩm quyền về con đường giải quyết tranh chấp.'],
    ['Bạn có hợp đồng và bằng chứng về tiền lương không?']);
  if (/(?:chuyen cho o|chuyen noi o|dang ky cu tru|tam tru|thuong tru|thu tuc cu tru)/.test(q)) return answer(
    'Khi chuyển chỗ ở, bạn cần xác định mình thuộc trường hợp đăng ký tạm trú, thường trú hoặc cập nhật thông tin cư trú. Không thể tự kết luận phải đăng ký trước khi đến hoặc liệt kê giấy tờ khi chưa kiểm chứng.',
    ['Cho biết nơi chuyển đến và dự kiến ở tạm thời hay lâu dài.', 'Tra cứu thủ tục tương ứng tại Cổng Dịch vụ công hoặc cơ quan đăng ký cư trú có thẩm quyền.', 'Kiểm tra thành phần hồ sơ, cách nộp và thời hạn trên trang chính thức trước khi thực hiện.'],
    ['Bạn chuyển đến địa phương nào?', 'Bạn dự kiến ở tạm thời hay lâu dài?']);
  if (/(?:mat (?:the )?(?:bhyt|bao hiem y te)|cap lai (?:the )?(?:bhyt|bao hiem y te))/.test(q)) return answer(
    'Trường hợp mất thẻ BHYT cần kiểm tra thông tin tham gia bảo hiểm và phương thức sử dụng hoặc cấp lại thẻ hiện hành; không dùng thủ tục cấp thẻ cho trẻ mới sinh để thay thế.',
    ['Kiểm tra thông tin BHYT trên kênh chính thức của cơ quan BHXH.', 'Liên hệ cơ quan BHXH hoặc cơ sở khám chữa bệnh để hỏi cách xác minh quyền lợi khi chưa có thẻ.'],
    ['Bạn cần khám ngay hay muốn xin cấp lại thẻ?']);
  if (/(?:dang ky khai sinh|khai sinh cho con|sai ngay sinh.*khai sinh)/.test(q)) return answer(
    'Bạn đang hỏi thủ tục hộ tịch liên quan đến khai sinh. Thành phần hồ sơ và thủ tục đăng ký mới hay cải chính có thể khác nhau.',
    ['Xác định là đăng ký khai sinh lần đầu hay sửa thông tin đã ghi.', 'Tra cứu thủ tục hộ tịch tại cổng dịch vụ công hoặc liên hệ cơ quan hộ tịch có thẩm quyền.'],
    ['Bạn muốn đăng ký mới hay sửa giấy khai sinh?']);
  if (/(?:ban sao|trich luc)/.test(q) && /(?:ket hon|dang ky ket hon)/.test(q)) return answer(
    'Xin bản sao hoặc trích lục đăng ký kết hôn khác với đăng ký kết hôn lần đầu. Mình chưa có nguồn được duyệt để xác nhận hồ sơ cụ thể.',
    ['Tra cứu thủ tục cấp bản sao/trích lục hộ tịch tại cơ quan có thẩm quyền.', 'Chuẩn bị thông tin về việc đã đăng ký kết hôn để hỏi nơi lưu trữ hồ sơ.']);
  const isUnilateralDivorce = /(?:don phuong ly hon|ly hon don phuong)/.test(q) ||
    (/(?:ly hon)/.test(q) && /(?:chong|vo|ben kia|mot ben|nguoi kia).{0,20}(?:khong dong y|khong chiu|tu choi|khong thuan|bo di|mat tich)/.test(q));
  const isMutualDivorce = /(?:thuan tinh ly hon|ly hon thuan tinh)/.test(q) ||
    (/(?:ly hon)/.test(q) && /(?:cung dong y|hai vo chong.*dong y|ca hai.*dong y|hai ben.*dong y|dong thuan)/.test(q));
  const asksDivorceDuration = /(?:ly hon)/.test(q) && /(?:bao lau|mat bao|thoi han|may thang|may ngay|khi nao xong)/.test(q);
  const lostMarriageCert = /(?:ly hon)/.test(q) && /(?:mat|thieu|khong con|khong co|that lac).{0,25}(?:giay|dang ky|chung nhan).{0,15}ket hon/.test(q);
  const asksChildCustody = /(?:ly hon)/.test(q) && /(?:nuoi con|quyen nuoi con|gianh con|cap duong)/.test(q);

  if (lostMarriageCert) return answer(
    'Khi làm thủ tục ly hôn nhưng bị mất bản chính Giấy chứng nhận kết hôn, bạn không thể tự bỏ qua giấy tờ này mà cần xin cấp bản sao trích lục kết hôn trước hoặc kèm theo hồ sơ nộp Tòa án. Kho dữ liệu hiện chưa có bài hướng dẫn đã kiểm duyệt chi tiết cho thủ tục này.',
    [
      'Liên hệ cơ quan hộ tịch / UBND cấp xã nơi đã đăng ký kết hôn trước đây (hoặc tra cứu trên Cổng Dịch vụ công Quốc gia) để xin cấp bản sao trích lục đăng ký kết hôn.',
      'Chuẩn bị đơn ly hôn (thuận tình hoặc đơn phương tùy sự đồng thuận của hai bên), giấy tờ tùy thân, giấy khai sinh con chung và tài liệu tài sản chung (nếu có).',
      'Nộp hồ sơ kèm bản sao trích lục kết hôn tại Tòa án nhân dân có thẩm quyền.',
    ],
    ['Hai vợ chồng có cùng đồng ý ly hôn hay một bên yêu cầu đơn phương?']);

  if (isUnilateralDivorce) return answer(
    (asksDivorceDuration
      ? 'Thời hạn giải quyết ly hôn đơn phương phụ thuộc vào tính chất, mức độ phức tạp của từng vụ án và trình tự tố tụng; kho dữ liệu hiện chưa có bài hướng dẫn đã kiểm duyệt nên không tự khẳng định số ngày hoặc số tháng cụ thể. '
      : '') +
    'Ly hôn đơn phương là trường hợp một bên vợ hoặc chồng yêu cầu Tòa án giải quyết ly hôn khi không có sự đồng thuận của bên còn lại. Thẩm quyền giải quyết sơ thẩm thông thường thuộc Tòa án nhân dân có thẩm quyền (khu vực/cấp có thẩm quyền).',
    [
      'Chuẩn bị đơn khởi kiện ly hôn và giấy tờ liên quan (giấy chứng nhận kết hôn, giấy tờ tùy thân, giấy khai sinh của con nếu có, tài liệu về tài sản chung nếu yêu cầu Tòa án giải quyết).',
      'Nộp đơn tại Tòa án nhân dân có thẩm quyền (thông thường nơi bị đơn cư trú hoặc làm việc).',
      'Theo dõi thông báo xem xét đơn, thực hiện nghĩa vụ tạm ứng án phí và tham gia thủ tục tố tụng theo giấy triệu tập.',
    ],
    ['Có tranh chấp về quyền nuôi con, cấp dưỡng, tài sản chung hoặc yếu tố nước ngoài hay không?']);

  if (isMutualDivorce) return answer(
    'Thuận tình ly hôn là khi cả hai vợ chồng cùng tự nguyện yêu cầu Tòa án công nhận việc ly hôn và đã thỏa thuận được về con chung, tài sản chung. Hai bên cùng nộp đơn tại Tòa án nhân dân có thẩm quyền. Kho dữ liệu chưa có bài hướng dẫn đã kiểm duyệt cho thủ tục này, nên dưới đây chỉ là các bước chung.',
    [
      'Hỏi Tòa án nhân dân nơi một trong hai bên cư trú hoặc làm việc về mẫu đơn và danh sách giấy tờ đang áp dụng.',
      'Chuẩn bị đơn có chữ ký của cả hai vợ chồng cùng các giấy tờ Tòa án yêu cầu; thường có giấy chứng nhận kết hôn, giấy tờ tùy thân, giấy khai sinh của con chung và bản thỏa thuận về con, tài sản (nếu có).',
      'Nộp đơn, nộp tạm ứng án phí theo thông báo của Tòa án, rồi đến Tòa án theo giấy triệu tập.',
    ]);

  if (asksChildCustody) return answer(
    'Bạn đang hỏi kết hợp về ly hôn và giành quyền nuôi con. Ngoài yêu cầu chấm dứt quan hệ hôn nhân, Tòa án sẽ xem xét quyền lợi mọi mặt của con; kho dữ liệu hiện chưa có bài hướng dẫn đã kiểm duyệt chi tiết nên chưa thể khẳng định điều kiện hoặc giấy tờ cụ thể.',
    [
      'Xác định trường hợp là thuận tình (hai bên tự thỏa thuận người trực tiếp nuôi con và cấp dưỡng) hay ly hôn đơn phương (yêu cầu Tòa án giải quyết tranh chấp nuôi con).',
      'Chuẩn bị đơn ly hôn, giấy chứng nhận kết hôn, giấy tờ tùy thân, giấy khai sinh của con và các tài liệu thể hiện điều kiện chăm sóc, nuôi dưỡng con (thu nhập, chỗ ở, thời gian chăm sóc...).',
      'Liên hệ Tòa án nhân dân có thẩm quyền hoặc tra cứu trên Cổng Dịch vụ công Quốc gia để đối chiếu hồ sơ và án phí hiện hành.',
    ],
    ['Hai vợ chồng có tự thỏa thuận được về việc nuôi con hay đang có tranh chấp?']);

  if (/(?:nhan lam giay|khong can ra toa|dong phi.*nhan|lam nhiem vu|phi giai ngan|chuyen khoan truoc)/.test(q)) return answer(
    'Cảnh báo nguy cơ lừa đảo hoặc làm giả giấy tờ: không có dịch vụ hợp pháp nào nhận làm giấy ly hôn/giấy tờ hộ tịch "không cần ra tòa", hoặc yêu cầu đóng phí/chuyển khoản trước để nhận trợ cấp hay giải ngân.',
    [
      'Tuyệt đối không chuyển khoản trước, không đóng phí nhận tiền và không gửi ảnh CCCD/VNeID hoặc mã OTP cho người lạ.',
      'Mọi thủ tục ly hôn, trợ cấp xã hội hoặc bảo hiểm đều phải thực hiện trực tiếp tại cơ quan nhà nước có thẩm quyền hoặc qua Cổng Dịch vụ công Quốc gia.',
      'Lưu lại tin nhắn, số điện thoại, tài khoản ngân hàng của đối tượng và trình báo cơ quan Công an nếu phát hiện dấu hiệu chiếm đoạt tài sản.',
    ]);
  if (/(?:ly hon|cham dut hon nhan)/.test(q)) return answer(
    (asksDivorceDuration
      ? 'Thời hạn giải quyết ly hôn phụ thuộc vào hình thức thuận tình hay đơn phương và mức độ phức tạp của vụ việc; kho dữ liệu hiện chưa có bài hướng dẫn đã kiểm duyệt nên không tự khẳng định thời hạn cụ thể. '
      : '') +
    'Thủ tục ly hôn gồm hai hình thức chính là thuận tình ly hôn (hai bên tự nguyện và đã thỏa thuận về con chung, tài sản) và ly hôn đơn phương (một bên yêu cầu Tòa án giải quyết khi không đạt được sự đồng thuận).',
    [
      'Xác định trường hợp là thuận tình ly hôn hay ly hôn đơn phương vì trình tự tố tụng khác nhau.',
      'Tra cứu thủ tục giải quyết việc dân sự/ly hôn trên Cổng Dịch vụ công Quốc gia hoặc liên hệ Tòa án nhân dân có thẩm quyền nơi cư trú để kiểm tra hồ sơ và án phí hiện hành.',
      'Chuẩn bị thông tin đăng ký kết hôn, giấy tờ tùy thân, giấy khai sinh con chung và tài liệu tài sản chung (nếu có) để đối chiếu yêu cầu thực tế.',
    ],
    ['Bạn muốn hỏi về thuận tình ly hôn hay ly hôn đơn phương?']);
  if (/(?:mat (?:can cuoc|cccd)|lam lai (?:can cuoc|cccd)|cap lai (?:can cuoc|cccd))/.test(q)) return answer(
    'Bạn cần kiểm tra thủ tục cấp lại thẻ căn cước theo hướng dẫn hiện hành. Khi có việc gấp, hãy hỏi cơ quan tiếp nhận về cách xác minh danh tính trong thời gian chờ xử lý.',
    ['Kiểm tra thông tin trong ứng dụng định danh hợp lệ nếu bạn đang sử dụng.', 'Liên hệ cơ quan giải quyết thủ tục căn cước qua kênh chính thức; không đưa số căn cước thật vào khung chat.'],
    ['Bạn ở tỉnh/thành nào?']);
  if (/(?:that nghiep|\bbhtn\b|tro cap that nghiep)/.test(q)) return answer(
    'Điều kiện hưởng trợ cấp thất nghiệp phụ thuộc hồ sơ và quá trình tham gia bảo hiểm; chưa thể kết luận bạn đủ điều kiện nếu thiếu căn cứ.',
    ['Chuẩn bị thông tin thời gian tham gia bảo hiểm thất nghiệp và thời điểm nghỉ việc.', 'Tra cứu thủ tục trên cổng dịch vụ công hoặc hỏi đơn vị tiếp nhận hồ sơ có thẩm quyền.', 'Đối chiếu các điều kiện và thời hạn theo nguồn đang có hiệu lực.'],
    ['Bạn nghỉ việc từ khi nào?', 'Bạn đã tham gia bảo hiểm thất nghiệp trong bao lâu?']);
  if (/(?:ho ngheo|can ngheo|nguoi cao tuoi|nguoi khuyet tat|gia dinh.*kho khan|ho tro mai tang|ho tro thien tai)/.test(q)) return answer(
    'Đây là yêu cầu hỗ trợ an sinh xã hội. Đối tượng, điều kiện và nơi tiếp nhận phụ thuộc từng chương trình và địa phương.',
    ['Cho biết loại hỗ trợ bạn cần và nơi cư trú.', 'Hỏi bộ phận tiếp nhận chính sách an sinh xã hội tại chính quyền địa phương hoặc cổng dịch vụ công.', 'Chỉ tin mức hỗ trợ sau khi đối chiếu quy định chính thức.'],
    ['Bạn cần hỗ trợ cho đối tượng nào?', 'Bạn đang ở địa phương nào?']);
  if (/(?:hoc phi|nhap hoc|lop mot|lop 1|tuyen sinh|hoc sinh.*kho khan)/.test(q)) return answer(
    'Thủ tục nhập học hoặc chính sách hỗ trợ học sinh phụ thuộc cấp học và địa phương; cần kiểm tra kế hoạch và thông báo chính thức.',
    ['Tra cứu thông báo của cơ quan quản lý giáo dục và nhà trường.', 'Liên hệ nhà trường hoặc đơn vị tiếp nhận để xác nhận hồ sơ và chính sách áp dụng.'],
    ['Bạn hỏi cấp học nào và ở tỉnh/thành nào?']);
  if (/(?:phan anh|khieu nai|khieu kien|to cao|ho so.*qua han|ho so.*tra lai)/.test(q)) return answer(
    'Bạn có thể ghi nhận sự việc và đề nghị đơn vị có thẩm quyền phản hồi bằng văn bản. Mình chưa đủ dữ liệu để xác định cơ quan hoặc thời hạn pháp lý cụ thể.',
    ['Ghi rõ sự việc, địa điểm, thời gian và mã hồ sơ nếu có; tránh gửi thông tin cá nhân nhạy cảm lên kênh công khai.', 'Giữ bản sao tài liệu, chứng cứ và phản hồi đã nhận.', 'Tra cứu kênh tiếp nhận phản ánh/khiếu nại chính thức của cơ quan liên quan.'],
    ['Việc xảy ra ở đâu?', 'Bạn đã nhận phản hồi hoặc văn bản nào chưa?']);
  if (/(?:dat dai|so do|quy hoach|mua nha|tranh chap dat|thue tro|tien coc|chu tro|nha o xa hoi)/.test(q)) return answer(
    'Đây là vấn đề về nhà ở, đất đai hoặc hợp đồng dân sự. Cần làm rõ tình trạng giấy tờ và thỏa thuận trước khi đưa ra kết luận.',
    ['Lưu hợp đồng, giấy tờ hiện có và bằng chứng trao đổi giữa các bên.', 'Tra cứu thông tin tại cơ quan quản lý đất đai hoặc nhà ở có thẩm quyền; nếu tranh chấp, hỏi kênh hòa giải hoặc giải quyết phù hợp.'],
    ['Sự việc xảy ra ở tỉnh/thành nào?']);
  if (/(?:tien dien|tien nuoc|mat dien|mat nuoc|rac thai|dot rac|tieng on|o nhiem|ngap nuoc|cong thoat nuoc|via he|hang xom|mat trat tu|gay on|gay roi)/.test(q)) return answer(
    'Bạn có thể phản ánh sự cố hoặc dịch vụ dân sinh qua đơn vị cung cấp dịch vụ hoặc cơ quan địa phương có thẩm quyền.',
    ['Ghi lại vị trí, thời điểm và ảnh hiện trường nếu an toàn.', 'Liên hệ đơn vị điện, nước, môi trường hoặc kênh phản ánh chính thức tại địa phương.', 'Giữ mã tiếp nhận để theo dõi kết quả.'],
    ['Sự việc xảy ra ở địa phương nào?']);
  return null;
}

/** Bỏ riêng ý giải thích, điều kiện, ví dụ có con số mà tài liệu không ghi, thay vì loại cả câu trả lời. */
export function pruneUnsupportedNumbers(question: string, answer: AssistantAnswer, evidence: AssistantEvidence[]): AssistantAnswer {
  const source = [question, ...evidence.map(x => [x.title, x.summary, x.excerpt].join(' '))].join(' ');
  const supported = (line: string) => {
    const plain = line.replace(/\[S\d+(?:\s*,\s*S\d+)*\]/g, '').replace(/^\s*(?:\(\d{1,2}\)|\d{1,2}[.)])\s+/, '');
    return (plain.match(/\b\d{1,4}(?:[.,]\d{1,3})*\b/g) || []).every(n => new RegExp('(^|[^0-9])' + n.replace(/[.]/g, '\\.') + '(?![0-9])').test(source));
  };
  const out = { ...answer };
  if (out.explanation) out.explanation = out.explanation.filter(supported);
  if (out.eligibility) out.eligibility = out.eligibility.filter(supported);
  if (out.example && !supported(out.example)) delete out.example;
  return out;
}

// Conservative check for numbers in model-generated statutory detail.
// Not a full entailment check: a number present in a source can still be used incorrectly.
export function gdsUnsupportedClaim(question: string, answer: AssistantAnswer, evidence: AssistantEvidence[]): boolean {
  const q = fold(question);
  if (!/(?:luat|thu tuc|dieu kien|ho so|le phi|thoi han|bao hiem|tro cap|quyen loi|luong|cu tru|dang ky)/.test(q)) return false;
  const text = [answer.summary, ...answer.conditions, ...answer.nextSteps, ...answer.warnings, ...(answer.documents || [])].join(' ');
  const source = evidence.map(x => [x.title, x.summary, x.excerpt].join(' ')).join(' ');
  const nums = text.match(/\b\d{1,4}(?:[.,]\d{1,3})?\b/g) || [];
  return nums.some(n => !new RegExp('(^|[^0-9])' + n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![0-9])').test(source));
}

