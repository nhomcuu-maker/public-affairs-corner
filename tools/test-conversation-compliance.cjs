'use strict';

const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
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
const { ConversationStoreService } = loadTsModule('src/assistant/conversation-store.service.ts', {
  '../database/db-types': {
    BigInt: 'bigint',
    Int: 'int',
    NVarChar: () => 'nvarchar',
    VarBinary: () => 'varbinary',
  },
  '../database/database.service': { DatabaseService: class {} },
  './assistant.logic': assistantLogic,
});

function createMockDb() {
  let nextConvId = 1;
  const conversations = [];
  const messages = [];
  const deletedCalls = [];

  const exec = async (sqlText, params) => {
    const q = sqlText.replace(/\s+/g, ' ').trim();
    if (/SELECT .* FROM conversation WHERE id = @cid AND client_token_hash = @tokenHash/i.test(q)) {
      const hit = conversations.find(
        (c) => c.id === params.cid && Buffer.compare(c.client_token_hash, params.tokenHash) === 0,
      );
      return { recordset: hit ? [{ id: hit.id }] : [], rowsAffected: [0] };
    }
    if (/SELECT COALESCE\(MAX\(sequence_no\), 0\)/i.test(q)) {
      const msgs = messages.filter((m) => m.conversation_id === params.cid);
      const maxSeq = msgs.reduce((mx, m) => Math.max(mx, m.sequence_no), 0);
      return { recordset: [{ maxSeq }], rowsAffected: [0] };
    }
    if (/INSERT INTO conversation/i.test(q)) {
      assert.ok(/INTERVAL '180 days'|DATEADD\(DAY,\s*180/i.test(q), 'Retention must be 180 days');
      const row = {
        id: nextConvId++,
        user_id: null,
        client_token_hash: params.tokenHash,
        consent_given_at: new Date(),
        consent_version: params.consentVersion,
        retention_until: new Date(Date.now() + 180 * 24 * 60 * 60 * 1000),
      };
      conversations.push(row);
      return { recordset: [{ id: row.id }], rowsAffected: [1] };
    }
    if (/INSERT INTO message/i.test(q)) {
      const roleMatch = q.match(/'(user|assistant)'/i);
      messages.push({
        conversation_id: params.cid,
        sequence_no: params.seq,
        sender_role: roleMatch ? roleMatch[1] : 'user',
        message_text: params.txt,
      });
      return { recordset: [], rowsAffected: [1] };
    }
    if (/usp_delete_conversation/i.test(q)) {
      deletedCalls.push({ cid: params.cid, tokenHash: params.tokenHash });
      const idx = conversations.findIndex(
        (c) => c.id === params.cid && Buffer.compare(c.client_token_hash, params.tokenHash) === 0,
      );
      if (idx < 0) throw new Error('56162: Not authorized to delete this conversation');
      conversations.splice(idx, 1);
      for (let i = messages.length - 1; i >= 0; i -= 1) {
        if (messages[i].conversation_id === params.cid) messages.splice(i, 1);
      }
      return { recordset: [], rowsAffected: [1] };
    }
    throw new Error('Unhandled mock SQL: ' + q);
  };

  const makeReq = () => {
    const params = {};
    return {
      input(name, _type, val) {
        params[name] = val;
        return this;
      },
      query(sqlText) {
        return exec(sqlText, params);
      },
    };
  };

  return {
    conversations,
    messages,
    deletedCalls,
    dialect: { isPg: true, now: 'NOW()', top1Head: '', limit1Tail: 'LIMIT 1', tbl: (n) => n },
    request: makeReq,
    transaction: (fn) => fn(makeReq),
  };
}

async function run() {
  let passed = 0;
  const check = (name, fn) => {
    fn();
    passed++;
  };
  const checkAsync = async (name, fn) => {
    await fn();
    passed++;
  };

  const chatJs = fs.readFileSync(path.join(ROOT, 'public/js/gds-chat.js'), 'utf8');
  const token = 'anonymous_token_1234567890abcdef';

  // 1-3: UI consent & privacy checks
  check('1. Consent checkbox exists and is NOT pre-checked', () => {
    assert.match(chatJs, /gds-chat-consent-save/);
    assert.match(chatJs, /consentCheck\.checked ?= ?false/);
    // Có lịch sử cũ cũng không được tự chọn sẵn ô đồng ý.
    assert.doesNotMatch(chatJs, /consentCheck\.checked ?= ?true/);
  });
  check('2. Chat UI never uses localStorage or sessionStorage', () => {
    assert.doesNotMatch(chatJs, /localStorage|sessionStorage/);
  });
  check('3. Chat UI keeps 10 turns and exposes delete saved button', () => {
    assert.match(chatJs, /recentQuestions\.slice\(-10\)/);
    assert.match(chatJs, /\/api\/assistant\/conversation\/delete/);
  });

  // 4-7: Opt-out ("không lưu") -> DB must stay empty
  const dbOptOut = createMockDb();
  const storeOptOut = new ConversationStoreService(dbOptOut);

  await checkAsync('4. saveConversation=false leaves DB empty', async () => {
    const res = await storeOptOut.saveTurn({
      saveConversation: false,
      consentGiven: true,
      clientToken: token,
      userText: 'Hỏi đăng ký tạm trú ở đâu?',
      assistantText: 'Nộp tại công an xã/phường.',
    });
    assert.equal(res, null);
    assert.equal(dbOptOut.conversations.length, 0);
    assert.equal(dbOptOut.messages.length, 0);
  });

  await checkAsync('5. consentGiven=false leaves DB empty', async () => {
    const res = await storeOptOut.saveTurn({
      saveConversation: true,
      consentGiven: false,
      clientToken: token,
      userText: 'Hỏi cấp lại căn cước?',
      assistantText: 'Thực hiện tại cơ quan công an.',
    });
    assert.equal(res, null);
    assert.equal(dbOptOut.conversations.length, 0);
  });

  await checkAsync('6. Both false leaves DB empty', async () => {
    const res = await storeOptOut.saveTurn({
      saveConversation: false,
      consentGiven: false,
      userText: 'Hỏi trợ cấp thất nghiệp?',
      assistantText: 'Nộp tại trung tâm dịch vụ việc làm.',
    });
    assert.equal(res, null);
    assert.equal(dbOptOut.conversations.length, 0);
    assert.equal(dbOptOut.messages.length, 0);
  });

  await checkAsync('7. Invalid clientToken rejected when opt-in', async () => {
    await assert.rejects(
      () =>
        storeOptOut.saveTurn({
          saveConversation: true,
          consentGiven: true,
          clientToken: 'short',
          userText: 'Hỏi đăng ký khai sinh',
          assistantText: 'Nộp tại UBND.',
        }),
      /Mã phiên hội thoại không hợp lệ/,
    );
    assert.equal(dbOptOut.conversations.length, 0);
  });

  // 8-15: Opt-in anonymous save, 180-day retention, PII redaction
  const dbOptIn = createMockDb();
  const storeOptIn = new ConversationStoreService(dbOptIn);
  let convId = 0;

  await checkAsync('8. Opt-in creates anonymous conversation with 180-day retention', async () => {
    const res = await storeOptIn.saveTurn({
      saveConversation: true,
      consentGiven: true,
      consentVersion: 'v1-180d',
      clientToken: token,
      userText: 'Tôi muốn đăng ký tạm trú',
      assistantText: 'Bạn chuẩn bị tờ khai thay đổi thông tin cư trú.',
    });
    assert.ok(res && res.conversationId === 1);
    assert.equal(res.retentionDays, 180);
    assert.equal(res.anonymous, true);
    convId = res.conversationId;
    assert.equal(dbOptIn.conversations[0].user_id, null);
    assert.equal(dbOptIn.conversations[0].consent_version, 'v1-180d');
  });

  await checkAsync('9. Stored client_token_hash is SHA-256, not raw token', async () => {
    const expectedHash = createHash('sha256').update(token, 'utf8').digest();
    assert.equal(Buffer.compare(dbOptIn.conversations[0].client_token_hash, expectedHash), 0);
  });

  await checkAsync('10. Appending second turn increments sequence_no', async () => {
    await storeOptIn.saveTurn({
      saveConversation: true,
      consentGiven: true,
      clientToken: token,
      conversationId: convId,
      userText: 'Nộp ở đâu?',
      assistantText: 'Nộp tại Công an cấp xã hoặc Cổng dịch vụ công.',
    });
    assert.equal(dbOptIn.messages.length, 4);
    assert.equal(dbOptIn.messages[2].sequence_no, 3);
    assert.equal(dbOptIn.messages[3].sequence_no, 4);
  });

  await checkAsync('11. Email redacted before DB write', async () => {
    await storeOptIn.saveTurn({
      saveConversation: true,
      consentGiven: true,
      clientToken: token,
      conversationId: convId,
      userText: 'Email của tôi là user.test@gmail.com cần hỏi tạm trú',
      assistantText: 'Không cần gửi email user.test@gmail.com vào hệ thống.',
    });
    const lastUser = dbOptIn.messages[4].message_text;
    assert.ok(lastUser.includes('[EMAIL_DA_AN]'));
    assert.ok(!lastUser.includes('user.test@gmail.com'));
  });

  await checkAsync('12. Phone number redacted before DB write', async () => {
    await storeOptIn.saveTurn({
      saveConversation: true,
      consentGiven: true,
      clientToken: token,
      conversationId: convId,
      userText: 'Số điện thoại 0912345678 vừa gọi đòi tiền',
      assistantText: 'Cẩn trọng với cuộc gọi từ 0912345678.',
    });
    const lastUser = dbOptIn.messages[6].message_text;
    assert.ok(lastUser.includes('[SO_DIEN_THOAI_DA_AN]'));
    assert.ok(!lastUser.includes('0912345678'));
  });

  await checkAsync('13. 12-digit CCCD/card redacted before DB write', async () => {
    await storeOptIn.saveTurn({
      saveConversation: true,
      consentGiven: true,
      clientToken: token,
      conversationId: convId,
      userText: 'Số căn cước 079099001234 có bị lộ không?',
      assistantText: 'Không chia sẻ số 079099001234.',
    });
    const lastUser = dbOptIn.messages[8].message_text;
    assert.ok(lastUser.includes('[CHUOI_SO_DA_AN]'));
    assert.ok(!lastUser.includes('079099001234'));
  });

  await checkAsync('14. OTP redacted before DB write', async () => {
    await storeOptIn.saveTurn({
      saveConversation: true,
      consentGiven: true,
      clientToken: token,
      conversationId: convId,
      userText: 'Tôi lỡ gửi OTP: 654321 cho người lạ',
      assistantText: 'Liên hệ ngân hàng ngay.',
    });
    const lastUser = dbOptIn.messages[10].message_text;
    assert.ok(lastUser.includes('[MA_BAO_MAT_DA_AN]'));
    assert.ok(!lastUser.includes('654321'));
  });

  // 15-17: User self-delete
  await checkAsync('15. Wrong clientToken cannot delete conversation', async () => {
    await assert.rejects(
      () => storeOptIn.deleteConversation(convId, 'wrong_token_1234567890abcdef'),
      /không có quyền xóa/,
    );
    assert.equal(dbOptIn.conversations.length, 1);
  });

  await checkAsync('16. Invalid conversationId rejected', async () => {
    await assert.rejects(
      () => storeOptIn.deleteConversation(0, token),
      /Mã hội thoại không hợp lệ/,
    );
  });

  await checkAsync('17. Valid clientToken deletes conversation and messages', async () => {
    const del = await storeOptIn.deleteConversation(convId, token);
    assert.equal(del.ok, true);
    assert.equal(dbOptIn.conversations.length, 0);
    assert.equal(dbOptIn.messages.length, 0);
  });

  // 18-19: 10-turn memory
  check('18. readRecentQuestions retains up to 10 turns', () => {
    const ten = Array.from({ length: 10 }, (_, i) => `Câu hỏi thứ ${i + 1} về thủ tục`);
    assert.equal(triage.readRecentQuestions(ten).length, 10);
  });
  check('19. readRecentQuestions keeps latest 10 when given 12 turns', () => {
    const twelve = Array.from({ length: 12 }, (_, i) => `Câu hỏi thứ ${i + 1} về thủ tục`);
    const kept = triage.readRecentQuestions(twelve);
    assert.equal(kept.length, 10);
    assert.equal(kept[0], 'Câu hỏi thứ 3 về thủ tục');
    assert.equal(kept[9], 'Câu hỏi thứ 12 về thủ tục');
  });

  // 20-27: Follow-up understanding (8 distinct follow-up patterns)
  const history = ['Tôi muốn đăng ký tạm trú'];
  const followUps = [
    ['20. Follow-up: nộp ở đâu', 'Nộp ở đâu?'],
    ['21. Follow-up: cần giấy tờ gì', 'Cần giấy tờ gì?'],
    ['22. Follow-up: mất phí bao nhiêu', 'Mất phí bao nhiêu?'],
    ['23. Follow-up: bao lâu có kết quả', 'Bao lâu có kết quả?'],
    ['24. Follow-up: thủ tục thế nào', 'Thủ tục thế nào?'],
    ['25. Follow-up: làm online được không', 'Làm online được không?'],
    ['26. Follow-up: ở TP.HCM', 'Tôi ở TP.HCM'],
    ['27. Follow-up: bước tiếp theo', 'Bước tiếp theo cần làm gì?'],
  ];
  for (const [label, q] of followUps) {
    check(label, () => {
      assert.equal(triage.routeScope(q, history), 'IN_SCOPE');
      const resolved = triage.resolveFollowUpQuestion(q, history);
      assert.ok(resolved.includes('đăng ký tạm trú'), `Expected context in: ${resolved}`);
      assert.ok(resolved.includes(q));
    });
  }

  console.log(`CONVERSATION COMPLIANCE TESTS: ${passed}/${passed} PASS`);
  assert.ok(passed >= 25, `Expected >= 25 scenarios, got ${passed}`);
}

run().catch((err) => {
  console.error('FAIL:', err);
  process.exitCode = 1;
});
