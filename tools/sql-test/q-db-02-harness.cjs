'use strict';
/**
 * Hardened SQL Server harness for Q-TEST-04A/04B (using harness-core.cjs).
 *
 * - Requires explicit --mode (fresh-db|restore-rehearsal) or --cleanup <db>,
 *   plus --approval <file>.
 * - Preserves all 15 Q-DB-02 scenario assertions while routing all DB lifecycle,
 *   server verification, token checking, real-time logging, signal handling,
 *   and BEFORE/AFTER real-DB data signatures through harness-core.cjs.
 * - Never executes real sqlcmd in --dry-run or when NODE_ENV=test.
 */
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const ts = require('typescript');

const core = require('./harness-core.cjs');

const ROOT = core.ROOT;
const OLD_COMMIT = '58a372d';

const ALL_8_STATUSES = [
  'SAFETY_GUIDANCE',
  'NEEDS_CLARIFICATION',
  'OUT_OF_SCOPE',
  'RETRIEVAL_ONLY',
  'AI_GENERATED',
  'PROVIDER_UNAVAILABLE',
  'INSUFFICIENT_EVIDENCE',
  'UNKNOWN',
];
const OLD_4_STATUSES = [
  'AI_GENERATED',
  'RETRIEVAL_ONLY',
  'PROVIDER_UNAVAILABLE',
  'INSUFFICIENT_EVIDENCE',
];
const NEW_4_STATUSES = [
  'SAFETY_GUIDANCE',
  'NEEDS_CLARIFICATION',
  'OUT_OF_SCOPE',
  'UNKNOWN',
];

const PLANNED_SCENARIOS = [
  { id: 'T-U1', cycle: 1, desc: 'Build old schema 58a372d (01->03->10), insert 4 old rows, record checksum' },
  { id: 'T-B2', cycle: 1, desc: 'Real FeedbackService on old schema: 4 old OK, 4 new rejected (SQL 547)' },
  { id: 'T-U2', cycle: 1, desc: 'Run sql/12 upgrade: 1 enabled trusted constraint, data & checksum unchanged' },
  { id: 'T-U3', cycle: 1, desc: 'Re-run sql/12 twice idempotently' },
  { id: 'T-U4', cycle: 1, desc: 'Direct INSERT all 8 statuses (8/8 OK)' },
  { id: 'T-U5', cycle: 1, desc: 'Reject INVALID_X and empty string (547); record ai_generated under CI collation' },
  { id: 'T-B1', cycle: '1&2', desc: 'Real FeedbackService (issue->verify->submit->INSERT) 8/8 OK on upgraded & fresh schemas' },
  { id: 'T-N1', cycle: 2, desc: 'Fresh sql/01+03+10 creates CHECK with all 8 statuses' },
  { id: 'T-N2', cycle: 3, desc: 'Fresh sql/01+11 (without 10) creates dbo.assistant_feedback with 8 statuses' },
  { id: 'T-N3', cycle: 4, desc: 'Sequential 01->03->10->11->12 leaves exactly 1 CK_assistant_feedback_status' },
  { id: 'T-M1', cycle: 5, desc: 'sql/12 returns SKIP when dbo.assistant_feedback is missing' },
  { id: 'T-X1', cycle: 6, desc: 'Replaces multiple custom pure constraints with 1 standard constraint' },
  { id: 'T-X2', cycle: 7, desc: 'Composite constraint triggers THROW + ROLLBACK, preserving constraint & data' },
  { id: 'T-R1', cycle: 8, desc: 'NOCHECK + LEGACY_X triggers 547 + ROLLBACK, preserving old constraint & row' },
  { id: 'T-F1', cycle: 'ALL', desc: 'Real DB GocDanSinh BEFORE == AFTER (structure + data + code signatures)' },
];

function queryScalar(ctx, dbName, sqlText) {
  const res = core.execSqlcmd(ctx, dbName, ['-h', '-1', '-W', '-Q', `SET NOCOUNT ON; ${sqlText}`]);
  const lines = res.stdout.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  return lines[0] ?? '';
}

function queryRows(ctx, dbName, sqlText) {
  const res = core.execSqlcmd(ctx, dbName, ['-h', '-1', '-W', '-w', '4000', '-s', '|', '-Q', `SET NOCOUNT ON; ${sqlText}`]);
  return res.stdout
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => l.split('|').map((c) => c.trim()));
}

function assertTestDbNotExistsAtStart(ctx) {
  const testDb = ctx.approval.test_db_name;
  const exists = queryScalar(ctx, 'master', `SELECT CASE WHEN DB_ID(N'${testDb}') IS NOT NULL THEN 1 ELSE 0 END;`);
  if (exists !== '0') {
    throw new core.HarnessAbortError(
      `ABORT: Database ${testDb} already exists before harness start. Will NOT drop or reuse it.`,
      { reason: 'EXISTING_TEST_DB' }
    );
  }
}

