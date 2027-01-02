// Rule-based lexical retrieval for the small, reviewed Góc Dân Sinh MVP.
// This is NOT semantic embedding search, an AI assessment, or legal advice.
export type DomainCode = 'LEGAL' | 'ADMIN' | 'SCAM';
export type Intent = 'SAFETY' | 'BENEFIT' | 'PROCEDURE' | 'GENERAL';
export type SearchParams = { question: string; domain: DomainCode | 'ALL'; limit: number };
export type SearchRow = {
  itemId: number; versionId: number; businessCode: string; domain: DomainCode;
  category: string | null; title: string; summary: string; sample: string;
  editorialStatus: string; effectiveFrom: string | null; effectiveTo: string | null;
  publishedAt: string | null;
  reviewTrack?: string | null; approvedByEmail?: string | null;
};
export type SearchLink = {
  fromId: number; toId: number; fromCode: string; toCode: string;
  relationType: string; note: string;
};

const STOP = new Set('toi ban cua la va co khong duoc cho voi mot nhung thi the nao hay gi ve de khi o tai nay kia nguoi muon vua dau cac da minh bi den tu tren trong duoi theo tim hieu chu xin hoi thong tin nen giup toi hoi dap van de'.split(' '));

// Tài khoản nạp sẵn (seed-...@gocdansinh.local) duyệt = chưa có người thật đối chiếu.
// Chỉ trả cờ đúng/sai ra ngoài, không trả email người duyệt qua API công khai.
export function isSeedApprover(email: unknown): boolean {
  return typeof email === 'string' && /^seed-.*@gocdansinh\.local$/i.test(email.trim());
}

export function reviewMeta(row: { reviewTrack?: string | null; approvedByEmail?: string | null }) {
  return { reviewTrack: row.reviewTrack ?? null, seedApproved: isSeedApprover(row.approvedByEmail) };
}

