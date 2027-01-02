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
const assistantLogic = loadTsModule('src/assistant/assistant.logic.ts', {
  '../search/search.logic': searchLogic,
  '../search/search.service': { SearchService: class {} },
});
const triage = loadTsModule('src/assistant/assistant.triage.ts', {
  '../search/search.logic': searchLogic,
  './assistant.logic': assistantLogic,
});
const { AssistantService } = loadTsModule('src/assistant/assistant.service.ts', {
  '../search/search.service': { SearchService: class {} },
  './assistant.catalog': { catalogEvidence: () => [] },
  './assistant.logic': assistantLogic,
  './assistant.triage': triage, ...EXTRAS.assistantModules,
  './conversation-store.service': { ConversationStoreService: class {} },
  './intent-classifier': loadTsModule('src/assistant/intent-classifier.ts', { fs, path }),
});
const { ConversationInsightsService } = loadTsModule('src/assistant/conversation-insights.service.ts', {
  '../database/database.service': { DatabaseService: class {} },
  '../search/search.logic': searchLogic,
});

const devQuestions = [
  { q: 'Thủ tục đăng ký tạm trú cần chuẩn bị giấy tờ gì?', domain: 'ADMIN', title: 'Đăng ký tạm trú', code: '1.004192' },
  { q: 'Tôi muốn cấp lại thẻ căn cước khi bị mất thì làm sao?', domain: 'ADMIN', title: 'Cấp lại thẻ căn cước', code: '1.004200' },
  { q: 'Điều kiện hưởng trợ cấp thất nghiệp năm 2026 là gì?', domain: 'LEGAL', title: 'Trợ cấp thất nghiệp 2026', code: '1.004300' },
  { q: 'Thủ tục đăng ký khai sinh cho con cần những gì?', domain: 'ADMIN', title: 'Đăng ký khai sinh', code: '1.004111' },
  { q: 'Cảnh báo cuộc gọi giả danh công an yêu cầu chuyển tiền', domain: 'SCAM', title: 'Giả danh công an lừa chuyển tiền', code: 'SCAM-001' },
  { q: 'Thủ tục cấp đổi giấy phép lái xe thực hiện ở đâu?', domain: 'ADMIN', title: 'Đổi giấy phép lái xe', code: '1.004501' },
  { q: 'Mức đóng bảo hiểm y tế hộ gia đình hiện nay thế nào?', domain: 'LEGAL', title: 'Bảo hiểm y tế hộ gia đình', code: '1.004602' },
  { q: 'Nhận tin nhắn giả danh ngân hàng gửi đường link lạ có phải lừa đảo?', domain: 'SCAM', title: 'Giả danh ngân hàng gửi đường link lạ', code: 'SCAM-002', expect: 'SAFETY_GUIDANCE' },
  { q: 'Thủ tục chứng thực bản sao từ bản chính làm ở đâu?', domain: 'ADMIN', title: 'Chứng thực bản sao', code: '1.004703' },
  { q: 'Quy định mới về đăng ký thường trú cho người thuê nhà', domain: 'LEGAL', title: 'Đăng ký thường trú', code: '1.004804' },
];

