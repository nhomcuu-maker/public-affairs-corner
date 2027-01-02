/**
 * Đọc nội dung trang nguồn để biết link có đúng bài hay không.
 * Chỉ dựa vào mã HTTP thì sai nhiều: có trang báo 200 cho bài không tồn tại,
 * có trang đẩy về trang chủ, có trang chỉ hiện nội dung sau khi chạy JavaScript.
 */

const STOP_WORDS = new Set(
  ('và của cho các về tại theo khi có là được bị do với từ đến trên trong ngoài một những này đó ' +
    'thì mà hay hoặc người dân việc số năm ngày tháng').split(' '),
);

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
// Tên thực thể HTML của chữ Việt có dấu, ví dụ &agrave; &ocirc;
const ACCENTS: Record<string, string> = {
  grave: '\u0300', acute: '\u0301', circ: '\u0302', tilde: '\u0303',
};

function decodeEntities(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (all, code: string) => {
    if (code[0] === '#') {
      const n = code[1] === 'x' || code[1] === 'X' ? parseInt(code.slice(2), 16) : Number(code.slice(1));
      return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : all;
    }
    const accent = /^([aeiouy])(grave|acute|circ|tilde)$/i.exec(code);
    if (accent) return (accent[1] + ACCENTS[accent[2].toLowerCase()]).normalize('NFC');
    return ENTITIES[code.toLowerCase()] ?? all;
  });
}

const clean = (text: string): string => decodeEntities(text).normalize('NFC').replace(/\s+/g, ' ').trim();

export interface PageText {
  /** Tiêu đề bài: thẻ title, og:title và các thẻ h1. */
  headlines: string[];
  /** Toàn bộ chữ người đọc nhìn thấy. */
  visible: string;
}

export function readPage(html: string): PageText {
  const noScript = html.replace(/<(script|style|noscript|template|svg)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<!--[\s\S]*?-->/g, ' ');
  const strip = (s: string) => clean(s.replace(/<[^>]+>/g, ' '));
  const headlines: string[] = [];
  const title = /<title\b[^>]*>([\s\S]*?)<\/title>/i.exec(noScript);
  if (title) headlines.push(strip(title[1]));
  const og = /<meta\b[^>]*property=["']og:title["'][^>]*content=(["'])([\s\S]*?)\1/i.exec(noScript);
  if (og) headlines.push(clean(og[2]));
  for (const h1 of noScript.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)) headlines.push(strip(h1[1]));
  return {
    headlines: headlines.filter(Boolean),
    visible: strip(noScript.replace(/<head\b[\s\S]*?<\/head>/i, ' ')),
  };
}

function words(text: string): string[] {
  return text.normalize('NFC').toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
}

/** Trang báo lỗi nhưng vẫn trả mã 200. */
export function looksLikeErrorPage(page: PageText): boolean {
  const pattern = /^(404\b|lỗi 404)|không tìm thấy (trang|bài|nội dung)|(trang|bài viết|nội dung)( này)? (không tồn tại|không được tìm thấy|đã bị xóa|đã bị gỡ)|page not found|not found$/i;
  if (page.headlines.some((h) => pattern.test(h))) return true;
  return page.visible.length < 600 && pattern.test(page.visible);
}

/** Trang chặn máy tự động (Cloudflare và tương tự). */
export function looksLikeBotWall(page: PageText): boolean {
  return page.headlines.some((h) => /just a moment|request rejected|attention required|access denied|verify you are human/i.test(h));
}

export function isHomePath(url: URL): boolean {
  return !url.search && /^\/?((vi|vn)\/?)?((trang-chu|home|index)(\.\w+)?\/?)?$/i.test(url.pathname);
}

export type ContentMatch = 'match' | 'partial' | 'mismatch' | 'unreadable';

/**
 * So tiêu đề tài liệu với trang. "match": tiêu đề trang nói đúng bài (hoặc trang có đúng số hiệu văn bản).
 * "partial": thân trang có nhắc phần lớn cụm từ nhưng tiêu đề khác. Không đọc được chữ thì không kết luận.
 */
export function matchContent(page: PageText, expectedTitles: string[]): ContentMatch {
  const headlineWords = new Set(page.headlines.flatMap(words));
  const bodyText = ` ${words(page.visible).join(' ')} `;
  const readable = page.visible.length >= 400;
  let best: ContentMatch = readable ? 'mismatch' : 'unreadable';

  for (const expected of expectedTitles) {
    // Số hiệu văn bản (ví dụ 74/2025/QH15) là dấu hiệu chắc chắn nhất.
    const numbers = expected.match(/\d+\/\d{4}\/[\p{L}\d-]+/gu) ?? [];
    for (const n of numbers) {
      const needle = ` ${words(n).join(' ')} `;
      if (page.headlines.some((h) => ` ${words(h).join(' ')} `.includes(needle))) return 'match';
      if (bodyText.includes(needle)) return 'match';
    }

    const all = words(expected);
    const keys = [...new Set(all.filter((w) => w.length > 1 && !STOP_WORDS.has(w)))];
    if (keys.length < 2) continue;
    if (keys.filter((w) => headlineWords.has(w)).length / keys.length >= 0.6) return 'match';

    // Thân trang: so theo cặp từ liền nhau, vì từng tiếng rời rạc thì trang nào cũng có (menu, chân trang).
    const pairs = [...new Set(all.slice(1).map((w, i) => `${all[i]} ${w}`))];
    if (readable && pairs.filter((p) => bodyText.includes(` ${p} `)).length / pairs.length >= 0.5) best = 'partial';
  }
  return best;
}