/** Tài liệu nạp tự động ghi mã nội bộ (10 ký tự hex) vào chỗ "Mã/Số hiệu". Không đưa mã đó cho người dân hay AI. */
export function stripInternalCode(text: unknown): string {
  return String(text ?? '').replace(/\(Mã\/Số hiệu: [0-9A-F]{10}(?:, )?/g, '(').replace(/ ?\(\)/g, '');
}

export function fold(value: unknown): string {
  return String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D')
    .toLowerCase().replace(/[^a-z0-9]+/g, ' ').replace(/\s+/g, ' ').trim();
}

export const NORMALIZER_DICT: Record<string, string> = {
  bhxh: 'bảo hiểm xã hội', bhyt: 'bảo hiểm y tế', bhtn: 'bảo hiểm thất nghiệp',
  cccd: 'căn cước công dân', cmnd: 'chứng minh nhân dân', ubnd: 'ủy ban nhân dân',
  hdld: 'hợp đồng lao động', tthc: 'thủ tục hành chính', dvc: 'dịch vụ công',
  dvcqg: 'dịch vụ công quốc gia', gcn: 'giấy chứng nhận', qsdd: 'quyền sử dụng đất',
  sdd: 'sổ đỏ', tncn: 'thu nhập cá nhân', mst: 'mã số thuế', stk: 'số tài khoản',
  ck: 'chuyển khoản', gplx: 'giấy phép lái xe', gpxd: 'giấy phép xây dựng',
  dkkd: 'đăng ký kinh doanh', ldtbxh: 'lao động thương binh và xã hội', csgt: 'cảnh sát giao thông',
  vks: 'viện kiểm sát', ca: 'công an', tp: 'thành phố', tphcm: 'thành phố hồ chí minh',
  hcm: 'hồ chí minh', hn: 'hà nội', vn: 'việt nam', qh: 'quốc hội', cp: 'chính phủ',
  btp: 'bộ tư pháp', byt: 'bộ y tế', btc: 'bộ tài chính', bca: 'bộ công an',
  bgd: 'bộ giáo dục', nhnn: 'ngân hàng nhà nước', dvvl: 'dịch vụ việc làm',
  csyt: 'cơ sở y tế', kcb: 'khám chữa bệnh', nld: 'người lao động',
  nsdld: 'người sử dụng lao động', asxh: 'an sinh xã hội', btxh: 'bảo trợ xã hội',
  hktt: 'hộ khẩu thường trú', kt3: 'tạm trú', dtdd: 'điện thoại di động',
  sdt: 'số điện thoại', mxh: 'mạng xã hội', ttdt: 'thông tin điện tử',
  vbpl: 'văn bản pháp luật', qd: 'quyết định', nd: 'nghị định', tt: 'thông tư',
  nq: 'nghị quyết', hs: 'hồ sơ', kq: 'kết quả', kn: 'khiếu nại', tc: 'trợ cấp',
  tg: 'thời gian', sl: 'số lượng', yc: 'yêu cầu', bs: 'bổ sung', hso: 'hồ sơ',
  ttin: 'thông tin', htro: 'hỗ trợ', ktra: 'kiểm tra', ktr: 'kiểm tra',
  xly: 'xử lý', gquyet: 'giải quyết', dk: 'đăng ký', đk: 'đăng ký',
  dky: 'đăng ký', đky: 'đăng ký', tk: 'tài khoản', mk: 'mật khẩu',
  dt: 'điện thoại', đt: 'điện thoại',
  ko: 'không', k: 'không', kh: 'không', khg: 'không', hok: 'không',
  hem: 'không', hong: 'không', hk: 'không', kg: 'không', dc: 'được',
  đc: 'được', duoc: 'được', dkc: 'được', mn: 'mọi người', mng: 'mọi người',
  ntn: 'như thế nào', saoz: 'sao', vs: 'với', z: 'vậy', zay: 'vậy',
  vay: 'vậy', j: 'gì', ji: 'gì', bik: 'biết', bit: 'biết', bít: 'biết',
  mun: 'muốn', mún: 'muốn', lun: 'luôn', r: 'rồi', rui: 'rồi', rùi: 'rồi',
  tui: 'tôi', mik: 'mình', mkh: 'mình', ng: 'người', ngta: 'người ta',
  bn: 'bao nhiêu', bnh: 'bao nhiêu', nhiu: 'nhiều', nhìu: 'nhiều',
  wa: 'quá', wá: 'quá', cx: 'cũng', cg: 'cũng', cug: 'cũng', ns: 'nói',
  nc: 'nói chuyện', tl: 'trả lời', rep: 'trả lời', tvan: 'tư vấn',
  giup: 'giúp', dum: 'giùm', nhe: 'nhé', nha: 'nha', ak: 'à', ah: 'à',
  uhm: 'ừ', oy: 'rồi', zui: 'vui', kỉu: 'kiểu', kiu: 'kiểu', ch: 'chưa',
  chx: 'chưa', bikko: 'biết không', tgian: 'thời gian', bnhiu: 'bao nhiêu',
  đg: 'đang', dg: 'đang', trc: 'trước', sauu: 'sau', ngayy: 'ngay',
  lh: 'liên hệ', lhe: 'liên hệ', gd: 'gia đình', gđ: 'gia đình',
  cv: 'công việc', cty: 'công ty', nv: 'nhân viên', khach: 'khách',
  ngheo: 'nghèo', tinh: 'tỉnh', huyen: 'huyện', xa: 'xã', phuong: 'phường',
  thutuc: 'thủ tục', thuctuc: 'thủ tục', hoso: 'hồ sơ', giayto: 'giấy tờ',
  thuongtru: 'thường trú', tamtru: 'tạm trú', cancuoc: 'căn cước',
  hotich: 'hộ tịch', khaisinh: 'khai sinh', kethon: 'kết hôn', khaitu: 'khai tử',
  hochieu: 'hộ chiếu', datdai: 'đất đai', sodo: 'sổ đỏ', xaydung: 'xây dựng',
  giaoduc: 'giáo dục', laodong: 'lao động', thaisan: 'thai sản',
  thatnghiep: 'thất nghiệp', trocap: 'trợ cấp', luadao: 'lừa đảo',
  maodanh: 'mạo danh', giadanh: 'giả danh', matkhau: 'mật khẩu',
  taikhoan: 'tài khoản', chuyentien: 'chuyển tiền', chuyenkhoan: 'chuyển khoản',
  congan: 'công an', nganhang: 'ngân hàng', baohiem: 'bảo hiểm',
  tienluong: 'tiền lương', hopdong: 'hợp đồng', hocphi: 'học phí',
  chuyentruong: 'chuyển trường', ansinh: 'an sinh', trogiup: 'trợ giúp',
  phapluat: 'pháp luật', quyenloi: 'quyền lợi', nopdon: 'nộp đơn',
  caplai: 'cấp lại', doilai: 'đổi lại', xacnhan: 'xác nhận',
  tracuu: 'tra cứu', khieunai: 'khiếu nại', viec: 'việc', lam: 'làm', luong: 'lương',
  online: 'trực tuyến', internet: 'trực tuyến', web: 'trực tuyến',
  nopmang: 'nộp trực tuyến', lephi: 'lệ phí', chiphi: 'phí lệ phí',
  mienphi: 'miễn phí', trongnuoc: 'trong nước', nuocngoai: 'nước ngoài',
  yeutonuocngoai: 'yếu tố nước ngoài', xuattrinh: 'xuất trình',
};

const CANONICAL_VOCAB = [
  'thủ', 'tục', 'hành', 'chính', 'hồ', 'sơ', 'giấy', 'tờ', 'nộp', 'đơn', 'cơ', 'quan',
  'tiếp', 'nhận', 'thường', 'trú', 'tạm', 'cư', 'căn', 'cước', 'công', 'dân', 'hộ',
  'chiếu', 'tịch', 'khai', 'sinh', 'kết', 'hôn', 'tử', 'đất', 'đai', 'sổ', 'đỏ',
  'xây', 'dựng', 'phép', 'quy', 'hoạch', 'lao', 'động', 'tiền', 'lương', 'hợp', 'đồng',
  'bảo', 'hiểm', 'xã', 'hội', 'y', 'tế', 'thất', 'nghiệp', 'trợ', 'cấp', 'thai', 'sản',
  'hưu', 'trí', 'giáo', 'dục', 'học', 'phí', 'chuyển', 'trường', 'an', 'giúp',
  'lừa', 'đảo', 'mạo', 'danh', 'giả', 'mật', 'khẩu', 'tài', 'khoản', 'ngân', 'hàng',
  'điện', 'thoại', 'mã', 'số', 'biến', 'chứng', 'nhận', 'quyền', 'sử', 'dụng',
  'lợi', 'khiếu', 'nại', 'xác', 'minh', 'tra', 'cứu', 'đăng', 'ký', 'đổi', 'lại',
  'mới', 'nơi', 'thời', 'hạn', 'lệ', 'điều', 'kiện', 'hưởng', 'mức', 'tối', 'thiểu',
  'khám', 'chữa', 'bệnh', 'tuyến', 'việc', 'làm', 'thôi', 'chấm', 'dứt', 'ngừng',
  'khóa', 'thẻ', 'trình', 'báo', 'liên', 'lạc', 'đường', 'dây', 'nóng', 'ứng',
  'bấm', 'nhấn', 'cài', 'đặt', 'phần', 'mềm', 'tuyển', 'nhẹ', 'cao', 'bị',
  'mất', 'nợ', 'trả', 'cần', 'chuẩn', 'những', 'gì', 'ở', 'đâu', 'như', 'thế', 'nào',
  'tôi', 'muốn', 'cho', 'biết', 'cách', 'xin', 'được', 'không', 'có', 'và', 'hoặc',
];

function stripAccentsLower(s: string): string {
  return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
}

const VALID_FOLDED_WORDS = new Set([
  ...CANONICAL_VOCAB.map(stripAccentsLower),
  ...STOP,
  'theo', 'hien', 'hanh', 'chinh', 'nhieu', 'ngay', 'thang', 'nam', 'qua', 'sau', 'truoc', 'nay', 'moi', 'nhat', 'khac', 'nhau', 'hoac', 'nhung', 'cung', 'vua', 'dang', 'se', 'da', 'phai', 'rat', 'hon', 'kem', 'thu', 'hai', 'ba', 'bon', 'nam', 'sau', 'bay', 'tam', 'chin', 'muoi',
]);
const FOLDED_TO_ACCENTED = new Map<string, string>();
for (const w of CANONICAL_VOCAB) {
  const f = stripAccentsLower(w);
  if (!FOLDED_TO_ACCENTED.has(f)) FOLDED_TO_ACCENTED.set(f, w);
}

const FOLDED_PHRASE_VOCAB = [
  'thu tuc', 'ho so', 'giay to', 'thuong tru', 'tam tru', 'can cuoc', 'ho chieu',
  'ho tich', 'khai sinh', 'ket hon', 'khai tu', 'dat dai', 'so do', 'xay dung',
  'bao hiem', 'that nghiep', 'tro cap', 'thai san', 'tien luong', 'hop dong',
  'lao dong', 'giao duc', 'hoc phi', 'chuyen truong', 'an sinh', 'tro giup',
  'lua dao', 'mao danh', 'gia danh', 'mat khau', 'tai khoan', 'chuyen tien',
  'chuyen khoan', 'ngan hang', 'cong an', 'dang ky', 'cap lai', 'xac nhan',
  'tra cuu', 'khieu nai', 'quyen loi', 'phap luat', 'dieu kien', 'co quan', 'cong dan',
];

function damerauLevenshtein(a: string, b: string): number {
  const m = a.length, n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        dp[i][j] = Math.min(dp[i][j], dp[i - 2][j - 2] + cost);
      }
    }
  }
  return dp[m][n];
}

