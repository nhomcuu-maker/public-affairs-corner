'use strict';
/**
 * Chạy các tình huống hội thoại trong data/training/v0.2/tinh-huong.json qua trợ lý (kho rỗng, không SQL, không Ollama).
 * Tình huống có trường "chuaDat" là lỗi đã biết: vẫn in ra, và báo lỗi nếu đã đạt mà quên gỡ dấu.
 */
const fs = require('node:fs');
const path = require('node:path');
const { taoTroLy } = require('./ai/danh-gia-bo-kiem-tra.cjs');
const { dung } = require('./ai/dung-bo-du-lieu.cjs');

(async () => {
  const { loi: loiDuLieu } = dung();
  if (loiDuLieu.length) throw new Error('Bộ dữ liệu huấn luyện có lỗi:\n' + loiDuLieu.join('\n'));

  const ds = JSON.parse(fs.readFileSync(path.join(__dirname, '../data/training/v0.2/tinh-huong.json'), 'utf8'));
  const { svc } = taoTroLy();
  let dat = 0, chuaDat = 0, hong = 0;
  for (const t of ds) {
    const r = await svc.ask({ question: t.luot.at(-1), history: t.luot.slice(0, -1) }, false);
    const chu = [r.answer.summary, ...r.answer.conditions, ...r.answer.nextSteps, ...r.answer.warnings].join(' ');
    const loi = [];
    if (!t.status.includes(r.status)) loi.push(`status=${r.status}`);
    if (t.intent && r.intent !== t.intent) loi.push(`intent=${r.intent}`);
    if (t.phaiCo && !new RegExp(t.phaiCo, 'i').test(chu)) loi.push('thiếu: ' + t.phaiCo);
    if (t.camCo && new RegExp(t.camCo, 'i').test(chu)) loi.push('có nội dung cấm: ' + t.camCo);
    if (!loi.length && !t.chuaDat) { dat += 1; continue; }
    if (loi.length && t.chuaDat) { chuaDat += 1; console.log(`CHƯA ĐẠT (đã biết) ${t.ma} ${t.ten}: ${t.chuaDat}`); continue; }
    hong += 1;
    console.error(`HỎNG ${t.ma} ${t.ten}: ${loi.join('; ') || 'đã đạt, hãy gỡ "chuaDat"'}\n     ${chu.slice(0, 220)}`);
  }
  console.log(`TÌNH HUỐNG HỘI THOẠI: ${dat}/${ds.length} đạt, ${chuaDat} lỗi đã biết, ${hong} hỏng`);
  if (hong) process.exitCode = 1;
})().catch((e) => { console.error(e); process.exitCode = 1; });
