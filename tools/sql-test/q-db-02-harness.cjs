'use strict';
/**
 * Live SQL Server harness for Q-DB-02 on dedicated test database GocDanSinh_Test1b.
 *
 * Safety invariants (HANDOFF_DOT1B.md Section 4 & 5):
 * - NEVER reads .env, NEVER uses DatabaseService, NEVER starts backend.
 * - NEVER executes repository sql/ files directly; transforms \bGocDanSinh\b -> GocDanSinh_Test1b
 *   into an external temp folder and verifies zero standalone GocDanSinh tokens remain.
 * - Aborts immediately if GocDanSinh_Test1b already exists at startup.
 * - Tags every created test DB with gds_test_harness=1 and gds_test_run_id=<run_id>.
 * - Only DROPs GocDanSinh_Test1b when previous scenario passed, name matches, both extended
 *   properties match current run_id, and all mssql pools are closed.
 * - Performs exactly two read-only metadata fingerprints on GocDanSinh (before & after).
 */
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const ts = require('typescript');

const ROOT = path.resolve(__dirname, '..', '..');
const TEST_DB = 'GocDanSinh_Test1b';
const REAL_DB = 'GocDanSinh';
const OLD_COMMIT = '58a372d';
const RUN_ID = crypto.randomUUID();
const TEMP_DIR = path.join(os.tmpdir(), `gds_test1b_${RUN_ID}`);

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

const scenarioResults = [];
let createCounter = 0;

function log(msg) {
  console.log(msg);
}

function runSqlcmd(dbName, extraArgs, { allowFail = false } = {}) {
  const args = ['-S', 'localhost', '-E', '-C', '-d', dbName, '-b', ...extraArgs];
  log(`[SQLCMD] sqlcmd ${args.map((a) => (/\s/.test(a) ? `"${a}"` : a)).join(' ')}`);
  const cp = spawnSync('sqlcmd', args, { encoding: 'utf8' });
  if (cp.error) {
    throw new Error(`Failed to execute sqlcmd: ${cp.error.message}`);
  }
  const stdout = (cp.stdout || '').trim();
  const stderr = (cp.stderr || '').trim();
  if (!allowFail && cp.status !== 0) {
    throw new Error(`sqlcmd exited ${cp.status}\nSTDOUT:\n${stdout}\nSTDERR:\n${stderr}`);
  }
  return { status: cp.status, stdout, stderr };
}

function queryScalar(dbName, sqlText) {
  const res = runSqlcmd(dbName, ['-h', '-1', '-W', '-Q', `SET NOCOUNT ON; ${sqlText}`]);
  const lines = res.stdout.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  return lines[0] ?? '';
}

function queryRows(dbName, sqlText) {
  const res = runSqlcmd(dbName, ['-h', '-1', '-W', '-w', '4000', '-s', '|', '-Q', `SET NOCOUNT ON; ${sqlText}`]);
  return res.stdout
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => l.split('|').map((c) => c.trim()));
}

function getRealDbFingerprint(label) {
  const rows = queryRows(
    REAL_DB,
    "SELECT (SELECT COUNT(*) FROM sys.tables), (SELECT COUNT(*) FROM sys.foreign_keys), (SELECT CONVERT(NVARCHAR(40), MAX(modify_date), 126) FROM sys.objects);"
  );
  assert.equal(rows.length, 1, `Expected 1 fingerprint row (${label})`);
  const fp = { tables: rows[0][0], fks: rows[0][1], maxModifyDate: rows[0][2] };
  log(`[FINGERPRINT ${label}] GocDanSinh -> tables=${fp.tables}, foreign_keys=${fp.fks}, max_modify_date=${fp.maxModifyDate}`);
  return fp;
}