// Nhớ kết quả sửa lỗi gõ theo từng từ: cùng một từ lặp lại rất nhiều trong kho tài liệu.
const TYPO_MEMO = new Map<string, string | null>();
const PAIR_MEMO = new Map<string, string | null>();
const MEMO_LIMIT = 20000;
function memo<T>(store: Map<string, T>, key: string, compute: () => T): T {
  const known = store.get(key);
  if (known !== undefined) return known;
  const value = compute();
  if (store.size >= MEMO_LIMIT) store.clear();
  store.set(key, value);
  return value;
}

function fixSingleTypo(foldedToken: string): string | null {
  return memo(TYPO_MEMO, foldedToken, () => findSingleTypo(foldedToken));
}

function findSingleTypo(foldedToken: string): string | null {
  const cleaned = foldedToken.length >= 4 && /[wsrxj]$/.test(foldedToken) ? foldedToken.slice(0, -1) : foldedToken;
  if (cleaned !== foldedToken && VALID_FOLDED_WORDS.has(cleaned)) {
    return FOLDED_TO_ACCENTED.get(cleaned) ?? cleaned;
  }
  if (cleaned.length < 5) return null;
  const maxDist = cleaned.length >= 7 ? 2 : 1;
  let best: string | null = null;
  let bestDist = maxDist + 1;
  for (const cand of VALID_FOLDED_WORDS) {
    if (Math.abs(cand.length - cleaned.length) > maxDist) continue;
    const dist = damerauLevenshtein(cleaned, cand);
    if (dist > 0 && dist < bestDist) {
      bestDist = dist;
      best = cand;
    }
  }
  return best ? (FOLDED_TO_ACCENTED.get(best) ?? best) : null;
}

