// Kiểm thử TRỌN quy trình 5 bước bằng CHÍNH mã máy chủ của trang quản trị (WorkflowService, EvidenceIntakeService,
// AdminManagementService, AdminDiagnosticsService, AdminService) chạy trên PostgreSQL thật trong RAM (PGlite),
// với các tệp db/postgres 01..06, 18 và 19. Không cần mạng, không đụng CSDL thật.
// Mỗi bước tương ứng một nút trên trang quản trị; các lỗi 1-7 ở CLAUDE.md mục 6 đều có bước kiểm tra riêng.
// Chạy: node tools/test-admin-workflow-e2e.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { PGlite } from '@electric-sql/pglite';
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto';

const require = createRequire(import.meta.url);
const EXTRAS = require('./lib/assistant-extras.cjs');
const ts = require('typescript');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
process.env.NODE_ENV = 'test';
process.env.SUPER_ADMIN_EMAIL = 'admin.e2e@local.test';

function loadTs(relPath, mocks = {}) {
  const fullPath = path.join(ROOT, relPath);
  const compiled = ts.transpileModule(fs.readFileSync(fullPath, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true, experimentalDecorators: true },
    fileName: fullPath,
  }).outputText;
  const mod = { exports: {} };
  new Function('require', 'module', 'exports', compiled)((id) => (id in mocks ? mocks[id] : id === './link-content' ? loadTs('src/admin/link-content.ts') : require(id)), mod, mod.exports);
  return mod.exports;
}

const dialectMod = loadTs('src/database/sql-dialect.ts');
const { bindNamedParams } = loadTs('src/database/database.service.ts', {
  mssql: {}, pg: { Pool: class {} }, './db-types': {}, './sql-dialect': dialectMod,
});
const dbTypes = loadTs('src/database/db-types.ts');
const dbServiceMock = { DatabaseService: class {} };

function makeDb(pg) {
  const dialect = dialectMod.getDialect('postgres');
  const reqOn = (conn) => () => {
    const params = new Map();
    return {
      input(name, type, val) { params.set(name, arguments.length === 2 ? type : val); return this; },
      async query(sqlText) {
        const { text, values } = bindNamedParams(sqlText, params);
        const res = await conn.query(text, values);
        return { recordset: res.rows ?? [], rowsAffected: [res.affectedRows ?? res.rows?.length ?? 0] };
      },
    };
  };
  return {
    dialect,
    request: reqOn(pg)(),
    // Giao dịch thật: lỗi giữa chừng thì hoàn tác toàn bộ, giống máy chủ.
    transaction: (fn) => pg.transaction((tx) => fn(reqOn(tx))),
    get requestFactory() { return reqOn(pg); },
  };
}

const common = { ...require('@nestjs/common') };
const mods = {
  '@nestjs/common': common,
  '../database/db-types': dbTypes,
  '../database/database.service': dbServiceMock,
  '../auth/super-admin': loadTs('src/auth/super-admin.ts'),
  '../auth/auth.service': { hashPassword: async () => ({ salt: Buffer.alloc(32, 1), hash: Buffer.alloc(64, 2) }) },
};
const procedureDocs = loadTs('src/admin/procedure-docs.ts', mods);
mods['./procedure-docs'] = procedureDocs;
const { WorkflowService } = loadTs('src/admin/workflow.service.ts', mods);
const searchLogic = loadTs('src/search/search.logic.ts', { '../database/sql-dialect': dialectMod });
const { SearchService } = loadTs('src/search/search.service.ts', {
  ...mods, './search.logic': searchLogic, ...EXTRAS.searchModules,
  '../procedures/procedures.queries': loadTs('src/procedures/procedures.queries.ts', { '../database/sql-dialect': dialectMod }),
});
const { retrievalFallback } = loadTs('src/assistant/assistant.logic.ts', { ...mods, '../search/search.logic': searchLogic });
// Hàm đọc ngược ô "Giấy tờ cần chuẩn bị" của trang quản trị, lấy nguyên văn từ gds-admin.js.
const adminJs = fs.readFileSync(path.join(ROOT, 'public/js/gds-admin.js'), 'utf8');
const requirementLine = new Function(`${adminJs.match(/function requirementLine\(x\) \{[\s\S]*?\n  \}/)[0]}; return requirementLine;`)();
const { EvidenceIntakeService } = loadTs('src/admin/evidence-intake.service.ts', mods);
const { AutoCheckService } = loadTs('src/admin/auto-check.service.ts', mods);
const { AdminService } = loadTs('src/admin/admin.service.ts', mods);
const { AdminManagementService } = loadTs('src/admin/admin-management.service.ts', mods);
const { AdminDiagnosticsService } = loadTs('src/admin/admin-diagnostics.service.ts', {
  ...mods, './admin.service': { AdminService }, './workflow.service': { WorkflowService },
});
const { ValidityRefreshService } = loadTs('src/admin/validity-refresh.service.ts', mods);

let passed = 0;
async function step(title, fn) {
  await fn();
  passed++;
  console.log(`PASS ${passed}: ${title}`);
}
async function rejects(fn, pattern, label) {
  let err = null;
  try { await fn(); } catch (e) { err = e; }
  assert.ok(err, `${label}: phải bị chặn`);
  assert.match(String(err.message), pattern, `${label}: thông báo "${err.message}" không khớp`);
}

