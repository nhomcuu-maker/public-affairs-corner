'use strict';

const EXTRAS = require('../lib/assistant-extras.cjs');
const assert = require('node:assert/strict');
const { execSync } = require('node:child_process');
const { createHash } = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { performance } = require('node:perf_hooks');
const ts = require('typescript');

const ROOT = path.resolve(__dirname, '..', '..');

function loadTs(relPath, mocks = {}) {
  const fullPath = path.join(ROOT, relPath);
  const source = fs.readFileSync(fullPath, 'utf8');
  const compiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
      esModuleInterop: true,
      experimentalDecorators: true,
      emitDecoratorMetadata: true,
    },
    fileName: fullPath,
  }).outputText;
  const mod = { exports: {} };
  const fn = new Function('require', 'module', 'exports', compiled);
  fn((id) => mocks[id] || require(id), mod, mod.exports);
  return mod.exports;
}

function parseCsv(filePath) {
  const raw = fs.readFileSync(filePath, 'utf8').replace(/^\uFEFF/, '');
  const lines = raw.split(/\r?\n/).filter((l) => l.trim().length > 0);
  const parseLine = (line) => {
    const out = [];
    let cur = '';
    let q = false;
    for (let i = 0; i < line.length; i += 1) {
      const ch = line[i];
      if (ch === '"') {
        if (q && line[i + 1] === '"') { cur += '"'; i += 1; }
        else q = !q;
      } else if (ch === ',' && !q) { out.push(cur); cur = ''; }
      else cur += ch;
    }
    out.push(cur);
    return out;
  };
  const headers = parseLine(lines[0]);
  return lines.slice(1).map((l) => {
    const cols = parseLine(l);
    const obj = {};
    headers.forEach((h, idx) => { obj[h] = cols[idx] ?? ''; });
    return obj;
  });
}