export function normalizeSurface(sentence: string): string {
  const raw = String(sentence ?? '');
  if (!raw.trim()) return raw;
  return raw.replace(/[\p{L}\p{N}_]+/gu, (token) => {
    const lower = token.toLowerCase();
    const folded = stripAccentsLower(lower);
    if (Object.prototype.hasOwnProperty.call(NORMALIZER_DICT, lower)) {
      return NORMALIZER_DICT[lower];
    }
    if (Object.prototype.hasOwnProperty.call(NORMALIZER_DICT, folded)) {
      if (lower !== folded && VALID_FOLDED_WORDS.has(folded) && CANONICAL_VOCAB.includes(lower)) return token;
      if (lower === folded) return NORMALIZER_DICT[folded];
    }
    if (lower !== folded || VALID_FOLDED_WORDS.has(folded)) return token;
    return fixSingleTypo(folded) ?? token;
  });
}

export function normalizeForSearch(sentence: string): string {
  const surface = normalizeSurface(sentence);
  const folded = stripAccentsLower(surface).replace(/[^a-z0-9]+/g, ' ').replace(/\s+/g, ' ').trim();
  const words = folded.split(' ');
  // Từ người hỏi đã gõ đủ dấu là cố ý: "gia cảnh" không được sửa thành "giả danh".
  const accented = new Set((surface.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [])
    .filter(w => stripAccentsLower(w) !== w).map(stripAccentsLower));
  for (let i = 0; i < words.length - 1; i++) {
    if (accented.has(words[i]) || accented.has(words[i + 1])) continue;
    if (VALID_FOLDED_WORDS.has(words[i]) && VALID_FOLDED_WORDS.has(words[i + 1])) continue;
    const pair = `${words[i]} ${words[i + 1]}`;
    if (FOLDED_PHRASE_VOCAB.includes(pair)) continue;
    const target = memo(PAIR_MEMO, pair, () => FOLDED_PHRASE_VOCAB.find(
      t => Math.abs(pair.length - t.length) <= 2 && damerauLevenshtein(pair, t) === 1) ?? null);
    if (target) [words[i], words[i + 1]] = target.split(' ');
  }
  return words.join(' ');
}

