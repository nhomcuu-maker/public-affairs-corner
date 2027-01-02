'use strict';
const EXTRAS = require('./lib/assistant-extras.cjs');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const root = path.resolve(__dirname, '..');
function load(rel, deps = {}) {
  const result = ts.transpileModule(fs.readFileSync(path.join(root, rel), 'utf8'), {
    fileName: rel,
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, experimentalDecorators: true },
  });
  const m = { exports: {} };
  new Function('require', 'module', 'exports', result.outputText)(
    (key) => {
      if (Object.prototype.hasOwnProperty.call(deps, key)) return deps[key];
      throw Error('Unmocked ' + key);
    },
    m,
    m.exports,
  );
  return m.exports;
}

const searchLogic = load('src/search/search.logic.ts');
const logic = load('src/assistant/assistant.logic.ts', { '../search/search.logic': searchLogic });
const triage = load('src/assistant/assistant.triage.ts', { '../search/search.logic': searchLogic });
const intentClassifier = load('src/assistant/intent-classifier.ts', { fs, path });
const svc = load('src/assistant/assistant.service.ts', {
  '@nestjs/common': { Injectable: () => (x) => x, Logger: class { warn() {} log() {} }, ServiceUnavailableException: class extends Error {} },
  '../search/search.service': {},
  './assistant.logic': logic,
  './assistant.triage': triage, ...EXTRAS.assistantModules,
  './assistant.catalog': { catalogEvidence: () => [] },
  './intent-classifier': intentClassifier,
});

const MOCK_ROWS = [
  {
    itemId: 1,
    versionId: 101,
    businessCode: 'GDS-ADMIN-03-TAM-TRU',
    domain: 'ADMIN',
    category: 'Cư trú',
    title: 'Thủ tục đăng ký tạm trú trực tuyến qua Cổng Dịch vụ công / VNeID',
    summary: 'Công dân đến sinh sống tại chỗ ở hợp pháp ngoài phạm vi đơn vị hành chính cấp xã nơi đã đăng ký thường trú từ 30 ngày trở lên thực hiện đăng ký tạm trú trong 03 ngày làm việc.',
    sample: 'Chuẩn bị Tờ khai thay đổi thông tin cư trú (mẫu CT01), giấy tờ chứng minh chỗ ở hợp pháp.',
    editorialStatus: 'published',
  },
  {
    itemId: 2,
    versionId: 102,
    businessCode: 'GDS-ADMIN-08-THUONG-TRU',
    domain: 'ADMIN',
    category: 'Cư trú',
    title: 'Thủ tục đăng ký thường trú',
    summary: 'Công dân có chỗ ở hợp pháp thực hiện đăng ký thường trú tại Công an cấp xã hoặc qua VNeID.',
    sample: 'Chuẩn bị Tờ khai thay đổi thông tin cư trú (mẫu CT01) và giấy tờ chứng minh chỗ ở hợp pháp.',
    editorialStatus: 'published',
  },
  {
    itemId: 3,
    versionId: 103,
    businessCode: 'GDS-ADMIN-07-KET-HON',
    domain: 'ADMIN',
    category: 'Hôn nhân và gia đình',
    title: 'Thủ tục đăng ký kết hôn trong nước',
    summary: 'Hai bên nam, nữ đủ điều kiện kết hôn nộp tờ khai và xuất trình giấy tờ tùy thân qua Cổng Dịch vụ công hoặc tại Trung tâm Phục vụ hành chính công để UBND cấp xã giải quyết.',
    sample: 'Không phải nộp Giấy xác nhận tình trạng hôn nhân.',
    editorialStatus: 'published',
  },
  {
    itemId: 4,
    versionId: 104,
    businessCode: '1.014748',
    domain: 'ADMIN',
    category: 'Hành chính',
    title: 'Thủ tục cấp hộ chiếu phổ thông không gắn chíp/gắn chíp trực tuyến',
    summary: 'Công dân Việt Nam có tài khoản VNeID mức 2 nộp hồ sơ trực tuyến.',
    sample: 'Nộp hồ sơ hộ chiếu trên Cổng Dịch vụ công.',
    editorialStatus: 'published',
  },
];

const mockExcerpts = new Map([
  [101, 'Mẫu CT01 theo Thông tư 53/2025/TT-BCA; khai thác dữ liệu điện tử về chỗ ở hợp pháp.'],
  [102, 'Đăng ký thường trú tại Công an cấp xã, thời hạn 07 ngày làm việc.'],
  [103, 'Đăng ký kết hôn trong nước, chuẩn bị Tờ khai đăng ký kết hôn và CCCD/hộ chiếu.'],
  [104, 'Thủ tục cấp hộ chiếu phổ thông trực tuyến.'],
]);