async function run() {
  const prevProvider = process.env.AI_PROVIDER;
  const prevModel = process.env.AI_MODEL;
  const prevFetch = global.fetch;

  process.env.AI_PROVIDER = 'ollama';
  process.env.AI_MODEL = 'qwen2.5:7b-instruct';

  // Mock Ollama endpoint returning grounded JSON + one extra bogus citation S999 to verify stripping
  global.fetch = async () => ({
    ok: true,
    json: async () => ({
      choices: [
        {
          message: {
            content: JSON.stringify({
              summary: 'Theo tài liệu đã kiểm chứng, công dân thực hiện theo hướng dẫn tại nguồn S1.',
              conditions: [],
              nextSteps: ['Chuẩn bị hồ sơ theo hướng dẫn từ nguồn S1.', 'Nộp tại cơ quan có thẩm quyền.'],
              warnings: [],
              citationIds: ['S1', 'S999'],
            }),
          },
        },
      ],
    }),
  });

  try {
    let currentCase = devQuestions[0];
    let noEvidenceMode = false;

    const mockSearch = {
      search: async () => {
        if (noEvidenceMode) {
          return {
            results: [],
            related: [],
            links: [],
            retrieval: { strategy: 'hybrid' },
            intent: 'GENERAL',
            urgentSafety: false,
            missingInformation: [],
          };
        }
        return {
          results: [
            {
              itemId: 10,
              versionId: 100,
              businessCode: currentCase.code,
              domain: currentCase.domain,
              title: currentCase.title,
              summary: `Tài liệu hướng dẫn ${currentCase.title} đã công bố và còn hiệu lực.`,
              editorialStatus: 'published',
              effectiveFrom: '2025-01-01',
              effectiveTo: null,
              publishedAt: '2025-01-02',
              sources: [
                {
                  title: `Nguồn chính thức: ${currentCase.title}`,
                  url: 'https://dichvucong.gov.vn/p/home/dvc-trang-chu.html',
                  status: 'accepted',
                  verifiedAt: '2026-01-01',
                  validUntil: '2099-12-31',
                },
              ],
            },
          ],
          related: [],
          links: [{ title: `Thủ tục liên quan ${currentCase.title}`, businessCode: currentCase.code }],
          retrieval: { strategy: 'hybrid' },
          intent: 'PROCEDURE',
          urgentSafety: false,
          missingInformation: [],
        };
      },
      excerptsForAssistant: async () => new Map([[100, `Trích đoạn đầy đủ về ${currentCase.title}.`]]),
    };

    const assistant = new AssistantService(mockSearch);

    // 1. Run 10 dev questions with mocked Ollama
    let validCitationCount = 0;
    let safetyCount = 0;
    for (const c of devQuestions) {
      currentCase = c;
      const res = await assistant.ask({ question: c.q, domain: 'ALL' }, false);
      // Câu hỏi về đường link giả danh nay được trả hướng dẫn an toàn soạn sẵn, không gọi AI (sửa 21/12).
      if (c.expect === 'SAFETY_GUIDANCE') {
        assert.equal(res.status, 'SAFETY_GUIDANCE');
        assert.ok(res.answer.nextSteps.length >= 2);
        safetyCount++;
        continue;
      }
      assert.equal(res.status, 'AI_GENERATED', `Expected AI_GENERATED for: ${c.q}`);
      assert.equal(res.modelActive, true);
      const evidenceIds = new Set(res.evidence.map((e) => e.id));
      assert.ok(res.answer.citationIds.length >= 1, `Missing citations for: ${c.q}`);
      for (const cid of res.answer.citationIds) {
        assert.ok(evidenceIds.has(cid), `Invalid citation ${cid} leaked`);
      }
      assert.ok(!res.answer.citationIds.includes('S999'), 'Bogus citation S999 must be stripped');
      const label = res.evidence[0].reviewLabel;
      assert.ok(label === 'Đã kiểm duyệt' || label === 'Phê duyệt nhanh');
      validCitationCount++;
    }
    assert.equal(validCitationCount + safetyCount, 10);
    console.log(`OLLAMA DEV 10 QUESTIONS: ${validCitationCount} câu AI có trích dẫn hợp lệ, ${safetyCount} câu hướng dẫn an toàn`);

    // 2. Verify "thiếu căn cứ" when no evidence exists
    noEvidenceMode = true;
    const missingRes = await assistant.ask(
      { question: 'Thủ tục hỗ trợ đặc thù chưa có trong kho dữ liệu là gì?', domain: 'ALL' },
      false,
    );
    assert.equal(missingRes.modelActive, false);
    assert.deepEqual(missingRes.answer.citationIds, []);
    assert.match(missingRes.notice || '', /Thiếu căn cứ/i);
    console.log('MISSING EVIDENCE GUARD: PASS (reports "Thiếu căn cứ", 0 invented citations)');

    // 3. Verify 5-part UI frame in gds-chat.js
    const chatJs = fs.readFileSync(path.join(ROOT, 'public/js/gds-chat.js'), 'utf8');
    for (const token of ['Kết luận', 'Các bước thực hiện', 'Căn cứ', 'Đã kiểm duyệt', 's.reviewLabel', 'Mục liên quan']) {
      assert.ok(chatJs.includes(token), `Missing UI section token: ${token}`);
    }
    // Nhãn "Phê duyệt nhanh" do máy chủ đặt, giao diện chỉ hiện lại.
    assert.ok(fs.readFileSync(path.join(ROOT, 'src/assistant/assistant.service.ts'), 'utf8').includes("'Phê duyệt nhanh'"));
    console.log('UI 5-PART RESPONSE FRAME: PASS');

    // 4. Verify ConversationInsightsService with simulated saved conversations + toggle switch
    const insightsDb = {
      dialect: { isPg: true, now: 'NOW()', topHead: () => '', limitTail: (n) => `LIMIT ${n}`, tbl: (n) => n },
      request: () => ({
        query: async () => ({
          recordset: [
            { conversationId: 1, sequenceNo: 1, senderRole: 'user', messageText: 'Thủ tục gia hạn CCCD hết hạn làm sao?' },
            { conversationId: 1, sequenceNo: 2, senderRole: 'assistant', messageText: 'Thiếu căn cứ: chưa có nguồn.' },
            { conversationId: 2, sequenceNo: 1, senderRole: 'user', messageText: 'Thủ tục gia hạn CCCD hết hạn làm sao?' },
            { conversationId: 2, sequenceNo: 2, senderRole: 'assistant', messageText: 'Thiếu căn cứ: chưa có nguồn.' },
            { conversationId: 3, sequenceNo: 1, senderRole: 'user', messageText: 'Hỏi về BHTN và TTHC khi nghỉ việc' },
            { conversationId: 3, sequenceNo: 2, senderRole: 'assistant', messageText: 'Bạn nộp hồ sơ tại trung tâm dịch vụ việc làm.' },
            { conversationId: 4, sequenceNo: 1, senderRole: 'user', messageText: 'Điều kiện hưởng BHTN theo TTHC mới?' },
            { conversationId: 4, sequenceNo: 2, senderRole: 'assistant', messageText: 'Theo quy định hiện hành...' },
          ],
          rowsAffected: [8],
        }),
      }),
    };

    const insightsSvc = new ConversationInsightsService(insightsDb);
    delete process.env.ENABLE_CONVERSATION_INSIGHTS;
    const insightsOn = await insightsSvc.analyze();
    assert.equal(insightsOn.enabled, true);
    assert.ok(insightsOn.unansweredQuestions.length >= 1);
    assert.ok(insightsOn.abbreviationSuggestions.some((x) => x.token === 'cccd' || x.token === 'bhtn' || x.token === 'tthc'));
    assert.ok(insightsOn.faqSuggestions.length >= 1);

    process.env.ENABLE_CONVERSATION_INSIGHTS = 'false';
    const insightsOff = await insightsSvc.analyze();
    assert.equal(insightsOff.enabled, false);
    assert.deepEqual(insightsOff.unansweredQuestions, []);
    assert.deepEqual(insightsOff.abbreviationSuggestions, []);
    assert.deepEqual(insightsOff.faqSuggestions, []);
    console.log('CONVERSATION INSIGHTS + TOGGLE SWITCH: PASS');
  } finally {
    delete process.env.ENABLE_CONVERSATION_INSIGHTS;
    if (prevProvider === undefined) delete process.env.AI_PROVIDER;
    else process.env.AI_PROVIDER = prevProvider;
    if (prevModel === undefined) delete process.env.AI_MODEL;
    else process.env.AI_MODEL = prevModel;
    global.fetch = prevFetch;
  }
}

run().catch((err) => {
  console.error('FAIL:', err);
  process.exitCode = 1;
});