async function run() {
  const pg = await PGlite.create({ extensions: { pgcrypto } });
  await pg.exec('CREATE ROLE anon NOLOGIN; CREATE ROLE authenticated NOLOGIN;');
  for (const f of ['01_schema_tables.sql', '02_core_seed_and_rbac.sql', '03_functions_and_procedures.sql', '04_triggers_constraints_security.sql', '09_xoa_vinh_vien.sql']) {
    await pg.exec(fs.readFileSync(path.join(ROOT, 'db', 'postgres', f), 'utf8'));
  }
  await pg.exec(`CREATE OR REPLACE FUNCTION gds_super_admin_email() RETURNS TEXT LANGUAGE sql STABLE AS $$ SELECT 'admin.e2e@local.test'::TEXT $$;`);
  const db = makeDb(pg);
  db.request = () => db.requestFactory();

  const workflow = new WorkflowService(db);
  const evidence = new EvidenceIntakeService(db);
  const autoCheck = new AutoCheckService(db);
  const admin = new AdminService(db);
  const mgmt = new AdminManagementService(db);
  const diag = new AdminDiagnosticsService(db, admin, workflow);
  const refresher = new ValidityRefreshService(db);
  const classify = (input) => autoCheck.classifyRisk(input);

  const ids = (await pg.query(`
    INSERT INTO app_user (display_name, email, account_status, created_at) VALUES
      ('Bien tap A', 'tva.e2e@local.test', 'active', NOW()),
      ('Kiem duyet B', 'tvb.e2e@local.test', 'active', NOW()),
      ('Phe duyet C', 'tvc.e2e@local.test', 'active', NOW()),
      ('Quan tri', 'admin.e2e@local.test', 'active', NOW())
    RETURNING id;`)).rows.map((r) => Number(r.id));
  await pg.query(`
    INSERT INTO user_role (user_id, role_id, granted_at)
    SELECT $1::bigint, id, NOW() FROM role WHERE role_code IN ('editor')
    UNION ALL SELECT $2::bigint, id, NOW() FROM role WHERE role_code = 'reviewer'
    UNION ALL SELECT $3::bigint, id, NOW() FROM role WHERE role_code = 'publisher'
    UNION ALL SELECT $4::bigint, id, NOW() FROM role WHERE role_code = 'admin';`, ids);
  const tvA = { id: ids[0], displayName: 'TV-A', email: 'tva.e2e@local.test', roles: ['editor'] };
  const tvB = { id: ids[1], displayName: 'TV-B', email: 'tvb.e2e@local.test', roles: ['reviewer'] };
  const tvC = { id: ids[2], displayName: 'TV-C', email: 'tvc.e2e@local.test', roles: ['publisher'] };
  const po = { id: ids[3], displayName: 'PO', email: 'admin.e2e@local.test', roles: ['admin'] };
  const orgId = Number((await pg.query(`SELECT id FROM organization ORDER BY id LIMIT 1`)).rows[0].id);
  const adminCat = Number((await pg.query(`SELECT c.id FROM category c JOIN domain d ON d.id=c.domain_id WHERE d.code='ADMIN' ORDER BY c.id LIMIT 1`)).rows[0].id);

  // Văn bản cũ đang có hiệu lực, sẽ bị văn bản mới thay thế.
  const oldDocId = Number((await pg.query(`
    INSERT INTO legal_document (issuing_organization_id, document_number, title, document_kind, issued_on, effective_from, validity_status, editorial_status, is_legacy_import, published_at)
    VALUES ($1, '01/2020/TT-E2E', 'Thong tu cu E2E', 'thong_tu', '2020-01-01', '2020-02-01', 'con_hieu_luc', 'published', TRUE, NOW())
    RETURNING id;`, [orgId])).rows[0].id);
  const validityOf = async (id) => (await pg.query(`SELECT validity_status AS v FROM legal_document WHERE id=$1`, [id])).rows[0].v;

  const intakeBody = {
    domainCode: 'ADMIN', categoryId: String(adminCat), businessCode: 'E2E-TT-THUONG-TRU',
    issuingOrganizationId: String(orgId), title: 'Thu tuc dang ky thuong tru E2E',
    sourceUrl: 'https://dichvucong.gov.vn/p/home/dvc-tthc-thu-tuc-hanh-chinh-chi-tiet.html?ma_thu_tuc=1.004222',
    summary: 'Huong dan dang ky thuong tru cho cong dan.',
    bodyMarkdown: 'Cong dan nop to khai CT01 va giay to chung minh cho o hop phap tai co quan dang ky cu tru. Thoi han giai quyet 07 ngay lam viec.',
    documentNumber: '02/2025/TT-E2E', documentKind: 'thong_tu', issuedOn: '2025-12-01', effectiveFrom: '2026-01-01',
    procedureCode: '1.004222', processingTime: '07 ngay lam viec',
    relationKind: 'thay_the', targetDocumentId: String(oldDocId), relationNote: 'Thay the toan bo',
    crossChecked: true,
  };

  let v1;
  await step('Lỗi 3: thiếu bước thực hiện thì báo rõ ngay khi tiếp nhận', async () => {
    await rejects(() => workflow.createIntake(tvA, { ...intakeBody }), /ít nhất 1 bước/, 'thiếu bước');
    // Giao dịch bị hoàn tác: không để lại tài liệu dở dang.
    assert.equal(Number((await pg.query(`SELECT count(*) AS n FROM knowledge_item WHERE business_code='E2E-TT-THUONG-TRU'`)).rows[0].n), 0);
  });

  await step('Lỗi 3 + 5: tiếp nhận đủ ô nhập; quan hệ "thay thế" chưa làm văn bản cũ hết hiệu lực', async () => {
    const res = await workflow.createIntake(tvA, {
      ...intakeBody,
      steps: 'Chuan bi ho so: To khai CT01\nNop ho so: Tai Cong an cap xa hoac VNeID\nNhan ket qua: Thong bao qua VNeID',
      officeOrganizationId: String(orgId), submissionChannel: 'online', scopeKind: 'nationwide',
    });
    v1 = res.versionId;
    const c = (await pg.query(`SELECT
      (SELECT count(*) FROM item_scope WHERE version_id=$1)::int AS scope,
      (SELECT count(*) FROM procedure_step WHERE version_id=$1)::int AS steps,
      (SELECT count(*) FROM procedure_office WHERE version_id=$1)::int AS offices,
      (SELECT count(*) FROM knowledge_version_source WHERE version_id=$1)::int AS sources,
      (SELECT count(*) FROM pending_document_relation WHERE version_id=$1)::int AS pending,
      (SELECT count(*) FROM legal_document_relation WHERE to_document_id=$2)::int AS rel`, [v1, oldDocId])).rows[0];
    assert.deepEqual(c, { scope: 1, steps: 3, offices: 1, sources: 1, pending: 1, rel: 0 });
    assert.equal(await validityOf(oldDocId), 'con_hieu_luc');
    const tier = (await pg.query(`SELECT s.trust_tier FROM knowledge_version_source k JOIN source_snapshot ss ON ss.id=k.snapshot_id JOIN source s ON s.id=ss.source_id WHERE k.version_id=$1`, [v1])).rows[0].trust_tier;
    assert.equal(Number(tier), 1, 'nguồn dichvucong.gov.vn phải có mức tin cậy 1');
  });

  await step('Lỗi 4: chưa kiểm tra tự động thì không gửi duyệt được', async () => {
    await rejects(() => workflow.submit(String(v1), tvA, { reason: 'Da doi chieu voi ban goc tren Cong DVC' }), /Kiểm tra tự động/, 'chưa kiểm tra');
  });

  await step('Lỗi 4: kiểm tra tự động ghi kết quả + người phân loại, không vi phạm ràng buộc CSDL', async () => {
    const r = await workflow.runAutoCheck(String(v1), tvA, classify);
    assert.notEqual(r.report.status, 'khong_dat', r.report.note);
    const row = (await pg.query(`SELECT auto_check_result, risk_level, review_track, classified_by FROM knowledge_version WHERE id=$1`, [v1])).rows[0];
    assert.ok(row.auto_check_result && row.risk_level && row.review_track);
    assert.equal(Number(row.classified_by), tvA.id);
    // Có quan hệ "thay thế" -> rủi ro cao, luồng xác minh.
    assert.equal(row.risk_level, 'cao');
  });

  await step('Lỗi 1: gửi duyệt cần lý do thật (>= 15 ký tự); có lý do thì gửi được', async () => {
    await rejects(() => workflow.submit(String(v1), tvA, { note: 'Gui duyet tu Admin Console' }), /Ghi chú gửi duyệt/, 'gửi trường note cũ');
    const r = await workflow.submit(String(v1), tvA, { reason: 'Da doi chieu to khai CT01 va thoi han 07 ngay voi Cong DVC' });
    assert.equal(r.status, 'review');
  });

  await step('Nguồn chưa đối chiếu thì CSDL không cho phê duyệt', async () => {
    await rejects(() => workflow.approve(String(v1), tvB, {
      reason: 'Doi chieu so hieu, dieu khoan va ngay hieu luc voi ban goc', verifiedLegal: true, verifiedEvidence: true,
    }), /Unverified snapshot|52033/, 'nguồn chưa xác minh');
  });

  await step('Kiểm duyệt viên đối chiếu nguồn trên web (không cần tệp trên máy); tác giả không tự đối chiếu được', async () => {
    const detail = await admin.detail(String(v1));
    const snap = detail.evidence[0].snapshotId;
    await rejects(() => evidence.verifyLink(String(v1), tvA, { snapshotId: snap, decision: 'accepted', checkedOriginal: true, reason: 'Tu doi chieu nguon cua minh' }), /Không đủ quyền|không được/, 'tác giả tự xác minh');
    const r = await evidence.verifyLink(String(v1), tvB, { snapshotId: snap, decision: 'accepted', checkedOriginal: true, reason: 'Mo trang Cong DVC, khop ma thu tuc 1.004222 va thoi han' });
    assert.equal(r.decision, 'accepted');
    const d2 = await admin.detail(String(v1));
    assert.equal(Boolean(d2.evidence[0].isVerified), true);
  });

  await step('Lỗi 1: phê duyệt cần biên bản (>= 30 ký tự) + 2 ô xác nhận', async () => {
    await rejects(() => workflow.approve(String(v1), tvB, { note: 'Da kiem chung nguon', verifiedLegal: true, verifiedEvidence: true }), /Biên bản đối chiếu/, 'thiếu biên bản');
    const r = await workflow.approve(String(v1), tvB, {
      reason: 'Doi chieu so hieu, dieu khoan va ngay hieu luc voi ban goc tren Cong DVC', verifiedLegal: true, verifiedEvidence: true,
    });
    assert.equal(r.status, 'approved');
  });

  await step('Lỗi 1 + 5: công bố cần lý do + xác nhận + CONG_BO; lúc này văn bản cũ mới hết hiệu lực', async () => {
    await rejects(() => workflow.publish(String(v1), tvC, { publishConfirm: 'CONG_BO', note: 'Cong bo tu Admin Console' }), /Xác nhận phát hành/, 'thiếu lý do');
    await rejects(() => workflow.publish(String(v1), tvC, {
      publishConfirm: 'CONG_BO', reason: 'Da kiem lai bien ban cua Kiem duyet vien va nguon goc',
    }), /kiểm chứng/, 'thiếu ô xác nhận');
    const r = await workflow.publish(String(v1), tvC, {
      publishConfirm: 'CONG_BO', verifiedLegal: true, verifiedEvidence: true,
      reason: 'Da kiem lai bien ban cua Kiem duyet vien va nguon goc tren Cong DVC',
    });
    assert.equal(r.status, 'published');
    assert.equal(await validityOf(oldDocId), 'het_hieu_luc');
    const newDoc = (await pg.query(`SELECT ld.editorial_status, ld.validity_status FROM knowledge_basis_document kb JOIN legal_document ld ON ld.id=kb.legal_document_id WHERE kb.knowledge_version_id=$1`, [v1])).rows[0];
    assert.equal(newDoc.editorial_status, 'published');
    assert.equal(newDoc.validity_status, 'con_hieu_luc');
    assert.ok((await pg.query(`SELECT applied_at FROM pending_document_relation WHERE version_id=$1`, [v1])).rows[0].applied_at);
  });

  // Giả lập "đã gỡ N giây trước". Ràng buộc thứ tự thời gian (gỡ sau công bố) tạm gỡ trên CSDL thử, rồi gắn lại.
  async function withdrawnSecondsAgo(versionId, seconds) {
    const def = (await pg.query(`SELECT pg_get_constraintdef(oid) AS d FROM pg_constraint WHERE conname='ck_gds_publication_chronology'`)).rows[0].d;
    await pg.query(`ALTER TABLE knowledge_version DROP CONSTRAINT ck_gds_publication_chronology`);
    await pg.query(`UPDATE knowledge_version SET withdrawn_at = NOW() - make_interval(secs => $2) WHERE id=$1`, [versionId, seconds]);
    await pg.query(`ALTER TABLE knowledge_version ADD CONSTRAINT ck_gds_publication_chronology ${def} NOT VALID`);
  }

  await step('Lỗi 6: gỡ công bố rồi hoàn tác trong vòng 30 giây (kể cả sau 15 giây) ghi được lịch sử', async () => {
    const w = await workflow.withdraw(String(v1), tvC, { reason: 'Thu go cong bo de kiem tra hoan tac' });
    assert.equal(w.undoTtlSeconds, 30);
    const u = await workflow.undoWithdraw(String(v1), tvC, { undoToken: w.undoToken });
    assert.equal(u.status, 'published');
    const w2 = await workflow.withdraw(String(v1), tvC, { reason: 'Go lan hai, hoan tac sau 15 giay' });
    await withdrawnSecondsAgo(v1, 15);
    const u2 = await workflow.undoWithdraw(String(v1), tvC, { undoToken: w2.undoToken });
    assert.equal(u2.status, 'published');
    const n = (await pg.query(`SELECT count(*)::int AS n FROM moderation_event WHERE version_id=$1 AND action='undo_withdraw'`, [v1])).rows[0].n;
    assert.equal(n, 2);
  });

  await step('Lỗi 2: phiếu rà soát bài đã công bố có nhập ngày không bị chặn; ngày ghi vào văn bản căn cứ', async () => {
    await rejects(() => mgmt.submitValidityReview(tvB, { versionId: String(v1), conclusion: 'con_hieu_luc', note: 'ngan' }), /10 ký tự/, 'ghi chú ngắn');
    const r = await mgmt.submitValidityReview(tvB, {
      versionId: String(v1), conclusion: 'het_hieu_luc_mot_phan', effectiveTo: '2099-12-31',
      note: 'Doi chieu Cong bao: co van ban sua doi mot phan tu 2099',
    });
    assert.ok(r.updatedLegalDocument);
    const doc = (await pg.query(`SELECT effective_to::text AS t FROM legal_document WHERE id=$1`, [r.updatedLegalDocument])).rows[0];
    assert.equal(doc.t, '2099-12-31');
    const ev = (await pg.query(`SELECT count(*)::int AS n FROM moderation_event WHERE version_id=$1 AND action='post_review'`, [v1])).rows[0].n;
    assert.equal(ev, 1);
    const due = (await pg.query(`SELECT next_review_at <= CURRENT_DATE AS due FROM knowledge_version WHERE id=$1`, [v1])).rows[0].due;
    assert.equal(due, true, 'kết luận "cần cập nhật" phải đưa bài vào hàng hậu kiểm ngay');
  });

  await step('Lỗi 7: tác vụ tính lại hiệu lực chạy được độc lập (không cần mở trang quản trị)', async () => {
    assert.equal(await refresher.runOnce(), true);
  });

  let v2;
  await step('Phiên bản cập nhật chép cả nguồn chứng cứ; sửa bản nháp phải kiểm tra lại', async () => {
    const nv = await workflow.createNewVersion(String(v1), tvA);
    v2 = nv.versionId;
    const s = (await pg.query(`SELECT count(*)::int AS n FROM knowledge_version_source WHERE version_id=$1`, [v2])).rows[0].n;
    assert.equal(s, 1);
    await workflow.runAutoCheck(String(v2), tvA, classify);
    // Nút "Lưu bản nháp" (POST .../save-draft) và sửa bước thực hiện.
    const d = await admin.detail(String(v2));
    await workflow.saveDraft(String(v2), tvA, {
      title: d.title, summary: d.summary, bodyMarkdown: `${d.bodyMarkdown} Cap nhat 2026.`,
      effectiveFrom: '2026-01-01', steps: 'Nop ho so: Qua VNeID\nNhan ket qua: Qua VNeID',
    });
    const row = (await pg.query(`SELECT auto_check_result, (SELECT count(*)::int FROM procedure_step WHERE version_id=$1) AS steps FROM knowledge_version WHERE id=$1`, [v2])).rows[0];
    assert.equal(row.auto_check_result, null, 'sửa nội dung phải xóa kết quả kiểm tra cũ');
    assert.equal(row.steps, 2);
    await rejects(() => workflow.submit(String(v2), tvA, { reason: 'Cap nhat kenh nop ho so qua VNeID' }), /Kiểm tra tự động/, 'chưa kiểm tra lại');
  });

  await step('Giấy tờ cần chuẩn bị và lệ phí: lưu, đọc lại để sửa, gửi cho trợ lý', async () => {
    const d = await admin.detail(String(v2));
    const requirements = [
      'Tờ khai thay đổi thông tin cư trú (mẫu CT01) | 1 | 0',
      'Giấy tờ chứng minh chỗ ở hợp pháp | 0 | 1 | Chỗ ở thuộc quyền sở hữu của mình',
      'Văn bản đồng ý của chủ hộ (nếu có) | 1 | 0 | Đăng ký vào nhà người khác',
    ].join('\n');
    const base = { title: d.title, summary: d.summary, bodyMarkdown: d.bodyMarkdown, effectiveFrom: '2026-01-01' };
    await rejects(() => workflow.saveDraft(String(v2), tvA, { ...base, fees: 'Nộp trực tiếp | hai mươi nghìn' }), /không phải số tiền/, 'số tiền sai');
    await rejects(() => workflow.saveDraft(String(v2), tvA, { ...base, requirements: 'To khai | mot' }), /không phải số bản/, 'số bản sai');
    await workflow.saveDraft(String(v2), tvA, { ...base, requirements, fees: 'Nộp hồ sơ trực tiếp | 20.000\nNộp trực tuyến | 10.000 đồng\nNgười cao tuổi: miễn lệ phí' });
    const rows = (await pg.query(`SELECT dt.name, pr.quantity, pr.is_required, pr.condition_note FROM procedure_requirement pr
      JOIN document_type dt ON dt.id=pr.document_type_id WHERE pr.version_id=$1 ORDER BY pr.requirement_no`, [v2])).rows;
    assert.equal(rows.length, 3);
    assert.equal(rows[1].condition_note, 'Áp dụng: Chỗ ở thuộc quyền sở hữu của mình. Bản chính: 0; bản sao: 1.');
    assert.equal(rows[2].is_required, false, '"(nếu có)" là không bắt buộc');
    const fees = (await pg.query(`SELECT fee_kind, amount::text AS amount, pricing_rule FROM procedure_fee WHERE version_id=$1 ORDER BY fee_kind`, [v2])).rows;
    assert.deepEqual(fees.map((f) => [f.fee_kind, f.amount]), [['muc_01', '20000.00'], ['muc_02', '10000.00'], ['muc_03', null]]);
    // Trang sửa đọc ngược ra đúng nội dung đã nhập: lưu lại không làm đổi dữ liệu.
    const d2 = await admin.detail(String(v2));
    assert.equal(d2.requirements.map(requirementLine).join('\n'), requirements);
    // Cùng tên giấy tờ dùng chung một loại giấy tờ, không sinh thêm.
    const types = Number((await pg.query(`SELECT count(*) AS n FROM document_type`)).rows[0].n);
    await workflow.saveDraft(String(v2), tvA, { ...base, requirements });
    assert.equal(Number((await pg.query(`SELECT count(*) AS n FROM document_type`)).rows[0].n), types);
    // Trợ lý nhận được giấy tờ và lệ phí; câu trả lời dự phòng (không có AI) liệt kê giấy tờ.
    const search = new SearchService(db);
    const ex = (await search.excerptsForAssistant([{ versionId: v2 }], true)).get(Number(v2));
    assert.match(ex, /\[Giấy tờ\] Tờ khai thay đổi thông tin cư trú \(mẫu CT01\) \(Bản chính: 1; bản sao: 0\)/);
    assert.match(ex, /\[Giấy tờ\] Văn bản đồng ý của chủ hộ \(nếu có\).*\[nếu có\]/);
    assert.match(ex, /\[Lệ phí\] Nộp hồ sơ trực tiếp: 20\.000 đồng/);
    const ev = [{ id: 'S1', title: d.title, summary: d.summary, excerpt: ex, domain: 'ADMIN', businessCode: 'x' }];
    const fb = retrievalFallback('Đăng ký thường trú cần giấy tờ gì?', ev, false);
    assert.equal(fb.documents.length, 3);
    assert.match(retrievalFallback('Lệ phí đăng ký thường trú bao nhiêu?', ev, false).summary, /^.*Lệ phí: Nộp hồ sơ trực tiếp: 20\.000 đồng/);
  });

  await step('Thêm đường dẫn nguồn (trước đây lỗi kiểu dữ liệu) chạy được và đánh dấu cần xác minh', async () => {
    const r = await diag.updateLink(String(v2), tvA, { action: 'add', url: 'https://vbpl.vn/e2e', sourceTitle: 'VBPL', reason: 'Bo sung van ban goc' });
    assert.equal(r.verificationDecision, 'needs_review');
    const n = (await pg.query(`SELECT count(*)::int AS n FROM knowledge_version_source WHERE version_id=$1`, [v2])).rows[0].n;
    assert.equal(n, 2);
  });

  await step('Ghi nhận đã kiểm tra link thủ công: lưu người xem, không đổi trạng thái xác minh', async () => {
    const link = async () => (await diag.getLinks(String(v2))).links.find((l) => l.url === 'https://vbpl.vn/e2e');
    assert.equal((await link()).manualCheck, null);
    await diag.markLinkChecked(String(v2), tvA, { url: 'https://vbpl.vn/e2e' });
    const after = await link();
    assert.ok(after.manualCheck.by && after.manualCheck.at);
    assert.equal(after.verificationDecision, 'needs_review');
    await assert.rejects(diag.markLinkChecked(String(v2), tvA, { url: 'https://khong-thuoc.example' }));
  });

  await step('Xóa link nguồn: nguồn vừa thêm được gỡ khỏi bài', async () => {
    const added = (await diag.getLinks(String(v2))).links.find((l) => l.url === 'https://vbpl.vn/e2e');
    assert.ok(added);
    await diag.updateLink(String(v2), tvA, { action: 'remove', snapshotId: added.snapshotId, reason: 'Them nham nguon' });
    assert.ok(!(await diag.getLinks(String(v2))).links.some((l) => l.url === 'https://vbpl.vn/e2e'));
  });

  await step('Lĩnh vực LEGAL và SCAM: tiếp nhận có điều kiện / dấu hiệu, kiểm tra tự động không thiếu dữ liệu', async () => {
    const legalCat = Number((await pg.query(`SELECT c.id FROM category c JOIN domain d ON d.id=c.domain_id WHERE d.code='LEGAL' ORDER BY c.id LIMIT 1`)).rows[0].id);
    const scamCat = Number((await pg.query(`SELECT c.id FROM category c JOIN domain d ON d.id=c.domain_id WHERE d.code='SCAM' ORDER BY c.id LIMIT 1`)).rows[0].id);
    const l = await workflow.createIntake(tvA, {
      ...intakeBody, domainCode: 'LEGAL', categoryId: String(legalCat), businessCode: 'E2E-LEGAL-TCTN',
      title: 'Tro cap that nghiep E2E', documentNumber: '03/2025/TT-E2E', relationKind: '', targetDocumentId: '',
      sourceUrl: 'https://vanban.chinhphu.vn/e2e-legal', conditions: 'Dong BHTN du 12 thang trong 24 thang\nNop ho so trong 03 thang',
    });
    const sc = await workflow.createIntake(tvA, {
      domainCode: 'SCAM', categoryId: String(scamCat), businessCode: 'E2E-SCAM-OTP', issuingOrganizationId: String(orgId),
      title: 'Canh bao lua dao xin ma OTP E2E', sourceUrl: 'https://bocongan.gov.vn/e2e-scam',
      summary: 'Ke gian goi dien xin ma OTP.', bodyMarkdown: 'Khong cung cap ma OTP cho bat ky ai, ke ca nguoi xung la ngan hang.',
      crossChecked: true, warningSigns: 'Goi dien xin ma OTP\nGui link la',
    });
    for (const v of [l.versionId, sc.versionId]) {
      const r = await workflow.runAutoCheck(String(v), tvA, classify);
      assert.deepEqual(r.report.missing, [], `phiên bản ${v} còn thiếu ${r.report.missing}`);
      assert.notEqual(r.report.status, 'khong_dat', r.report.note);
    }
    const ind = (await pg.query(`SELECT count(*)::int AS n FROM scam_indicator WHERE version_id=$1`, [sc.versionId])).rows[0].n;
    assert.equal(ind, 2, 'không nhập dấu hiệu riêng thì lấy từ ô "Dấu hiệu nhận biết"');
  });


  // ---- Quy trình 5 bước của giảng viên: luồng nhanh, Người phê duyệt trả lại / chuyển sang xác minh ----
  const legalCatF = Number((await pg.query(`SELECT c.id FROM category c JOIN domain d ON d.id=c.domain_id WHERE d.code='LEGAL' ORDER BY c.id LIMIT 1`)).rows[0].id);
  let fastNo = 0;
  async function makeFastSubmitted() {
    fastNo++;
    const r = await workflow.createIntake(tvA, {
      ...intakeBody, domainCode: 'LEGAL', categoryId: String(legalCatF), businessCode: `E2E-FAST-${fastNo}`,
      title: `Quyen loi nhanh E2E ${fastNo}`, documentNumber: `1${fastNo}/2025/TT-E2E`, relationKind: '', targetDocumentId: '',
      sourceUrl: `https://vanban.chinhphu.vn/e2e-fast-${fastNo}`, conditions: 'Dong BHXH du thoi gian theo quy dinh',
      scopeKind: 'nationwide',
    });
    const c = await workflow.runAutoCheck(String(r.versionId), tvA, classify);
    assert.equal(c.saved.reviewTrack, 'nhanh', `tài liệu nguồn nhà nước, không quan hệ văn bản phải là rủi ro thấp: ${c.risk.reasons} | ${c.report.note}`);
    await workflow.submit(String(r.versionId), tvA, { reason: 'Da doi chieu dieu kien huong voi van ban goc' });
    return r.versionId;
  }
  const snapOf = async (v) => (await admin.detail(String(v))).evidence[0].snapshotId;
  const queue = async (status) => (await admin.list({ status })).items.map((x) => Number(x.versionId));
  const pubBody = {
    publishConfirm: 'CONG_BO', verifiedLegal: true, verifiedEvidence: true,
    reason: 'Da mo nguon goc va doi chieu tung y, can cu va ngay hieu luc',
  };

  await step('GVHD bước 3: rủi ro thấp đi thẳng tới Người phê duyệt, Kiểm duyệt viên không xử lý', async () => {
    const fv = await makeFastSubmitted();
    assert.ok((await queue('cho_phe_duyet')).includes(fv), 'phải nằm trong hàng chờ Người phê duyệt');
    assert.ok(!(await queue('cho_xac_minh')).includes(fv), 'không nằm trong hàng chờ Kiểm duyệt viên');
    await rejects(() => workflow.approve(String(fv), tvB, {
      reason: 'Doi chieu so hieu, dieu khoan va ngay hieu luc voi ban goc', verifiedLegal: true, verifiedEvidence: true,
    }), /rủi ro thấp/, 'Kiểm duyệt viên phê duyệt bài luồng nhanh');
    const snap = await snapOf(fv);
    await rejects(() => evidence.verifyLink(String(fv), tvB, {
      snapshotId: snap, decision: 'accepted', checkedOriginal: true, reason: 'Kiem duyet vien doi chieu bai luong nhanh',
    }), /Người phê duyệt đối chiếu/, 'Kiểm duyệt viên đối chiếu bài luồng nhanh');
  });

  await step('GVHD bước 4 (luồng nhanh): Người phê duyệt phải mở nguồn đối chiếu rồi mới công bố được', async () => {
    const fv = await makeFastSubmitted();
    await rejects(() => workflow.publish(String(fv), tvC, pubBody), /đối chiếu/, 'công bố khi chưa đối chiếu nguồn');
    await evidence.verifyLink(String(fv), tvC, {
      snapshotId: await snapOf(fv), decision: 'accepted', checkedOriginal: true, reason: 'Mo van ban goc, khop dieu kien huong va ngay hieu luc',
    });
    const r = await workflow.publish(String(fv), tvC, pubBody);
    assert.equal(r.status, 'published');
    const row = (await pg.query(`SELECT approved_by, editorial_status FROM knowledge_version WHERE id=$1`, [fv])).rows[0];
    assert.equal(Number(row.approved_by), tvC.id, 'luồng nhanh: Người phê duyệt là người duyệt');
    // Không ai được công bố bài mình nhập: tác giả không có quyền, và CSDL cũng chặn.
    await rejects(() => workflow.publish(String(fv), tvA, pubBody), /không được thực hiện/, 'Biên tập viên công bố');
  });

  await step('GVHD bước 4: Người phê duyệt chuyển tài liệu xếp nhầm rủi ro thấp sang Kiểm duyệt viên', async () => {
    const fv = await makeFastSubmitted();
    await rejects(() => workflow.transferToReview(String(fv), tvB, { reason: 'Kiem duyet vien tu chuyen' }), /không được thực hiện/, 'Kiểm duyệt viên tự chuyển');
    const r = await workflow.transferToReview(String(fv), tvC, { reason: 'Noi dung co dieu kien rieng can xac minh ky' });
    assert.equal(r.reviewTrack, 'xac_minh');
    const row = (await pg.query(`SELECT risk_level, review_track FROM knowledge_version WHERE id=$1`, [fv])).rows[0];
    assert.deepEqual({ ...row }, { risk_level: 'cao', review_track: 'xac_minh' });
    assert.ok((await queue('cho_xac_minh')).includes(fv));
    // Giờ là luồng xác minh: Người phê duyệt không tự công bố khi chưa có Kiểm duyệt viên.
    await rejects(() => workflow.publish(String(fv), tvC, pubBody), /approved/, 'công bố khi chưa xác minh');
    await evidence.verifyLink(String(fv), tvB, {
      snapshotId: await snapOf(fv), decision: 'accepted', checkedOriginal: true, reason: 'Kiem duyet vien doi chieu tung y voi van ban goc',
    });
    await workflow.approve(String(fv), tvB, {
      reason: 'Doi chieu so hieu, dieu khoan va ngay hieu luc voi ban goc', verifiedLegal: true, verifiedEvidence: true,
    });
    assert.ok((await queue('cho_phe_duyet')).includes(fv), 'đã xác minh thì về hàng chờ Người phê duyệt');
  });

  await step('GVHD bước 4: Người phê duyệt trả lại bản đã xác minh; Biên tập viên sửa tiếp được', async () => {
    const approvedId = (await pg.query(`SELECT id FROM knowledge_version WHERE editorial_status='approved' ORDER BY id DESC LIMIT 1`)).rows[0].id;
    await rejects(() => workflow.returnByApprover(String(approvedId), tvC, { reason: 'ngan' }), /Lý do trả lại/, 'lý do ngắn');
    const r = await workflow.returnByApprover(String(approvedId), tvC, { reason: 'Dieu kien huong chua ghi ro thoi han nop ho so' });
    assert.equal(r.status, 'rejected');
    const row = (await pg.query(`SELECT editorial_status, approved_by FROM knowledge_version WHERE id=$1`, [approvedId])).rows[0];
    assert.equal(row.editorial_status, 'rejected');
    assert.equal(row.approved_by, null);
    const d = await admin.detail(String(approvedId));
    const saved = await workflow.saveDraft(String(approvedId), tvA, {
      title: d.title, summary: d.summary, bodyMarkdown: `${d.bodyMarkdown} Nop ho so trong 03 thang.`, effectiveFrom: '2026-01-01',
    });
    assert.equal(saved.status, 'draft');
  });

  await step('GVHD bước 4: Người phê duyệt trả lại tài liệu luồng nhanh', async () => {
    const fv = await makeFastSubmitted();
    await rejects(() => workflow.returnByApprover(String(fv), tvB, { reason: 'Kiem duyet vien tra lai bai luong nhanh' }), /không được thực hiện/, 'Kiểm duyệt viên dùng nút của Người phê duyệt');
    const r = await workflow.returnByApprover(String(fv), tvC, { reason: 'Thieu doi tuong duoc huong trong noi dung' });
    assert.equal(r.status, 'rejected');
  });

  await step('GVHD bước 5: Người phê duyệt & Quản trị gỡ công bố; Kiểm duyệt viên bị chặn', async () => {
    const pub = (await pg.query(`SELECT id FROM knowledge_version WHERE editorial_status='published' AND withdrawn_at IS NULL ORDER BY id DESC LIMIT 1`)).rows[0].id;
    await rejects(() => workflow.withdraw(String(pub), tvB, { reason: 'Kiem duyet vien tu go cong bo' }), /không được thực hiện/, 'Kiểm duyệt viên gỡ');
    const w = await workflow.withdraw(String(pub), po, { reason: 'Phat hien sai nghiem trong, can go ngay', emergency: true });
    assert.equal(w.status, 'withdrawn');
    const note = (await pg.query(`SELECT reason_note FROM moderation_event WHERE version_id=$1 AND action='withdraw' ORDER BY id DESC LIMIT 1`, [pub])).rows[0]?.reason_note ?? '';
    assert.match(note, /Phat hien sai nghiem trong/);
  });

  await step('GVHD bước 5: Biên tập viên, Kiểm duyệt viên đề xuất gỡ; Người phê duyệt gỡ hoặc không gỡ', async () => {
    const id = String(v1);
    const pendingOf = async () => (await pg.query(
      `SELECT proposal_status AS s FROM withdraw_proposal WHERE version_id=$1 ORDER BY id`, [v1])).rows.map((r) => r.s);
    await rejects(() => workflow.proposeWithdraw(id, tvC, { reasonKind: 'sai_noi_dung', reason: 'Nguoi phe duyet tu de xuat' }), /không được thực hiện/, 'Người phê duyệt đề xuất');
    await rejects(() => workflow.proposeWithdraw(id, tvA, { reasonKind: 'abc', reason: 'Noi dung sai muc phi' }), /Chọn lý do/, 'lý do không hợp lệ');
    await rejects(() => workflow.proposeWithdraw(id, tvA, { reasonKind: 'sai_noi_dung', reason: 'ngan' }), /Mô tả vấn đề/, 'mô tả ngắn');
    await workflow.proposeWithdraw(id, tvA, { reasonKind: 'sai_noi_dung', reason: 'Thoi han giai quyet da doi thanh 05 ngay' });
    await rejects(() => workflow.proposeWithdraw(id, tvB, { reasonKind: 'het_hieu_luc', reason: 'Van ban can cu da het hieu luc' }), /đang chờ/, 'đề xuất trùng');
    // Bài vẫn hiển thị trong lúc chờ.
    const row = (await pg.query(`SELECT editorial_status, withdrawn_at FROM knowledge_version WHERE id=$1`, [v1])).rows[0];
    assert.equal(row.editorial_status, 'published');
    assert.equal(row.withdrawn_at, null);
    assert.equal((await admin.overview()).pendingCounts.withdrawProposals, 1);
    assert.ok((await admin.detail(id)).withdrawProposal, 'trang chi tiết phải thấy đề xuất đang chờ');
    await rejects(() => workflow.listWithdrawProposals(tvA), /không được thực hiện/, 'Biên tập viên xem hàng chờ');
    const list = await workflow.listWithdrawProposals(tvC);
    assert.deepEqual(list.items.map((x) => Number(x.versionId)), [v1]);
    const pid = String(list.items[0].id);
    await rejects(() => workflow.declineWithdrawProposal(pid, tvB, { reason: 'Kiem duyet vien tu tu choi' }), /không được thực hiện/, 'Kiểm duyệt viên tự quyết');
    await workflow.declineWithdrawProposal(pid, tvC, { reason: 'Da kiem tra Cong DVC, thoi han van la 07 ngay' });
    assert.deepEqual(await pendingOf(), ['declined']);
    assert.equal((await workflow.listWithdrawProposals(tvC)).items.length, 0);
    // Đề xuất lần hai, Người phê duyệt gỡ: đề xuất tự đóng ở trạng thái "đã gỡ".
    await workflow.proposeWithdraw(id, tvB, { reasonKind: 'het_hieu_luc', reason: 'Thong tu da bi thay the tu thang 01/2027' });
    await workflow.withdraw(id, tvC, { reason: 'Theo de xuat: thong tu da bi thay the' });
    assert.deepEqual(await pendingOf(), ['declined', 'accepted']);
    const ev = (await pg.query(`SELECT action FROM moderation_event WHERE version_id=$1 AND action IN ('propose_withdraw','decline_withdraw') ORDER BY id`, [v1])).rows.map((r) => r.action);
    assert.deepEqual(ev, ['propose_withdraw', 'decline_withdraw', 'propose_withdraw']);
    await rejects(() => workflow.proposeWithdraw(id, tvA, { reasonKind: 'khac', reason: 'Bai da go roi van de xuat' }), /đang công bố/, 'đề xuất bài đã gỡ');
  });

  await step('Hoàn tác gỡ công bố: gỡ nhầm thì đề xuất quay lại chờ; quá 30 giây thì không hoàn tác được', async () => {
    // Bài mới công bố, chưa có phiên bản mới hơn (bài có bản mới hơn thì không hoàn tác được).
    const fv = await makeFastSubmitted();
    await evidence.verifyLink(String(fv), tvC, {
      snapshotId: await snapOf(fv), decision: 'accepted', checkedOriginal: true, reason: 'Mo van ban goc, khop dieu kien huong va ngay hieu luc',
    });
    await workflow.publish(String(fv), tvC, pubBody);
    const id = String(fv);
    await workflow.proposeWithdraw(id, tvA, { reasonKind: 'nguon_hong', reason: 'Link nguon tren Cong DVC bao loi 404' });
    const w = await workflow.withdraw(id, tvC, { reason: 'Theo de xuat: link nguon bi hong' });
    await workflow.undoWithdraw(id, tvC, { undoToken: w.undoToken });
    const st = (await pg.query(`SELECT proposal_status AS s FROM withdraw_proposal WHERE version_id=$1 ORDER BY id DESC LIMIT 1`, [fv])).rows[0].s;
    assert.equal(st, 'pending', 'gỡ nhầm rồi hoàn tác: đề xuất phải chờ quyết định lại');
    const w2 = await workflow.withdraw(id, tvC, { reason: 'Go lai, thu hoan tac qua 30 giay' });
    await withdrawnSecondsAgo(fv, 40);
    await rejects(() => workflow.undoWithdraw(id, tvC, { undoToken: w2.undoToken }), /quá 30 giây/, 'hoàn tác sau 40 giây');
  });

  await step('Luồng nhanh: gỡ công bố -> gửi duyệt lại -> Phê duyệt (không lỗi ck_gds_publication_chronology) -> Công bố lại', async () => {
    const fv = await makeFastSubmitted();
    await evidence.verifyLink(String(fv), tvC, {
      snapshotId: await snapOf(fv), decision: 'accepted', checkedOriginal: true, reason: 'Mo van ban goc, khop dieu kien huong va ngay hieu luc',
    });
    const app1 = await workflow.publisherApprove(String(fv), tvC, { confirmed: true, reason: 'Dong y phe duyet tai lieu luong nhanh' });
    assert.equal(app1.status, 'approved');
    await workflow.undoPublisherApprove(String(fv), tvC, { undoToken: app1.undoToken });
    const app2 = await workflow.publisherApprove(String(fv), tvC, { confirmed: true, reason: 'Phe duyet lai sau khi hoan tac' });
    assert.equal(app2.status, 'approved');
    const pub1 = await workflow.publish(String(fv), tvC, pubBody);
    assert.equal(pub1.status, 'published');
    // Gỡ công bố, gửi duyệt lại rồi Phê duyệt & Công bố lại (trước đây lỗi 23514 ck_gds_publication_chronology -> HTTP 500)
    await workflow.withdraw(String(fv), tvC, { reason: 'Go de chinh sua lai noi dung va duyet lai' });
    await pg.query(`UPDATE knowledge_version SET editorial_status='review' WHERE id=$1`, [fv]);
    await pg.query(`INSERT INTO moderation_event(version_id, actor_id, action, from_status, to_status, reason_note, occurred_at) VALUES ($1, $2, 'submit', 'published', 'review', 'Gui duyet lai ban da go', NOW())`, [fv, tvA.id]);
    const reApp = await workflow.publisherApprove(String(fv), tvC, { confirmed: true, reason: 'Phe duyet lai tai lieu sau khi go cong bo' });
    assert.equal(reApp.status, 'approved');
    const rePub = await workflow.publish(String(fv), tvC, pubBody);
    assert.equal(rePub.status, 'published');
    const finalRow = (await pg.query(`SELECT editorial_status AS s, withdrawn_at AS w FROM knowledge_version WHERE id=$1`, [fv])).rows[0];
    assert.equal(finalRow.s, 'published');
    assert.equal(finalRow.w, null);
  });

  await step('Đổi lĩnh vực bản nháp: Biên tập viên được, vai trò khác và bài đã công bố thì không; nơi nộp không bắt buộc', async () => {
    const legalCat = Number((await pg.query(`SELECT c.id FROM category c JOIN domain d ON d.id=c.domain_id WHERE d.code='LEGAL' ORDER BY c.id LIMIT 1`)).rows[0].id);
    const r = await workflow.createIntake(tvA, { ...intakeBody, businessCode: 'E2E-DOI-LINH-VUC', documentNumber: '77/2025/TT-E2E',
      relationKind: '', targetDocumentId: '', steps: 'Nop ho so', officeOrganizationId: '' });
    const id = String(r.versionId);
    await rejects(() => workflow.changeDomain(id, tvB, { domainCode: 'LEGAL', categoryId: String(legalCat) }), /không được thực hiện/, 'Kiểm duyệt viên');
    await rejects(() => workflow.changeDomain(id, tvA, { domainCode: 'LEGAL', categoryId: String(adminCat) }), /Danh mục/, 'sai danh mục');
    await workflow.changeDomain(id, tvA, { domainCode: 'LEGAL', categoryId: String(legalCat) });
    const row = (await pg.query(`SELECT ki.kind, d.code, (SELECT count(*)::int FROM procedure_step WHERE version_id=$1) AS steps
      FROM knowledge_version kv JOIN knowledge_item ki ON ki.id=kv.item_id JOIN domain d ON d.id=ki.domain_id WHERE kv.id=$1`, [r.versionId])).rows[0];
    assert.deepEqual(row, { kind: 'benefit', code: 'LEGAL', steps: 0 });
    await workflow.changeDomain(id, po, { domainCode: 'ADMIN', categoryId: String(adminCat) });
    await rejects(() => workflow.changeDomain(String(v1), tvA, { domainCode: 'LEGAL', categoryId: String(legalCat) }), /chưa từng công bố/, 'bài đã công bố');
  });

  await step('Tự duyệt: chỉ Quản trị chính; tài khoản khác có vai trò admin vẫn bị chặn', async () => {
    const otherId = Number((await pg.query(`INSERT INTO app_user (display_name, email, account_status, created_at)
      VALUES ('Quan tri phu', 'phu.e2e@local.test', 'active', NOW()) RETURNING id`)).rows[0].id);
    await pg.query(`INSERT INTO user_role (user_id, role_id, granted_at) SELECT $1::bigint, id, NOW() FROM role WHERE role_code='admin'`, [otherId]);
    const other = { id: otherId, displayName: 'Phu', email: 'phu.e2e@local.test', roles: ['admin'] };
    const mine = async (actor, code) => {
      fastNo++;
      const r = await workflow.createIntake(actor, { ...intakeBody, domainCode: 'LEGAL', categoryId: String(legalCatF), businessCode: code,
        title: `Quyen loi tu duyet ${code}`, documentNumber: `9${fastNo}/2025/TT-E2E`, relationKind: '', targetDocumentId: '',
        sourceUrl: `https://vanban.chinhphu.vn/e2e-${code}`, conditions: 'Dong BHXH du thoi gian theo quy dinh', scopeKind: 'nationwide' });
      const id = String(r.versionId);
      await workflow.runAutoCheck(id, actor, classify);
      await workflow.submit(id, actor, { reason: 'Da doi chieu dieu kien huong voi van ban goc' });
      return id;
    };
    const verify = async (actor, id) => evidence.verifyLink(id, actor, { snapshotId: await snapOf(id), decision: 'accepted', checkedOriginal: true, reason: 'Mo van ban goc, khop dieu kien huong va ngay hieu luc' });
    const a = await mine(other, 'E2E-PHU');
    await rejects(() => verify(other, a), /không được tự xác minh/, 'quản trị phụ tự đối chiếu');
    await rejects(() => workflow.publish(a, other, pubBody), /khác người/, 'quản trị phụ tự công bố');
    const b = await mine(po, 'E2E-CHINH');
    await verify(po, b);
    assert.equal((await workflow.publish(b, po, pubBody)).status, 'published');
    const doc = (await pg.query(`SELECT ld.editorial_status AS s FROM knowledge_basis_document kb JOIN legal_document ld ON ld.id=kb.legal_document_id WHERE kb.knowledge_version_id=$1`, [b])).rows[0];
    assert.equal(doc.s, 'published');
  });

  await step('Thêm cơ quan: chỉ Quản trị chính; chặn trùng tên; cơ quan mới có trong danh sách chọn', async () => {
    const top = { id: ids[3], displayName: 'Quan tri', email: 'admin.e2e@local.test', roles: ['admin'] };
    const input = { name: '  Đội   quản lý thử nghiệm ', organizationType: 'government_agency', receiving: true };
    await rejects(() => mgmt.createOrganization(tvA, input), /Quản trị viên cao nhất/, 'biên tập viên thêm cơ quan');
    const org = await mgmt.createOrganization(top, input);
    assert.equal(org.name, 'Đội quản lý thử nghiệm');
    assert.match(org.code, /^GDS_ORG_THEM_N_[0-9A-F]{12}$/);
    assert.ok((await admin.intakeOptions()).organizations.some((o) => Number(o.id) === org.id && o.code === org.code));
    await rejects(() => mgmt.createOrganization(top, { ...input, name: 'đội quản lý THỬ nghiệm' }), /đã có trong danh mục/, 'trùng tên');
    await rejects(() => mgmt.createOrganization(top, { ...input, name: 'abc' }), /5 đến 200/, 'tên ngắn');
    await rejects(() => mgmt.createOrganization(top, { ...input, name: 'Cơ quan khác', organizationType: 'x' }), /Loại cơ quan/, 'loại sai');
  });

  await step('Thùng rác: chỉ Quản trị chính xóa bài đã công bố; bài biến khỏi danh sách; khôi phục được', async () => {
    const top = { id: ids[3], displayName: 'Quan tri', email: 'admin.e2e@local.test', roles: ['admin'] };
    const target = (await pg.query(`SELECT kv.id, ki.business_code AS code, ki.id AS item FROM knowledge_version kv
      JOIN knowledge_item ki ON ki.id=kv.item_id WHERE kv.editorial_status='published' AND kv.withdrawn_at IS NULL ORDER BY kv.id LIMIT 1`)).rows[0];
    const id = String(target.id);
    const listed = async () => JSON.stringify(await admin.list({ q: target.code })).includes(target.code);
    const why = { reason: 'Bai trung voi mot bai khac' };
    assert.ok(await listed(), 'truoc khi xoa phai thay bai');
    await rejects(() => mgmt.trashItem(tvC, id, why), /Quản trị viên cao nhất/, 'người phê duyệt xóa');
    await rejects(() => mgmt.trashItem(top, id, { reason: 'ngan' }), /10 đến 500/, 'lý do ngắn');
    await mgmt.trashItem(top, id, why);
    assert.equal(await listed(), false);
    await rejects(() => mgmt.trashItem(top, id, why), /đã nằm trong Thùng rác/, 'xóa hai lần');
    assert.ok((await mgmt.listTrash(top)).items.some((x) => x.businessCode === target.code));
    await rejects(() => mgmt.listTrash(tvA), /Quản trị viên cao nhất/, 'xem thùng rác');
    await mgmt.restoreItem(top, id);
    assert.ok(await listed(), 'khoi phuc xong phai thay lai');
    await rejects(() => mgmt.restoreItem(top, id), /không nằm trong Thùng rác/, 'khôi phục hai lần');
  });

  await step('Thùng rác: quá 7 ngày thì xóa vĩnh viễn đúng bài đó; chưa đủ ngày thì giữ; chốt chặn bật lại', async () => {
    const top = { id: ids[3], displayName: 'Quan tri', email: 'admin.e2e@local.test', roles: ['admin'] };
    const purger = new ValidityRefreshService(db);
    const count = async (sqlText, args = []) => Number((await pg.query(sqlText, args)).rows[0].n);
    const targets = (await pg.query(`SELECT max(kv.id) AS id, ki.id AS item, ki.kind FROM knowledge_item ki
      JOIN knowledge_version kv ON kv.item_id=ki.id GROUP BY ki.id, ki.kind ORDER BY ki.id`)).rows;
    assert.ok(targets.length >= 2, 'can it nhat 2 bai');
    const itemsBefore = await count('SELECT count(*) AS n FROM knowledge_item');
    for (const t of targets) await mgmt.trashItem(top, String(t.id), { reason: 'Xoa de kiem tra tu don' });
    assert.equal(await purger.purgeTrash(), 0, 'chua du 7 ngay');
    await pg.query(`UPDATE knowledge_item SET deleted_at = NOW() - INTERVAL '8 days' WHERE id <> $1 AND deleted_at IS NOT NULL`, [targets[0].item]);
    assert.equal(await purger.purgeTrash(), targets.length - 1);
    assert.equal(await count('SELECT count(*) AS n FROM knowledge_item'), itemsBefore - (targets.length - 1));
    assert.equal(await count('SELECT count(*) AS n FROM knowledge_version WHERE item_id=$1', [targets[0].item]) > 0, true);
    assert.equal(await count(`SELECT count(*) AS n FROM audit_log WHERE action='purge'`), targets.length - 1);
    await rejects(() => pg.query('DELETE FROM moderation_event'), /./, 'nhật ký duyệt vẫn không xóa tay được');
    await rejects(() => pg.query(`DELETE FROM knowledge_version WHERE item_id=$1`, [targets[0].item]), /./, 'bài đã công bố vẫn không xóa tay được');
    assert.equal(await count(`SELECT count(*) AS n FROM pg_trigger WHERE tgenabled='D'`), 0, 'moi trigger da bat lai');
    await mgmt.restoreItem(top, String(targets[0].id));
    console.log(`   da xoa vinh vien ${targets.length - 1} bai, loai: ${[...new Set(targets.slice(1).map((t) => t.kind))].join(', ')}`);
  });

  await pg.close();
  console.log(`ADMIN WORKFLOW E2E: ${passed}/${passed} PASS (PGlite, mã máy chủ thật, không đụng CSDL thật)`);
}

run().catch((err) => {
  console.error('FAIL:', err);
  process.exitCode = 1;
});
