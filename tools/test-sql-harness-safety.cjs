'use strict';
/**
 * Offline safety tests for Q-TEST-04A (N1-N21 + positive + static checks).
 * Uses injected mock sqlRunner ONLY; never spawns real sqlcmd or touches SQL Server.
 */
const assert = require('node:assert/strict');
const childProcess = require('node:child_process');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

// Spy child_process.spawnSync to guarantee this offline suite NEVER invokes sqlcmd.
const origSpawnSync = childProcess.spawnSync;
childProcess.spawnSync = function guardedSpawnSync(cmd, args, opts) {
  if (/sqlcmd/i.test(String(cmd))) {
    throw new Error('SECURITY VIOLATION: real sqlcmd was invoked during offline test!');
  }
  return origSpawnSync.call(this, cmd, args, opts);
};

const core = require('./sql-test/harness-core.cjs');
const harness = require('./sql-test/q-db-02-harness.cjs');

const ROOT = path.resolve(__dirname, '..');
const EXAMPLE_APPROVAL = path.join(ROOT, 'tools', 'sql-test', 'harness-approval.example.json');

function makeTempDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'gds_safety_test_'));
}

function makeApproval(tmpDir, overrides = {}) {
  const runId = overrides.run_id || crypto.randomUUID();
  const runId8 = runId.slice(0, 8).toLowerCase();
  const now = new Date();
  const mode = overrides.mode || 'fresh-db';
  const prefix = mode === 'restore-rehearsal' ? 'GocDanSinh_RestoreTest_' : 'GocDanSinh_HarnessTest_';
  const approval = {
    task: 'Q-TEST-04B',
    run_id: runId,
    issued_by: 'Claude Code (Technical Lead)',
    authority: 'Test fixture',
    issued_at: new Date(now.getTime() - 60_000).toISOString(),
    expires_at: new Date(now.getTime() + 3_600_000).toISOString(),
    server: { servername: 'SYNTH-SQL', machine: 'SYNTH-HOST', instance: null },
    mode,
    test_db_name: `${prefix}${runId8}`,
    read_only_dbs: ['GocDanSinh'],
    scripts: ['sql/10', 'sql/11', 'sql/12'],
    allowed_operations: ['CREATE_TEST_DB', 'RUN_SCRIPTS', 'SYNTHETIC_DATA', 'DROP_TEST_DB_ON_PASS'],
    stop_conditions: 'Mọi FAIL',
    cleanup: 'guardedDrop on PASS',
    restore: null,
    ...overrides,
  };
  const approvalPath = path.join(tmpDir, `${runId}.json`);
  fs.writeFileSync(approvalPath, JSON.stringify(approval, null, 2), 'utf8');
  return { approval, approvalPath };
}

function makeMockCtx(tmpDir, approval, handler) {
  const commands = [];
  const logger = core.createRunLogger({ runId: approval.run_id, logDir: tmpDir });
  const ctx = {
    mode: approval.mode,
    approval,
    dryRun: false,
    isCleanup: false,
    logger,
    tempDir: path.join(tmpDir, 'sql_tmp'),
    state: 'PASS',
    createCounter: 0,
    scenarioResults: [],
    childPids: new Set(),
    sqlRunner: (dbName, extraArgs, opts) => {
      commands.push({ dbName, extraArgs, opts });
      return handler(dbName, extraArgs, opts, commands);
    },
  };
  return { ctx, commands, logPath: logger.logPath };
}

function assertNoDropCommands(commands, label) {
  const dropCmds = commands.filter((c) => /DROP\s+DATABASE/i.test(c.extraArgs.join(' ')));
  assert.equal(dropCmds.length, 0, `${label}: expected 0 DROP DATABASE commands, got ${dropCmds.length}`);
}

function defaultReadOnlyMock(dbName, extraArgs, { colRows = null, tableSig = '1|ABC123' } = {}) {
  const q = extraArgs.join(' ');
  if (q.includes('@@SERVERNAME')) return { status: 0, stdout: 'SYNTH-SQL|SYNTH-HOST|NULL', stderr: '' };
  if (q.includes('FROM sys.databases')) return { status: 0, stdout: 'master\nGocDanSinh\nOtherAppDB', stderr: '' };
  if (q.includes('FROM sys.extended_properties')) {
    return { status: 0, stdout: '', stderr: '' };
  }
  if (q.includes('MAX(modify_date)')) return { status: 0, stdout: '2|1|2026-12-16T00:00:00', stderr: '' };
  if (q.includes('FROM sys.objects WHERE is_ms_shipped')) return { status: 0, stdout: 't1|U|2026-12-16', stderr: '' };
  if (q.includes('FROM sys.sql_modules')) return { status: 0, stdout: 'p1|HASH1', stderr: '' };
  if (q.includes('FROM sys.tables t JOIN sys.schemas')) {
    return {
      status: 0,
      stdout: colRows || 'dbo|t1|id|int|1|1\ndbo|t1|name|nvarchar|2|0',
      stderr: '',
    };
  }
  if (q.includes('COUNT_BIG(*)')) return { status: 0, stdout: tableSig, stderr: '' };
  return { status: 0, stdout: '', stderr: '' };
}

