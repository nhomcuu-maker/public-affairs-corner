'use strict';
// Unit tests for Step 2 AutoCheckService — tests every single condition individually.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

const root = path.resolve(__dirname, '..');
const src = fs.readFileSync(path.join(root, 'src/admin/auto-check.service.ts'), 'utf8');
const compiled = ts.transpileModule(src, {
  compilerOptions: {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2022,
    experimentalDecorators: true,
    emitDecoratorMetadata: false,
    esModuleInterop: true,
  },
  fileName: 'auto-check.service.ts',
  reportDiagnostics: true,
});
assert.equal(compiled.diagnostics.filter((d) => d.category === ts.DiagnosticCategory.Error).length, 0);

const stubSql = { BigInt: 'bigint', Date: 'date', NVarChar: () => 'nvarchar' };
const moduleObj = { exports: {} };
vm.runInNewContext(
  compiled.outputText,
  {
    exports: moduleObj.exports,
    module: moduleObj,
    URL,
    require(name) {
      if (name === '@nestjs/common') return { Injectable: () => (t) => t };
      if (name === '../database/db-types') return stubSql;
      if (name === '../database/database.service') return { DatabaseService: class {} };
      throw new Error('Unexpected module: ' + name);
    },
    Reflect: { decorate: (_d, k) => k },
  },
  { filename: 'auto-check.test.transpiled.js' }
);

const { AutoCheckService } = moduleObj.exports;

function makeService(mock = {}) {
  const db = {
    dialect: {
      isPg: false,
      top1Head: 'TOP (1)',
      limit1Tail: '',
      like: 'LIKE',
      tbl: (n) => 'dbo.' + n,
    },
    request() {
      const inputs = {};
      return {
        input(k, _t, v) {
          inputs[k] = v;
          return this;
        },
        async query(q) {
          if (q.includes('FROM dbo.knowledge_item') && mock.dupCode) {
            return { recordset: [{ id: 10 }] };
          }
          if (q.includes('FROM dbo.legal_document') && q.includes('official_status_note') && mock.dupUrl) {
            return { recordset: [{ id: 20, documentNumber: '117/2026/TT-BTC' }] };
          }
          if (q.includes('FROM dbo.knowledge_version') && mock.dupSha) {
            return { recordset: [{ id: 30 }] };
          }
          if (q.includes('FROM dbo.legal_document') && q.includes('document_number = @num') && mock.sameDocNum) {
            return { recordset: [{ id: 40, documentNumber: inputs.num, title: 'Văn bản cũ cùng số hiệu' }] };
          }
          if (q.includes('FROM dbo.legal_document') && q.includes('WHERE id = @tid') && mock.targetDoc) {
            return { recordset: [{ id: 50, documentNumber: '49/2019/QH14', title: 'Luật Xuất cảnh, nhập cảnh' }] };
          }
          return { recordset: [] };
        },
      };
    },
  };
  return new AutoCheckService(db);
}

const VALID_SHA = 'a'.repeat(64);
function validInput(patch = {}) {
  return {
    domainCode: 'LEGAL',
    businessCode: 'ND-123-2026',
    title: 'Nghị định 123/2026/NĐ-CP về hỗ trợ dân sinh',
    summary: 'Tóm tắt phạm vi điều chỉnh và đối tượng áp dụng của nghị định.',
    bodyMarkdown: 'Điều 1. Phạm vi điều chỉnh của văn bản pháp luật dân sinh.',
    documentNumber: '123/2026/NĐ-CP',
    issuingOrganizationId: '4',
    documentKind: 'nghi_dinh',
    issuedOn: '2026-10-01',
    effectiveFrom: '2026-11-01',
    effectiveTo: '2028-11-01',
    sourceUrl: 'https://congbao.chinhphu.vn/van-ban/123-2026',
    sha256: VALID_SHA,
    ...patch,
  };
}