const service = new svc.AssistantService({
  search: async ({ q, domain, limit }) => {
    const g = searchLogic.searchGraph(MOCK_ROWS, [], { question: q, domain: domain || 'ALL', limit: Number(limit || 5) });
    return {
      retrieval: 'RULE_BASED_LEXICAL',
      intent: g.analysis.intent,
      urgentSafety: g.analysis.urgentSafety,
      missingInformation: g.analysis.missingInformation,
      results: g.primary.map((r) => ({
        ...r,
        sources: [{ title: r.title, url: 'https://dichvucong.gov.vn/', status: 'accepted' }],
      })),
      related: [],
      links: [],
    };
  },
  excerptsForAssistant: async () => mockExcerpts,
});

const oldOpt = process.env.AI_ALLOW_UNVERIFIED_GENERAL;
delete process.env.AI_ALLOW_UNVERIFIED_GENERAL;
delete process.env.AI_PROVIDER;
delete process.env.AI_API_KEY;
delete process.env.AI_MODEL;

(async () => {
  let pass = 0;
  const run = async (label, fn) => {
    await fn();
    pass++;
    console.log(`PASS ${pass}: ${label}`);
  };

  await run('1. Tôi muốn ly hôn nhưng chồng không đồng ý -> nhận diện ly hôn đơn phương', async () => {
    const res = await service.ask({ question: 'Tôi muốn ly hôn nhưng chồng không đồng ý' }, false);
    assert.equal(res.evidence.length, 0);
    assert.equal(res.answer.citationIds.length, 0);
    assert.match(res.answer.summary, /ly hôn đơn phương/i);
  });

  await run('2. Hai vợ chồng cùng đồng ý ly hôn -> nhận diện thuận tình ly hôn', async () => {
    const res = await service.ask({ question: 'Hai vợ chồng cùng đồng ý ly hôn' }, false);
    assert.equal(res.evidence.length, 0);
    assert.equal(res.answer.citationIds.length, 0);
    assert.match(res.answer.summary, /thuận tình ly hôn/i);
  });

  await run('3. Tôi muốn đăng ký kết hôn -> không nhầm với ly hôn', async () => {
    const res = await service.ask({ question: 'Tôi muốn đăng ký kết hôn' }, false);
    assert.ok(res.evidence.some((e) => e.businessCode === 'GDS-ADMIN-07-KET-HON'));
    assert.ok(!/ly hôn/i.test(res.answer.summary));
  });

  await run('4. Đăng ký tạm trú cần những giấy tờ gì? -> truy xuất đúng hồ sơ tạm trú', async () => {
    const res = await service.ask({ question: 'Đăng ký tạm trú cần những giấy tờ gì?' }, false);
    assert.ok(res.evidence.some((e) => e.businessCode === 'GDS-ADMIN-03-TAM-TRU'));
    assert.match(res.answer.summary, /tạm trú/i);
  });

  await run('5. Tôi đã đăng ký thường trú, có cần đăng ký tạm trú không? -> phân biệt hai thủ tục', async () => {
    const res = await service.ask({ question: 'Tôi đã đăng ký thường trú, có cần đăng ký tạm trú không?' }, false);
    assert.ok(res.evidence.some((e) => e.businessCode === 'GDS-ADMIN-03-TAM-TRU'));
    assert.match(res.answer.summary, /thường trú/i);
    assert.match(res.answer.summary, /tạm trú/i);
  });

  await run('6. Tôi muốn ly hôn và giành quyền nuôi con -> nhận diện yêu cầu kết hợp', async () => {
    const res = await service.ask({ question: 'Tôi muốn ly hôn và giành quyền nuôi con' }, false);
    assert.equal(res.evidence.length, 0);
    assert.equal(res.answer.citationIds.length, 0);
    assert.match(res.answer.summary, /ly hôn/i);
    assert.match(res.answer.summary, /nuôi con/i);
  });

  await run('7. Ly hôn đơn phương mất bao lâu? -> không tự bịa thời hạn', async () => {
    const res = await service.ask({ question: 'Ly hôn đơn phương mất bao lâu?' }, false);
    assert.equal(res.evidence.length, 0);
    assert.equal(res.answer.citationIds.length, 0);
    assert.match(res.answer.summary, /không tự khẳng định/i);
    assert.ok(!/\b\d+\s*(?:ngày|tháng)\b/i.test(res.answer.summary));
  });

  await run('8. Tôi muốn ly hôn nhưng mất giấy đăng ký kết hôn -> hướng dẫn xin bản sao trích lục', async () => {
    const res = await service.ask({ question: 'Tôi muốn ly hôn nhưng mất giấy đăng ký kết hôn' }, false);
    assert.equal(res.evidence.length, 0);
    assert.equal(res.answer.citationIds.length, 0);
    assert.match(res.answer.summary, /trích lục/i);
  });

  console.log(`DIVORCE & RESIDENCE 8-CASE SUITE: ${pass}/${pass} PASS`);
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
}).finally(() => {
  if (oldOpt === undefined) delete process.env.AI_ALLOW_UNVERIFIED_GENERAL;
  else process.env.AI_ALLOW_UNVERIFIED_GENERAL = oldOpt;
});
