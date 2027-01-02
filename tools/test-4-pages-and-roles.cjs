'use strict';

const EXTRAS = require('./lib/assistant-extras.cjs');
const assert = require('node:assert/strict');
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
      lateralOne: (s) => s,
    }),
  },
});
const { SearchService } = loadTsModule('src/search/search.service.ts', {
  '../database/db-types': { BigInt: 'bigint' },
  '../database/database.service': { DatabaseService: class {} },
  '../search/search.logic': searchLogic,
  '../procedures/procedures.queries': queries,
  './search.logic': searchLogic, ...EXTRAS.searchModules, '../search/search.logic': searchLogic,
});
const { ContentService } = loadTsModule('src/content/content.service.ts', {
  '../database/db-types': { BigInt: 'bigint', NVarChar: () => 'nvarchar' },
  '../database/database.service': { DatabaseService: class {} },
  '../search/search.logic': searchLogic,
  '../procedures/procedures.queries': queries,
});

async function run() {
  // 1. Scam page checks
  const scamHtml = fs.readFileSync(path.join(ROOT, 'public/canh-bao-lua-dao.html'), 'utf8');
  const scamJs = fs.readFileSync(path.join(ROOT, 'public/js/gds-scam-references.js'), 'utf8');
  assert.ok(scamHtml.includes('scamPublishedMount'));
  assert.ok(scamHtml.includes('data-scam-category'));
  assert.ok(scamJs.includes('Cảnh báo mới từ cơ quan chức năng'));
  assert.ok(scamJs.includes('Đọc bài gốc'));
  console.log('1. SCAM PAGE CHECKS: PASS');

  // 2. Document page validity, replacement notice & cross-domain related items across 3 domains
  const liveJs = fs.readFileSync(path.join(ROOT, 'public/js/gds-live.js'), 'utf8');
  assert.ok(liveJs.includes('Trạng thái hiệu lực:'));
  assert.ok(liveJs.includes('gds-validity-notice'));
  assert.ok(liveJs.includes('Liên quan (Luật ↔ Thủ tục ↔ Lừa đảo)'));

  for (const dom of ['LEGAL', 'ADMIN', 'SCAM']) {
    const contentSvc = new ContentService({
      dialect: {
        isPg: true,
        boolTrue: 'TRUE',
        now: 'NOW()',
        top1Head: '',
        limit1Tail: 'LIMIT 1',
        tbl: (n) => n,
        lateralOne: (a, s) => `LEFT JOIN LATERAL (${s}) AS ${a} ON TRUE`,
      },
      request: () => ({
        input() { return this; },
        query: async (sqlText) => {
          if (/FROM knowledge_item AS ki/i.test(sqlText)) {
            return {
              recordset: [{
                businessCode: `${dom}-01`,
                domain: dom,
                kind: dom === 'ADMIN' ? 'procedure' : 'article',
                versionId: 10,
                title: `Tài liệu ${dom}`,
                summary: `Tóm tắt ${dom}`,
                bodyMarkdown: 'Nội dung',
              }],
            };
          }
          if (/FROM knowledge_basis_document kbd/i.test(sqlText)) {
            return {
              recordset: [{
                validityStatus: 'het_hieu_luc',
                newDocNumber: '99/2026/NĐ-CP',
                newTitle: 'Nghị định thay thế',
                relationKind: 'thay_the',
                effectiveOn: '2026-07-01',
              }],
            };
          }
          if (/FROM knowledge_version kv1/i.test(sqlText)) {
            return {
              recordset: [
                { businessCode: 'LEGAL-01', domain: 'LEGAL', title: 'Luật liên quan', relationKind: 'can_cu' },
                { businessCode: 'ADMIN-01', domain: 'ADMIN', title: 'Thủ tục liên quan', relationKind: 'huong_dan' },
                { businessCode: 'SCAM-01', domain: 'SCAM', title: 'Cảnh báo liên quan', relationKind: 'canh_bao' },
              ],
            };
          }
          return { recordset: [] };
        },
      }),
    });
    const det = await contentSvc.detail(`${dom}-01`);
    assert.equal(det.validity.status, 'het_hieu_luc');
    assert.match(det.validity.notice || '', /hết hiệu lực hoặc được thay thế/);
    assert.equal(det.validity.relatedDocuments[0].documentNumber, '99/2026/NĐ-CP');
    assert.equal(det.relatedItems.length, 3);
  }
  console.log('2. DOCUMENT PAGE (3 DOMAINS VALIDITY + REPLACED + RELATED): PASS');

  // 3. Search typos/abbreviations + domain & validity filters across all 3 domains
  const searchHtml = fs.readFileSync(path.join(ROOT, 'public/tim-kiem-tri-thuc.html'), 'utf8');
  const searchJs = fs.readFileSync(path.join(ROOT, 'public/js/gds-search.js'), 'utf8');
  assert.ok(searchHtml.includes('id="validity"'));
  assert.ok(searchJs.includes('validity'));

  const normQuery = searchLogic.normalizeForSearch('dki tam tru voi cccd va bhtn bi lua dao');
  assert.ok(normQuery.includes('dang ky') || normQuery.includes('can cuoc'));

  const mockSearchDb = {
    dialect: {
      isPg: true, boolTrue: 'TRUE', now: 'NOW()', vnDate: 'CURRENT_DATE',
      top1Head: '', limit1Tail: 'LIMIT 1', topHead: () => '', limitTail: (n) => `LIMIT ${n}`,
      tbl: (n) => n, lateralOne: (s) => s,
    },
    request: () => ({
      input() { return this; },
      query: async (sqlText) => {
        if (/WITH eligible AS/i.test(sqlText)) {
          return {
            recordset: [
              { itemId: 1, versionId: 101, businessCode: 'L1', domain: 'LEGAL', title: 'Quy định bảo hiểm thất nghiệp BHTN', summary: 'Luật việc làm', sample: 'bhtn trợ cấp thất nghiệp', editorialStatus: 'published' },
              { itemId: 2, versionId: 102, businessCode: 'A1', domain: 'ADMIN', title: 'Thủ tục cấp thẻ căn cước CCCD', summary: 'Nộp hồ sơ công an', sample: 'cccd căn cước tạm trú', editorialStatus: 'published' },
              { itemId: 3, versionId: 103, businessCode: 'S1', domain: 'SCAM', title: 'Cảnh báo lừa đảo giả danh BHTN', summary: 'Chiếm đoạt tiền', sample: 'lừa đảo bhtn cccd', editorialStatus: 'published' },
            ],
          };
        }
        if (/FROM knowledge_basis_document/i.test(sqlText)) {
          return {
            recordset: [
              { versionId: 101, validityStatus: 'het_hieu_luc_mot_phan', newDocNumber: '11/2026/QH15', newTitle: 'Luật sửa đổi', relationKind: 'sua_doi' },
              { versionId: 102, validityStatus: 'con_hieu_luc' },
            ],
          };
        }
        return { recordset: [] };
      },
    }),
  };
  const searchSvc = new SearchService(mockSearchDb);
  const allRes = await searchSvc.search({ q: 'bhtn cccd lua dao', domain: 'ALL', validity: 'ALL', limit: '10' }, false);
  assert.deepEqual(new Set(allRes.results.map((r) => r.domain)), new Set(['LEGAL', 'ADMIN', 'SCAM']));
  const partialRes = await searchSvc.search({ q: 'bhtn cccd lua dao', domain: 'ALL', validity: 'het_hieu_luc_mot_phan', limit: '10' }, false);
  assert.deepEqual(partialRes.results.map((r) => r.businessCode), ['L1']);
  console.log('3. SEARCH (TYPOS/ABBR + 3 DOMAINS + VALIDITY FILTER): PASS');

  // 4. Admin page: reviewTrack filter, post-review list, role separation
  const adminHtml = fs.readFileSync(path.join(ROOT, 'public/admin.html'), 'utf8');
  const adminJs = fs.readFileSync(path.join(ROOT, 'public/js/gds-admin.js'), 'utf8');
  assert.ok(adminHtml.includes('name="reviewTrack"'));
  assert.ok(adminHtml.includes('nhanh'));
  assert.ok(adminHtml.includes('xac_minh'));
  assert.ok(adminHtml.includes('postReviewList'));
  assert.ok(adminJs.includes('/api/admin/post-review-report'));
  // Thiết kế 21/12/2026: Quản trị không nhập/duyệt/công bố; menu ẩn theo vai trò; chỉ Quản trị cao nhất thấy Tài khoản.
  assert.ok(adminJs.includes("const isWriter = hasAnyRole('editor');"));
  assert.ok(adminJs.includes("const isReviewer = hasAnyRole('reviewer');"));
  assert.ok(adminJs.includes("const isPublisher = hasAnyRole('publisher');"));
  assert.ok(adminJs.includes("if (sec === 'users' || sec === 'system') return canManageUsers();"));
  assert.ok(adminJs.includes("hasAnyRole('publisher', 'admin')"), 'gỡ công bố khẩn cấp vẫn cho admin');
  console.log('4. ADMIN PAGE (TRACK QUEUES + POST-REVIEW + ROLES): PASS');
}

run().catch((err) => {
  console.error('FAIL:', err);
  process.exitCode = 1;
});
