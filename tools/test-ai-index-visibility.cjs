'use strict';

const EXTRAS = require('./lib/assistant-extras.cjs');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const ROOT = path.resolve(__dirname, '..');

function loadTsModule(relPath, mocks = {}) {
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

const searchLogic = loadTsModule('src/search/search.logic.ts');
const queries = loadTsModule('src/procedures/procedures.queries.ts', {
  '../database/sql-dialect': {
    getDialect: () => ({
      isPg: true,
      now: 'NOW()',
      vnDate: 'CURRENT_DATE',
      tbl: (n) => n,
      lateralOne: (s) => `LEFT JOIN LATERAL (${s}) AS latest ON TRUE`,
    }),
  },
});
const { SearchService } = loadTsModule('src/search/search.service.ts', {
  '../database/db-types': { BigInt: 'bigint' },
  '../database/database.service': { DatabaseService: class {} },
  '../procedures/procedures.queries': queries,
  './search.logic': searchLogic, ...EXTRAS.searchModules,
});

async function runNodeTests() {
  const mockDb = {
    dialect: {
      isPg: true,
      boolTrue: 'TRUE',
      now: 'NOW()',
      vnDate: "(NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date",
      top1Head: '',
      limit1Tail: 'LIMIT 1',
      topHead: () => '',
      limitTail: (n) => `LIMIT ${n}`,
      tbl: (n) => n,
      lateralOne: (s) => `LEFT JOIN LATERAL (${s}) AS latest ON TRUE`,
    },
    request: () => ({
      input() {
        return this;
      },
      query: async (sqlText) => {
        if (/WITH eligible AS/i.test(sqlText)) {
          return {
            recordset: [
              {
                itemId: 1,
                versionId: 101,
                businessCode: 'LEGAL-ACTIVE',
                domain: 'LEGAL',
                category: 'Cư trú',
                title: 'Đăng ký tạm trú hiện hành',
                summary: 'Hướng dẫn đăng ký tạm trú mới nhất.',
                sample: 'Nội dung đăng ký tạm trú.',
                editorialStatus: 'published',
                effectiveFrom: '2025-01-01',
                effectiveTo: null,
                publishedAt: '2025-01-02',
              },
              {
                itemId: 2,
                versionId: 102,
                businessCode: 'LEGAL-DRAFT',
                domain: 'LEGAL',
                category: 'Cư trú',
                title: 'Đăng ký tạm trú bản nháp',
                summary: 'Bản nháp chưa công bố.',
                sample: 'Nội dung bản nháp tạm trú.',
                editorialStatus: 'draft',
                effectiveFrom: '2025-01-01',
                effectiveTo: null,
                publishedAt: null,
              },
              {
                itemId: 3,
                versionId: 103,
                businessCode: 'LEGAL-EXPIRED-DATE',
                domain: 'LEGAL',
                category: 'Cư trú',
                title: 'Đăng ký tạm trú đã hết hạn',
                summary: 'Văn bản hết hiệu lực theo ngày.',
                sample: 'Nội dung hết hạn tạm trú.',
                editorialStatus: 'published',
                effectiveFrom: '2020-01-01',
                effectiveTo: '2024-01-01',
                publishedAt: '2020-01-02',
              },
              {
                itemId: 4,
                versionId: 104,
                businessCode: 'LEGAL-EXPIRED-STATUS',
                domain: 'LEGAL',
                category: 'Cư trú',
                title: 'Đăng ký tạm trú bị thay thế hết hiệu lực',
                summary: 'Văn bản đã bị thay thế.',
                sample: 'Nội dung bị thay thế tạm trú.',
                editorialStatus: 'published',
                effectiveFrom: '2021-01-01',
                effectiveTo: null,
                publishedAt: '2021-01-02',
              },
              {
                itemId: 5,
                versionId: 105,
                businessCode: 'LEGAL-NOT-YET-EFFECTIVE',
                domain: 'LEGAL',
                category: 'Cư trú',
                title: 'Đăng ký tạm trú chưa có hiệu lực',
                summary: 'Văn bản chưa tới ngày hiệu lực.',
                sample: 'Nội dung chưa hiệu lực tạm trú.',
                editorialStatus: 'published',
                effectiveFrom: '2025-01-01',
                effectiveTo: null,
                publishedAt: '2025-01-02',
              },
            ],
            rowsAffected: [5],
          };
        }
        if (/FROM knowledge_basis_document/i.test(sqlText)) {
          return {
            recordset: [
              { versionId: 101, validityStatus: 'con_hieu_luc' },
              { versionId: 104, validityStatus: 'het_hieu_luc' },
              { versionId: 105, validityStatus: 'chua_hieu_luc' },
            ],
            rowsAffected: [3],
          };
        }
        return { recordset: [], rowsAffected: [0] };
      },
    }),
  };

  const svc = new SearchService(mockDb);
  const res = await svc.search({ q: 'đăng ký tạm trú', domain: 'ALL', limit: '10' }, false);
  const codes = res.results.map((r) => r.businessCode);
  assert.deepEqual(codes, ['LEGAL-ACTIVE']);
  console.log('NODE AI INDEX VISIBILITY: 5/5 PASS (only published + effective survives)');
}

function runPythonTests() {
  const pyCode = `
import sys
sys.path.insert(0, 'tools/law_rag')
from bm25_search import BM25Index
from hybrid_search import rrf_fuse

chunks = [
  {'id': 'c_ok', 'title': 'Dang ky tam tru', 'text': 'Huong dan dang ky tam tru hien hanh', 'verified': True, 'editorial_status': 'published', 'validity_status': 'con_hieu_luc'},
  {'id': 'c_draft', 'title': 'Dang ky tam tru', 'text': 'Huong dan dang ky tam tru ban nhap', 'verified': True, 'editorial_status': 'draft', 'validity_status': 'con_hieu_luc'},
  {'id': 'c_exp_status', 'title': 'Dang ky tam tru', 'text': 'Huong dan dang ky tam tru het hieu luc', 'verified': True, 'editorial_status': 'published', 'validity_status': 'het_hieu_luc'},
  {'id': 'c_not_eff', 'title': 'Dang ky tam tru', 'text': 'Huong dan dang ky tam tru chua hieu luc', 'verified': True, 'editorial_status': 'published', 'validity_status': 'chua_hieu_luc'},
  {'id': 'c_exp_date', 'title': 'Dang ky tam tru', 'text': 'Huong dan dang ky tam tru qua han ngay', 'verified': True, 'editorial_status': 'published', 'effective_to': '2024-01-01'},
  {'id': 'c_unver', 'title': 'Dang ky tam tru', 'text': 'Huong dan dang ky tam tru chua xac minh', 'verified': False, 'editorial_status': 'published', 'validity_status': 'con_hieu_luc'},
  {'id': 'c_other', 'title': 'Ho chieu', 'text': 'Thu tuc cap ho chieu pho thong', 'verified': True, 'editorial_status': 'published', 'validity_status': 'con_hieu_luc'},
]

idx = BM25Index(chunks)
res = idx.search('dang ky tam tru', limit=10, only_verified=True)
assert [r['id'] for r in res] == ['c_ok'], f'Unexpected BM25 results: {res}'

lookup = {c['id']: c for c in chunks}
fused = rrf_fuse(
  [{'id': c['id'], 'title': c['title'], 'rank': i + 1, 'verified': c['verified']} for i, c in enumerate(chunks)],
  [],
  limit=10,
  chunk_lookup=lookup,
  only_verified=True,
)
assert [r['id'] for r in fused] == ['c_ok', 'c_other'], f'Unexpected RRF results: {fused}'
print('PYTHON RAG INDEX VISIBILITY: 6/6 PASS (only verified + published + effective survives)')
`;
  const venvPy = path.join(ROOT, '.venv', 'Scripts', 'python.exe');
  const pyBin = fs.existsSync(venvPy) ? venvPy : 'python';
  const out = execFileSync(pyBin, ['-c', pyCode], { cwd: ROOT, encoding: 'utf8' });
  process.stdout.write(out);
}

runNodeTests()
  .then(() => runPythonTests())
  .catch((err) => {
    console.error('FAIL:', err);
    process.exitCode = 1;
  });
