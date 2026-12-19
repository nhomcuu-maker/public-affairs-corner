'use strict';
/** Đọc tệp dữ liệu dạng văn bản: "@ NHÃN MÃ_CHỦ_ĐỀ | mô tả" rồi mỗi dòng một câu hỏi; "#" là ghi chú. */
const fs = require('node:fs');

const LABELS = ['LEGAL', 'ADMIN', 'SCAM', 'CLARIFY', 'OUT_OF_SCOPE'];

function fold(text) {
  return String(text || '').toLowerCase().replace(/đ/g, 'd').normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
}

function docTep(file) {
  const rows = [];
  let cur = null;
  fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '').split(/\r?\n/).forEach((raw, i) => {
    const line = raw.trim();
    if (!line || line.startsWith('#')) return;
    if (line.startsWith('@')) {
      const m = /^@\s+([A-Z_]+)\s+([A-Z0-9_]+)\s*\|\s*(.+)$/.exec(line);
      if (!m || !LABELS.includes(m[1])) throw new Error(`${file}:${i + 1} tiêu đề nhóm sai: ${line}`);
      cur = { label: m[1], topic: m[2], desc: m[3] };
      return;
    }
    if (!cur) throw new Error(`${file}:${i + 1} câu hỏi nằm ngoài nhóm`);
    rows.push({ ...cur, question: line, line: i + 1 });
  });
  return rows;
}

module.exports = { LABELS, fold, docTep };
