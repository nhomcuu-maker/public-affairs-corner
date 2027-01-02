/**
 * Cắt tài liệu theo cấu trúc Chương / Mục / Điều / Khoản, rồi chọn các đoạn hợp câu hỏi nhất
 * trong giới hạn ký tự gửi cho trợ lý. Đoạn cắt rời khỏi Điều vẫn mang theo tên Điều của nó.
 */
import { normalizeDocumentText } from './text-normalize';
import { bm25Scores, tokenize } from './ranking';

export type Chunk = { index: number; path: string; text: string };

const HEADING: Array<[number, RegExp]> = [
  [1, /^(?:#{1,2}\s+)?(?:PHẦN|Phần)\s+\S+/u],
  [2, /^(?:#{1,3}\s+)?(?:CHƯƠNG|Chương)\s+\S+/u],
  [3, /^(?:#{1,4}\s+)?(?:MỤC|Mục)\s+\d+/u],
  [4, /^(?:#{1,5}\s+)?(?:ĐIỀU|Điều)\s+\d+/u],
  [5, /^#{1,6}\s+\S/],
];

function headingLevel(line: string): number {
  for (const [level, re] of HEADING) if (re.test(line)) return level;
  return 0;
}

/** Câu dài quá thì cắt ở ranh giới câu. */
function splitLong(line: string, max: number): string[] {
  if (line.length <= max) return [line];
  return (line.match(new RegExp(`[^]{1,${max}}(?:[.;]\\s|\\s|$)`, 'g')) ?? [line.slice(0, max)]).map(x => x.trim()).filter(Boolean);
}

export function chunkDocument(raw: string, maxChars = 900): Chunk[] {
  const chunks: Chunk[] = [];
  const stack: Array<{ level: number; title: string }> = [];
  let buffer: string[] = [];
  let size = 0;
  const path = () => stack.map(x => x.title).join(' › ');
  const flush = () => {
    if (buffer.length) chunks.push({ index: chunks.length, path: path(), text: buffer.join('\n') });
    buffer = []; size = 0;
  };
  for (const line of normalizeDocumentText(raw).split('\n')) {
    if (!line) continue;
    const level = headingLevel(line);
    if (level) {
      flush();
      while (stack.length && stack[stack.length - 1].level >= level) stack.pop();
      stack.push({ level, title: line.replace(/^#{1,6}\s+/, '').slice(0, 120) });
    }
    for (const piece of splitLong(line, maxChars)) {
      // Khoản mới ("2. ...") là chỗ cắt tự nhiên khi đoạn đã đủ dài.
      if (size + piece.length > maxChars || (size > maxChars / 2 && /^\d{1,3}\.\s/.test(piece))) flush();
      buffer.push(piece); size += piece.length + 1;
    }
  }
  flush();
  return chunks;
}

/** Ghép đoạn đã chọn; đoạn không mở đầu bằng tiêu đề thì ghi thêm nó thuộc Điều nào. */
function render(chunk: Chunk, previous: Chunk | undefined): string {
  const heading = chunk.path.split(' › ').pop() ?? '';
  if (!heading || chunk.text.includes(heading) || previous?.path === chunk.path) return chunk.text;
  return `(${heading})\n${chunk.text}`;
}

export function assembleContext(raw: string, question: string, budget: number): string {
  const text = normalizeDocumentText(raw);
  if (text.length <= budget) return text;
  const chunks = chunkDocument(text, Math.max(200, Math.floor(budget / 3)));
  const scores = bm25Scores(tokenize(question), chunks.map(c => tokenize(`${c.path}\n${c.text}`)));
  if (!scores.some(s => s > 0)) return text.slice(0, budget);
  const chosen = new Set<number>();
  let used = 0;
  const take = (i: number) => {
    if (i < 0 || i >= chunks.length || chosen.has(i)) return;
    const cost = chunks[i].text.length + Math.min(130, chunks[i].path.length) + 4;
    if (used + cost <= budget) { chosen.add(i); used += cost; }
  };
  take(0);
  const ranked = scores.map((score, i) => ({ i, score })).filter(x => x.score > 0).sort((a, b) => b.score - a.score || a.i - b.i);
  // Đoạn khớp nhất trước, rồi phần còn lại của cùng Điều (đoạn ngay sau nó) để không cụt ý.
  for (const { i } of ranked) {
    take(i);
    if (chunks[i + 1] && chunks[i + 1].path === chunks[i].path) take(i + 1);
  }
  const ordered = [...chosen].sort((a, b) => a - b);
  if (!ordered.length) return text.slice(0, budget);
  return ordered.map((i, n) => render(chunks[i], chunks[ordered[n - 1]])).join('\n').slice(0, budget);
}
