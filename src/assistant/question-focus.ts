/**
 * "Chọn lọc để trả lời": nhận ra người dân đang hỏi phần nào (giấy tờ, lệ phí, thời hạn...), rồi chỉ giữ phần đó
 * khi gửi tài liệu cho AI và khi hiển thị. Không sửa nội dung, chỉ bỏ bớt; điều kiện, cảnh báo và căn cứ được giữ.
 */
import { fold } from '../search/search.logic';
import type { AssistantAnswer } from './assistant.logic';

export type Focus = 'DOCUMENTS' | 'STEPS' | 'FEE' | 'TIME' | 'OFFICE' | 'ONLINE' | 'CONDITIONS' | 'ENTITLEMENT' | 'BASIS';

// Xin phân tích kỹ thì không lọc gì.
const DETAIL = /(?:phan tich|chi tiet|toan bo|day du|tat ca|giai thich ro)/;
const ASKED: Array<[Focus, RegExp]> = [
  ['DOCUMENTS', /(?:ho so|giay to(?! tuy than)|can (?:nhung )?gi(?! khong)|chuan bi (?:gi|nhung)|mang (?:theo )?gi|mau don|to khai)/],
  ['FEE', /(?:le phi|\bphi (?:la )?bao nhieu|ton (?:tien|phi|bao nhieu)|mat phi|co mat tien khong|mien phi|bao nhieu tien|chi phi|muc phi)/],
  ['TIME', /(?:bao lau|thoi han|may ngay|bao nhieu ngay|khi nao (?:co|xong|nhan|duoc))/],
  ['OFFICE', /(?:o dau|noi nao|co quan nao|noi nop|nop o|cho nao)/],
  ['ONLINE', /(?:truc tuyen|online|qua mang|qua vneid)/],
  ['CONDITIONS', /(?:dieu kien|doi tuong|ai (?:duoc|co the)|co duoc (?:khong|huong)|duoc khong\b)/],
  ['ENTITLEMENT', /(?:quyen loi|duoc huong|muc huong|che do|duoc gi\b|muc tro cap)/],
  ['BASIS', /(?:\bcan cu\b|van ban nao|luat nao|nghi dinh nao|thong tu nao|dieu may|con hieu luc)/],
];
const STEP_WORDS = /(?:cac buoc|tung buoc|quy trinh|trinh tu)/;
const HOW = /(?:thu tuc|the nao|lam sao|cach (?:lam|dang ky|xin|nop)|huong dan)/;

/** Tập rỗng nghĩa là câu hỏi chung hoặc xin phân tích: giữ nguyên, không lọc. */
export function detectFocus(question: string): Set<Focus> {
  const q = fold(question);
  const out = new Set<Focus>();
  if (DETAIL.test(q)) return out;
  for (const [focus, re] of ASKED) if (re.test(q)) out.add(focus);
  if (STEP_WORDS.test(q) || (!out.size && HOW.test(q))) out.add('STEPS');
  return out;
}

/** Nhãn "[...]" trong đoạn trích thuộc phần nào. Nhãn không có trong bảng (căn cứ, cảnh báo) luôn được giữ. */
const LABELS: Array<[RegExp, Focus[]]> = [
  [/^(?:Điều kiện|Điều kiện thực hiện|Đối tượng thực hiện)$/, ['CONDITIONS']],
  [/^(?:Giấy tờ|Lưu ý giấy tờ)/, ['DOCUMENTS']],
  [/^(?:Bước \d+|Hướng dẫn|Kết quả|Kết quả giải quyết)$/, ['STEPS']],
  [/^Cách thức thực hiện$/, ['STEPS', 'ONLINE', 'OFFICE', 'FEE', 'TIME']],
  [/^(?:Cơ quan|Cấp thực hiện)$/, ['OFFICE']],
  [/^Thời hạn$/, ['TIME']],
  [/^Lệ phí$/, ['FEE']],
  [/^Quyền lợi$/, ['ENTITLEMENT']],
  [/^(?:Căn cứ pháp lý - .*|Thủ tục liên quan)$/, ['BASIS']],
];
// Điều kiện, thời hạn, nơi nộp là thông tin dễ làm sai nếu thiếu.
const ALSO_KEEP: Record<Focus, Focus[]> = {
  DOCUMENTS: ['CONDITIONS'], STEPS: ['CONDITIONS', 'DOCUMENTS', 'OFFICE', 'TIME', 'FEE'], FEE: [], TIME: [],
  OFFICE: [], ONLINE: [], CONDITIONS: [], ENTITLEMENT: ['CONDITIONS'], BASIS: [],
};
const EXCEPTION = /(?:trừ trường hợp|ngoại trừ|không được|không áp dụng|quá hạn|bị phạt|lưu ý|chỉ áp dụng)/i;
/** Khi đã có đúng mục được hỏi, thân tài liệu chỉ cần thêm chừng này. */
const BODY_WHEN_ANSWERED = 600;

