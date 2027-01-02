import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { PGlite } from '@electric-sql/pglite';
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto';

const require = createRequire(import.meta.url);
const EXTRAS = require('./lib/assistant-extras.cjs');
const ts = require('typescript');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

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

function makeDbAdapter(pg) {
  const { bindNamedParams } = loadTs('src/database/database.service.ts', {
    mssql: {},
    pg: { Pool: class {} },
    './db-types': {},
    './sql-dialect': loadTs('src/database/sql-dialect.ts'),
  });
  const { getDialect } = loadTs('src/database/sql-dialect.ts');
  const dialect = getDialect('postgres');
  const makeReq = () => {
    const params = new Map();
    return {
      input(name, _type, val) {
        if (arguments.length === 2) params.set(name, _type);
        else params.set(name, val);
        return this;
      },
      async query(sqlText) {
        const { text, values } = bindNamedParams(sqlText, params);
        const res = await pg.query(text, values);
        return { recordset: res.rows ?? [], rowsAffected: [res.affectedRows ?? res.rows?.length ?? 0] };
      },
    };
  };
  return {
    dialect,
    request: makeReq,
    transaction: (fn) => fn(makeReq),
  };
}

async function run() {
  const pg = await PGlite.create({ extensions: { pgcrypto } });
  await pg.exec('CREATE ROLE anon NOLOGIN; CREATE ROLE authenticated NOLOGIN;');
  const pgDir = path.join(ROOT, 'db', 'postgres');
  for (const f of [
    '01_schema_tables.sql',
    '02_core_seed_and_rbac.sql',
    '03_functions_and_procedures.sql',
    '04_triggers_constraints_security.sql',
  ]) {
    await pg.exec(fs.readFileSync(path.join(pgDir, f), 'utf8'));
  }

  const db = makeDbAdapter(pg);
  const queries = loadTs('src/procedures/procedures.queries.ts', {
    '../database/sql-dialect': { getDialect: () => db.dialect },
  });
  const searchLogic = loadTs('src/search/search.logic.ts');
  const { SearchService } = loadTs('src/search/search.service.ts', {
    '../database/db-types': { BigInt: 'bigint' },
    '../database/database.service': { DatabaseService: class {} },
    '../procedures/procedures.queries': queries,
    './search.logic': searchLogic, ...EXTRAS.searchModules,
  });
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
    './intent-classifier': loadTs('src/assistant/intent-classifier.ts', { fs, path }),
  });
  const { HealthController } = loadTs('src/health/health.controller.ts', {
    '../database/database.service': { DatabaseService: class {} },
  });

  // Seed users (editor=101, reviewer=102, publisher=103), org, source, snapshot, verification, and 2 docs (old -> replaced by new)
  const usersRes = await pg.query(`
    INSERT INTO app_user (display_name, email, account_status, created_at) VALUES
      ('Editor A', 'editor.e2e@local.test', 'active', NOW()),
      ('Reviewer B', 'reviewer.e2e@local.test', 'active', NOW()),
      ('Publisher C', 'publisher.e2e@local.test', 'active', NOW())
    RETURNING id;
  `);
  const [uEditor, uReviewer, uPublisher] = usersRes.rows.map((r) => Number(r.id));
  await pg.query(`
    INSERT INTO user_role (user_id, role_id, granted_at)
    SELECT $1::bigint, id, NOW() FROM role WHERE role_code = 'editor'
    UNION ALL SELECT $2::bigint, id, NOW() FROM role WHERE role_code = 'reviewer'
    UNION ALL SELECT $3::bigint, id, NOW() FROM role WHERE role_code = 'publisher';
  `, [uEditor, uReviewer, uPublisher]);

  const orgId = Number((await pg.query(`SELECT id FROM organization ORDER BY id LIMIT 1`)).rows[0].id);
  const srcId = Number((await pg.query(`
    INSERT INTO source (organization_id, source_kind, title, canonical_url, trust_tier, created_at)
    VALUES ($1, 'official_portal', 'Cong bao Chinh phu', 'https://congbao.chinhphu.vn/e2e-doc', 1, NOW())
    RETURNING id;
  `, [orgId])).rows[0].id);
  const snapId = Number((await pg.query(`
    INSERT INTO source_snapshot (source_id, captured_at, content_sha256, captured_url, capture_method)
    VALUES ($1, NOW(), decode(repeat('ab',32), 'hex'), 'https://congbao.chinhphu.vn/e2e-doc', 'web')
    RETURNING id;
  `, [srcId])).rows[0].id);
  await pg.query(`
    INSERT INTO source_verification (source_snapshot_id, reviewer_id, decision, evidence_note, verified_at, valid_until)
    VALUES ($1, $2, 'accepted', 'Verified E2E source', NOW(), NOW() + INTERVAL '365 days');
  `, [snapId, uReviewer]);

  const legalDocId = Number((await pg.query(`SELECT id FROM domain WHERE code='LEGAL'`)).rows[0].id);
  const legalCatId = Number((await pg.query(`SELECT id FROM category WHERE domain_id=$1 ORDER BY id LIMIT 1`, [legalDocId])).rows[0].id);

  // Create Old Doc (10/2020/ND-CP) -> Step 1..4 -> Published -> AI can query it
  const oldLdId = Number((await pg.query(`
    INSERT INTO legal_document (issuing_organization_id, document_number, title, document_kind, issued_on, effective_from, validity_status, editorial_status, approved_by, approved_at, published_at)
    VALUES ($1, '10/2020/ND-CP', 'Nghi dinh cu ve tro cap dac thu E2E', 'nghi_dinh', '2020-01-01', '2020-02-01', 'con_hieu_luc', 'published', $2, NOW(), NOW())
    RETURNING id;
  `, [orgId, uReviewer])).rows[0].id);
  const oldItemId = Number((await pg.query(`
    INSERT INTO knowledge_item (domain_id, business_code, kind, canonical_title, created_by, created_at)
    VALUES ($1, 'E2E-OLD-2020', 'benefit', 'Quy dinh cu 10/2020/ND-CP ve ho tro dan sinh E2E', $2, NOW()) RETURNING id;
  `, [legalDocId, uEditor])).rows[0].id);
  const oldVerId = Number((await pg.query(`
    INSERT INTO knowledge_version (item_id, version_no, editorial_status, title, summary, body_markdown, content_sha256, effective_from, created_by, created_at)
    VALUES ($1, 1, 'draft', 'Quy dinh cu 10/2020/ND-CP ve ho tro dan sinh E2E', 'Tom tat quy dinh cu ve ho tro dan sinh dac thu E2E.', 'Noi dung chi tiet nghi dinh 10/2020/ND-CP ve ho tro dan sinh E2E.', decode(repeat('cd',32),'hex'), '2020-02-01', $2, NOW())
    RETURNING id;
  `, [oldItemId, uEditor])).rows[0].id);
  await pg.query(`INSERT INTO item_category (item_id, category_id, domain_id, is_primary) VALUES ($1, $2, $3, TRUE);`, [oldItemId, legalCatId, legalDocId]);
  await pg.query(`INSERT INTO item_scope (version_id, scope_kind) VALUES ($1, 'nationwide');`, [oldVerId]);
  await pg.query(`INSERT INTO benefit_detail (version_id, beneficiary_group, entitlement_text, claim_guidance) VALUES ($1, 'Nguoi dan', 'Ho tro dan sinh dac thu', 'Nop ho so tai UBND');`, [oldVerId]);
  await pg.query(`INSERT INTO benefit_condition (version_id, condition_no, condition_text, condition_type) VALUES ($1, 1, 'Cu tru hop phap', 'other');`, [oldVerId]);
  await pg.query(`INSERT INTO knowledge_version_source (version_id, snapshot_id, evidence_role) VALUES ($1, $2, 'primary');`, [oldVerId, snapId]);
  await pg.query(`INSERT INTO knowledge_basis_document (knowledge_version_id, legal_document_id, basis_role) VALUES ($1, $2, 'primary');`, [oldVerId, oldLdId]);
  await pg.query(`SELECT usp_record_content_check($1, $2, 'Da doi chieu ban goc');`, [oldVerId, uEditor]);
  await pg.query(`SELECT usp_run_auto_check($1, $2);`, [oldVerId, uEditor]);
  await pg.query(`UPDATE knowledge_version SET editorial_status='review' WHERE id=$1;`, [oldVerId]);
  await pg.query(`SELECT usp_classify_knowledge_version($1, $2, 'thap', 'Phan loai luong nhanh E2E');`, [oldVerId, uReviewer]);
  await pg.query(`SELECT usp_approve_knowledge_version($1, $2, 'Duyet E2E');`, [oldVerId, uPublisher]);
  await pg.query(`SELECT usp_publish_knowledge_version($1, $2);`, [oldVerId, uPublisher]);

  const searchSvc = new SearchService(db);
  const assistantSvc = new AssistantService(searchSvc);
  const healthCtrl = new HealthController(db);

  // Verify old doc appears in Search & AI before replacement
  const beforeSearch = await searchSvc.search({ q: 'ho tro dan sinh dac thu E2E', domain: 'LEGAL', limit: '5' }, false);
  assert.ok(beforeSearch.results.some((r) => r.businessCode === 'E2E-OLD-2020'), 'Old doc must be searchable before replacement');
  const beforeAi = await assistantSvc.ask({ question: 'Quy dinh 10/2020/ND-CP ve ho tro dan sinh dac thu E2E la gi?', domain: 'LEGAL' }, false);
  assert.ok(beforeAi.evidence.some((e) => e.businessCode === 'E2E-OLD-2020'), 'AI must retrieve old doc while active');

  // Create New Doc (99/2026/ND-CP) on verify_track replacing Old Doc (10/2020/ND-CP)
  const newLdId = Number((await pg.query(`
    INSERT INTO legal_document (issuing_organization_id, document_number, title, document_kind, issued_on, effective_from, validity_status)
    VALUES ($1, '99/2026/ND-CP', 'Nghi dinh moi thay the ho tro dan sinh E2E', 'nghi_dinh', '2026-01-01', '2026-02-01', 'con_hieu_luc')
    RETURNING id;
  `, [orgId])).rows[0].id);
  const newItemId = Number((await pg.query(`
    INSERT INTO knowledge_item (domain_id, business_code, kind, canonical_title, created_by, created_at)
    VALUES ($1, 'E2E-NEW-2026', 'benefit', 'Quy dinh moi 99/2026/ND-CP ve ho tro dan sinh E2E', $2, NOW()) RETURNING id;
  `, [legalDocId, uEditor])).rows[0].id);
  const newVerId = Number((await pg.query(`
    INSERT INTO knowledge_version (item_id, version_no, editorial_status, title, summary, body_markdown, content_sha256, effective_from, created_by, created_at)
    VALUES ($1, 1, 'draft', 'Quy dinh moi 99/2026/ND-CP ve ho tro dan sinh E2E', 'Tom tat quy dinh moi thay the 10/2020/ND-CP ve ho tro dan sinh E2E.', 'Noi dung chi tiet nghi dinh 99/2026/ND-CP thay the nghi dinh cu.', decode(repeat('ef',32),'hex'), '2026-02-01', $2, NOW())
    RETURNING id;
  `, [newItemId, uEditor])).rows[0].id);
  await pg.query(`INSERT INTO item_category (item_id, category_id, domain_id, is_primary) VALUES ($1, $2, $3, TRUE);`, [newItemId, legalCatId, legalDocId]);
  await pg.query(`INSERT INTO item_scope (version_id, scope_kind) VALUES ($1, 'nationwide');`, [newVerId]);
  await pg.query(`INSERT INTO benefit_detail (version_id, beneficiary_group, entitlement_text, claim_guidance) VALUES ($1, 'Nguoi dan', 'Ho tro dan sinh moi 2026', 'Nop ho so tai UBND');`, [newVerId]);
  await pg.query(`INSERT INTO benefit_condition (version_id, condition_no, condition_text, condition_type) VALUES ($1, 1, 'Cu tru hop phap', 'other');`, [newVerId]);
  await pg.query(`INSERT INTO knowledge_version_source (version_id, snapshot_id, evidence_role) VALUES ($1, $2, 'primary');`, [newVerId, snapId]);
  await pg.query(`INSERT INTO knowledge_basis_document (knowledge_version_id, legal_document_id, basis_role) VALUES ($1, $2, 'primary');`, [newVerId, newLdId]);
  await pg.query(`
    INSERT INTO legal_document_relation (from_document_id, to_document_id, relation_kind, effective_on, note)
    VALUES ($1, $2, 'thay_the', '2026-02-01', 'Thay the toan bo');
  `, [newLdId, oldLdId]);
  await pg.query(`SELECT usp_record_content_check($1, $2, 'Da doi chieu ban goc');`, [newVerId, uEditor]);
  await pg.query(`SELECT usp_run_auto_check($1, $2);`, [newVerId, uEditor]);
  await pg.query(`UPDATE knowledge_version SET editorial_status='review' WHERE id=$1;`, [newVerId]);
  await pg.query(`SELECT usp_classify_knowledge_version($1, $2, 'cao', 'Thay the van ban cu E2E');`, [newVerId, uReviewer]);
  await pg.query(`SELECT usp_approve_knowledge_version($1, $2, 'Duyet thay the E2E');`, [newVerId, uReviewer]);
  await pg.query(`SELECT usp_publish_knowledge_version($1, $2);`, [newVerId, uPublisher]);
  await pg.query(`SELECT usp_refresh_legal_validity(NULL);`);

  const oldStatus = (await pg.query(`SELECT validity_status FROM legal_document WHERE id=$1`, [oldLdId])).rows[0].validity_status;
  assert.equal(oldStatus, 'het_hieu_luc', 'Old document must automatically become het_hieu_luc');

  // Verify over live HTTP server that old doc is GONE and new doc is SERVED
  const server = http.createServer(async (req, res) => {
    const u = new URL(req.url, 'http://127.0.0.1');
    if (req.method === 'GET' && u.pathname === '/api/health') {
      const data = await healthCtrl.health();
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(data));
      return;
    }
    if (req.method === 'GET' && u.pathname === '/api/search') {
      const data = await searchSvc.search({ q: u.searchParams.get('q') || '', domain: u.searchParams.get('domain') || 'ALL', limit: '10' }, false);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(data));
      return;
    }
    if (req.method === 'POST' && u.pathname === '/api/assistant/ask') {
      let body = '';
      for await (const ch of req) body += ch;
      const data = await assistantSvc.ask(JSON.parse(body), false);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(data));
      return;
    }
    res.writeHead(404);
    res.end('Not Found');
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}`;

  try {
    const hRes = await fetch(`${base}/api/health`).then((r) => r.json());
    assert.equal(hRes.ok, true);
    assert.equal(hRes.db, 'connected');

    const sRes = await fetch(`${base}/api/search?q=${encodeURIComponent('ho tro dan sinh dac thu E2E')}&domain=LEGAL`).then((r) => r.json());
    const sCodes = sRes.results.map((r) => r.businessCode);
    assert.ok(!sCodes.includes('E2E-OLD-2020'), 'Expired old doc must NOT appear in HTTP search');
    assert.ok(sCodes.includes('E2E-NEW-2026'), 'New replacing doc must appear in HTTP search');

    const aRes = await fetch(`${base}/api/assistant/ask`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question: 'Quy dinh ve ho tro dan sinh dac thu E2E la gi?', domain: 'LEGAL' }),
    }).then((r) => r.json());
    const aCodes = aRes.evidence.map((e) => e.businessCode);
    assert.ok(!aCodes.includes('E2E-OLD-2020'), 'AI must NOT use expired old doc');
    assert.ok(aCodes.includes('E2E-NEW-2026'), 'AI must use new replacing doc');

    console.log('E2E 5-STEP + REPLACEMENT + LIVE HTTP CHECKS: PASS (old doc -> het_hieu_luc, excluded from AI & HTTP search; new doc active)');
  } finally {
    await new Promise((resolve) => server.close(resolve));
    await pg.close();
  }
}

run().catch((err) => {
  console.error('FAIL:', err);
  process.exitCode = 1;
});