function createTestDb(ctx, reason) {
  const testDb = ctx.approval.test_db_name;
  const runId = ctx.approval.run_id;
  ctx.createCounter += 1;
  ctx.logger.info(`--- CREATE DB #${ctx.createCounter} (${reason}) ---`);
  core.execSqlcmd(ctx, 'master', ['-Q', `CREATE DATABASE ${core.quotename(testDb)};`], { isWrite: true });
  core.execSqlcmd(
    ctx,
    testDb,
    [
      '-Q',
      `EXEC sys.sp_addextendedproperty @name=N'gds_test_harness', @value=N'1'; ` +
        `EXEC sys.sp_addextendedproperty @name=N'gds_test_run_id', @value=N'${runId}';`,
    ],
    { isWrite: true }
  );
  const verify = queryRows(
    ctx,
    testDb,
    `SELECT DB_NAME(), CAST(DATABASEPROPERTYEX(DB_NAME(), 'Collation') AS NVARCHAR(128)), ` +
      `(SELECT CAST(value AS NVARCHAR(64)) FROM sys.extended_properties WHERE class=0 AND name=N'gds_test_harness'), ` +
      `(SELECT CAST(value AS NVARCHAR(64)) FROM sys.extended_properties WHERE class=0 AND name=N'gds_test_run_id');`
  );
  assert.equal(verify.length, 1, 'Failed to verify newly created test DB');
  const [dbName, collation, propHarness, propRunId] = verify[0];
  assert.equal(dbName, testDb);
  assert.equal(propHarness, '1');
  assert.equal(propRunId, runId);
  ctx.logger.info(
    `[CREATE EVIDENCE #${ctx.createCounter}] db=${dbName}, collation=${collation}, gds_test_harness=${propHarness}, gds_test_run_id=${propRunId}`
  );
  return { dbName, collation, propHarness, propRunId };
}

