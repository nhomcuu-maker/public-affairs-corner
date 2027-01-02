'use strict';
/**
 * Chấm AI trên bộ kiểm tra độc lập (data/training/v0.2/kiem-tra-*.txt).
 * Không cần SQL, không cần Ollama, không ghi dữ liệu.
 *   node tools/ai/danh-gia-bo-kiem-tra.cjs            tóm tắt
 *   node tools/ai/danh-gia-bo-kiem-tra.cjs --chi-tiet liệt kê từng câu sai
 */
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const { docTep } = require('./doc-du-lieu.cjs');

const ROOT = path.resolve(__dirname, '../..');
const CAC_BO = ['kiem-tra-doc-lap.txt', 'kiem-tra-mu-lan-2.txt'];

function load(rel, deps = {}) {
  const code = ts.transpileModule(fs.readFileSync(path.join(ROOT, rel), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, experimentalDecorators: true },
  }).outputText;
  const m = { exports: {} };
  new Function('require', 'module', 'exports', code)((n) => {
    if (!(n in deps)) throw new Error('Import ngoài dự kiến: ' + n);
    return deps[n];
  }, m, m.exports);
  return m.exports;
}

function taoTroLy() {
  const search = load('src/search/search.logic.ts');
  const logic = load('src/assistant/assistant.logic.ts', { '../search/search.logic': search });
  const classifier = load('src/assistant/intent-classifier.ts', { fs, path });
  const triage = load('src/assistant/assistant.triage.ts', { '../search/search.logic': search });
  const { AssistantService } = load('src/assistant/assistant.service.ts', {
    '@nestjs/common': { Injectable: () => (x) => x, Logger: class { warn() {} log() {} debug() {} }, ServiceUnavailableException: class extends Error {} },
    '../search/search.service': { SearchService: class {} },
    './assistant.logic': logic, './assistant.triage': triage, ...require('../lib/assistant-extras.cjs').assistantModules,
    './assistant.catalog': { catalogEvidence: () => [] },
    './conversation-store.service': {}, './intent-classifier': classifier,
  });
  // Kho rỗng: chỉ đo việc hiểu câu hỏi và định tuyến, không đo nội dung trả lời.
  const svc = new AssistantService({
    search: async ({ q }) => {
      const a = search.analyze(q);
      return { retrieval: 'MOCK', intent: a.intent, urgentSafety: a.urgentSafety, missingInformation: [], results: [], related: [], links: [] };
    },
    excerptsForAssistant: async () => new Map(),
  });
  return { svc, classify: classifier.classifyIntent };
}

/** Định tuyến đúng = người dân được đưa vào đúng luồng xử lý. */
function dungLuong(nhan, res) {
  if (nhan === 'OUT_OF_SCOPE') return res.status === 'OUT_OF_SCOPE';
  if (nhan === 'CLARIFY') return res.status === 'NEEDS_CLARIFICATION';
  if (nhan === 'SCAM') return res.intent === 'SAFETY';
  return res.status !== 'OUT_OF_SCOPE' && res.status !== 'NEEDS_CLARIFICATION' && res.status !== 'SAFETY_GUIDANCE';
}

async function danhGia(tep) {
  const { svc, classify } = taoTroLy();
  const rows = docTep(path.join(ROOT, 'data/training/v0.2', tep));
  const out = [];
  for (const r of rows) {
    const p = classify(r.question);
    const res = await svc.ask({ question: r.question }, false);
    out.push({ ...r, doan: p && p.label, tinCay: p && p.confidence, status: res.status, intent: res.intent,
      dungNhan: !!p && p.label === r.label, dungLuong: dungLuong(r.label, res) });
  }
  return out;
}

const tyLe = (a, k) => `${a.filter((x) => x[k]).length}/${a.length} (${((100 * a.filter((x) => x[k]).length) / a.length).toFixed(1)}%)`;

if (require.main === module) {
  (async () => { for (const tep of CAC_BO) {
    const rows = await danhGia(tep);
    console.log('\n== ' + tep);
    console.log('NHÃN           MÔ HÌNH ĐOÁN ĐÚNG     ĐI ĐÚNG LUỒNG');
    for (const l of ['LEGAL', 'ADMIN', 'SCAM', 'CLARIFY', 'OUT_OF_SCOPE']) {
      const s = rows.filter((r) => r.label === l);
      console.log(l.padEnd(14), tyLe(s, 'dungNhan').padEnd(21), tyLe(s, 'dungLuong'));
    }
    console.log('TỔNG'.padEnd(14), tyLe(rows, 'dungNhan').padEnd(21), tyLe(rows, 'dungLuong'));
    if (process.argv.includes('--chi-tiet')) {
      for (const r of rows.filter((x) => !x.dungNhan || !x.dungLuong)) {
        console.log(`${r.dungLuong ? '  ' : 'X '}[${r.label}] ${r.question} -> ${r.doan} ${r.tinCay} | ${r.status}/${r.intent}`);
      }
    }
  } })().catch((e) => { console.error(e); process.exitCode = 1; });
}
module.exports = { danhGia, taoTroLy };