/** Rút đoạn trích gửi cho AI. Tài liệu không có mục được hỏi thì giữ nguyên, vì câu trả lời có thể nằm trong thân bài. */
export function focusExcerpt(excerpt: string, focus: Set<Focus>): string {
  if (!focus.size) return excerpt;
  const lines = String(excerpt || '').split('\n');
  const marker = lines.indexOf('[Nội dung]');
  const head = marker < 0 ? lines : lines.slice(0, marker);
  const body = marker < 0 ? [] : lines.slice(marker + 1);
  const wanted = new Set<Focus>([...focus].flatMap(f => [f, ...ALSO_KEEP[f]]));
  const groups: Array<{ focus: Focus[] | null; lines: string[] }> = [];
  for (const line of head) {
    const label = line.match(/^\[([^\]]{2,60})\]/)?.[1];
    if (label === undefined && groups.length) { groups[groups.length - 1].lines.push(line); continue; }
    groups.push({ focus: LABELS.find(([re]) => re.test(label ?? ''))?.[1] ?? null, lines: [line] });
  }
  if (!groups.some(g => g.focus?.some(f => focus.has(f)))) return excerpt;
  const kept = groups.filter(g => !g.focus || g.focus.some(f => wanted.has(f)) || g.lines.some(l => EXCEPTION.test(l)))
    .flatMap(g => g.lines);
  const rest: string[] = [];
  let used = 0;
  for (const line of body) {
    if (!EXCEPTION.test(line) && used + line.length > BODY_WHEN_ANSWERED) continue;
    rest.push(line); used += line.length;
  }
  return [...kept, ...(rest.length ? ['[Nội dung]', ...rest] : [])].join('\n');
}

/** Bỏ các phần người dân không hỏi khỏi câu trả lời. Cảnh báo và câu cần hỏi lại luôn được giữ. */
export function trimAnswer(answer: AssistantAnswer, focus: Set<Focus>): AssistantAnswer {
  if (!focus.size) return answer;
  const has = (...list: Focus[]) => list.some(f => focus.has(f));
  const out: AssistantAnswer = { ...answer };
  if (!has('STEPS', 'ONLINE')) out.nextSteps = [];
  if (!has('STEPS', 'DOCUMENTS')) delete out.documents;
  if (!has('STEPS', 'CONDITIONS', 'ENTITLEMENT', 'DOCUMENTS')) delete out.eligibility;
  delete out.explanation;
  delete out.example;
  return out;
}

// [tên phần, dòng có nhãn đúng mục, câu chữ cho thấy mục đó được nhắc trong các bước]
const MISSING: Partial<Record<Focus, [string, RegExp, RegExp]>> = {
  FEE: ['lệ phí', /^\[(?:Lệ phí|Cách thức thực hiện)\]/m, /lệ phí|mức phí|miễn phí/i],
  TIME: ['thời hạn giải quyết', /^\[(?:Thời hạn|Cách thức thực hiện)\]/m, /ngày làm việc|thời hạn/i],
  DOCUMENTS: ['giấy tờ cần nộp', /^\[(?:Giấy tờ|Lưu ý giấy tờ)/m, /giấy tờ|tờ khai|đơn đề nghị/i],
  OFFICE: ['nơi tiếp nhận', /^\[(?:Cơ quan|Cấp thực hiện|Cách thức thực hiện|Nơi trình báo)\]/m, /nộp.{0,80}tại/i],
};

/** Câu tra cứu (không có AI): nói thẳng khi tài liệu chưa ghi điều được hỏi, thay vì đổ sang chuyện khác. */
export function shapeLookup(answer: AssistantAnswer, focus: Set<Focus>, excerpt: string, title: string): AssistantAnswer {
  const out = trimAnswer(answer, focus);
  if (!focus.size) return out;
  const lines = excerpt.split('\n');
  const missing: string[] = [];
  const mentioned: string[] = [];
  for (const f of focus) {
    const spec = MISSING[f];
    if (!spec || spec[1].test(excerpt)) continue;
    const found = lines.filter(line => spec[2].test(line)).slice(0, 2)
      .map(line => line.replace(/^\[(Bước \d+)\]\s*/, '$1: ').replace(/^\[[^\]]+\]\s*/, '')
      // Dữ liệu có bước ghi tên trùng nội dung ("X: X"): chỉ giữ một lần.
      .replace(/^(Bước \d+: )?(.{15,}?)\.?: \2$/, '$1$2'));
    if (found.length) mentioned.push(...found); else missing.push(spec[0]);
  }
  // Không có mục riêng nhưng các bước có nhắc thì đưa đúng những dòng đó.
  if (mentioned.length) out.nextSteps = [...new Set(mentioned)];
  if (missing.length) out.summary = `Tài liệu hiện có (${title}) chưa ghi ${missing.join(', ')}. Bạn nên hỏi cơ quan tiếp nhận hoặc xem tại nguồn bên dưới.`;
  else if (mentioned.length) out.summary = `${title}: tài liệu không có mục riêng cho điều bạn hỏi, dưới đây là phần có nhắc tới.`;
  return out;
}

const SECTION_FOCUS: Record<string, Focus[]> = {
  audience: ['CONDITIONS', 'STEPS', 'ENTITLEMENT', 'DOCUMENTS'], conditions: ['CONDITIONS', 'ENTITLEMENT', 'STEPS'],
  entitlement: ['ENTITLEMENT'], documents: ['DOCUMENTS', 'STEPS'], steps: ['STEPS', 'ONLINE'],
  office: ['OFFICE', 'ONLINE', 'STEPS'], time: ['TIME', 'STEPS'], fee: ['FEE', 'STEPS'], result: [], basis: ['BASIS'],
};

/** Mục "chi tiết theo tài liệu" cũng chỉ giữ phần được hỏi; lưu ý hiệu lực luôn hiện. */
export function focusSections<T extends { key: string }>(sections: T[], focus: Set<Focus>): T[] {
  if (!focus.size) return sections;
  const kept = sections.filter(s => s.key === 'amendments' || SECTION_FOCUS[s.key]?.some(f => focus.has(f)));
  // Tài liệu không chia mục đó (thường là văn bản luật): giữ phần trích để không mất câu trả lời.
  return kept.some(s => s.key !== 'amendments') ? kept : [...sections.filter(s => s.key === 'content'), ...kept];
}