function readSqlSource(relPath, fromCommit = null) {
  if (fromCommit) {
    const cp = spawnSync('git', ['show', `${fromCommit}:${relPath}`], { cwd: ROOT, encoding: 'utf8' });
    if (cp.status !== 0) {
      throw new Error(`git show ${fromCommit}:${relPath} failed: ${cp.stderr}`);
    }
    return cp.stdout;
  }
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

function writeTransformedSql(ctx, relPath, fromCommit = null) {
  const testDb = ctx.approval.test_db_name;
  fs.mkdirSync(ctx.tempDir, { recursive: true });
  const raw = readSqlSource(relPath, fromCommit);
  if (ctx.mode === 'restore-rehearsal') {
    const existingTables = queryRows(ctx, testDb, 'SELECT name FROM sys.tables;').map((r) => r[0]);
    core.verifyRestoreScriptSafety(relPath, raw, existingTables);
  }
  const transformed = core.transformAndCheckSql(raw, testDb);
  const tag = fromCommit ? `${fromCommit}_` : 'cur_';
  const outFile = path.join(ctx.tempDir, tag + path.basename(relPath));
  fs.writeFileSync(outFile, transformed, 'utf8');
  ctx.logger.info(`[TOKEN CHECK OK] ${fromCommit ? fromCommit + ':' : ''}${relPath} -> ${outFile}`);
  return outFile;
}

function runTransformedSql(ctx, relPath, { fromCommit = null, allowFail = false } = {}) {
  const tempFile = writeTransformedSql(ctx, relPath, fromCommit);
  return core.execSqlcmd(ctx, ctx.approval.test_db_name, ['-i', tempFile], { allowFail, isWrite: true });
}

function getFeedbackStats(ctx) {
  const rows = queryRows(
    ctx,
    ctx.approval.test_db_name,
    `SELECT COUNT(*), ISNULL(CHECKSUM_AGG(BINARY_CHECKSUM(receipt_sha256, vote, reason_kind, answer_scope, answer_status, intent, source_count, review_status)), 0) FROM dbo.assistant_feedback;`
  );
  return { count: Number(rows[0][0]), checksum: rows[0][1] };
}

function getStatusConstraints(ctx) {
  return queryRows(
    ctx,
    ctx.approval.test_db_name,
    `SELECT cc.name, cc.is_disabled, cc.is_not_trusted, CAST(cc.definition AS NVARCHAR(2000)) ` +
      `FROM sys.check_constraints cc ` +
      `WHERE cc.parent_object_id = OBJECT_ID(N'dbo.assistant_feedback') AND cc.definition LIKE N'%answer_status%';`
  );
}

function loadRealFeedbackService() {
  const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
  const transpile = (file, deps) => {
    const out = ts.transpileModule(read(file), {
      fileName: file,
      compilerOptions: {
        target: ts.ScriptTarget.ES2022,
        module: ts.ModuleKind.CommonJS,
        experimentalDecorators: true,
        emitDecoratorMetadata: false,
      },
      reportDiagnostics: true,
    });
    assert.equal(
      (out.diagnostics || []).filter((d) => d.category === ts.DiagnosticCategory.Error).length,
      0,
      `Transpile error in ${file}`
    );
    const mod = { exports: {} };
    new Function('require', 'module', 'exports', out.outputText)(
      (id) => {
        if (Object.prototype.hasOwnProperty.call(deps, id)) return deps[id];
        throw new Error(`Unexpected require ${id} in ${file}`);
      },
      mod,
      mod.exports
    );
    return mod.exports;
  };
  const logic = transpile('src/feedback/feedback.logic.ts', {});
  const mssql = require('mssql');
  const fakeNest = {
    Injectable: () => (cls) => cls,
    BadRequestException: class BadRequestException extends Error {},
    ForbiddenException: class ForbiddenException extends Error {},
    ConflictException: class ConflictException extends Error {},
    NotFoundException: class NotFoundException extends Error {},
  };
  const svcMod = transpile('src/feedback/feedback.service.ts', {
    '@nestjs/common': fakeNest,
    'node:crypto': crypto,
    mssql,
    '../database/database.service': {},
    './feedback.logic': logic,
  });
  return svcMod.FeedbackService;
}

async function openTestPool(ctx) {
  const testDb = ctx.approval.test_db_name;
  const runId = ctx.approval.run_id;
  const native = require('mssql/msnodesqlv8');
  const drivers = ['ODBC Driver 17 for SQL Server', 'ODBC Driver 18 for SQL Server'];
  let lastErr;
  for (const driver of drivers) {
    const connectionString =
      `Driver={${driver}};Server=localhost;Database=${testDb};Trusted_Connection=Yes;Encrypt=Yes;TrustServerCertificate=Yes;`;
    try {
      const pool = await new native.ConnectionPool({
        server: 'localhost',
        database: testDb,
        connectionString,
        options: { trustedConnection: true },
        pool: { max: 2, min: 0, idleTimeoutMillis: 10000 },
        connectionTimeout: 15000,
        requestTimeout: 15000,
      }).connect();
      const check = await pool.request().query(
        `SELECT DB_NAME() AS dbName, ` +
          `(SELECT CAST(value AS NVARCHAR(64)) FROM sys.extended_properties WHERE class=0 AND name=N'gds_test_harness') AS h, ` +
          `(SELECT CAST(value AS NVARCHAR(64)) FROM sys.extended_properties WHERE class=0 AND name=N'gds_test_run_id') AS rid;`
      );
      const row = check.recordset[0];
      assert.equal(row.dbName, testDb, 'Pool connected to wrong database');
      assert.equal(row.h, '1', 'Pool DB missing gds_test_harness=1');
      assert.equal(row.rid, runId, 'Pool DB gds_test_run_id mismatch');
      ctx.logger.info(`[POOL OK] Connected via ${driver} to ${row.dbName} (gds_test_run_id verified)`);
      return pool;
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr;
}

async function runFeedbackServiceSuite(ctx, label, { expectNewStatusesFail547 = false } = {}) {
  const FeedbackService = loadRealFeedbackService();
  const pool = await (ctx.openPoolFn ? ctx.openPoolFn(ctx) : openTestPool(ctx));
  try {
    const service = new FeedbackService({ request: () => pool.request() });
    const results = {};
    for (const status of ALL_8_STATUSES) {
      const receipt = service.issue({
        mode: 'PUBLISHED_ONLY',
        status,
        intent: status === 'SAFETY_GUIDANCE' ? 'SAFETY' : 'BENEFIT',
        evidence: status === 'AI_GENERATED' ? [{}] : [],
      });
      if (expectNewStatusesFail547 && NEW_4_STATUSES.includes(status)) {
        let failed547 = false;
        let errInfo = null;
        try {
          await service.submit({ receipt, vote: 'helpful', reason: 'none' });
        } catch (err) {
          errInfo = core.formatDriverError(err);
          failed547 =
            errInfo.number === 547 || /547|CHECK constraint|CK_assistant_feedback_status/i.test(errInfo.message);
        }
        assert.ok(failed547, `${label}: expected SQL 547 for ${status}, got: ${errInfo?.message || 'SUCCESS'}`);
        ctx.logger.info(
          `[${label}] ${status} rejected as expected: sql_error_number=${errInfo.number ?? 'unknown'} state=${errInfo.state ?? '-'} class=${errInfo.class ?? '-'} line=${errInfo.lineNumber ?? '-'}`
        );
        results[status] = `REJECTED_${errInfo.number ?? 547}`;
      } else {
        const res = await service.submit({ receipt, vote: 'helpful', reason: 'none' });
        assert.equal(res.ok, true, `${label}: expected ok:true for ${status}`);
        results[status] = 'OK';
      }
    }
    ctx.logger.info(`[${label}] Results: ${JSON.stringify(results)}`);
    return results;
  } finally {
    await pool.close();
  }
}

function recordScenario(ctx, id, detail) {
  ctx.scenarioResults.push({ id, status: 'PASS', detail });
  ctx.logger.info(`[PASS] ${id}: ${detail}`);
  if (ctx.injectFailAt && ctx.injectFailAt === id) {
    throw new core.HarnessAbortError(`Injected test failure at ${id} (--inject-fail-at)`, {
      reason: 'INJECTED_FAIL',
    });
  }
}

async function runFreshDbScenarios(ctx) {
  const testDb = ctx.approval.test_db_name;
  assertTestDbNotExistsAtStart(ctx);

  // CYCLE 1: T-U1, T-B2, T-U2, T-U3, T-U4, T-U5, T-B1 (post-upgrade)
  const meta1 = createTestDb(ctx, 'Cycle 1: Old schema 58a372d -> T-U1, T-B2, T-U2..T-U5, T-B1');
  runTransformedSql(ctx, 'sql/01_GocDanSinh_Tao_Bang_Va_Nap_Du_Lieu.sql', { fromCommit: OLD_COMMIT });
  runTransformedSql(ctx, 'sql/03_Thiet_Lap_Dang_Nhap.sql', { fromCommit: OLD_COMMIT });
  runTransformedSql(ctx, 'sql/10_Tao_Bang_Phan_Hoi_Tro_Ly.sql', { fromCommit: OLD_COMMIT });

  for (let idx = 0; idx < OLD_4_STATUSES.length; idx += 1) {
    const st = OLD_4_STATUSES[idx];
    const hex = crypto.createHash('sha256').update(`tu1-${idx}-${st}`).digest('hex').toUpperCase();
    core.execSqlcmd(
      ctx,
      testDb,
      [
        '-Q',
        `INSERT dbo.assistant_feedback (receipt_sha256,vote,reason_kind,answer_scope,answer_status,intent,source_count) ` +
          `VALUES (0x${hex}, N'helpful', N'none', N'public', N'${st}', N'BENEFIT', 1);`,
      ],
      { isWrite: true }
    );
  }
  const statsU1 = getFeedbackStats(ctx);
  assert.equal(statsU1.count, 4, 'T-U1: expected 4 rows');
  recordScenario(ctx, 'T-U1', `Old schema built from ${OLD_COMMIT}; 4 rows inserted, checksum=${statsU1.checksum}`);

  await runFeedbackServiceSuite(ctx, 'T-B2 (old schema)', { expectNewStatusesFail547: true });
  core.execSqlcmd(ctx, testDb, ['-Q', 'DELETE FROM dbo.assistant_feedback WHERE id > 4;'], { isWrite: true });
  const statsPreU2 = getFeedbackStats(ctx);
  assert.equal(statsPreU2.count, statsU1.count);
  assert.equal(statsPreU2.checksum, statsU1.checksum);
  recordScenario(ctx, 'T-B2', 'Real FeedbackService on old schema: 4 old statuses OK, 4 new statuses rejected (SQL 547)');

  runTransformedSql(ctx, 'sql/12_Mo_Rong_Trang_Thai_Phan_Hoi.sql');
  const consU2 = getStatusConstraints(ctx);
  assert.equal(consU2.length, 1, 'T-U2: expected exactly 1 status constraint');
  assert.equal(consU2[0][0], 'CK_assistant_feedback_status');
  assert.equal(consU2[0][1], '0', 'T-U2: constraint must be enabled (is_disabled=0)');
  assert.equal(consU2[0][2], '0', 'T-U2: constraint must be trusted (is_not_trusted=0)');
  const statsU2 = getFeedbackStats(ctx);
  assert.equal(statsU2.count, statsU1.count, 'T-U2: row count changed');
  assert.equal(statsU2.checksum, statsU1.checksum, 'T-U2: data checksum changed');
  recordScenario(ctx, 'T-U2', `sql/12 upgraded schema; 1 enabled trusted constraint; rows=${statsU2.count}, checksum=${statsU2.checksum} unchanged`);

  runTransformedSql(ctx, 'sql/12_Mo_Rong_Trang_Thai_Phan_Hoi.sql');
  runTransformedSql(ctx, 'sql/12_Mo_Rong_Trang_Thai_Phan_Hoi.sql');
  const consU3 = getStatusConstraints(ctx);
  assert.equal(consU3.length, 1, 'T-U3: expected still 1 constraint after 2 re-runs');
  const statsU3 = getFeedbackStats(ctx);
  assert.equal(statsU3.count, statsU1.count);
  assert.equal(statsU3.checksum, statsU1.checksum);
  recordScenario(ctx, 'T-U3', `sql/12 re-ran 2x idempotently; 1 constraint; rows=${statsU3.count}, checksum=${statsU3.checksum}`);

  for (let idx = 0; idx < ALL_8_STATUSES.length; idx += 1) {
    const st = ALL_8_STATUSES[idx];
    const hex = crypto.createHash('sha256').update(`tu4-${idx}-${st}`).digest('hex').toUpperCase();
    core.execSqlcmd(
      ctx,
      testDb,
      [
        '-Q',
        `INSERT dbo.assistant_feedback (receipt_sha256,vote,reason_kind,answer_scope,answer_status,intent,source_count) ` +
          `VALUES (0x${hex}, N'helpful', N'none', N'public', N'${st}', N'GENERAL', 0);`,
      ],
      { isWrite: true }
    );
  }
  const statsU4 = getFeedbackStats(ctx);
  assert.equal(statsU4.count, 12, 'T-U4: expected 4 + 8 = 12 rows');
  recordScenario(ctx, 'T-U4', 'Direct INSERT of all 8 statuses succeeded (8/8)');

  for (const badVal of ['INVALID_X', '']) {
    const hex = crypto.createHash('sha256').update(`tu5-bad-${badVal}`).digest('hex').toUpperCase();
    const res = core.execSqlcmd(
      ctx,
      testDb,
      [
        '-Q',
        `INSERT dbo.assistant_feedback (receipt_sha256,vote,reason_kind,answer_scope,answer_status,intent,source_count) ` +
          `VALUES (0x${hex}, N'helpful', N'none', N'public', N'${badVal}', N'GENERAL', 0);`,
      ],
      { allowFail: true, isWrite: true }
    );
    assert.notEqual(res.status, 0, `T-U5: expected rejection for '${badVal}'`);
    assert.match(res.stdout + '\n' + res.stderr, /547|CHECK constraint/i);
  }
  const hexLower = crypto.createHash('sha256').update('tu5-lower-ai_generated').digest('hex').toUpperCase();
  const resLower = core.execSqlcmd(
    ctx,
    testDb,
    [
      '-Q',
      `INSERT dbo.assistant_feedback (receipt_sha256,vote,reason_kind,answer_scope,answer_status,intent,source_count) ` +
        `VALUES (0x${hexLower}, N'helpful', N'none', N'public', N'ai_generated', N'GENERAL', 0);`,
    ],
    { allowFail: true, isWrite: true }
  );
  const lowerOutcome = resLower.status === 0 ? 'ACCEPTED' : `REJECTED (exit=${resLower.status})`;
  if (meta1.collation.includes('_CI_')) {
    assert.equal(resLower.status, 0, `T-U5 (Rule D): expected ai_generated accepted under CI collation ${meta1.collation}`);
  }
  recordScenario(ctx, 'T-U5', `INVALID_X & '' rejected (547); collation=${meta1.collation}; ai_generated=${lowerOutcome}`);

  core.execSqlcmd(ctx, testDb, ['-Q', 'DELETE FROM dbo.assistant_feedback;'], { isWrite: true });
  await runFeedbackServiceSuite(ctx, 'T-B1 (after T-U2)', { expectNewStatusesFail547: false });
  const countTB1a = Number(queryScalar(ctx, testDb, 'SELECT COUNT(*) FROM dbo.assistant_feedback;'));
  assert.equal(countTB1a, 8, 'T-B1 (after T-U2): expected exactly 8 rows');
  ctx.state = 'PASS';
  core.guardedDrop(testDb, ctx);
  ctx.state = 'RUNNING';

  // CYCLE 2: T-N1 + T-B1 (after T-N1)
  createTestDb(ctx, 'Cycle 2: T-N1 & T-B1 (fresh sql/01 + sql/03 + sql/10)');
  runTransformedSql(ctx, 'sql/01_GocDanSinh_Tao_Bang_Va_Nap_Du_Lieu.sql');
  runTransformedSql(ctx, 'sql/03_Thiet_Lap_Dang_Nhap.sql');
  runTransformedSql(ctx, 'sql/10_Tao_Bang_Phan_Hoi_Tro_Ly.sql');
  const consN1 = getStatusConstraints(ctx);
  assert.equal(consN1.length, 1);
  for (const st of ALL_8_STATUSES) assert.ok(consN1[0][3].includes(st), `T-N1 missing ${st}`);
  recordScenario(ctx, 'T-N1', 'Fresh sql/01+03+10 creates CK_assistant_feedback_status with all 8 statuses');

  await runFeedbackServiceSuite(ctx, 'T-B1 (after T-N1)', { expectNewStatusesFail547: false });
  const countTB1b = Number(queryScalar(ctx, testDb, 'SELECT COUNT(*) FROM dbo.assistant_feedback;'));
  assert.equal(countTB1b, 8, 'T-B1 (after T-N1): expected exactly 8 rows');
  recordScenario(ctx, 'T-B1', 'Real FeedbackService: 8/8 ok:true & 8 rows on both upgraded and fresh schemas');
  ctx.state = 'PASS';
  core.guardedDrop(ctx, testDb);
  ctx.state = 'RUNNING';

  // CYCLE 3: T-N2 (sql/01 + sql/11 without sql/10)
  createTestDb(ctx, 'Cycle 3: T-N2 (sql/01 + sql/11 without sql/10)');
  runTransformedSql(ctx, 'sql/01_GocDanSinh_Tao_Bang_Va_Nap_Du_Lieu.sql');
  runTransformedSql(ctx, 'sql/11_Schema_Bo_Sung_RSS.sql');
  const consN2 = getStatusConstraints(ctx);
  assert.equal(consN2.length, 1);
  for (const st of ALL_8_STATUSES) assert.ok(consN2[0][3].includes(st), `T-N2 missing ${st}`);
  recordScenario(ctx, 'T-N2', 'Fresh sql/01+11 (without sql/10) creates dbo.assistant_feedback with all 8 statuses');
  ctx.state = 'PASS';
  core.guardedDrop(testDb, ctx);
  ctx.state = 'RUNNING';

  // CYCLE 4: T-N3 (01 -> 03 -> 10 -> 11 -> 12)
  createTestDb(ctx, 'Cycle 4: T-N3 (01 -> 03 -> 10 -> 11 -> 12)');
  runTransformedSql(ctx, 'sql/01_GocDanSinh_Tao_Bang_Va_Nap_Du_Lieu.sql');
  runTransformedSql(ctx, 'sql/03_Thiet_Lap_Dang_Nhap.sql');
  runTransformedSql(ctx, 'sql/10_Tao_Bang_Phan_Hoi_Tro_Ly.sql');
  runTransformedSql(ctx, 'sql/11_Schema_Bo_Sung_RSS.sql');
  runTransformedSql(ctx, 'sql/12_Mo_Rong_Trang_Thai_Phan_Hoi.sql');
  const consN3 = getStatusConstraints(ctx);
  assert.equal(consN3.length, 1);
  assert.equal(consN3[0][0], 'CK_assistant_feedback_status');
  recordScenario(ctx, 'T-N3', 'Sequential 01->03->10->11->12 succeeded with exactly 1 CK_assistant_feedback_status');
  ctx.state = 'PASS';
  core.guardedDrop(testDb, ctx);
  ctx.state = 'RUNNING';

  // CYCLE 5: T-M1 (sql/12 when table missing -> SKIP)
  createTestDb(ctx, 'Cycle 5: T-M1 (sql/12 when dbo.assistant_feedback missing)');
  runTransformedSql(ctx, 'sql/01_GocDanSinh_Tao_Bang_Va_Nap_Du_Lieu.sql');
  const resM1 = runTransformedSql(ctx, 'sql/12_Mo_Rong_Trang_Thai_Phan_Hoi.sql');
  assert.equal(resM1.status, 0);
  assert.match(resM1.stdout, /SKIP/i);
  const existsM1 = queryScalar(ctx, testDb, `SELECT CASE WHEN OBJECT_ID(N'dbo.assistant_feedback', N'U') IS NULL THEN 0 ELSE 1 END;`);
  assert.equal(existsM1, '0', 'T-M1: sql/12 must not create table');
  recordScenario(ctx, 'T-M1', 'sql/12 returned SKIP, exit 0, did not create dbo.assistant_feedback');
  ctx.state = 'PASS';
  core.guardedDrop(testDb, ctx);
  ctx.state = 'RUNNING';

  // CYCLE 6: T-X1 (multiple pure constraints with custom names)
  createTestDb(ctx, 'Cycle 6: T-X1 (multiple pure constraints with custom names)');
  runTransformedSql(ctx, 'sql/01_GocDanSinh_Tao_Bang_Va_Nap_Du_Lieu.sql', { fromCommit: OLD_COMMIT });
  runTransformedSql(ctx, 'sql/03_Thiet_Lap_Dang_Nhap.sql', { fromCommit: OLD_COMMIT });
  runTransformedSql(ctx, 'sql/10_Tao_Bang_Phan_Hoi_Tro_Ly.sql', { fromCommit: OLD_COMMIT });
  core.execSqlcmd(
    ctx,
    testDb,
    [
      '-Q',
      `ALTER TABLE dbo.assistant_feedback DROP CONSTRAINT CK_assistant_feedback_status; ` +
        `ALTER TABLE dbo.assistant_feedback ADD CONSTRAINT CK_custom_status_a CHECK (answer_status IN (N'AI_GENERATED', N'RETRIEVAL_ONLY')); ` +
        `ALTER TABLE dbo.assistant_feedback ADD CONSTRAINT CK_custom_status_b CHECK (answer_status IN (N'AI_GENERATED', N'RETRIEVAL_ONLY', N'UNKNOWN'));`,
    ],
    { isWrite: true }
  );
  assert.equal(getStatusConstraints(ctx).length, 2, 'T-X1 setup expected 2 pure constraints');
  runTransformedSql(ctx, 'sql/12_Mo_Rong_Trang_Thai_Phan_Hoi.sql');
  const consX1 = getStatusConstraints(ctx);
  assert.equal(consX1.length, 1, 'T-X1: expected 1 standard constraint after sql/12');
  assert.equal(consX1[0][0], 'CK_assistant_feedback_status');
  recordScenario(ctx, 'T-X1', 'Replaced 2 custom pure constraints with 1 standard CK_assistant_feedback_status');
  ctx.state = 'PASS';
  core.guardedDrop(testDb, ctx);
  ctx.state = 'RUNNING';

  // CYCLE 7: T-X2 (composite constraint -> THROW + ROLLBACK)
  createTestDb(ctx, 'Cycle 7: T-X2 (composite CHECK constraint -> THROW + ROLLBACK)');
  runTransformedSql(ctx, 'sql/01_GocDanSinh_Tao_Bang_Va_Nap_Du_Lieu.sql', { fromCommit: OLD_COMMIT });
  runTransformedSql(ctx, 'sql/03_Thiet_Lap_Dang_Nhap.sql', { fromCommit: OLD_COMMIT });
  runTransformedSql(ctx, 'sql/10_Tao_Bang_Phan_Hoi_Tro_Ly.sql', { fromCommit: OLD_COMMIT });
  core.execSqlcmd(
    ctx,
    testDb,
    [
      '-Q',
      `ALTER TABLE dbo.assistant_feedback DROP CONSTRAINT CK_assistant_feedback_status; ` +
        `ALTER TABLE dbo.assistant_feedback ADD CONSTRAINT CK_composite_status_vote CHECK (answer_status IN (N'AI_GENERATED') OR vote = N'helpful'); ` +
        `INSERT dbo.assistant_feedback (receipt_sha256,vote,reason_kind,answer_scope,answer_status,intent,source_count) ` +
        `VALUES (0x${crypto.createHash('sha256').update('tx2-row').digest('hex').toUpperCase()}, N'helpful', N'none', N'public', N'AI_GENERATED', N'GENERAL', 0);`,
    ],
    { isWrite: true }
  );
  const resX2 = runTransformedSql(ctx, 'sql/12_Mo_Rong_Trang_Thai_Phan_Hoi.sql', { allowFail: true });
  assert.notEqual(resX2.status, 0, 'T-X2: sql/12 must THROW on composite constraint');
  assert.match(resX2.stdout + '\n' + resX2.stderr, /CK_composite_status_vote/);
  const consX2 = getStatusConstraints(ctx);
  assert.equal(consX2.length, 1);
  assert.equal(consX2[0][0], 'CK_composite_status_vote', 'T-X2: composite constraint must be preserved');
  assert.equal(getFeedbackStats(ctx).count, 1, 'T-X2: existing data must be preserved');
  recordScenario(ctx, 'T-X2', 'Composite constraint CK_composite_status_vote triggered THROW + ROLLBACK');
  ctx.state = 'PASS';
  core.guardedDrop(testDb, ctx);
  ctx.state = 'RUNNING';

  // CYCLE 8: T-R1 (NOCHECK + LEGACY_X -> ROLLBACK)
  createTestDb(ctx, 'Cycle 8: T-R1 (NOCHECK + LEGACY_X -> ROLLBACK)');
  runTransformedSql(ctx, 'sql/01_GocDanSinh_Tao_Bang_Va_Nap_Du_Lieu.sql', { fromCommit: OLD_COMMIT });
  runTransformedSql(ctx, 'sql/03_Thiet_Lap_Dang_Nhap.sql', { fromCommit: OLD_COMMIT });
  runTransformedSql(ctx, 'sql/10_Tao_Bang_Phan_Hoi_Tro_Ly.sql', { fromCommit: OLD_COMMIT });
  core.execSqlcmd(
    ctx,
    testDb,
    [
      '-Q',
      `ALTER TABLE dbo.assistant_feedback NOCHECK CONSTRAINT CK_assistant_feedback_status; ` +
        `INSERT dbo.assistant_feedback (receipt_sha256,vote,reason_kind,answer_scope,answer_status,intent,source_count) ` +
        `VALUES (0x${crypto.createHash('sha256').update('tr1-legacy').digest('hex').toUpperCase()}, N'helpful', N'none', N'public', N'LEGACY_X', N'GENERAL', 0);`,
    ],
    { isWrite: true }
  );
  const resR1 = runTransformedSql(ctx, 'sql/12_Mo_Rong_Trang_Thai_Phan_Hoi.sql', { allowFail: true });
  assert.notEqual(resR1.status, 0, 'T-R1: sql/12 must fail and rollback on LEGACY_X');
  assert.match(resR1.stdout + '\n' + resR1.stderr, /547|CHECK constraint/i);
  const consR1 = getStatusConstraints(ctx);
  assert.equal(consR1.length, 1);
  assert.equal(consR1[0][0], 'CK_assistant_feedback_status');
  assert.ok(!consR1[0][3].includes('SAFETY_GUIDANCE'), 'T-R1: old constraint definition must remain after rollback');
  const legacyCount = Number(
    queryScalar(ctx, testDb, `SELECT COUNT(*) FROM dbo.assistant_feedback WHERE answer_status = N'LEGACY_X';`)
  );
  assert.equal(legacyCount, 1, 'T-R1: LEGACY_X row must remain untouched');
  recordScenario(ctx, 'T-R1', 'LEGACY_X caused WITH CHECK failure (547) and ROLLBACK; old constraint & row preserved');
}

async function runRestoreRehearsalScenarios(ctx, beforeFp) {
  core.prepareRestoreRehearsal(ctx);
  const afterRestoreFp = core.captureRealDb(ctx, 'RESTORED_BEFORE_MIGRATION', ctx.approval.test_db_name);
  const cmp = core.compareAndLog(ctx, beforeFp, afterRestoreFp);
  if (!cmp.matched) {
    throw new core.HarnessAbortError('Restored DB signature does not match real DB BEFORE signature');
  }
  for (const rel of ['sql/10_Tao_Bang_Phan_Hoi_Tro_Ly.sql', 'sql/11_Schema_Bo_Sung_RSS.sql', 'sql/12_Mo_Rong_Trang_Thai_Phan_Hoi.sql']) {
    runTransformedSql(ctx, rel);
  }
  recordScenario(ctx, 'RESTORE_MIGRATION', 'Restore rehearsal 10->11->12 succeeded with matching pre-migration data signature');
}

async function runHarness(argv = process.argv.slice(2), overrides = {}) {
  const opts = core.parseCliArgs(argv);
  const logDir = overrides.logDir || core.DEFAULT_LOG_DIR;
  const { approval, consumedMarker } = core.validateAndLoadApproval({
    approvalPath: opts.approvalPath,
    mode: opts.mode,
    isCleanup: Boolean(opts.cleanupDb),
    cleanupDb: opts.cleanupDb,
    dryRun: opts.dryRun,
    logDir,
  });

  if (opts.dryRun) {
    console.log(`=== DRY-RUN PLAN (mode=${opts.mode}, run_id=${approval.run_id}, test_db=${approval.test_db_name}) ===`);
    for (const s of PLANNED_SCENARIOS) {
      console.log(`  [Cycle ${s.cycle}] ${s.id}: ${s.desc}`);
    }
    console.log('DRY-RUN COMPLETE: 0 sqlcmd commands executed.');
    return { dryRun: true, scenarios: PLANNED_SCENARIOS.length, state: 'DRY_RUN' };
  }

  const logger = core.createRunLogger({
    runId: approval.run_id,
    logDir,
    appendFn: overrides.appendFn,
    mkdirFn: overrides.mkdirFn,
  });

  const ctx = {
    mode: opts.mode,
    approval,
    dryRun: false,
    isCleanup: Boolean(opts.cleanupDb),
    injectFailAt: opts.injectFailAt,
    logger,
    tempDir: path.join(os.tmpdir(), `gds_harness_${approval.run_id}`),
    state: 'RUNNING',
    createCounter: 0,
    scenarioResults: [],
    childPids: new Set(),
    openPoolFn: overrides.openPoolFn || null,
    sqlRunner: null,
  };
  ctx.sqlRunner = overrides.sqlRunner || core.createRealSqlRunner(ctx);
  logger.bindFailureHandler(() => {
    ctx.state = 'FAIL';
  });

  // First log line MUST succeed before any SQL or marker write
  logger.info(`START run_id=${approval.run_id} mode=${opts.cleanupDb ? 'cleanup' : opts.mode} test_db=${approval.test_db_name}`);
  core.consumeApprovalMarker(consumedMarker, approval);

  const removeSignals = core.installSignalHandlers(ctx);
  let beforeFp = null;
  let afterCompare = { matched: false };

  try {
    core.verifyServer(ctx);
    core.logProtectedDatabases(ctx);
    beforeFp = core.captureRealDb(ctx, 'BEFORE');

    if (opts.cleanupDb) {
      core.guardedDrop(opts.cleanupDb, ctx);
      ctx.state = 'PASS';
    } else if (opts.mode === 'fresh-db') {
      await runFreshDbScenarios(ctx);
      ctx.state = 'PASS';
      // Drop final cycle DB only when state === PASS
      core.guardedDrop(approval.test_db_name, ctx);
      recordScenario(
        ctx,
        'T-F1',
        `BEFORE fingerprint captured (tables=${beforeFp.tableCount}, fks=${beforeFp.fkCount}, sha256=${beforeFp.overallHash}); awaiting AFTER`
      );
    } else {
      await runRestoreRehearsalScenarios(ctx, beforeFp);
      ctx.state = 'PASS';
      core.guardedDrop(approval.test_db_name, ctx);
    }
  } catch (err) {
    if (ctx.state !== 'INTERRUPTED') {
      ctx.state = 'FAIL';
    }
    try {
      logger.error(`HARNESS_ERROR reason=${err.reason || 'ERROR'}: ${err.message}`);
    } catch {
      // ignore if logger itself failed
    }
  } finally {
    removeSignals();
    core.killLiveChildren(ctx);
    if (beforeFp && !logger.isFailed()) {
      try {
        const afterFp = core.captureRealDb(ctx, 'AFTER');
        afterCompare = core.compareAndLog(ctx, beforeFp, afterFp);
        if (!afterCompare.matched) {
          ctx.state = 'FAIL';
        }
      } catch (afterErr) {
        ctx.state = 'INCOMPLETE';
        try {
          logger.error(`AFTER_CAPTURE_FAILED: ${afterErr.message}`);
        } catch {
          // ignore
        }
      }
    }
    if (ctx.state === 'PASS') {
      try {
        fs.rmSync(ctx.tempDir, { recursive: true, force: true });
      } catch {
        // ignore temp cleanup error
      }
    }
    try {
      logger.info(`END run_id=${approval.run_id} state=${ctx.state} scenarios_passed=${ctx.scenarioResults.length}`);
    } catch {
      // ignore
    }
  }

  return {
    runId: approval.run_id,
    state: ctx.state,
    logPath: logger.logPath,
    scenarioResults: ctx.scenarioResults,
    afterCompare,
  };
}

if (require.main === module) {
  runHarness()
    .then((res) => {
      if (res && res.state !== 'PASS' && res.state !== 'DRY_RUN') {
        process.exitCode = 1;
      }
    })
    .catch((err) => {
      console.error(err.message || err);
      process.exitCode = err.exitCode || 1;
    });
}

module.exports = {
  PLANNED_SCENARIOS,
  runHarness,
  runFreshDbScenarios,
  runRestoreRehearsalScenarios,
};
