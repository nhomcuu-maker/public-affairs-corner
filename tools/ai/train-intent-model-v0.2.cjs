'use strict';
/**
 * Huấn luyện mô hình phân loại ý định v0.2 (hồi quy logistic 5 nhãn), chạy bằng Node, không cần GPU.
 * Cấu hình được chọn bằng kiểm định chéo 5 phần trên dữ liệu huấn luyện; bộ kiểm tra độc lập KHÔNG tham gia.
 *   node tools/ai/train-intent-model-v0.2.cjs [--thu]   (--thu: chỉ in kết quả, không ghi mô hình)
 */
const fs = require('node:fs');
const path = require('node:path');
const { LABELS, fold, docTep } = require('./doc-du-lieu.cjs');
const { dung } = require('./dung-bo-du-lieu.cjs');

const ROOT = path.resolve(__dirname, '../..');
const DIR = path.join(ROOT, 'data/training');
const MODEL = path.join(DIR, 'intent-model.json');

// PHẢI giống hệt extractFeatures trong src/assistant/intent-classifier.ts.
function extractFeatures(text) {
  const folded = fold(text);
  if (!folded) return [];
  const words = folded.split(' ').filter(Boolean);
  const feats = [];
  for (let i = 0; i < words.length; i++) {
    feats.push('w:' + words[i]);
    if (i + 1 < words.length) feats.push('b:' + words[i] + '_' + words[i + 1]);
    if (i + 2 < words.length) feats.push('t:' + words[i] + '_' + words[i + 1] + '_' + words[i + 2]);
  }
  const padded = ` ${folded} `;
  for (let n = 4; n <= 5; n++) for (let i = 0; i <= padded.length - n; i++) {
    const gram = padded.slice(i, i + n);
    if (gram.trim().length >= 3) feats.push('c:' + gram);
  }
  return feats;
}

// Biến thể viết tắt chỉ sinh từ câu huấn luyện. Không cần biến thể bỏ dấu: đặc trưng đã bỏ dấu sẵn.
const VIET_TAT = [[/\bbao hiem xa hoi\b/g, 'bhxh'], [/\bbao hiem y te\b/g, 'bhyt'], [/\bcan cuoc\b/g, 'cccd'], [/\bkhong\b/g, 'ko'],
  [/\bduoc\b/g, 'dc'], [/\bcong ty\b/g, 'cty'], [/\btai khoan\b/g, 'tk'], [/\bchuyen khoan\b/g, 'ck'], [/\bdang ky\b/g, 'dk'], [/\btoi\b/g, 'tui'], [/\bgiay to\b/g, 'gto']];
const vietTat = (q) => VIET_TAT.reduce((s, [a, b]) => s.replace(a, b), fold(q));

const softmax = (z) => { const m = Math.max(...z); const e = z.map((v) => Math.exp(v - m)); const s = e.reduce((a, b) => a + b, 0); return e.map((v) => v / s); };

function chuanBi(rows, trongSoCu) {
  const out = [];
  for (const r of rows) {
    const y = LABELS.indexOf(r.intent_label);
    const w = r.cu ? trongSoCu : 1;
    if (!w) continue;
    out.push({ f: extractFeatures(r.question), y, w });
    const v = vietTat(r.question);
    if (!r.cu && v !== fold(r.question)) out.push({ f: extractFeatures(v), y, w: 0.5 });
  }
  return out;
}

/** AdaGrad, thứ tự xáo bằng hạt giống cố định nên chạy lại cho cùng kết quả. */
function huanLuyen(rows, { l2, trongSoCu, vong = 25 }) {
  const mau = chuanBi(rows, trongSoCu);
  const id = new Map();
  const X = mau.map((m) => {
    const c = new Map();
    for (const f of m.f) { if (!id.has(f)) id.set(f, id.size); const k = id.get(f); c.set(k, (c.get(k) || 0) + 1); }
    const s = 1 / Math.sqrt(m.f.length || 1);
    return { k: [...c.keys()], v: [...c.values()].map((x) => x * s), y: m.y, w: m.w };
  });
  const L = LABELS.length;
  const tong = LABELS.map((_, l) => X.reduce((s, x) => s + (x.y === l ? x.w : 0), 0));
  const tb = tong.reduce((a, b) => a + b, 0) / L;
  const W = new Float64Array(id.size * L), G = new Float64Array(id.size * L).fill(1e-6);
  const b = new Float64Array(L), gb = new Float64Array(L).fill(1e-6);
  let seed = 20261219;
  const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  const order = X.map((_, i) => i);
  for (let t = 0; t < vong; t++) {
    for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)) % (i + 1); [order[i], order[j]] = [order[j], order[i]]; }
    for (const i of order) {
      const x = X[i];
      const z = Array.from(b);
      for (let q = 0; q < x.k.length; q++) for (let l = 0; l < L; l++) z[l] += W[x.k[q] * L + l] * x.v[q];
      const p = softmax(z);
      const w = x.w * Math.min(3, tb / tong[x.y]);
      for (let l = 0; l < L; l++) {
        const e = (p[l] - (l === x.y ? 1 : 0)) * w;
        gb[l] += e * e; b[l] -= 0.1 * e / Math.sqrt(gb[l]);
        for (let q = 0; q < x.k.length; q++) {
          const a = x.k[q] * L + l; const g = e * x.v[q] + l2 * W[a];
          G[a] += g * g; W[a] -= 0.1 * g / Math.sqrt(G[a]);
        }
      }
    }
  }
  return { b: Array.from(b), W, id };
}

