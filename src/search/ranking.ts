/**
 * Mở rộng câu hỏi (từ nói hằng ngày sang từ trong văn bản), chấm BM25 và xếp hạng lại.
 * Đây vẫn là tìm theo từ, KHÔNG phải tìm theo ngữ nghĩa bằng mô hình nhúng.
 */
import { fold } from './search.logic';

/** [cách người dân hay nói, cách văn bản hay viết]; đều đã bỏ dấu. */
const SYNONYMS: Array<[RegExp, string]> = [
  [/\b(?:bi )?(?:duoi viec|cho nghi viec|cho thoi viec|cat hop dong)\b/, 'cham dut hop dong lao dong'],
  [/\bsa thai\b/, 'cham dut hop dong lao dong'],
  [/\b(?:bang lai|bang xe)\b/, 'giay phep lai xe'],
  [/\b(?:so do|so hong)\b/, 'giay chung nhan quyen su dung dat'],
  [/\b(?:cmnd|chung minh thu|chung minh nhan dan|cccd)\b/, 'the can cuoc'],
  [/\b(?:nghi de|sinh con|sinh de)\b/, 'thai san'],
  [/\b(?:ve huu|nghi huu|luong huu)\b/, 'huu tri'],
  [/\b(?:nhap khau|ho khau)\b/, 'dang ky thuong tru cu tru'],
  [/\b(?:thue nha|thue tro|o tro)\b/, 'hop dong thue nha tam tru'],
  [/\bpassport\b/, 'ho chieu'],
  [/\b(?:lay vo|lay chong|dam cuoi)\b/, 'dang ky ket hon'],
  [/\b(?:bo nhau|chia tay vo|chia tay chong|li hon)\b/, 'ly hon'],
  [/\b(?:nguoi mat|qua doi|vua mat|chon cat)\b/, 'khai tu mai tang'],
  [/\b(?:xin tien that nghiep|tien that nghiep)\b/, 'tro cap that nghiep'],
  [/\b(?:bi quyt luong|khong tra luong|cham luong|giu luong)\b/, 'tien luong hop dong lao dong'],
  [/\b(?:the bao hiem|the y te)\b/, 'bao hiem y te'],
  [/\b(?:kien|thua kien)\b/, 'khieu nai khoi kien'],
  [/\b(?:mo quan|mo tiem|mo cua hang|buon ban nho)\b/, 'dang ky ho kinh doanh'],
  [/\b(?:hack|bi cuop nick|mat nick|bi chiem nick)\b/, 'chiem quyen tai khoan mang xa hoi'],
  [/\b(?:viec nhe luong cao|cong tac vien|chot don|lam nhiem vu)\b/, 'lua dao tuyen dung viec lam online'],
  [/\b(?:tong tien|phat tan anh|tung anh|tung clip)\b/, 'de doa tong tien tren mang'],
];

export function expandQuery(question: string): string[] {
  const q = fold(question);
  const variants: string[] = [];
  for (const [re, formal] of SYNONYMS) {
    if (!re.test(q) || q.includes(formal)) continue;
    variants.push(q.replace(re, formal).slice(0, 240));
    if (variants.length === 3) break;
  }
  return variants;
}

const STOP = new Set('toi ban minh cua la va co khong duoc cho voi mot nhung thi the nao hay gi ve de khi o tai nay kia nguoi muon can lam sao xin hoi biet bao nhieu'.split(' '));

/** Từ đơn và cặp từ liền nhau (tiếng Việt: "khai sinh", "thường trú" là một ý). */
export function tokenize(value: unknown): string[] {
  const words = fold(value).split(' ').filter(w => w.length >= 2);
  const out = words.filter(w => !STOP.has(w));
  for (let i = 0; i < words.length - 1; i++) {
    if (!STOP.has(words[i]) || !STOP.has(words[i + 1])) out.push(`${words[i]}_${words[i + 1]}`);
  }
  return out;
}

export function bm25Scores(queryTokens: string[], docs: string[][], k1 = 1.4, b = 0.75): number[] {
  if (!docs.length) return [];
  const avg = docs.reduce((s, d) => s + d.length, 0) / docs.length || 1;
  const counts = docs.map(d => {
    const m = new Map<string, number>();
    for (const t of d) m.set(t, (m.get(t) ?? 0) + 1);
    return m;
  });
  const terms = [...new Set(queryTokens)];
  const idf = new Map(terms.map(t => {
    const df = counts.reduce((n, m) => n + (m.has(t) ? 1 : 0), 0);
    return [t, Math.log(1 + (docs.length - df + 0.5) / (df + 0.5))];
  }));
  return counts.map((m, i) => terms.reduce((score, t) => {
    const f = m.get(t) ?? 0;
    return f ? score + idf.get(t)! * (f * (k1 + 1)) / (f + k1 * (1 - b + b * docs[i].length / avg)) : score;
  }, 0));
}

type Rankable = { versionId: number; title: string; summary: string; sample: string; score: number };

// Tách từ là phần tốn thời gian: lưu theo phiên bản, đổi chữ thì tính lại.
const CACHE = new Map<number, { key: string; tokens: string[] }>();
function docTokens(row: Rankable): string[] {
  const key = `${row.title}\u0000${row.summary}\u0000${row.sample}`;
  const known = CACHE.get(Number(row.versionId));
  if (known && known.key === key) return known.tokens;
  // Tên tài liệu nhân ba, tóm tắt nhân hai: khớp ở đó đáng tin hơn khớp trong thân bài.
  const title = tokenize(row.title), summary = tokenize(row.summary);
  const tokens = [...title, ...title, ...title, ...summary, ...summary, ...tokenize(row.sample)];
  if (CACHE.size >= 5000) CACHE.clear();
  CACHE.set(Number(row.versionId), { key, tokens });
  return tokens;
}

/**
 * Xếp hạng lại các kết quả đã qua bộ lọc chủ đề: giữ điểm luật cũ làm chính (có ưu tiên theo lĩnh vực),
 * cộng thêm BM25 trên toàn kho và thưởng cho tài liệu có tên phủ được câu hỏi.
 */
export function rerank<T extends Rankable>(questions: string[], candidates: T[], corpus: Rankable[]): T[] {
  if (candidates.length < 2) return candidates;
  const query = questions.flatMap(tokenize);
  const all = bm25Scores(query, corpus.map(docTokens));
  const byId = new Map(corpus.map((row, i) => [Number(row.versionId), all[i]]));
  const maxRule = Math.max(...candidates.map(c => c.score), 1);
  const maxBm = Math.max(...candidates.map(c => byId.get(Number(c.versionId)) ?? 0), 1e-9);
  const asked = new Set(tokenize(questions[0]));
  const scored = candidates.map((c, order) => {
    const title = [...new Set(tokenize(c.title))];
    const shared = title.filter(t => asked.has(t)).length;
    const titleFit = title.length ? (2 * shared) / (title.length + asked.size) : 0;
    const total = 0.5 * (c.score / maxRule) + 0.35 * ((byId.get(Number(c.versionId)) ?? 0) / maxBm) + 0.15 * titleFit;
    return { c, order, total };
  });
  return scored.sort((a, b) => b.total - a.total || a.order - b.order).map(x => x.c);
}