async function run() {
  let count = 0;
  async function test(name, fn) {
    await fn();
    count++;
    console.log(`PASS ${count}: ${name}`);
  }

  await test('Đạt tất cả tiêu chí khi đủ trường hợp lệ', async () => {
    const r = await makeService().evaluate(validInput());
    assert.equal(r.passed, true);
    assert.equal(r.status, 'dat');
    assert.equal(r.reasons.length, 0);
  });

  await test('Chặn URL sai định dạng', async () => {
    const r = await makeService().evaluate(validInput({ sourceUrl: 'khong-phai-url' }));
    assert.equal(r.passed, false);
    assert.ok(r.reasons.some((x) => x.includes('định dạng')));
  });

  await test('Chặn URL không dùng HTTPS (http://)', async () => {
    const r = await makeService().evaluate(validInput({ sourceUrl: 'http://congbao.chinhphu.vn/test' }));
    assert.equal(r.passed, false);
    assert.ok(r.reasons.some((x) => x.includes('HTTPS')));
  });

  await test('Chặn SHA-256 sai định dạng / thiếu độ dài 64 hex', async () => {
    const r = await makeService().evaluate(validInput({ sha256: '1234abcd' }));
    assert.equal(r.passed, false);
    assert.ok(r.reasons.some((x) => x.includes('SHA-256')));
  });

  await test('Chặn thiếu trường bắt buộc và liệt kê lý do', async () => {
    const r = await makeService().evaluate(validInput({ title: '', documentNumber: '', sha256: '' }));
    assert.equal(r.passed, false);
    assert.ok(r.reasons.some((x) => x.includes('Tiêu đề') && x.includes('Số hiệu văn bản') && x.includes('Mã SHA-256')));
  });

  await test('Phát hiện trùng lặp mã nghiệp vụ', async () => {
    const r = await makeService({ dupCode: true }).evaluate(validInput());
    assert.equal(r.passed, false);
    assert.ok(r.reasons.some((x) => x.includes('Trùng lặp mã nghiệp vụ')));
  });

  await test('Phát hiện trùng lặp URL nguồn', async () => {
    const r = await makeService({ dupUrl: true }).evaluate(validInput());
    assert.equal(r.passed, false);
    assert.ok(r.reasons.some((x) => x.includes('Trùng lặp URL nguồn')));
  });

  await test('Phát hiện trùng lặp mã SHA-256', async () => {
    const r = await makeService({ dupSha: true }).evaluate(validInput());
    assert.equal(r.passed, false);
    assert.ok(r.reasons.some((x) => x.includes('Trùng lặp mã SHA-256')));
  });

  await test('Chặn ngày hiệu lực trước ngày ban hành', async () => {
    const r = await makeService().evaluate(validInput({ issuedOn: '2026-11-01', effectiveFrom: '2026-10-01' }));
    assert.equal(r.passed, false);
    assert.ok(r.reasons.some((x) => x.includes('không được trước ngày ban hành')));
  });

  await test('Chặn ngày hết hiệu lực không sau ngày hiệu lực', async () => {
    const r = await makeService().evaluate(validInput({ effectiveFrom: '2026-11-01', effectiveTo: '2026-11-01' }));
    assert.equal(r.passed, false);
    assert.ok(r.reasons.some((x) => x.includes('phải sau ngày hiệu lực')));
  });

  await test('Phát hiện văn bản cũ bị ảnh hưởng (trùng số hiệu + quan hệ thay thế/sửa đổi)', async () => {
    const r = await makeService({ sameDocNum: true, targetDoc: true }).evaluate(
      validInput({ relationKind: 'thay_the', targetDocumentId: '50' })
    );
    assert.equal(r.passed, true);
    assert.equal(r.affectedDocuments.length, 2);
    assert.ok(r.affectedDocuments.some((d) => d.reason.includes('Trùng số hiệu')));
    assert.ok(r.affectedDocuments.some((d) => d.reason.includes('thay_the')));
  });

  await test('Bước 3 - Luồng nhanh (thap/nhanh -> CHO_PHE_DUYET)', async () => {
    const r = makeService().classifyRisk({
      domainCode: 'LEGAL',
      sourceUrl: 'https://congbao.chinhphu.vn/van-ban/test',
      isStateSource: true,
      usedOcr: false,
      autoCheckStatus: 'dat',
      relationKind: '',
      affectedCount: 0,
      effectiveFrom: '2026-11-01',
      today: '2026-12-17',
    });
    assert.equal(r.riskLevel, 'thap');
    assert.equal(r.reviewTrack, 'nhanh');
    assert.equal(r.queue, 'CHO_PHE_DUYET');
  });

  await test('Bước 3 - Luồng cần xác minh (cao/xac_minh -> HANG_CHO_KIEM_DUYET)', async () => {
    const r = makeService().classifyRisk({
      domainCode: 'LEGAL',
      sourceUrl: 'https://congbao.chinhphu.vn/van-ban/test',
      isStateSource: true,
      usedOcr: true,
      autoCheckStatus: 'dat',
      relationKind: 'thay_the',
      affectedCount: 1,
      effectiveFrom: '2027-01-01',
      today: '2026-12-17',
    });
    assert.equal(r.riskLevel, 'cao');
    assert.equal(r.reviewTrack, 'xac_minh');
    assert.equal(r.queue, 'HANG_CHO_KIEM_DUYET');
    assert.ok(r.reasons.length >= 3);
  });

  console.log(`ALL ${count} AUTO-CHECK CONDITION TESTS PASSED.`);
}

run().catch((err) => {
  console.error('FAIL:', err);
  process.exitCode = 1;
});