function dongGoi(m) {
  const tron = (x) => Number(x.toFixed(2));
  const logLik = Object.fromEntries(LABELS.map((l) => [l, {}]));
  let vocab = 0;
  for (const [f, k] of m.id) {
    let co = false;
    LABELS.forEach((l, i) => { const w = tron(m.W[k * LABELS.length + i]); if (Math.abs(w) >= 0.05) { logLik[l][f] = w; co = true; } });
    if (co) vocab += 1;
  }
  return { version: 'intent-lr-v0.2', labels: LABELS, normalize: true, vocabSize: vocab,
    logPrior: Object.fromEntries(LABELS.map((l, i) => [l, tron(m.b[i])])),
    unkLogLik: Object.fromEntries(LABELS.map((l) => [l, 0])), logLik };
}

function duDoan(model, q) {
  const f = extractFeatures(q);
  const s = 1 / Math.sqrt(f.length || 1);
  const p = softmax(model.labels.map((l) => model.logPrior[l] + s * f.reduce((a, x) => a + (Object.hasOwn(model.logLik[l], x) ? model.logLik[l][x] : 0), 0)));
  const i = p.indexOf(Math.max(...p));
  return { label: model.labels[i], confidence: p[i] };
}

function cham(kq, nhan = LABELS) {
  const perClass = {};
  for (const l of nhan) {
    const tp = kq.filter((r) => r.y === l && r.p === l).length, d = kq.filter((r) => r.p === l).length, t = kq.filter((r) => r.y === l).length;
    const P = d ? tp / d : 0, R = t ? tp / t : 0;
    perClass[l] = { precision: +(P * 100).toFixed(2), recall: +(R * 100).toFixed(2), f1: +(P + R ? (200 * P * R) / (P + R) : 0).toFixed(2) };
  }
  const correct = kq.filter((r) => r.y === r.p).length;
  return { total: kq.length, correct, accuracy: +((correct / kq.length) * 100).toFixed(2), perClass };
}
const chay = (model, rows) => rows.map((r) => { const d = duDoan(model, r.question); return { y: r.intent_label, p: d.label, c: d.confidence, q: r.question }; });

function main() {
  const { data, loi } = dung();
  if (loi.length) throw new Error('Bộ dữ liệu có lỗi, hãy chạy: node tools/ai/dung-bo-du-lieu.cjs');
  const v1 = JSON.parse(fs.readFileSync(path.join(DIR, 'intent-dataset-v0.1.json'), 'utf8'));
  const cu = v1.filter((r) => r.split === 'train').map((r) => ({ ...r, cu: true }));

  let tot = null;
  for (const trongSoCu of [0, 0.1, 0.3]) for (const l2 of [0.0001, 0.001, 0.004]) {
    const kq = [];
    for (let k = 0; k < 5; k++) kq.push(...chay(dongGoi(huanLuyen([...data.filter((r) => r.fold !== k), ...cu], { l2, trongSoCu })), data.filter((r) => r.fold === k)));
    const m = cham(kq);
    const f1 = LABELS.reduce((s, l) => s + m.perClass[l].f1, 0) / LABELS.length;
    console.log(`kiểm định chéo: trọng số dữ liệu cũ=${trongSoCu} l2=${l2} đúng=${m.accuracy}% F1=${f1.toFixed(2)}`);
    if (!tot || f1 > tot.f1) tot = { f1, trongSoCu, l2, m, kq };
  }
  console.log('Chọn:', { trongSoCu: tot.trongSoCu, l2: tot.l2 }, JSON.stringify(tot.m.perClass));
  for (const ng of [0.4, 0.5, 0.6, 0.7, 0.8]) { const s = tot.kq.filter((r) => r.c >= ng); console.log(`  độ tin cậy >= ${ng}: giữ ${s.length}/${tot.kq.length} câu, đúng ${(100 * s.filter((r) => r.y === r.p).length / s.length).toFixed(1)}%`); }
  if (process.argv.includes('--loi')) tot.kq.filter((r) => r.y !== r.p).forEach((r) => console.log(`   ${r.y} -> ${r.p} ${r.c.toFixed(2)} ${r.q}`));

  const model = dongGoi(huanLuyen([...data, ...cu], tot));
  const docKiemTra = (f) => docTep(path.join(DIR, 'v0.2', f)).map((r) => ({ question: r.question, intent_label: r.label }));
  Object.assign(model, { trainedAt: new Date().toISOString(), trainDocs: data.length + (tot.trongSoCu ? cu.length : 0),
    config: { l2: tot.l2, trongSoDuLieuCu: tot.trongSoCu },
    metrics: {
      train: cham(chay(model, data)), validation: tot.m,
      testCore: cham(chay(model, v1.filter((r) => r.split === 'test' && r.data_type === 'core_topic'))),
      testAdversarial3Class: cham(chay(model, v1.filter((r) => r.split === 'test' && r.data_type === 'adversarial' && r.intent_label !== 'CLARIFY'))),
      testAmbiguous: cham(chay(model, v1.filter((r) => r.data_type === 'ambiguous'))),
      testOutOfScope: cham(chay(model, v1.filter((r) => r.data_type === 'out_of_scope'))),
      testDocLap: cham(chay(model, docKiemTra('kiem-tra-doc-lap.txt'))),
      testMuLan2: cham(chay(model, docKiemTra('kiem-tra-mu-lan-2.txt'))),
    } });
  for (const [k, m] of Object.entries(model.metrics)) console.log(k.padEnd(22), `${m.correct}/${m.total} = ${m.accuracy}%`);
  if (process.argv.includes('--thu')) return;
  fs.writeFileSync(MODEL, JSON.stringify(model), 'utf8');
  console.log(`Đã ghi ${path.relative(ROOT, MODEL)} (${(fs.statSync(MODEL).size / 1024).toFixed(0)} KB, ${model.vocabSize} đặc trưng)`);
}
main();