const GENERIC_QUERY_WORDS = new Set(
  'thu tuc giay to dang ky xin lam nop don quy trinh cac buoc huong dan xem tim kiem tra cuu cach chi tiet truc tuyen online hanh chinh dich vu'.split(' '),
);

/** Hỏi về một khoản chuyển tiền hợp pháp (đặt cọc, học phí, lệ phí) và không có dấu hiệu bị ép, bị lừa. */
export function isOrdinaryTransfer(question: string): boolean {
  const q = fold(question);
  return /(?:chuyen tien|chuyen khoan)/.test(q)
    && /(?:luu y|phap ly|hop phap|hop dong|dat coc (?:mua|thue)|hoc phi|le phi|an phi|nop phat)/.test(q)
    && !/(?:\blua\b(?! chon)|gia danh|mao danh|nguoi la|so la|yeu cau|\bep\b|\bbat\b(?! dong san)|\bdoi\b|\bkeu\b|\bgoi\b|nhan tin|nhan giai|chiem doat|mat tien|\bchan\b|\botp\b|\blink\b|khong giao|bien mat|trung thuong|viec lam|nhiem vu|dau tu|giai ngan)/.test(q);
}

export function analyze(question: string) {
  const q = normalizeForSearch(question);
  const dangerous = !isOrdinaryTransfer(question) && /(?:lua dao|bi lua|lua chuyen|mat tien|chuyen khoan|gia danh|mao danh|chuyen tien|doi tien|nop tien|dong phi|nop phi|phi giai ngan|chuyen khoan truoc|nap tien|lam nhiem vu|nhan lam giay|khong can ra toa|trung thuong|quet ma qr|ma otp|otp|mat khau|duong link la|link la|tai khoan la|chiem doat|phishing)/.test(q);
  const benefits = /(?:tro cap that nghiep|bao hiem that nghiep|bhtn|nghi viec|thoi viec|that nghiep|no luong|cham luong|bhxh|bhyt)/.test(q);
  const legalRight = /(?:co dung luat|vi pham phap luat|co quyen gi|quyen loi|duoc huong|co duoc|thua ke|di chuc|lan chiem|cap duong|nguoi tieu dung|du lieu ca nhan|rieng tu)/.test(q);
  const adminAction = /(?:thu tuc|ho so|nop don|gui don|nop ho so|giay to|giay xac nhan|co quan tiep nhan|noi nop|o dau|dich vu cong|chuan bi.*(?:ho so|giay to)|xin phieu|mo ho kinh doanh|lam lai|cap lai|dang ky (?:tam tru|thuong tru|ket hon|xe|khai sinh|ho kinh doanh)|ket hon|khai tu|lam ho chieu|ly lich tu phap|thong bao luu tru|cham dut hon nhan)/.test(q);
  const procedure = adminAction;
  const intent: Intent = dangerous ? 'SAFETY'
    : (adminAction && !/(?:co dung luat|vi pham phap luat|co quyen gi)/.test(q) && !/(?:duoc huong|co duoc huong)/.test(q)) ? 'PROCEDURE'
    : (benefits || legalRight) ? 'BENEFIT'
    : procedure ? 'PROCEDURE'
    : 'GENERAL';
  const words = q.split(' ').filter(w => w.length >= 2 && !STOP.has(w));
  const bigrams: string[] = [];
  for (let i = 0; i < words.length - 1; i++) {
    const pair = `${words[i]} ${words[i + 1]}`;
    if (!GENERIC_QUERY_WORDS.has(words[i]) || !GENERIC_QUERY_WORDS.has(words[i + 1])) {
      bigrams.push(pair);
    }
  }
  const terms = [...words];
  const phraseTerms: string[] = [];
  // Never seed BHXH, OTP or any named victim/agency into every scam report.
  // Only terms actually supplied by the person can identify a scam subtype.
  if (intent === 'SAFETY') {
    for (const phrase of ['bao hiem xa hoi', 'bhxh', 'cong an', 'tuyen dung', 'dau tu', 'facebook', 'zalo', 'mua hang']) {
      if (q.includes(phrase)) phraseTerms.push(phrase);
    }
  }
  if (intent === 'BENEFIT') phraseTerms.push('tro cap that nghiep', 'bao hiem that nghiep', 'nghi viec', 'bhtn');
  if (intent === 'PROCEDURE') phraseTerms.push('thu tuc', 'ho so', 'nop ho so');
  const unique = [...new Set([...terms, ...phraseTerms])].slice(0, 24);
  const specificWords = [...new Set(words.filter(w => !GENERIC_QUERY_WORDS.has(w)))];
  const specificBigrams = [...new Set(bigrams.filter(bg => {
    const [a, b] = bg.split(' ');
    return !GENERIC_QUERY_WORDS.has(a) && !GENERIC_QUERY_WORDS.has(b);
  }))];
  // Ba câu hỏi thêm này chỉ có nghĩa khi người dân hỏi về thất nghiệp, nghỉ việc.
  const missingInformation = intent === 'BENEFIT' && /(?:that nghiep|nghi viec|thoi viec|mat viec|sa thai|bhtn)/.test(q)
    ? ['Thời gian và quá trình đóng bảo hiểm thất nghiệp', 'Lý do và thời điểm chấm dứt việc làm', 'Tình trạng việc làm hiện tại']
    : intent === 'SAFETY'
      ? ['Đã chuyển tiền hoặc cung cấp mã OTP hay chưa?', 'Thông tin nào có thể xác minh qua kênh chính thức?']
      : [];
  return { intent, terms: unique, specificWords, specificBigrams, missingInformation, urgentSafety: intent === 'SAFETY' };
}