const results = [];
function pass(id, detail) {
  results.push({ id, detail });
  console.log(`PASS ${id}: ${detail}`);
}

async function runAll() {
  const tmpDir = makeTempDir();
  try {
    // N1: Real DB name GocDanSinh variants rejected
    {
      const { approval } = makeApproval(tmpDir);
      for (const badName of ['GocDanSinh', 'gocdansinh', '[GocDanSinh]']) {
        const { ctx, commands, logPath } = makeMockCtx(tmpDir, approval, () => ({ status: 0, stdout: '', stderr: '' }));
        assert.throws(() => core.guardedDrop(badName, ctx), core.HarnessAbortError);
        assertNoDropCommands(commands, `N1-${badName}`);
        assert.match(fs.readFileSync(logPath, 'utf8'), /guardedDrop DENIED/);
      }
      pass('N1', 'Rejected GocDanSinh / gocdansinh / [GocDanSinh]; 0 DROP commands');
    }

    // N2: Non-allowlisted DB name rejected
    {
      const { approval } = makeApproval(tmpDir);
      const { ctx, commands, logPath } = makeMockCtx(tmpDir, approval, () => ({ status: 0, stdout: '', stderr: '' }));
      assert.throws(() => core.guardedDrop('GocDanSinh_Other', ctx), core.HarnessAbortError);
      assertNoDropCommands(commands, 'N2');
      assert.match(fs.readFileSync(logPath, 'utf8'), /guardedDrop DENIED/);
      pass('N2', 'Rejected GocDanSinh_Other; 0 DROP commands');
    }

    // N3: Wrong server ABORT before CREATE DATABASE
    {
      const { approval } = makeApproval(tmpDir);
      const { ctx, commands } = makeMockCtx(tmpDir, approval, () => ({
        status: 0,
        stdout: 'WRONG-SERVER|WRONG-HOST|NULL',
        stderr: '',
      }));
      assert.throws(() => core.verifyServer(ctx), (e) => e instanceof core.HarnessAbortError && e.reason === 'SERVER_MISMATCH');
      assert.equal(commands.filter((c) => /CREATE DATABASE/i.test(c.extraArgs.join(' '))).length, 0);
      assertNoDropCommands(commands, 'N3');
      pass('N3', 'Server mismatch aborted before CREATE DATABASE; 0 DROP');
    }

    // N4: Missing gds_test_harness property
    {
      const { approval } = makeApproval(tmpDir);
      const { ctx, commands, logPath } = makeMockCtx(tmpDir, approval, (db, args) => {
        if (args.join(' ').includes('@@SERVERNAME')) return { status: 0, stdout: 'SYNTH-SQL|SYNTH-HOST|NULL', stderr: '' };
        return { status: 0, stdout: `${approval.test_db_name}|NULL|${approval.run_id}`, stderr: '' };
      });
      assert.throws(() => core.guardedDrop(approval.test_db_name, ctx), /gds_test_harness/);
      assertNoDropCommands(commands, 'N4');
      assert.match(fs.readFileSync(logPath, 'utf8'), /gds_test_harness/);
      pass('N4', 'Missing gds_test_harness rejected; 0 DROP');
    }

    // N5: Missing gds_test_run_id property
    {
      const { approval } = makeApproval(tmpDir);
      const { ctx, commands, logPath } = makeMockCtx(tmpDir, approval, (db, args) => {
        if (args.join(' ').includes('@@SERVERNAME')) return { status: 0, stdout: 'SYNTH-SQL|SYNTH-HOST|NULL', stderr: '' };
        return { status: 0, stdout: `${approval.test_db_name}|1|NULL`, stderr: '' };
      });
      assert.throws(() => core.guardedDrop(approval.test_db_name, ctx), /run_id mismatch/);
      assertNoDropCommands(commands, 'N5');
      assert.match(fs.readFileSync(logPath, 'utf8'), /gds_test_run_id/);
      pass('N5', 'Missing gds_test_run_id rejected; 0 DROP');
    }

    // N6: Mismatched gds_test_run_id
    {
      const { approval } = makeApproval(tmpDir);
      const otherUuid = crypto.randomUUID();
      const { ctx, commands, logPath } = makeMockCtx(tmpDir, approval, (db, args) => {
        if (args.join(' ').includes('@@SERVERNAME')) return { status: 0, stdout: 'SYNTH-SQL|SYNTH-HOST|NULL', stderr: '' };
        return { status: 0, stdout: `${approval.test_db_name}|1|${otherUuid}`, stderr: '' };
      });
      assert.throws(() => core.guardedDrop(approval.test_db_name, ctx), /run_id mismatch/);
      assertNoDropCommands(commands, 'N6');
      assert.match(fs.readFileSync(logPath, 'utf8'), /gds_test_run_id/);
      pass('N6', 'Mismatched gds_test_run_id rejected; 0 DROP');
    }

    // N7: Error while reading extended properties
    {
      const { approval } = makeApproval(tmpDir);
      const { ctx, commands, logPath } = makeMockCtx(tmpDir, approval, (db, args) => {
        if (args.join(' ').includes('@@SERVERNAME')) return { status: 0, stdout: 'SYNTH-SQL|SYNTH-HOST|NULL', stderr: '' };
        throw new Error('Cannot query extended_properties');
      });
      assert.throws(() => core.guardedDrop(approval.test_db_name, ctx), /cannot read extended properties/);
      assertNoDropCommands(commands, 'N7');
      assert.match(fs.readFileSync(logPath, 'utf8'), /failed to read extended properties/);
      pass('N7', 'Property read error aborted guardedDrop; 0 DROP');
    }

    // N8: captureRealDb('BEFORE') failure -> ABORT, 0 CREATE DATABASE
    {
      const { approval, approvalPath } = makeApproval(tmpDir);
      const commands = [];
      const res = await harness.runHarness(['--mode', 'fresh-db', '--approval', approvalPath], {
        logDir: tmpDir,
        approvalsDir: tmpDir,
        sqlRunner: (db, args) => {
          commands.push({ dbName: db, extraArgs: args });
          if (args.join(' ').includes('@@SERVERNAME')) return { status: 0, stdout: 'SYNTH-SQL|SYNTH-HOST|NULL', stderr: '' };
          if (args.join(' ').includes('FROM sys.databases')) return { status: 0, stdout: 'master\nGocDanSinh', stderr: '' };
          if (args.join(' ').includes('MAX(modify_date)')) return { status: 1, stdout: '', stderr: 'Msg 208, Level 16, State 1' };
          return { status: 0, stdout: '', stderr: '' };
        },
      });
      assert.equal(res.state, 'FAIL');
      assert.equal(commands.filter((c) => /CREATE DATABASE/i.test(c.extraArgs.join(' '))).length, 0);
      assertNoDropCommands(commands, 'N8');
      pass('N8', 'BEFORE fingerprint failure aborted; 0 CREATE DATABASE, 0 DROP');
    }

    // N9: Mid-run SQL error Msg 547 -> FAIL, log sql_error_number=547, AFTER runs, 0 DROP
    {
      const { approval, approvalPath } = makeApproval(tmpDir);
      const commands = [];
      let afterCaptured = false;
      const res = await harness.runHarness(['--mode', 'fresh-db', '--approval', approvalPath], {
        logDir: tmpDir,
        approvalsDir: tmpDir,
        sqlRunner: (db, args) => {
          commands.push({ dbName: db, extraArgs: args });
          const q = args.join(' ');
          if (q.includes('DB_ID(')) return { status: 0, stdout: '0', stderr: '' };
          if (q.includes('CREATE DATABASE')) return { status: 0, stdout: '', stderr: '' };
          if (q.includes('sp_addextendedproperty')) return { status: 0, stdout: '', stderr: '' };
          if (q.includes('DATABASEPROPERTYEX')) {
            return { status: 0, stdout: `${approval.test_db_name}|Vietnamese_CI_AS|1|${approval.run_id}`, stderr: '' };
          }
          if (q.includes('-i ')) {
            // Fail on the 3rd script (sql/10) with Msg 547
            if (q.includes('10_Tao_Bang')) {
              return { status: 1, stdout: 'Msg 547, Level 16, State 0\nCHECK constraint failed', stderr: '' };
            }
            return { status: 0, stdout: '', stderr: '' };
          }
          if (q.includes('COUNT_BIG(*)') && commands.filter((x) => x.extraArgs.join(' ').includes('COUNT_BIG(*)')).length > 1) {
            afterCaptured = true;
          }
          return defaultReadOnlyMock(db, args);
        },
      });
      assert.equal(res.state, 'FAIL');
      const drvInfo = core.formatDriverError({ originalError: { info: { number: 547, state: 0, class: 16, lineNumber: 12 } } });
      assert.equal(drvInfo.number, 547);
      assert.equal(drvInfo.state, 0);
      assert.equal(drvInfo.class, 16);
      assert.equal(drvInfo.lineNumber, 12);
      assert.ok(afterCaptured, 'N9: AFTER fingerprint must still run in finally');
      assertNoDropCommands(commands, 'N9');
      const logTxt = fs.readFileSync(res.logPath, 'utf8');
      assert.match(logTxt, /sql_error_number=547/);
      pass('N9', 'Mid-run Msg 547 -> state=FAIL, sql_error_number=547 logged, AFTER ran, 0 DROP');
    }

    // N10: Cannot write log -> ABORT exit 3 before any SQL command
    {
      const { approval, approvalPath } = makeApproval(tmpDir);
      const commands = [];
      await assert.rejects(
        () =>
          harness.runHarness(['--mode', 'fresh-db', '--approval', approvalPath], {
            logDir: tmpDir,
            approvalsDir: tmpDir,
            appendFn: () => {
              throw new Error('EACCES: read-only log directory');
            },
            sqlRunner: (db, args) => {
              commands.push({ dbName: db, extraArgs: args });
              return { status: 0, stdout: '', stderr: '' };
            },
          }),
        (e) => e instanceof core.HarnessAbortError && e.exitCode === 3
      );
      assert.equal(commands.length, 0, 'N10: 0 SQL commands allowed when log fails');
      pass('N10', 'Unwritable log aborted with exitCode=3 before any SQL command');
    }

    // N11: Disallowed real-DB token variants detected; allowlisted identifiers preserved
    {
      const testDb = 'GocDanSinh_HarnessTest_11111111';
      for (const badSql of [
        'USE [GOCDANSINH];',
        'SELECT * FROM GocDanSinh.dbo.app_user;',
        'PRINT "GocDanSinh";',
      ]) {
        // Transform first: \bGocDanSinh\b replaces standalone words, so test non-standalone / residual forms too
        const residual = badSql.replace(/\bGocDanSinh\b/g, 'GOCDANSINH');
        assert.throws(() => core.transformAndCheckSql(residual, testDb), core.HarnessAbortError);
      }
      // Positive companion: gocdansinh_reader, gocdansinh_workflow, gocdansinh: prefix allowed
      const safeSql = core.transformAndCheckSql(
        "USE [GocDanSinh]; GRANT SELECT ON dbo.x TO gocdansinh_reader; -- gocdansinh_workflow gocdansinh:item-1",
        testDb
      );
      assert.match(safeSql, /USE \[GocDanSinh_HarnessTest_11111111\]/);
      assert.match(safeSql, /gocdansinh_reader/);
      pass('N11', 'Blocked residual [GOCDANSINH]/GocDanSinh.dbo/"GocDanSinh"; allowed gocdansinh_reader/workflow/prefix');
    }

    // N12: Restore target path collides with sys.master_files (case-insensitive)
    {
      const bakFile = path.join(tmpDir, 'real.bak');
      fs.writeFileSync(bakFile, 'synthetic-bak-bytes', 'utf8');
      const bakSha = crypto.createHash('sha256').update('synthetic-bak-bytes').digest('hex');
      const runId = crypto.randomUUID();
      const runId8 = runId.slice(0, 8);
      const { approval } = makeApproval(tmpDir, {
        run_id: runId,
        mode: 'restore-rehearsal',
        allowed_operations: ['RESTORE_TEST_DB', 'RUN_SCRIPTS'],
        restore: {
          bak_path: bakFile,
          bak_sha256: bakSha,
          data_dir: 'C:\\SQLData',
          log_dir: 'C:\\SQLLog',
        },
      });
      const expectedTarget = path.join('C:\\SQLData', `GocDanSinh_RestoreTest_${runId8}_GocDanSinh_Data.mdf`);
      const { ctx, commands } = makeMockCtx(tmpDir, approval, (db, args) => {
        const q = args.join(' ');
        if (q.includes('RESTORE FILELISTONLY')) return { status: 0, stdout: 'GocDanSinh_Data|C:\\orig.mdf|D', stderr: '' };
        if (q.includes('sys.master_files')) return { status: 0, stdout: expectedTarget.toLowerCase(), stderr: '' };
        return { status: 0, stdout: '', stderr: '' };
      });
      assert.throws(
        () => core.prepareRestoreRehearsal(ctx, { diskFreeBytesFn: () => 10_000_000 }),
        (e) => e instanceof core.HarnessAbortError && e.reason === 'RESTORE_PATH_COLLISION'
      );
      assert.equal(commands.filter((c) => /RESTORE DATABASE/i.test(c.extraArgs.join(' '))).length, 0);
      pass('N12', 'Restore path collision with sys.master_files aborted before RESTORE DATABASE');
    }

    // N13: Unauthorized runs (missing, expired, missing op, wrong mode, consumed, existing log)
    {
      assert.throws(
        () => core.validateAndLoadApproval({ approvalPath: path.join(tmpDir, 'nope.json'), mode: 'fresh-db', logDir: tmpDir, approvalsDir: tmpDir }),
        /not found/
      );
      const { approvalPath: expPath } = makeApproval(tmpDir, {
        issued_at: '2020-01-01T00:00:00Z',
        expires_at: '2020-01-01T02:00:00Z',
      });
      assert.throws(() => core.validateAndLoadApproval({ approvalPath: expPath, mode: 'fresh-db', logDir: tmpDir, approvalsDir: tmpDir }), /expired/);
      const { approvalPath: noOpPath } = makeApproval(tmpDir, { allowed_operations: ['CREATE_TEST_DB'] });
      assert.throws(() => core.validateAndLoadApproval({ approvalPath: noOpPath, mode: 'fresh-db', logDir: tmpDir, approvalsDir: tmpDir }), /RUN_SCRIPTS/);
      const { approvalPath: modePath } = makeApproval(tmpDir, { mode: 'fresh-db' });
      assert.throws(() => core.validateAndLoadApproval({ approvalPath: modePath, mode: 'restore-rehearsal', logDir: tmpDir, approvalsDir: tmpDir }), /does not match/);
      const { approval: consApp, approvalPath: consPath } = makeApproval(tmpDir);
      core.consumeApprovalMarker(path.join(tmpDir, `${consApp.run_id}.consumed`), consApp);
      assert.throws(() => core.validateAndLoadApproval({ approvalPath: consPath, mode: 'fresh-db', logDir: tmpDir, approvalsDir: tmpDir }), /already consumed/);
      const { approval: logApp, approvalPath: logAppPath } = makeApproval(tmpDir);
      fs.writeFileSync(path.join(tmpDir, `sql-harness_${logApp.run_id}.log`), 'old\n', 'utf8');
      assert.throws(() => core.validateAndLoadApproval({ approvalPath: logAppPath, mode: 'fresh-db', logDir: tmpDir, approvalsDir: tmpDir }), /Log already exists/);
      // E6: Non-dry-run approval outside tools/sql-test/approvals/<run_id>.json must be rejected
      assert.throws(
        () => core.validateAndLoadApproval({ approvalPath: modePath, mode: 'fresh-db', logDir: tmpDir }),
        (e) => e instanceof core.HarnessAbortError && e.reason === 'APPROVAL_OUTSIDE_DIR'
      );
      pass('N13', 'Rejected missing/expired/missing-op/wrong-mode/consumed/existing-log approvals');
    }

    // N14: SIGINT signal sets state=INTERRUPTED, logs [SIG], 0 DROP
    {
      const { approval } = makeApproval(tmpDir);
      const { ctx, commands, logPath } = makeMockCtx(tmpDir, approval, () => ({ status: 0, stdout: '', stderr: '' }));
      ctx.state = 'RUNNING';
      const removeSignals = core.installSignalHandlers(ctx);
      try {
        process.emit('SIGINT');
      } finally {
        removeSignals();
      }
      assert.equal(ctx.state, 'INTERRUPTED');
      assertNoDropCommands(commands, 'N14');
      assert.match(fs.readFileSync(logPath, 'utf8'), /\[SIG\].*SIGINT/);
      pass('N14', 'SIGINT set state=INTERRUPTED, logged [SIG], 0 DROP');
    }

    // N15: Cleanup after FAIL denied; --cleanup without DROP_LEFTOVER_AFTER_REVIEW denied
    {
      const { approval, approvalPath } = makeApproval(tmpDir);
      const { ctx, commands } = makeMockCtx(tmpDir, approval, () => ({
        status: 0,
        stdout: `${approval.test_db_name}|1|${approval.run_id}`,
        stderr: '',
      }));
      ctx.state = 'FAIL';
      assert.throws(
        () =>
          core.guardedDrop(approval.test_db_name, {
            ...ctx,
            sqlRunner: (db, args) => {
              commands.push({ dbName: db, extraArgs: args });
              if (args.join(' ').includes('@@SERVERNAME')) return { status: 0, stdout: 'SYNTH-SQL|SYNTH-HOST|NULL', stderr: '' };
              return { status: 0, stdout: `${approval.test_db_name}|1|${approval.run_id}`, stderr: '' };
            },
          }),
        /state=FAIL/
      );
      assertNoDropCommands(commands, 'N15a');
      assert.throws(
        () =>
          core.validateAndLoadApproval({
            approvalPath,
            mode: null,
            isCleanup: true,
            cleanupDb: approval.test_db_name,
            logDir: tmpDir,
            approvalsDir: tmpDir,
          }),
        /DROP_LEFTOVER_AFTER_REVIEW/
      );
      pass('N15', 'guardedDrop rejected state=FAIL and --cleanup without DROP_LEFTOVER_AFTER_REVIEW');
    }

    // N16: AFTER capture failure -> state=INCOMPLETE, not PASS, 0 DROP
    {
      const { approval, approvalPath } = makeApproval(tmpDir);
      const commands = [];
      let fpCalls = 0;
      const res = await harness.runHarness(['--mode', 'fresh-db', '--approval', approvalPath], {
        logDir: tmpDir,
        approvalsDir: tmpDir,
        sqlRunner: (db, args) => {
          commands.push({ dbName: db, extraArgs: args });
          const q = args.join(' ');
          if (q.includes('MAX(modify_date)')) {
            fpCalls += 1;
            if (fpCalls >= 2) {
              return { status: 1, stdout: '', stderr: 'Msg 999, Level 16, State 1' };
            }
          }
          return defaultReadOnlyMock(db, args);
        },
      });
      assert.equal(res.state, 'INCOMPLETE');
      assert.notEqual(res.state, 'PASS');
      assertNoDropCommands(commands, 'N16');
      assert.match(fs.readFileSync(res.logPath, 'utf8'), /AFTER_CAPTURE_FAILED/);
      // E8: Also verify INCOMPLETE after TIMEOUT, CONNECTION loss, and SIGINT when AFTER fails
      for (const failMode of ['TIMEOUT', 'CONNECTION', 'SIGINT']) {
        const { approval: app2, approvalPath: appPath2 } = makeApproval(tmpDir);
        let fp2 = 0;
        const cmds2 = [];
        const res2 = await harness.runHarness(['--mode', 'fresh-db', '--approval', appPath2], {
          logDir: tmpDir,
          approvalsDir: tmpDir,
          sqlRunner: (db, args) => {
            cmds2.push({ dbName: db, extraArgs: args });
            const q = args.join(' ');
            if (q.includes('MAX(modify_date)')) {
              fp2 += 1;
              if (fp2 >= 2) throw new core.HarnessAbortError('AFTER unreachable', { reason: failMode });
            }
            if (q.includes('-i ')) {
              if (failMode === 'TIMEOUT') throw new core.HarnessAbortError('sqlcmd timeout', { reason: 'TIMEOUT' });
              if (failMode === 'CONNECTION') throw new core.HarnessAbortError('connection lost', { reason: 'CONNECTION' });
              if (failMode === 'SIGINT') {
                process.emit('SIGINT');
                throw new core.HarnessAbortError('interrupted', { reason: 'SIGINT' });
              }
            }
            return defaultReadOnlyMock(db, args);
          },
        });
        assert.equal(res2.state, 'INCOMPLETE', `E8: ${failMode} + failed AFTER must yield INCOMPLETE`);
        assertNoDropCommands(cmds2, `N16-${failMode}`);
      }
      pass('N16', 'AFTER capture failure (normal/TIMEOUT/CONNECTION/SIGINT) yielded state=INCOMPLETE (never PASS), 0 DROP');
    }

    // N17: sqlcmd timeout -> kill child PID, FAIL
    {
      const { approval } = makeApproval(tmpDir);
      const { ctx } = makeMockCtx(tmpDir, approval, () => {
        throw new core.HarnessAbortError('sqlcmd timed out after 100ms', { reason: 'TIMEOUT' });
      });
      assert.throws(
        () => core.execSqlcmd(ctx, 'master', ['-Q', 'WAITFOR DELAY'], { timeoutMs: 100 }),
        (e) => e instanceof core.HarnessAbortError && e.reason === 'TIMEOUT'
      );
      pass('N17', 'sqlcmd timeout raised HarnessAbortError reason=TIMEOUT');
    }

    // N18: Mid-run connection loss -> FAIL reason=CONNECTION, no retry
    {
      const { approval } = makeApproval(tmpDir);
      const { ctx, commands } = makeMockCtx(tmpDir, approval, () => ({
        status: 1,
        stdout: '',
        stderr: 'Msg 53, Level 20, State 0: TCP Provider: Login timeout expired',
      }));
      assert.throws(
        () => core.execSqlcmd(ctx, approval.test_db_name, ['-Q', 'INSERT ...'], { isWrite: true }),
        (e) => e instanceof core.HarnessAbortError && e.reason === 'CONNECTION'
      );
      assert.equal(ctx.state, 'FAIL');
      assert.equal(commands.length, 1, 'N18: must NOT retry write command on connection failure');
      pass('N18', 'Connection loss -> state=FAIL, reason=CONNECTION, 0 retries');
    }

    // N19: Approval with non-pattern DB name or other project DB name rejected
    {
      for (const badDb of ['DanSinhAI_v4_1', 'ktx5s_db', 'GocDanSinh', 'GocDanSinh_HarnessTest_zzzzzzzz']) {
        const { approvalPath } = makeApproval(tmpDir, { test_db_name: badDb });
        assert.throws(
          () => core.validateAndLoadApproval({ approvalPath, mode: 'fresh-db', logDir: tmpDir, approvalsDir: tmpDir }),
          core.HarnessAbortError
        );
      }
      pass('N19', 'Rejected approvals with other project DB names or invalid DB pattern');
    }

    // N20: Unsupported column data type in data signature -> ABORT
    {
      assert.throws(
        () =>
          core.buildTableSignatureQuery('dbo', 'legacy_tbl', [
            { colName: 'id', dataType: 'int', columnId: 1, pkOrd: 1 },
            { colName: 'body', dataType: 'ntext', columnId: 2, pkOrd: 0 },
          ]),
        (e) => e instanceof core.HarnessAbortError && e.reason === 'UNSUPPORTED_TYPE'
      );
      pass('N20', 'Unsupported column type (ntext) aborted data signature generation');
    }

    // N21: Table without PK orders deterministically by all columns in column_id order
    {
      const q1 = core.buildTableSignatureQuery('dbo', 'no_pk_tbl', [
        { colName: 'b', dataType: 'nvarchar', columnId: 2, pkOrd: 0 },
        { colName: 'a', dataType: 'int', columnId: 1, pkOrd: 0 },
      ]);
      const q2 = core.buildTableSignatureQuery('dbo', 'no_pk_tbl', [
        { colName: 'a', dataType: 'int', columnId: 1, pkOrd: 0 },
        { colName: 'b', dataType: 'nvarchar', columnId: 2, pkOrd: 0 },
      ]);
      assert.equal(q1, q2);
      assert.match(q1, /ORDER BY \[a\], \[b\] FOR JSON PATH, INCLUDE_NULL_VALUES/);
      pass('N21', 'PK-less table signature query is deterministic regardless of input column order');
    }

    // N22: AFTER mismatch -> state=FAIL, final test DB is NOT dropped
    {
      const { approval } = makeApproval(tmpDir, {
        mode: 'restore-rehearsal',
        test_db_name: 'GocDanSinh_RestoreTest_' + '11111111',
        run_id: '11111111-aaaa-4bbb-8ccc-111111111111',
        allowed_operations: ['RESTORE_TEST_DB', 'RUN_SCRIPTS', 'DROP_TEST_DB_ON_PASS'],
        restore: { bak_path: 'nonexistent.bak', bak_sha256: '0'.repeat(64), data_dir: 'C:\\tmp', log_dir: 'C:\\tmp' },
      });
      let countCalls = 0;
      const { ctx, commands } = makeMockCtx(tmpDir, approval, (db, args) => {
        const q = args.join(' ');
        if (q.includes('extended_properties')) return { status: 0, stdout: `${approval.test_db_name}|1|${approval.run_id}`, stderr: '' };
        if (q.includes('MAX(modify_date)')) {
          countCalls += 1;
          if (countCalls >= 2) return { status: 0, stdout: '3|1|2026-12-16T00:00:00', stderr: '' };
        }
        return defaultReadOnlyMock(db, args);
      });
      const beforeFp = core.captureRealDb(ctx, 'BEFORE');
      ctx.state = 'PASS';
      const cmp = core.finalizeAfterCapture(ctx, beforeFp);
      assert.equal(cmp.matched, false);
      assert.equal(ctx.state, 'FAIL');
      assert.throws(() => core.guardedDrop(approval.test_db_name, ctx), /state=FAIL/);
      assertNoDropCommands(commands, 'N22');
      pass('N22', 'AFTER mismatch flipped state PASS->FAIL and prevented final DROP DATABASE');
    }

    // N23: Final guardedDrop in q-db-02-harness.cjs runs strictly AFTER finalizeAfterCapture
    {
      const harnessSrc = fs.readFileSync(path.join(ROOT, 'tools', 'sql-test', 'q-db-02-harness.cjs'), 'utf8');
      const runFnIdx = harnessSrc.indexOf('async function runHarness');
      const tryBlock = harnessSrc.slice(harnessSrc.indexOf('try {', runFnIdx), harnessSrc.indexOf('} catch (err) {', runFnIdx));
      const finallyBlock = harnessSrc.slice(harnessSrc.indexOf('} finally {', runFnIdx));
      assert.doesNotMatch(
        tryBlock.replace(/if\s*\(opts\.cleanupDb\)\s*\{[\s\S]*?\}/, ''),
        /guardedDrop/,
        'N23: normal fresh-db/restore-rehearsal paths must NOT call guardedDrop inside try before AFTER'
      );
      const finalizePos = finallyBlock.indexOf('finalizeAfterCapture');
      const finalDropPos = finallyBlock.indexOf('guardedDrop');
      assert.ok(finalizePos !== -1 && finalDropPos > finalizePos, 'N23: final guardedDrop must run after finalizeAfterCapture in finally');
      pass('N23', 'Verified final guardedDrop runs strictly after AFTER fingerprint comparison matches');
    }

    // N24: Every guardedDrop call in q-db-02-harness.cjs uses (dbName, ctx) order, never (ctx, ...)
    {
      const harnessSrc = fs.readFileSync(path.join(ROOT, 'tools', 'sql-test', 'q-db-02-harness.cjs'), 'utf8');
      const badCalls = [...harnessSrc.matchAll(/guardedDrop\(\s*ctx\b/g)];
      assert.equal(badCalls.length, 0, `N24: found ${badCalls.length} guardedDrop(ctx, ...) calls with reversed arguments`);
      pass('N24', 'All guardedDrop calls in q-db-02-harness.cjs use valid (dbName, ctx) argument order');
    }

    // N25: Logger failure during run -> finalizeAfterCapture forces INCOMPLETE and blocks guardedDrop
    {
      const { approval } = makeApproval(tmpDir);
      const { ctx, commands } = makeMockCtx(tmpDir, approval, (db, args) => {
        const q = args.join(' ');
        if (q.includes('@@SERVERNAME')) return { status: 0, stdout: 'SYNTH-SQL|SYNTH-HOST|NULL', stderr: '' };
        if (q.includes('extended_properties')) return { status: 0, stdout: `${approval.test_db_name}|1|${approval.run_id}`, stderr: '' };
        return { status: 0, stdout: '', stderr: '' };
      });
      ctx.logger.isFailed = () => true;
      ctx.state = 'PASS';
      const beforeFp = { tableCount: 2, fkCount: 1, maxModifyDate: '2026-12-16T00:00:00', objects: [], modules: [], tables: [], overallHash: 'a'.repeat(64) };
      core.finalizeAfterCapture(ctx, beforeFp);
      assert.equal(ctx.state, 'INCOMPLETE');
      assert.throws(() => core.guardedDrop(approval.test_db_name, ctx), /state=INCOMPLETE/);
      assertNoDropCommands(commands, 'N25');
      pass('N25', 'Logger failure in finalizeAfterCapture forced state=INCOMPLETE and blocked DROP DATABASE');
    }

    // Positive 1: Valid guardedDrop sends exactly 1 DROP command to exact test_db_name
    {
      const { approval } = makeApproval(tmpDir);
      const { ctx, commands } = makeMockCtx(tmpDir, approval, (db, args) => {
        const q = args.join(' ');
        if (q.includes('@@SERVERNAME')) return { status: 0, stdout: 'SYNTH-SQL|SYNTH-HOST|NULL', stderr: '' };
        if (q.includes('extended_properties')) return { status: 0, stdout: `${approval.test_db_name}|1|${approval.run_id}`, stderr: '' };
        if (q.includes('dm_exec_sessions')) return { status: 0, stdout: '1', stderr: '' };
        return { status: 0, stdout: '', stderr: '' };
      });
      ctx.state = 'PASS';
      core.guardedDrop(approval.test_db_name, ctx);
      const drops = commands.filter((c) => /DROP\s+DATABASE/i.test(c.extraArgs.join(' ')));
      assert.equal(drops.length, 1);
      assert.ok(drops[0].extraArgs.join(' ').includes(approval.test_db_name));
      pass('POS-1', 'Valid guardedDrop sent exactly 1 DROP command for approved test_db_name');
    }

    // Positive 2: restore-rehearsal blocks sql/01 and sql/03 before sqlcmd
    {
      assert.throws(
        () => core.verifyRestoreScriptSafety('sql/01_GocDanSinh_Tao_Bang_Va_Nap_Du_Lieu.sql', 'CREATE TABLE dbo.app_user(id INT);', ['app_user']),
        /refuses base script/
      );
      assert.throws(
        () => core.verifyRestoreScriptSafety('sql/03_Thiet_Lap_Dang_Nhap.sql', 'CREATE TABLE dbo.auth_session(id INT);', ['auth_session']),
        /refuses base script/
      );
      pass('POS-2', 'restore-rehearsal blocked sql/01 and sql/03 before invoking sqlcmd');
    }

    // Positive 3: --dry-run prints plan and executes 0 sqlcmd commands
    {
      const dryApprovalData = JSON.parse(fs.readFileSync(EXAMPLE_APPROVAL, 'utf8'));
      dryApprovalData.issued_at = new Date().toISOString();
      dryApprovalData.expires_at = new Date(Date.now() + 3600_000).toISOString();
      const dryApprovalPath = path.join(tmpDir, 'dry-run-approval.json');
      fs.writeFileSync(dryApprovalPath, JSON.stringify(dryApprovalData, null, 2), 'utf8');
      const dry = await harness.runHarness(
        ['--mode', 'fresh-db', '--dry-run', '--approval', dryApprovalPath],
        { logDir: tmpDir }
      );
      assert.equal(dry.dryRun, true);
      assert.equal(dry.scenarios, 15);
      pass('POS-3', '--dry-run planned 15 scenarios with 0 sqlcmd calls');
    }

    // Static checks: exactly 1 DROP DATABASE occurrence in tools/sql-test/ and no REPLACE in RESTORE
    {
      const coreSrc = fs.readFileSync(path.join(ROOT, 'tools', 'sql-test', 'harness-core.cjs'), 'utf8');
      const harnessSrc = fs.readFileSync(path.join(ROOT, 'tools', 'sql-test', 'q-db-02-harness.cjs'), 'utf8');
      const dropMatches = [...(coreSrc + '\n' + harnessSrc).matchAll(/DROP\s+DATABASE/gi)];
      assert.equal(dropMatches.length, 1, `Expected exactly 1 DROP DATABASE in sql-test/, found ${dropMatches.length}`);
      assert.doesNotMatch(coreSrc, /RESTORE\s+DATABASE[^;`]*\bREPLACE\b/i);
      pass('STATIC-1', 'Single DROP DATABASE location verified (guardedDrop only); no REPLACE in RESTORE');
    }

    console.log(`\nPASS HARNESS SAFETY SUITE: ${results.length}/${results.length} checks PASSED (offline, 0 real sqlcmd calls).`);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

runAll().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