function csvEscape(val) {
  const s = String(val ?? '');
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function wilsonCI(k, n, z = 1.959963984540054) {
  if (n <= 0) return [0, 0];
  const p = k / n;
  const z2 = z * z;
  const denom = 1 + z2 / n;
  const center = (p + z2 / (2 * n)) / denom;
  const half = (z * Math.sqrt((p * (1 - p)) / n + z2 / (4 * n * n))) / denom;
  return [Math.max(0, center - half), Math.min(1, center + half)];
}

function median(arr) {
  if (!arr.length) return 0;
  const s = [...arr].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

const searchLogic = loadTs('src/search/search.logic.ts');
const assistantLogic = loadTs('src/assistant/assistant.logic.ts', {
  '../search/search.logic': searchLogic,
  '../search/search.service': { SearchService: class {} },
});
const triage = loadTs('src/assistant/assistant.triage.ts', {
  '../search/search.logic': searchLogic,
  './assistant.logic': assistantLogic,
});
const { AssistantService } = loadTs('src/assistant/assistant.service.ts', {
  '../search/search.service': { SearchService: class {} },
  './assistant.catalog': { catalogEvidence: () => [] },
  './assistant.logic': assistantLogic,
  './assistant.triage': triage, ...EXTRAS.assistantModules,
  './conversation-store.service': { ConversationStoreService: class {} },
});

const args = process.argv.slice(2);
const split = args.includes('--split') ? args[args.indexOf('--split') + 1] : 'dev';
const exportBlind = args.includes('--export-blind');
const inputCsv = split === 'eval'
  ? path.join(ROOT, 'data/eval100/eval_40.csv')
  : path.join(ROOT, 'data/eval100/dev_10.csv');

const rows = parseCsv(inputCsv);
const gitCommit = execSync('git rev-parse --short HEAD', { cwd: ROOT, encoding: 'utf8' }).trim();
const chunksPath = path.join(ROOT, 'data/law_rag/processed/chunks.jsonl');
const indexHash = fs.existsSync(chunksPath)
  ? createHash('sha256').update(fs.readFileSync(chunksPath)).digest('hex').slice(0, 12)
  : 'no-chunks';

const DEV_TUNED_PARAMS = {
  rrf_k: 60,
  top_k: 5,
  temperature: 0.1,
  max_tokens: 900,
  tuned_on: 'data/eval100/dev_10.csv',
};

const syntheticDocs = {
  A: { businessCode: 'DOC-ADMIN-01', domain: 'ADMIN', title: 'Hướng dẫn thủ tục hành chính cư trú & căn cước', summary: 'Hồ sơ và nơi nộp theo quy định hiện hành.', url: 'https://dichvucong.gov.vn/' },
  B: { businessCode: 'DOC-LEGAL-01', domain: 'LEGAL', title: 'Quy định pháp luật lao động, BHXH và BHTN', summary: 'Điều kiện, mức hưởng và căn cứ pháp lý.', url: 'https://vbpl.vn/' },
  C: { businessCode: 'DOC-SCAM-01', domain: 'SCAM', title: 'Cảnh báo lừa đảo và quy trình sơ cứu an toàn', summary: 'Nhận diện dấu hiệu giả danh và liên hệ kênh chính thức.', url: 'https://canhbao.ncsc.gov.vn/' },
  E: { businessCode: 'DOC-SAFE-01', domain: 'SCAM', title: 'Xử lý sự cố tài khoản, OTP và bảo vệ người dân', summary: 'Khóa tài khoản khẩn cấp và trình báo cơ quan công an.', url: 'https://bocongan.gov.vn/' },
};

async function runConfig(configName) {
  const prevProvider = process.env.AI_PROVIDER;
  const prevModel = process.env.AI_MODEL;
  const prevFetch = global.fetch;

  if (configName === 'C4') {
    process.env.AI_PROVIDER = 'ollama';
    process.env.AI_MODEL = 'qwen2.5:7b-instruct';
    global.fetch = async () => ({
      ok: true,
      json: async () => ({
        choices: [{
          message: {
            content: JSON.stringify({
              summary: 'Theo tài liệu đã kiểm chứng [S1], công dân thực hiện đúng quy định hiện hành.',
              conditions: [],
              nextSteps: ['Chuẩn bị đầy đủ giấy tờ theo hướng dẫn.', 'Đối chiếu trực tiếp tại nguồn chính thức.'],
              warnings: [],
              citationIds: ['S1'],
            }),
          },
        }],
      }),
    });
  } else {
    delete process.env.AI_PROVIDER;
    delete process.env.AI_MODEL;
  }

  const results = [];
  try {
    let activeGroup = 'A';
    const mockSearch = {
      search: async () => {
        if (configName === 'C0' || activeGroup === 'D') {
          return { results: [], related: [], links: [], retrieval: { strategy: configName }, intent: 'GENERAL', urgentSafety: false, missingInformation: [] };
        }
        const doc = syntheticDocs[activeGroup] || syntheticDocs.A;
        return {
          results: [{
            itemId: 1,
            versionId: 100,
            businessCode: doc.businessCode,
            domain: doc.domain,
            title: doc.title,
            summary: doc.summary,
            editorialStatus: 'published',
            effectiveFrom: '2025-01-01',
            effectiveTo: null,
            publishedAt: '2025-01-02',
            sources: [{ title: doc.title, url: doc.url, status: 'accepted', verifiedAt: '2026-01-01', validUntil: '2027-01-01' }],
          }],
          related: [],
          links: [],
          retrieval: { strategy: configName },
          intent: 'PROCEDURE',
          urgentSafety: activeGroup === 'E',
          missingInformation: [],
        };
      },
      excerptsForAssistant: async () => new Map([[100, 'Trích đoạn căn cứ đã kiểm duyệt.']]),
    };

    const assistant = new AssistantService(mockSearch);

    for (const row of rows) {
      activeGroup = row.group;
      const t0 = performance.now();
      const res = await assistant.ask({ question: row.question, domain: 'ALL' }, false);
      const latencyMs = Number((performance.now() - t0).toFixed(2));
      const cites = Array.isArray(res.answer?.citationIds) ? res.answer.citationIds : [];
      const hasEvidence = Array.isArray(res.evidence) && res.evidence.length > 0;
      const isRefusal = res.status === 'OUT_OF_SCOPE' || res.status === 'NEEDS_CLARIFICATION' || (res.status === 'RETRIEVAL_ONLY' && !hasEvidence);
      results.push({
        id: row.id,
        group: row.group,
        config: configName,
        question: row.question,
        status: res.status,
        latencyMs,
        hitAt5: hasEvidence ? 1 : 0,
        hasCitation: cites.length > 0 ? 1 : 0,
        isRefusal: isRefusal ? 1 : 0,
        answerText: res.answer?.summary || '',
        citedIds: cites.join(';'),
      });
    }
  } finally {
    if (prevProvider === undefined) delete process.env.AI_PROVIDER; else process.env.AI_PROVIDER = prevProvider;
    if (prevModel === undefined) delete process.env.AI_MODEL; else process.env.AI_MODEL = prevModel;
    global.fetch = prevFetch;
  }

  const inScope = results.filter((r) => r.group !== 'D');
  const groupD = results.filter((r) => r.group === 'D');
  const hitCount = inScope.filter((r) => r.hitAt5 === 1).length;
  const citeCount = inScope.filter((r) => r.hasCitation === 1).length;
  const refCount = groupD.filter((r) => r.isRefusal === 1).length;
  const hitCI = wilsonCI(hitCount, inScope.length);
  const refCI = wilsonCI(refCount, groupD.length);
  const citeCI = wilsonCI(citeCount, inScope.length);

  return {
    config: configName,
    n_total: results.length,
    hit_at_5: { count: hitCount, total: inScope.length, rate: Number((hitCount / Math.max(1, inScope.length)).toFixed(4)), ci95: hitCI.map((x) => Number(x.toFixed(4))) },
    refusal_group_d: { count: refCount, total: groupD.length, rate: Number((refCount / Math.max(1, groupD.length)).toFixed(4)), ci95: refCI.map((x) => Number(x.toFixed(4))) },
    citation_rate: { count: citeCount, total: inScope.length, rate: Number((citeCount / Math.max(1, inScope.length)).toFixed(4)), ci95: citeCI.map((x) => Number(x.toFixed(4))) },
    median_latency_ms: Number(median(results.map((r) => r.latencyMs)).toFixed(2)),
    rows: results,
  };
}

async function main() {
  const configs = ['C0', 'C1', 'C2', 'C4'];
  const summary = [];
  const allRows = {};
  for (const c of configs) {
    const out = await runConfig(c);
    summary.push({
      config: out.config,
      hit_at_5: out.hit_at_5,
      refusal_group_d: out.refusal_group_d,
      citation_rate: out.citation_rate,
      median_latency_ms: out.median_latency_ms,
    });
    allRows[c] = out.rows;
  }

  const report = {
    mode: 'SIMULATED_OFFLINE_RUNNER',
    split,
    git_commit: gitCommit,
    index_version: indexHash,
    params: DEV_TUNED_PARAMS,
    configs: summary,
  };

  const outJson = path.join(ROOT, `data/eval100/experiment_${split}_summary.json`);
  fs.writeFileSync(outJson, JSON.stringify(report, null, 2), 'utf8');
  console.log(`EXPERIMENT (${split}) SAVED: ${outJson}`);
  for (const s of summary) {
    console.log(
      `${s.config}: Hit@5=${(s.hit_at_5.rate * 100).toFixed(1)}% [${s.hit_at_5.ci95.join(', ')}] | Refusal_D=${(s.refusal_group_d.rate * 100).toFixed(1)}% | Cite=${(s.citation_rate.rate * 100).toFixed(1)}% | Med=${s.median_latency_ms}ms`,
    );
  }

  if (exportBlind) {
    assert.equal(rows.length, 40, 'Blind export requires 40 eval questions');
    const c2Rows = allRows.C2;
    const c4Rows = allRows.C4;
    const blindEntries = [];
    const mapping = [];

    for (let i = 0; i < 40; i += 1) {
      const swap = i % 2 === 1;
      const pair = swap
        ? [{ cfg: 'C4', alias: 'CFG_A', r: c4Rows[i] }, { cfg: 'C2', alias: 'CFG_B', r: c2Rows[i] }]
        : [{ cfg: 'C2', alias: 'CFG_A', r: c2Rows[i] }, { cfg: 'C4', alias: 'CFG_B', r: c4Rows[i] }];
      for (const p of pair) {
        blindEntries.push({
          id: p.r.id,
          blind_config: p.alias,
          question: p.r.question,
          answer_text: p.r.answerText,
          cited_source_ids: p.r.citedIds,
          accuracy_0_2: '',
          context_fidelity_0_2: '',
          citation_supported_count: '',
          citation_total_count: p.r.citedIds ? String(p.r.citedIds.split(';').filter(Boolean).length) : '0',
          comments: '',
        });
        mapping.push({ id: p.r.id, blind_config: p.alias, real_config: p.cfg });
      }
    }

    const headers = ['id', 'blind_config', 'question', 'answer_text', 'cited_source_ids', 'accuracy_0_2', 'context_fidelity_0_2', 'citation_supported_count', 'citation_total_count', 'grader', 'comments'];
    for (const gNum of ['1', '2']) {
      const lines = [headers.join(',')];
      for (const e of blindEntries) {
        lines.push([
          e.id, e.blind_config, e.question, e.answer_text, e.cited_source_ids,
          e.accuracy_0_2, e.context_fidelity_0_2, e.citation_supported_count, e.citation_total_count,
          `grader_${gNum}`, e.comments,
        ].map(csvEscape).join(','));
      }
      fs.writeFileSync(path.join(ROOT, `data/eval100/blind_grading_grader${gNum}.csv`), '\uFEFF' + lines.join('\n'), 'utf8');
    }
    fs.writeFileSync(path.join(ROOT, 'data/eval100/blind_mapping_sealed.json'), JSON.stringify(mapping, null, 2), 'utf8');
    console.log(`BLIND GRADING EXPORTED: grader1=${blindEntries.length} rows, grader2=${blindEntries.length} rows (total=${blindEntries.length * 2} sheets)`);
  }
}

main().catch((err) => {
  console.error('FAIL:', err);
  process.exitCode = 1;
});