const padFolded = (s: string) => (s ? ` ${s} ` : '');
const hasWordOrPhrase = (padded: string, term: string) => padded.includes(` ${term} `);

// Chuẩn hóa một tài liệu là phần tốn thời gian nhất của tìm kiếm (web thật từng mất khoảng 7 giây mỗi câu).
// Lưu sẵn theo phiên bản; tài liệu đổi chữ thì khóa so sánh khác đi và được tính lại.
type PreparedRow = { key: string; title: string; summary: string; body: string; category: string; full?: string };
const PREPARED = new Map<string, PreparedRow>();
function prepare(row: SearchRow): PreparedRow {
  const key = [row.title, row.summary, row.category, row.sample].map(x => String(x ?? '')).join('\u0000');
  const id = String(row.versionId);
  const known = PREPARED.get(id);
  if (known && known.key === key) return known;
  const made: PreparedRow = { key, title: padFolded(fold(row.title)), summary: padFolded(fold(row.summary)),
    body: padFolded(fold(row.sample)), category: padFolded(fold(row.category)) };
  if (PREPARED.size >= 5000) PREPARED.clear();
  PREPARED.set(id, made);
  return made;
}

export function rank(row: SearchRow, terms: string[], intent: Intent): { score: number; hits: string[] } {
  const { title, summary, body, category } = prepare(row);
  const hits: string[] = [];
  let score = 0;
  for (const term of terms) {
    if (!term) continue;
    let weight = 0;
    if (hasWordOrPhrase(title, term)) weight = 9;
    else if (hasWordOrPhrase(summary, term)) weight = 5;
    else if (hasWordOrPhrase(category, term)) weight = 4;
    else if (hasWordOrPhrase(body, term)) weight = 2;
    if (weight) { score += weight * (term.includes(' ') ? 2 : 1); hits.push(term); }
  }
  if (!hits.length) return { score: 0, hits: [] };
  if (intent === 'SAFETY' && row.domain === 'SCAM') score += 40;
  if (intent === 'BENEFIT' && row.domain === 'LEGAL') score += 28;
  if (intent === 'PROCEDURE' && row.domain === 'ADMIN') score += 28;
  return { score, hits };
}

