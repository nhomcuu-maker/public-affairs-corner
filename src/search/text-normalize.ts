/**
 * Chuẩn hóa chữ lấy từ PDF, DOCX, trang web trước khi cắt đoạn. Chỉ áp dụng lúc đọc để trả lời,
 * không sửa dữ liệu đã lưu trong cơ sở dữ liệu.
 */
const PAGE_NUMBER_LINE = /^\s*(?:trang\s+)?[-–—]?\s*\d{1,4}\s*(?:[-–—]|\/\s*\d{1,4})?\s*$/i;
// Dòng mở đầu một mục mới thì không được nối vào dòng trước.
const NEW_UNIT = /^\s*(?:\[|#{1,6}\s|[-*•+]\s|\d{1,3}[.)]\s|[a-zđ][.)]\s|(?:Phần|Chương|Mục|Điều|Khoản|Phụ lục)\s)/u;

export function normalizeDocumentText(raw: unknown): string {
  const text = String(raw ?? '')
    .normalize('NFC')
    .replace(/\r\n?/g, '\n')
    .replace(/[\u00ad\u200b-\u200d\ufeff]/g, '')
    .replace(/[\u00a0\t]/g, ' ')
    .replace(/<br\s*\/?>/gi, '\n');
  const out: string[] = [];
  for (const rawLine of text.split('\n')) {
    const line = rawLine.replace(/ {2,}/g, ' ').trim();
    if (PAGE_NUMBER_LINE.test(line)) continue;
    const prev = out[out.length - 1];
    // PDF hay ngắt dòng giữa câu: dòng trước chưa hết câu và dòng này bắt đầu bằng chữ thường thì nối lại.
    if (line && prev && !/[.:;!?…]$/.test(prev) && /^[\p{Ll}]/u.test(line) && !NEW_UNIT.test(line) && !/^#{1,6}\s/.test(prev)) {
      out[out.length - 1] = `${prev} ${line}`;
      continue;
    }
    if (!line && (!prev || prev === '')) continue;
    out.push(line);
  }
  return out.join('\n').trim();
}
