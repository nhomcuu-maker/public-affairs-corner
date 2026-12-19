'use strict';
/**
 * Dựng data/training/intent-dataset-v0.2.json từ các tệp data/training/v0.2/huan-luyen-*.txt.
 * Dừng ngay nếu có câu trùng, câu gán hai nhãn, hoặc câu huấn luyện giống câu trong bộ kiểm tra.
 *   node tools/ai/dung-bo-du-lieu.cjs [--chi-kiem-tra]
 */
const fs = require('node:fs');
const path = require('node:path');
const { LABELS, fold, docTep } = require('./doc-du-lieu.cjs');

const ROOT = path.resolve(__dirname, '../..');
const DIR = path.join(ROOT, 'data/training/v0.2');
const OUT = path.join(ROOT, 'data/training/intent-dataset-v0.2.json');
const NGUONG_GIONG = 0.7;
const SO_PHAN = 5;

const tuVung = (q) => new Set(fold(q).split(' '));
function doGiong(a, b) {
  let chung = 0;
  for (const w of a) if (b.has(w)) chung += 1;
  return chung / (a.size + b.size - chung);
}
// Dữ liệu cá nhân không được lọt vào bộ huấn luyện.
const CA_NHAN = /\d{9,}|[\w.]+@[\w.]+\.\w+/;

function dung() {
  const loi = [];
  const rows = fs.readdirSync(DIR).filter((f) => /^huan-luyen-.*\.txt$/.test(f)).sort()
    .flatMap((f) => docTep(path.join(DIR, f)).map((r) => ({ ...r, file: f })));
  const eval100 = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/eval100/questions_100.json'), 'utf8'));
  const kiemTra = [
    ...fs.readdirSync(DIR).filter((f) => /^kiem-tra-.*\.txt$/.test(f)).flatMap((f) => docTep(path.join(DIR, f)).map((r) => r.question)),
    ...(Array.isArray(eval100) ? eval100 : eval100.questions).map((r) => r.question),
  ].map((q) => ({ q, tu: tuVung(q) }));

  const daCo = new Map();
  for (const r of rows) {
    const k = fold(r.question);
    const noi = `${r.file}:${r.line}`;
    if (daCo.has(k)) loi.push(`${noi} trùng với ${daCo.get(k)}: ${r.question}`);
    daCo.set(k, noi);
    if (CA_NHAN.test(r.question)) loi.push(`${noi} có thể chứa số điện thoại, số giấy tờ hoặc email`);
    const tu = tuVung(r.question);
    const giong = kiemTra.find((t) => doGiong(tu, t.tu) >= NGUONG_GIONG);
    if (giong) loi.push(`${noi} quá giống câu kiểm tra "${giong.q}": ${r.question}`);
  }
  const dem = Object.fromEntries(LABELS.map((l) => [l, 0]));
  const data = rows.map((r, i) => {
    dem[r.label] += 1;
    return { id: `GS2-${String(i + 1).padStart(4, '0')}`, question: r.question, intent_label: r.label, topic_code: r.topic, topic: r.desc, fold: dem[r.label] % SO_PHAN };
  });
  return { data, dem, loi };
}

if (require.main === module) {
  const { data, dem, loi } = dung();
  console.log('Số câu:', data.length, dem, '· chủ đề:', new Set(data.map((r) => r.topic_code)).size);
  if (loi.length) {
    console.error(`DỪNG: ${loi.length} lỗi\n` + loi.join('\n'));
    process.exitCode = 1;
  } else if (!process.argv.includes('--chi-kiem-tra')) {
    fs.writeFileSync(OUT, JSON.stringify(data, null, 1) + '\n', 'utf8');
    console.log('Đã ghi', path.relative(ROOT, OUT));
  }
}
module.exports = { dung };