const CORE_COMPOUNDS = [
  'ly hon', 'ket hon', 'tam tru', 'thuong tru', 'ho chieu', 'khai sinh', 'khai tu',
  'can cuoc', 'so do', 'dat dai', 'that nghiep', 'thai san', 'huu tri', 'no luong',
  'lai xe', 'bang lai', 'tu phap', 'nha o', 'nuoc ngoai',
];

function matchesSpecificTopic(row: SearchRow, hits: string[], specificWords: string[], specificBigrams: string[]): boolean {
  if (!specificWords.length) return true;
  const prepared = prepare(row);
  if (prepared.full === undefined) {
    const rawJoined = [row.title, row.summary, row.category, row.sample].filter(Boolean).join(' ');
    prepared.full = padFolded([fold(rawJoined), normalizeForSearch(rawJoined)].filter(Boolean).join(' '));
  }
  const full = prepared.full;
  if (specificBigrams.includes('cham dut') && specificBigrams.includes('hon nhan') && !hasWordOrPhrase(full, 'ly hon')) {
    return false;
  }
  const presentCompounds = CORE_COMPOUNDS.filter(comp => specificBigrams.includes(comp));
  if (presentCompounds.length > 0 && !presentCompounds.some(comp => hasWordOrPhrase(full, comp))) {
    return false;
  }
  if (specificBigrams.some(bg => hasWordOrPhrase(full, bg))) return true;
  const hitSet = new Set(hits);
  const matchedSpecific = specificWords.filter(w => hitSet.has(w)).length;
  if (specificWords.length === 1) return matchedSpecific === 1;
  return matchedSpecific >= Math.min(2, specificWords.length);
}