function assertTestDbNotExistsAtStart() {
  const exists = queryScalar(
    'master',
    `SELECT CASE WHEN DB_ID(N'${TEST_DB}') IS NOT NULL THEN 1 ELSE 0 END;`
  );
  if (exists !== '0') {
    throw new Error(
      `ABORT: Database ${TEST_DB} already exists before harness start. Per Section 4.2, will NOT drop, reuse, or modify it.`
    );
  }
}

function createTestDb(reason) {
  createCounter += 1;
  log(`\n--- CREATE DB #${createCounter} (${reason}) ---`);
  runSqlcmd('master', ['-Q', `CREATE DATABASE [${TEST_DB}];`]);
  runSqlcmd(TEST_DB, [
    '-Q',
    `EXEC sys.sp_addextendedproperty @name=N'gds_test_harness', @value=N'1'; ` +
      `EXEC sys.sp_addextendedproperty @name=N'gds_test_run_id', @value=N'${RUN_ID}';`,
  ]);
  const verify = queryRows(
    TEST_DB,
    `SELECT DB_NAME(), CAST(DATABASEPROPERTYEX(DB_NAME(), 'Collation') AS NVARCHAR(128)), ` +
      `(SELECT CAST(value AS NVARCHAR(64)) FROM sys.extended_properties WHERE class=0 AND name=N'gds_test_harness'), ` +
      `(SELECT CAST(value AS NVARCHAR(64)) FROM sys.extended_properties WHERE class=0 AND name=N'gds_test_run_id');`
  );
  assert.equal(verify.length, 1, 'Failed to verify newly created test DB');
  const [dbName, collation, propHarness, propRunId] = verify[0];
  assert.equal(dbName, TEST_DB);
  assert.equal(propHarness, '1');
  assert.equal(propRunId, RUN_ID);
  log(`[CREATE EVIDENCE #${createCounter}] db=${dbName}, collation=${collation}, gds_test_harness=${propHarness}, gds_test_run_id=${propRunId}`);
  return { dbName, collation, propHarness, propRunId };
}