/** Cắt văn bản thành đoạn theo dòng; dòng quá dài thì cắt theo câu. */
function splitPassages(text: string, max: number): string[] {
  return text.split(/\r?\n/).flatMap(line => line.length <= max ? [line]
    : (line.match(new RegExp(`[^]{1,${max}}(?:[.;]\\s|\\s|$)`, 'g')) ?? [line.slice(0, max)]))
    .map(x => x.trim()).filter(Boolean);
}

/**
 * Trợ lý chỉ gửi được cho AI một phần ngắn của mỗi tài liệu. Tài liệu vừa giới hạn thì giữ nguyên.
 * Tài liệu dài thì giữ đoạn mở đầu, thêm các đoạn khớp câu hỏi nhất (theo thứ tự gốc) thay vì chỉ lấy phần đầu.
 */
export function pickPassages(text: string, question: string, budget: number): string {
  if (text.length <= budget) return text;
  const { specificWords, specificBigrams } = analyze(question);
  const passages = splitPassages(text, Math.floor(budget / 2));
  const scored = passages.map((p, i) => {
    const padded = padFolded(fold(p));
    const score = specificBigrams.filter(t => hasWordOrPhrase(padded, t)).length * 3
      + specificWords.filter(t => hasWordOrPhrase(padded, t)).length;
    return { i, score };
  });
  if (!scored.some(x => x.score > 0)) return text.slice(0, budget);
  const chosen = new Set<number>();
  let used = 0;
  const take = (i: number) => {
    if (i < passages.length && !chosen.has(i) && used + passages[i].length + 1 <= budget) {
      chosen.add(i); used += passages[i].length + 1;
    }
  };
  take(0);
  // Đoạn khớp nhất trước, kèm đoạn ngay sau nó (tiêu đề "Điều ..." thường đứng riêng một dòng).
  for (const x of scored.filter(s => s.score > 0).sort((a, b) => b.score - a.score || a.i - b.i)) {
    take(x.i); take(x.i + 1);
  }
  return [...chosen].sort((a, b) => a - b).map(i => passages[i]).join('\n');
}

export function searchGraph(rows: SearchRow[], links: SearchLink[], params: SearchParams) {
  const analysis = analyze(params.question);
  const scores = rows.map(row => {
    const ranked = rank(row, analysis.terms, analysis.intent);
    const topicOk = ranked.score > 0 && matchesSpecificTopic(row, ranked.hits, analysis.specificWords, analysis.specificBigrams);
    return { ...row, score: topicOk ? ranked.score : 0, hits: topicOk ? ranked.hits : [] };
  });
  const matches = scores.filter(r => r.score > 0 && (params.domain === 'ALL' || r.domain === params.domain))
    .sort((a, b) => b.score - a.score || a.businessCode.localeCompare(b.businessCode));
  const primary = matches.slice(0, params.limit);
  const primaryIds = new Set(primary.map(r => Number(r.itemId)));
  const eligible = new Map(scores.map(r => [Number(r.itemId), r]));
  const relatedIds = new Set<number>();
  const safeLinks = links.filter(link => eligible.has(Number(link.fromId)) && eligible.has(Number(link.toId))
    && (primaryIds.has(Number(link.fromId)) || primaryIds.has(Number(link.toId))));
  for (const link of safeLinks) {
    if (!primaryIds.has(Number(link.fromId))) relatedIds.add(Number(link.fromId));
    if (!primaryIds.has(Number(link.toId))) relatedIds.add(Number(link.toId));
  }
  const related = [...relatedIds].map(id => eligible.get(id)!).filter(Boolean).slice(0, 12);
  return { analysis, primary, related, links: safeLinks, matchedCount: matches.length };
}