function safeDropTestDb(reason) {
  assert.equal(TEST_DB, 'GocDanSinh_Test1b', 'DB name safety check failed');
  const props = queryRows(
    TEST_DB,
    `SELECT DB_NAME(), ` +
      `(SELECT CAST(value AS NVARCHAR(64)) FROM sys.extended_properties WHERE class=0 AND name=N'gds_test_harness'), ` +
      `(SELECT CAST(value AS NVARCHAR(64)) FROM sys.extended_properties WHERE class=0 AND name=N'gds_test_run_id');`
  );
  assert.equal(props.length, 1, 'Cannot read extended properties before DROP');
  const [dbName, propHarness, propRunId] = props[0];
  assert.equal(dbName, TEST_DB, 'Refusing DROP: DB name mismatch');
  assert.equal(propHarness, '1', 'Refusing DROP: gds_test_harness != 1');
  assert.equal(propRunId, RUN_ID, 'Refusing DROP: gds_test_run_id != current run_id');
  log(`[SAFE DROP] Verified db=${dbName}, gds_test_harness=${propHarness}, gds_test_run_id=${propRunId} (${reason})`);
  runSqlcmd('master', [
    '-Q',
    `ALTER DATABASE [${TEST_DB}] SET SINGLE_USER WITH ROLLBACK IMMEDIATE; DROP DATABASE [${TEST_DB}];`,
  ]);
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

function writeTransformedSql(relPath, fromCommit = null) {
  fs.mkdirSync(TEMP_DIR, { recursive: true });
  const raw = readSqlSource(relPath, fromCommit);
  // Case-sensitive standalone token replacement: keeps lowercase gocdansinh_reader / gocdansinh_workflow intact.
  const transformed = raw.replace(/\bGocDanSinh\b/g, TEST_DB);
  if (/\bGocDanSinh\b/.test(transformed)) {
    throw new Error(`TOKEN SAFETY ABORT: standalone GocDanSinh token remained after transform for ${relPath}`);
  }
  const tag = fromCommit ? `${fromCommit}_` : 'cur_';
  const outFile = path.join(TEMP_DIR, tag + path.basename(relPath));
  fs.writeFileSync(outFile, transformed, 'utf8');
  log(`[TOKEN CHECK OK] ${fromCommit ? fromCommit + ':' : ''}${relPath} -> ${outFile} (0 standalone GocDanSinh tokens)`);
  return outFile;
}

function runTransformedSql(relPath, { fromCommit = null, dbName = TEST_DB, allowFail = false } = {}) {
  const tempFile = writeTransformedSql(relPath, fromCommit);
  return runSqlcmd(dbName, ['-i', tempFile], { allowFail });
}

function getFeedbackStats() {
  const rows = queryRows(
    TEST_DB,
    `SELECT COUNT(*), ISNULL(CHECKSUM_AGG(BINARY_CHECKSUM(receipt_sha256, vote, reason_kind, answer_scope, answer_status, intent, source_count, review_status)), 0) FROM dbo.assistant_feedback;`
  );
  return { count: Number(rows[0][0]), checksum: rows[0][1] };
}

function getStatusConstraints() {
  return queryRows(
    TEST_DB,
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

async function openTestPool() {
  const native = require('mssql/msnodesqlv8');
  const drivers = ['ODBC Driver 17 for SQL Server', 'ODBC Driver 18 for SQL Server'];
  let lastErr;
  for (const driver of drivers) {
    const connectionString =
      `Driver={${driver}};Server=localhost;Database=${TEST_DB};Trusted_Connection=Yes;Encrypt=Yes;TrustServerCertificate=Yes;`;
    try {
      const pool = await new native.ConnectionPool({
        server: 'localhost',
        database: TEST_DB,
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
      assert.equal(row.dbName, TEST_DB, 'Pool connected to wrong database');
      assert.equal(row.h, '1', 'Pool DB missing gds_test_harness=1');
      assert.equal(row.rid, RUN_ID, 'Pool DB gds_test_run_id mismatch');
      log(`[POOL OK] Connected via ${driver} to ${row.dbName} (gds_test_run_id verified)`);
      return pool;
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr;
}

async function runFeedbackServiceSuite(label, { expectNewStatusesFail547 = false } = {}) {
  const FeedbackService = loadRealFeedbackService();
  const pool = await openTestPool();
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
        let errText = '';
        try {
          await service.submit({ receipt, vote: 'helpful', reason: 'none' });
        } catch (err) {
          errText = String(err.message || err);
          const num = err.number || err.originalError?.info?.number;
          failed547 = num === 547 || /547|CHECK constraint|CK_assistant_feedback_status/i.test(errText);
        }
        assert.ok(failed547, `${label}: expected SQL 547 for ${status}, got: ${errText || 'SUCCESS'}`);
        results[status] = 'REJECTED_547';
      } else {
        const res = await service.submit({ receipt, vote: 'helpful', reason: 'none' });
        assert.equal(res.ok, true, `${label}: expected ok:true for ${status}`);
        results[status] = 'OK';
      }
    }
    log(`[${label}] Results: ${JSON.stringify(results)}`);
    return results;
  } finally {
    await pool.close();
  }
}

function record(id, detail) {
  scenarioResults.push({ id, status: 'PASS', detail });
  log(`[PASS] ${id}: ${detail}`);
}

async function main() {
  log(`=== Q-DB-02 LIVE SQL HARNESS START ===`);
  log(`run_id: ${RUN_ID}`);
  log(`test_db: ${TEST_DB}`);

  // P3 Fingerprint #1 (before harness)
  const fpBefore = getRealDbFingerprint('BEFORE');

  // Section 4.2: Abort if GocDanSinh_Test1b already exists
  assertTestDbNotExistsAtStart();

  // ---------------- CYCLE 1: T-U1, T-B2, T-U2, T-U3, T-U4, T-U5, T-B1 (post-upgrade) ----------------
  const meta1 = createTestDb('Cycle 1: Old schema 58a372d -> T-U1, T-B2, T-U2..T-U5, T-B1');
  runTransformedSql('sql/01_GocDanSinh_Tao_Bang_Va_Nap_Du_Lieu.sql', { fromCommit: OLD_COMMIT });
  runTransformedSql('sql/03_Thiet_Lap_Dang_Nhap.sql', { fromCommit: OLD_COMMIT });
  runTransformedSql('sql/10_Tao_Bang_Phan_Hoi_Tro_Ly.sql', { fromCommit: OLD_COMMIT });

  // T-U1: Insert 4 old-status rows
  for (let idx = 0; idx < OLD_4_STATUSES.length; idx++) {
    const st = OLD_4_STATUSES[idx];
    const hex = crypto.createHash('sha256').update(`tu1-${idx}-${st}`).digest('hex').toUpperCase();
    runSqlcmd(TEST_DB, [
      '-Q',
      `INSERT dbo.assistant_feedback (receipt_sha256,vote,reason_kind,answer_scope,answer_status,intent,source_count) ` +
        `VALUES (0x${hex}, N'helpful', N'none', N'public', N'${st}', N'BENEFIT', 1);`,
    ]);
  }
  const statsU1 = getFeedbackStats();
  assert.equal(statsU1.count, 4, 'T-U1: expected 4 rows');
  record('T-U1', `Old schema built from ${OLD_COMMIT}; 4 rows inserted, checksum=${statsU1.checksum}`);

  // T-B2: Control check on OLD schema (before sql/12) via real FeedbackService
  await runFeedbackServiceSuite('T-B2 (old schema)', { expectNewStatusesFail547: true });
  // Remove the 4 rows inserted by T-B2 so T-U2 checks exact T-U1 baseline (4 rows, same checksum)
  runSqlcmd(TEST_DB, ['-Q', `DELETE FROM dbo.assistant_feedback WHERE id > 4;`]);
  const statsPreU2 = getFeedbackStats();
  assert.equal(statsPreU2.count, statsU1.count);
  assert.equal(statsPreU2.checksum, statsU1.checksum);
  record('T-B2', 'Real FeedbackService on old schema: 4 old statuses OK, 4 new statuses rejected (SQL 547)');

  // T-U2: Run new sql/12
  runTransformedSql('sql/12_Mo_Rong_Trang_Thai_Phan_Hoi.sql');
  const consU2 = getStatusConstraints();
  assert.equal(consU2.length, 1, 'T-U2: expected exactly 1 status constraint');
  assert.equal(consU2[0][0], 'CK_assistant_feedback_status');
  assert.equal(consU2[0][1], '0', 'T-U2: constraint must be enabled (is_disabled=0)');
  assert.equal(consU2[0][2], '0', 'T-U2: constraint must be trusted (is_not_trusted=0)');
  const statsU2 = getFeedbackStats();
  assert.equal(statsU2.count, statsU1.count, 'T-U2: row count changed');
  assert.equal(statsU2.checksum, statsU1.checksum, 'T-U2: data checksum changed');
  record('T-U2', `sql/12 upgraded schema; 1 enabled trusted constraint; rows=${statsU2.count}, checksum=${statsU2.checksum} unchanged`);

  // T-U3: Re-run sql/12 twice
  runTransformedSql('sql/12_Mo_Rong_Trang_Thai_Phan_Hoi.sql');
  runTransformedSql('sql/12_Mo_Rong_Trang_Thai_Phan_Hoi.sql');
  const consU3 = getStatusConstraints();
  assert.equal(consU3.length, 1, 'T-U3: expected still 1 constraint after 2 re-runs');
  const statsU3 = getFeedbackStats();
  assert.equal(statsU3.count, statsU1.count);
  assert.equal(statsU3.checksum, statsU1.checksum);
  record('T-U3', `sql/12 re-ran 2x idempotently; 1 constraint; rows=${statsU3.count}, checksum=${statsU3.checksum}`);

  // T-U4: Direct INSERT all 8 statuses
  for (let idx = 0; idx < ALL_8_STATUSES.length; idx++) {
    const st = ALL_8_STATUSES[idx];
    const hex = crypto.createHash('sha256').update(`tu4-${idx}-${st}`).digest('hex').toUpperCase();
    runSqlcmd(TEST_DB, [
      '-Q',
      `INSERT dbo.assistant_feedback (receipt_sha256,vote,reason_kind,answer_scope,answer_status,intent,source_count) ` +
        `VALUES (0x${hex}, N'helpful', N'none', N'public', N'${st}', N'GENERAL', 0);`,
    ]);
  }
  const statsU4 = getFeedbackStats();
  assert.equal(statsU4.count, 12, 'T-U4: expected 4 + 8 = 12 rows');
  record('T-U4', 'Direct INSERT of all 8 statuses succeeded (8/8)');

  // T-U5: INVALID_X (547), empty string (547), ai_generated (accepted under Vietnamese_CI_AS per Rule D)
  for (const badVal of ['INVALID_X', '']) {
    const hex = crypto.createHash('sha256').update(`tu5-bad-${badVal}`).digest('hex').toUpperCase();
    const res = runSqlcmd(
      TEST_DB,
      [
        '-Q',
        `INSERT dbo.assistant_feedback (receipt_sha256,vote,reason_kind,answer_scope,answer_status,intent,source_count) ` +
          `VALUES (0x${hex}, N'helpful', N'none', N'public', N'${badVal}', N'GENERAL', 0);`,
      ],
      { allowFail: true }
    );
    assert.notEqual(res.status, 0, `T-U5: expected rejection for '${badVal}'`);
    assert.match(res.stdout + '\n' + res.stderr, /547|CHECK constraint/i);
  }
  const hexLower = crypto.createHash('sha256').update('tu5-lower-ai_generated').digest('hex').toUpperCase();
  const resLower = runSqlcmd(
    TEST_DB,
    [
      '-Q',
      `INSERT dbo.assistant_feedback (receipt_sha256,vote,reason_kind,answer_scope,answer_status,intent,source_count) ` +
        `VALUES (0x${hexLower}, N'helpful', N'none', N'public', N'ai_generated', N'GENERAL', 0);`,
    ],
    { allowFail: true }
  );
  const lowerOutcome = resLower.status === 0 ? 'ACCEPTED' : `REJECTED (exit=${resLower.status})`;
  if (meta1.collation.includes('_CI_')) {
    assert.equal(resLower.status, 0, `T-U5 (Rule D): expected ai_generated accepted under CI collation ${meta1.collation}`);
  }
  record('T-U5', `INVALID_X & '' rejected (547); collation=${meta1.collation}; ai_generated=${lowerOutcome} (per Rule D)`);

  // T-B1 (part 1: after T-U2 upgrade)
  runSqlcmd(TEST_DB, ['-Q', `DELETE FROM dbo.assistant_feedback;`]);
  await runFeedbackServiceSuite('T-B1 (after T-U2)', { expectNewStatusesFail547: false });
  const countTB1a = Number(queryScalar(TEST_DB, `SELECT COUNT(*) FROM dbo.assistant_feedback;`));
  assert.equal(countTB1a, 8, 'T-B1 (after T-U2): expected exactly 8 rows');

  safeDropTestDb('After Cycle 1 PASS');

  // ---------------- CYCLE 2: T-N1 + T-B1 (after T-N1) ----------------
  createTestDb('Cycle 2: T-N1 & T-B1 (fresh sql/01 + sql/03 + sql/10)');
  runTransformedSql('sql/01_GocDanSinh_Tao_Bang_Va_Nap_Du_Lieu.sql');
  runTransformedSql('sql/03_Thiet_Lap_Dang_Nhap.sql');
  runTransformedSql('sql/10_Tao_Bang_Phan_Hoi_Tro_Ly.sql');
  const consN1 = getStatusConstraints();
  assert.equal(consN1.length, 1);
  for (const st of ALL_8_STATUSES) assert.ok(consN1[0][3].includes(st), `T-N1 missing ${st}`);
  record('T-N1', 'Fresh sql/01+03+10 creates CK_assistant_feedback_status with all 8 statuses');

  await runFeedbackServiceSuite('T-B1 (after T-N1)', { expectNewStatusesFail547: false });
  const countTB1b = Number(queryScalar(TEST_DB, `SELECT COUNT(*) FROM dbo.assistant_feedback;`));
  assert.equal(countTB1b, 8, 'T-B1 (after T-N1): expected exactly 8 rows');
  record('T-B1', 'Real FeedbackService (issue->verify->submit->INSERT): 8/8 ok:true & 8 rows on both upgraded (T-U2) and fresh (T-N1) schemas');

  safeDropTestDb('After Cycle 2 PASS');

  // ---------------- CYCLE 3: T-N2 (sql/01 + sql/11 without sql/10) ----------------
  createTestDb('Cycle 3: T-N2 (sql/01 + sql/11 without sql/10)');
  runTransformedSql('sql/01_GocDanSinh_Tao_Bang_Va_Nap_Du_Lieu.sql');
  runTransformedSql('sql/11_Schema_Bo_Sung_RSS.sql');
  const consN2 = getStatusConstraints();
  assert.equal(consN2.length, 1);
  for (const st of ALL_8_STATUSES) assert.ok(consN2[0][3].includes(st), `T-N2 missing ${st}`);
  record('T-N2', 'Fresh sql/01+11 (without sql/10) creates dbo.assistant_feedback with all 8 statuses');

  safeDropTestDb('After Cycle 3 PASS');

  // ---------------- CYCLE 4: T-N3 (01 -> 03 -> 10 -> 11 -> 12) ----------------
  createTestDb('Cycle 4: T-N3 (01 -> 03 -> 10 -> 11 -> 12)');
  runTransformedSql('sql/01_GocDanSinh_Tao_Bang_Va_Nap_Du_Lieu.sql');
  runTransformedSql('sql/03_Thiet_Lap_Dang_Nhap.sql');
  runTransformedSql('sql/10_Tao_Bang_Phan_Hoi_Tro_Ly.sql');
  runTransformedSql('sql/11_Schema_Bo_Sung_RSS.sql');
  runTransformedSql('sql/12_Mo_Rong_Trang_Thai_Phan_Hoi.sql');
  const consN3 = getStatusConstraints();
  assert.equal(consN3.length, 1);
  assert.equal(consN3[0][0], 'CK_assistant_feedback_status');
  record('T-N3', 'Sequential 01->03->10->11->12 succeeded with exactly 1 CK_assistant_feedback_status');

  safeDropTestDb('After Cycle 4 PASS');

  // ---------------- CYCLE 5: T-M1 (sql/12 when table missing -> SKIP) ----------------
  createTestDb('Cycle 5: T-M1 (sql/12 when dbo.assistant_feedback missing)');
  runTransformedSql('sql/01_GocDanSinh_Tao_Bang_Va_Nap_Du_Lieu.sql');
  const resM1 = runTransformedSql('sql/12_Mo_Rong_Trang_Thai_Phan_Hoi.sql');
  assert.equal(resM1.status, 0);
  assert.match(resM1.stdout, /SKIP/i);
  const existsM1 = queryScalar(TEST_DB, `SELECT CASE WHEN OBJECT_ID(N'dbo.assistant_feedback', N'U') IS NULL THEN 0 ELSE 1 END;`);
  assert.equal(existsM1, '0', 'T-M1: sql/12 must not create table');
  record('T-M1', 'sql/12 returned SKIP, exit 0, did not create dbo.assistant_feedback');

  safeDropTestDb('After Cycle 5 PASS');

  // ---------------- CYCLE 6: T-X1 (multiple pure constraints with custom names) ----------------
  createTestDb('Cycle 6: T-X1 (multiple pure constraints with custom names)');
  runTransformedSql('sql/01_GocDanSinh_Tao_Bang_Va_Nap_Du_Lieu.sql', { fromCommit: OLD_COMMIT });
  runTransformedSql('sql/03_Thiet_Lap_Dang_Nhap.sql', { fromCommit: OLD_COMMIT });
  runTransformedSql('sql/10_Tao_Bang_Phan_Hoi_Tro_Ly.sql', { fromCommit: OLD_COMMIT });
  runSqlcmd(TEST_DB, [
    '-Q',
    `ALTER TABLE dbo.assistant_feedback DROP CONSTRAINT CK_assistant_feedback_status; ` +
      `ALTER TABLE dbo.assistant_feedback ADD CONSTRAINT CK_custom_status_a CHECK (answer_status IN (N'AI_GENERATED', N'RETRIEVAL_ONLY')); ` +
      `ALTER TABLE dbo.assistant_feedback ADD CONSTRAINT CK_custom_status_b CHECK (answer_status IN (N'AI_GENERATED', N'RETRIEVAL_ONLY', N'UNKNOWN'));`,
  ]);
  assert.equal(getStatusConstraints().length, 2, 'T-X1 setup expected 2 pure constraints');
  runTransformedSql('sql/12_Mo_Rong_Trang_Thai_Phan_Hoi.sql');
  const consX1 = getStatusConstraints();
  assert.equal(consX1.length, 1, 'T-X1: expected 1 standard constraint after sql/12');
  assert.equal(consX1[0][0], 'CK_assistant_feedback_status');
  record('T-X1', 'Replaced 2 custom pure constraints (CK_custom_status_a, CK_custom_status_b) with 1 standard CK_assistant_feedback_status');

  safeDropTestDb('After Cycle 6 PASS');

  // ---------------- CYCLE 7: T-X2 (composite constraint -> THROW + ROLLBACK) ----------------
  createTestDb('Cycle 7: T-X2 (composite CHECK constraint -> THROW + ROLLBACK)');
  runTransformedSql('sql/01_GocDanSinh_Tao_Bang_Va_Nap_Du_Lieu.sql', { fromCommit: OLD_COMMIT });
  runTransformedSql('sql/03_Thiet_Lap_Dang_Nhap.sql', { fromCommit: OLD_COMMIT });
  runTransformedSql('sql/10_Tao_Bang_Phan_Hoi_Tro_Ly.sql', { fromCommit: OLD_COMMIT });
  runSqlcmd(TEST_DB, [
    '-Q',
    `ALTER TABLE dbo.assistant_feedback DROP CONSTRAINT CK_assistant_feedback_status; ` +
      `ALTER TABLE dbo.assistant_feedback ADD CONSTRAINT CK_composite_status_vote CHECK (answer_status IN (N'AI_GENERATED') OR vote = N'helpful'); ` +
      `INSERT dbo.assistant_feedback (receipt_sha256,vote,reason_kind,answer_scope,answer_status,intent,source_count) ` +
      `VALUES (0x${crypto.createHash('sha256').update('tx2-row').digest('hex').toUpperCase()}, N'helpful', N'none', N'public', N'AI_GENERATED', N'GENERAL', 0);`,
  ]);
  const resX2 = runTransformedSql('sql/12_Mo_Rong_Trang_Thai_Phan_Hoi.sql', { allowFail: true });
  assert.notEqual(resX2.status, 0, 'T-X2: sql/12 must THROW on composite constraint');
  assert.match(resX2.stdout + '\n' + resX2.stderr, /CK_composite_status_vote/);
  const consX2 = getStatusConstraints();
  assert.equal(consX2.length, 1);
  assert.equal(consX2[0][0], 'CK_composite_status_vote', 'T-X2: composite constraint must be preserved');
  assert.equal(getFeedbackStats().count, 1, 'T-X2: existing data must be preserved');
  record('T-X2', 'Composite constraint CK_composite_status_vote triggered THROW + ROLLBACK; composite constraint and data preserved; no CK_assistant_feedback_status created');

  safeDropTestDb('After Cycle 7 PASS');

  // ---------------- CYCLE 8: T-R1 (NOCHECK + LEGACY_X -> ROLLBACK) ----------------
  createTestDb('Cycle 8: T-R1 (NOCHECK + LEGACY_X -> ROLLBACK)');
  runTransformedSql('sql/01_GocDanSinh_Tao_Bang_Va_Nap_Du_Lieu.sql', { fromCommit: OLD_COMMIT });
  runTransformedSql('sql/03_Thiet_Lap_Dang_Nhap.sql', { fromCommit: OLD_COMMIT });
  runTransformedSql('sql/10_Tao_Bang_Phan_Hoi_Tro_Ly.sql', { fromCommit: OLD_COMMIT });
  runSqlcmd(TEST_DB, [
    '-Q',
    `ALTER TABLE dbo.assistant_feedback NOCHECK CONSTRAINT CK_assistant_feedback_status; ` +
      `INSERT dbo.assistant_feedback (receipt_sha256,vote,reason_kind,answer_scope,answer_status,intent,source_count) ` +
      `VALUES (0x${crypto.createHash('sha256').update('tr1-legacy').digest('hex').toUpperCase()}, N'helpful', N'none', N'public', N'LEGACY_X', N'GENERAL', 0);`,
  ]);
  const resR1 = runTransformedSql('sql/12_Mo_Rong_Trang_Thai_Phan_Hoi.sql', { allowFail: true });
  assert.notEqual(resR1.status, 0, 'T-R1: sql/12 must fail and rollback on LEGACY_X');
  assert.match(resR1.stdout + '\n' + resR1.stderr, /547|CHECK constraint/i);
  const consR1 = getStatusConstraints();
  assert.equal(consR1.length, 1);
  assert.equal(consR1[0][0], 'CK_assistant_feedback_status');
  assert.ok(!consR1[0][3].includes('SAFETY_GUIDANCE'), 'T-R1: old constraint definition must remain after rollback');
  const legacyCount = Number(queryScalar(TEST_DB, `SELECT COUNT(*) FROM dbo.assistant_feedback WHERE answer_status = N'LEGACY_X';`));
  assert.equal(legacyCount, 1, 'T-R1: LEGACY_X row must remain untouched');
  record('T-R1', 'LEGACY_X caused WITH CHECK failure (547) and ROLLBACK; old constraint and LEGACY_X row preserved');

  // Final DROP after all scenarios PASS
  safeDropTestDb('Final cleanup after all scenarios PASS');
  fs.rmSync(TEMP_DIR, { recursive: true, force: true });

  // P3 Fingerprint #2 (after harness) -> T-F1
  const fpAfter = getRealDbFingerprint('AFTER');
  assert.deepEqual(fpAfter, fpBefore, 'T-F1: Real DB GocDanSinh structural fingerprint changed!');
  record('T-F1', `Real DB GocDanSinh fingerprint identical before & after (tables=${fpAfter.tables}, foreign_keys=${fpAfter.fks}, max_modify_date=${fpAfter.maxModifyDate})`);

  log(`\n=== Q-DB-02 LIVE SQL HARNESS SUMMARY: ${scenarioResults.length}/${scenarioResults.length} SCENARIOS PASSED ===`);
}

main().catch((err) => {
  console.error('\n[HARNESS FAIL] Leaving GocDanSinh_Test1b intact for inspection (per Section 4.2).');
  console.error(err);
  process.exitCode = 1;
});
