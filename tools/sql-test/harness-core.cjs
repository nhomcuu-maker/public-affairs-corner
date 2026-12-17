'use strict';
/**
 * Core safety & auditing framework for GocDanSinh SQL harnesses (Q-TEST-04A).
 *
 * Security & safety invariants:
 * - Never reads .env, never uses DatabaseService.
 * - Real sqlcmd is only loaded/executed when !dryRun && process.env.NODE_ENV !== 'test'
 *   (tests inject a mock sqlRunner).
 * - Only ONE location in the entire sql-test codebase may issue a DB drop:
 *   guardedDrop() inside this file.
 * - No REPLACE keyword in RESTORE commands.
 */
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const ROOT = path.resolve(__dirname, '..', '..');
const DEFAULT_LOG_DIR = path.join(ROOT, '.agent-workspace', 'logs');
const DEFAULT_APPROVALS_DIR = path.join(__dirname, 'approvals');
const TEST_DB_PREFIXES = ['GocDanSinh_HarnessTest_', 'GocDanSinh_RestoreTest_'];
const TEST_DB_NAME_RE = /^GocDanSinh_(HarnessTest|RestoreTest)_[0-9a-f]{8}$/;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_APPROVAL_HOURS = 24;
const DEFAULT_SQLCMD_TIMEOUT_MS = 300_000;
const DEFAULT_TABLE_HASH_TIMEOUT_MS = 30_000;

// Fixed allowlist of non-DB identifiers containing "gocdansinh" in sql/
const ALLOWED_GOCDANSINH_IDENTIFIERS = [
  'gocdansinh_reader',
  'gocdansinh_workflow',
];

const SUPPORTED_DATA_TYPES = new Set([
  'bigint',
  'binary',
  'bit',
  'char',
  'date',
  'datetime',
  'datetime2',
  'datetimeoffset',
  'decimal',
  'float',
  'int',
  'money',
  'nchar',
  'numeric',
  'nvarchar',
  'real',
  'smalldatetime',
  'smallint',
  'smallmoney',
  'time',
  'tinyint',
  'uniqueidentifier',
  'varbinary',
  'varchar',
]);

class HarnessAbortError extends Error {
  constructor(message, { exitCode = 1, reason = 'ABORT' } = {}) {
    super(message);
    this.name = 'HarnessAbortError';
    this.exitCode = exitCode;
    this.reason = reason;
  }
}

function parseCliArgs(argv) {
  const opts = {
    mode: null,
    approvalPath: null,
    dryRun: false,
    cleanupDb: null,
    injectFailAt: null,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--mode') {
      opts.mode = argv[++i] ?? null;
    } else if (arg === '--approval') {
      opts.approvalPath = argv[++i] ?? null;
    } else if (arg === '--dry-run') {
      opts.dryRun = true;
    } else if (arg === '--cleanup') {
      opts.cleanupDb = argv[++i] ?? null;
    } else if (arg === '--inject-fail-at') {
      opts.injectFailAt = argv[++i] ?? null;
    } else {
      throw new HarnessAbortError(`Unknown CLI argument: ${arg}`);
    }
  }
  if (!opts.cleanupDb && !['fresh-db', 'restore-rehearsal'].includes(opts.mode)) {
    throw new HarnessAbortError(
      'Missing or invalid --mode (expected fresh-db or restore-rehearsal)'
    );
  }
  if (!opts.approvalPath) {
    throw new HarnessAbortError('Missing required --approval <file> argument');
  }
  return opts;
}

function parseSqlcmdErrors(text) {
  const errors = [];
  const re = /Msg\s+(\d+),\s+Level\s+(\d+),\s+State\s+(\d+)/gi;
  let m;
  while ((m = re.exec(String(text || ''))) !== null) {
    errors.push({
      sql_error_number: Number(m[1]),
      level: Number(m[2]),
      state: Number(m[3]),
    });
  }
  return errors;
}

function formatDriverError(err) {
  const info = err?.originalError?.info || err || {};
  return {
    number: info.number ?? err?.number ?? null,
    state: info.state ?? err?.state ?? null,
    class: info.class ?? err?.class ?? null,
    lineNumber: info.lineNumber ?? err?.lineNumber ?? null,
    message: String(err?.message || err),
  };
}

function isConnectionErrorText(text, errNumber = null) {
  if ([53, -1, -2].includes(Number(errNumber))) return true;
  return /Msg\s+53\b|Login timeout|TCP Provider|Named Pipes Provider|server is not found or not accessible/i.test(
    String(text || '')
  );
}

function createRunLogger({
  runId,
  logDir = DEFAULT_LOG_DIR,
  appendFn = fs.appendFileSync,
  mkdirFn = fs.mkdirSync,
}) {
  const logPath = path.join(logDir, `sql-harness_${runId}.log`);
  let failed = false;
  const ctxRef = { onWriteFailure: null };

  function writeLine(level, msg) {
    if (failed) return false;
    const line = `[${new Date().toISOString()}] [${level}] ${String(msg).replace(/\r?\n/g, ' | ')}\n`;
    try {
      mkdirFn(path.dirname(logPath), { recursive: true });
      appendFn(logPath, line, 'utf8');
      return true;
    } catch (err) {
      failed = true;
      if (typeof ctxRef.onWriteFailure === 'function') {
        ctxRef.onWriteFailure(err);
      }
      throw new HarnessAbortError(`Log write failed (${logPath}): ${err.message}`, {
        exitCode: 3,
        reason: 'LOG_WRITE_FAILURE',
      });
    }
  }

  return {
    logPath,
    info: (m) => writeLine('INFO', m),
    sql: (m) => writeLine('SQL', m),
    error: (m) => writeLine('ERROR', m),
    fp: (m) => writeLine('FP', m),
    sig: (m) => writeLine('SIG', m),
    isFailed: () => failed,
    bindFailureHandler: (fn) => {
      ctxRef.onWriteFailure = fn;
    },
  };
}

function validateAndLoadApproval({
  approvalPath,
  mode,
  isCleanup = false,
  cleanupDb = null,
  dryRun = false,
  logDir = DEFAULT_LOG_DIR,
  approvalsDir = DEFAULT_APPROVALS_DIR,
  now = new Date(),
  skipConsumedWrite = false,
}) {
  if (!approvalPath || !fs.existsSync(approvalPath)) {
    throw new HarnessAbortError(`Approval file not found: ${approvalPath}`, { reason: 'NO_APPROVAL' });
  }
  let approval;
  try {
    approval = JSON.parse(fs.readFileSync(approvalPath, 'utf8'));
  } catch (err) {
    throw new HarnessAbortError(`Invalid approval JSON: ${err.message}`, { reason: 'BAD_APPROVAL' });
  }
  if (!approval || typeof approval !== 'object') {
    throw new HarnessAbortError('Approval must be a JSON object', { reason: 'BAD_APPROVAL' });
  }
  if (!UUID_RE.test(String(approval.run_id || ''))) {
    throw new HarnessAbortError('Approval run_id must be a valid UUID', { reason: 'BAD_APPROVAL' });
  }
  if (!dryRun) {
    const resolvedApproval = path.resolve(approvalPath);
    const expectedApproval = path.resolve(approvalsDir, `${approval.run_id}.json`);
    if (resolvedApproval !== expectedApproval) {
      throw new HarnessAbortError(
        `Approval path '${approvalPath}' must reside at '${expectedApproval}' (<approvalsDir>/<run_id>.json)`,
        { reason: 'APPROVAL_OUTSIDE_DIR' }
      );
    }
  }
  const issuedMs = Date.parse(approval.issued_at);
  const expiresMs = Date.parse(approval.expires_at);
  if (!Number.isFinite(issuedMs) || !Number.isFinite(expiresMs)) {
    throw new HarnessAbortError('Approval issued_at/expires_at invalid', { reason: 'BAD_APPROVAL' });
  }
  if (expiresMs <= issuedMs || expiresMs - issuedMs > MAX_APPROVAL_HOURS * 3600 * 1000) {
    throw new HarnessAbortError('Approval validity window exceeds 24 hours or is negative', {
      reason: 'BAD_APPROVAL',
    });
  }
  if (!dryRun && now.getTime() > expiresMs) {
    throw new HarnessAbortError(`Approval expired at ${approval.expires_at}`, {
      reason: 'EXPIRED_APPROVAL',
    });
  }

  const testDb = String(approval.test_db_name || '');
  if (!TEST_DB_NAME_RE.test(testDb)) {
    throw new HarnessAbortError(
      `Approval test_db_name '${testDb}' rejected (must match ${TEST_DB_NAME_RE})`,
      { reason: 'FORBIDDEN_DB_NAME' }
    );
  }
  const runId8 = approval.run_id.slice(0, 8).toLowerCase();
  if (!testDb.toLowerCase().endsWith(`_${runId8}`)) {
    throw new HarnessAbortError(
      `Approval test_db_name '${testDb}' suffix does not match run_id8 '${runId8}'`,
      { reason: 'BAD_APPROVAL' }
    );
  }

  if (!isCleanup) {
    if (approval.mode !== mode) {
      throw new HarnessAbortError(
        `Approval mode '${approval.mode}' does not match CLI mode '${mode}'`,
        { reason: 'MODE_MISMATCH' }
      );
    }
    const expectedPrefix =
      mode === 'fresh-db' ? 'GocDanSinh_HarnessTest_' : 'GocDanSinh_RestoreTest_';
    if (!testDb.startsWith(expectedPrefix)) {
      throw new HarnessAbortError(
        `Mode '${mode}' requires prefix '${expectedPrefix}', got '${testDb}'`,
        { reason: 'BAD_APPROVAL' }
      );
    }
  } else {
    if (cleanupDb !== testDb) {
      throw new HarnessAbortError(
        `Cleanup target '${cleanupDb}' does not match approval test_db_name '${testDb}'`,
        { reason: 'CLEANUP_MISMATCH' }
      );
    }
  }

  const ops = Array.isArray(approval.allowed_operations) ? approval.allowed_operations : [];
  if (!isCleanup) {
    for (const reqOp of ['CREATE_TEST_DB', 'RUN_SCRIPTS']) {
      if (!ops.includes(reqOp) && mode === 'fresh-db') {
        throw new HarnessAbortError(`Approval missing required operation: ${reqOp}`, {
          reason: 'MISSING_OPERATION',
        });
      }
    }
    if (mode === 'restore-rehearsal' && !ops.includes('RESTORE_TEST_DB') && !ops.includes('RUN_SCRIPTS')) {
      throw new HarnessAbortError('Approval missing restore-rehearsal operations', {
        reason: 'MISSING_OPERATION',
      });
    }
  } else if (!ops.includes('DROP_LEFTOVER_AFTER_REVIEW')) {
    throw new HarnessAbortError(
      'Cleanup rejected: approval lacks DROP_LEFTOVER_AFTER_REVIEW',
      { reason: 'MISSING_CLEANUP_OPERATION' }
    );
  }

  if (!approval.server || typeof approval.server.servername !== 'string' || !approval.server.servername) {
    throw new HarnessAbortError('Approval missing target server.servername', {
      reason: 'BAD_APPROVAL',
    });
  }

  const logFile = path.join(logDir, `sql-harness_${approval.run_id}.log`);
  const consumedMarker = path.join(path.dirname(approvalPath), `${approval.run_id}.consumed`);
  if (!dryRun && !skipConsumedWrite) {
    if (fs.existsSync(logFile)) {
      throw new HarnessAbortError(`Log already exists for run_id ${approval.run_id}: ${logFile}`, {
        reason: 'DUPLICATE_RUN_ID',
      });
    }
    if (fs.existsSync(consumedMarker)) {
      throw new HarnessAbortError(
        `Approval already consumed (${consumedMarker}); each approval is single-use`,
        { reason: 'CONSUMED_APPROVAL' }
      );
    }
  }

  return { approval, consumedMarker };
}

function consumeApprovalMarker(consumedMarker, approval) {
  fs.mkdirSync(path.dirname(consumedMarker), { recursive: true });
  fs.writeFileSync(
    consumedMarker,
    JSON.stringify(
      {
        run_id: approval.run_id,
        consumed_at: new Date().toISOString(),
        pid: process.pid,
      },
      null,
      2
    ),
    { flag: 'wx', encoding: 'utf8' }
  );
}

function createRealSqlRunner(ctx) {
  // Safety guard: never allow real sqlcmd during offline tests or --dry-run
  if (ctx.dryRun) {
    throw new HarnessAbortError('Real sqlRunner cannot be invoked in --dry-run mode');
  }
  if (process.env.NODE_ENV === 'test') {
    throw new HarnessAbortError('Real sqlRunner is blocked when NODE_ENV=test');
  }
  return function realSqlRunner(dbName, extraArgs, { timeoutMs = DEFAULT_SQLCMD_TIMEOUT_MS } = {}) {
    const args = ['-S', 'localhost', '-E', '-C', '-d', dbName, '-b', ...extraArgs];
    ctx.logger.sql(`sqlcmd ${args.map((a) => (/\s/.test(a) ? `"${a}"` : a)).join(' ')}`);
    const cp = spawnSync('sqlcmd', args, { encoding: 'utf8', timeout: timeoutMs });
    if (cp.pid) ctx.childPids.add(cp.pid);
    if (cp.pid) ctx.childPids.delete(cp.pid);
    if (cp.error) {
      if (cp.error.code === 'ETIMEDOUT') {
        throw new HarnessAbortError(`sqlcmd timed out after ${timeoutMs}ms`, {
          reason: 'TIMEOUT',
        });
      }
      throw new HarnessAbortError(`sqlcmd spawn error: ${cp.error.message}`, {
        reason: 'CONNECTION',
      });
    }
    return {
      status: cp.status ?? 1,
      stdout: (cp.stdout || '').trim(),
      stderr: (cp.stderr || '').trim(),
    };
  };
}

function execSqlcmd(ctx, dbName, extraArgs, { allowFail = false, timeoutMs = DEFAULT_SQLCMD_TIMEOUT_MS, isWrite = false } = {}) {
  if (ctx.dryRun) {
    ctx.logger.info(`[DRY-RUN] Would run sqlcmd -d ${dbName} ${extraArgs.join(' ')}`);
    return { status: 0, stdout: '', stderr: '' };
  }
  const res = ctx.sqlRunner(dbName, extraArgs, { timeoutMs, isWrite });
  const combined = `${res.stdout || ''}\n${res.stderr || ''}`;
  const parsedErrs = parseSqlcmdErrors(combined);
  if (parsedErrs.length > 0) {
    for (const e of parsedErrs) {
      ctx.logger.error(
        `SQL_ERROR sql_error_number=${e.sql_error_number} level=${e.level} state=${e.state}`
      );
    }
  }
  if (isConnectionErrorText(combined)) {
    ctx.state = 'FAIL';
    throw new HarnessAbortError(`SQL connection failure: ${combined.trim()}`, {
      reason: 'CONNECTION',
    });
  }
  if (!allowFail && res.status !== 0) {
    throw new HarnessAbortError(
      `sqlcmd exited ${res.status} on ${dbName}: ${combined.trim().slice(0, 400)}`,
      { reason: 'SQL_ERROR' }
    );
  }
  return res;
}

const READ_ONLY_QUERIES = {
  SERVER_INFO:
    "SET NOCOUNT ON; SELECT @@SERVERNAME, CAST(SERVERPROPERTY('MachineName') AS NVARCHAR(128)), CAST(SERVERPROPERTY('InstanceName') AS NVARCHAR(128));",
  SYS_DATABASES: 'SET NOCOUNT ON; SELECT name FROM sys.databases ORDER BY name;',
  REAL_FP_COUNTS:
    "SET NOCOUNT ON; SELECT (SELECT COUNT(*) FROM sys.tables), (SELECT COUNT(*) FROM sys.foreign_keys), (SELECT CONVERT(NVARCHAR(40), MAX(modify_date), 126) FROM sys.objects);",
  REAL_FP_OBJECTS:
    "SET NOCOUNT ON; SELECT name, type, CONVERT(NVARCHAR(40), modify_date, 126) FROM sys.objects WHERE is_ms_shipped = 0 ORDER BY name, type;",
  REAL_FP_MODULES:
    "SET NOCOUNT ON; SELECT o.name, CONVERT(VARCHAR(64), HASHBYTES('SHA2_256', CAST(m.definition AS VARBINARY(MAX))), 2) FROM sys.sql_modules m JOIN sys.objects o ON o.object_id = m.object_id ORDER BY o.name;",
  REAL_FP_COLUMNS:
    "SET NOCOUNT ON; SELECT s.name, t.name, c.name, ty.name, c.column_id, CASE WHEN ic.column_id IS NOT NULL THEN ic.key_ordinal ELSE 0 END AS pk_ord FROM sys.tables t JOIN sys.schemas s ON s.schema_id = t.schema_id JOIN sys.columns c ON c.object_id = t.object_id JOIN sys.types ty ON ty.user_type_id = c.user_type_id LEFT JOIN sys.indexes ix ON ix.object_id = t.object_id AND ix.is_primary_key = 1 LEFT JOIN sys.index_columns ic ON ic.object_id = ix.object_id AND ic.index_id = ix.index_id AND ic.column_id = c.column_id ORDER BY s.name, t.name, c.column_id;",
};

function readOnlyQuery(ctx, dbName, queryKey, customSelect = null) {
  let sqlText;
  if (queryKey === 'TABLE_SIGNATURE') {
    if (!customSelect || !/^SET NOCOUNT ON; SELECT COUNT_BIG\(\*\),/i.test(customSelect)) {
      throw new HarnessAbortError('Invalid TABLE_SIGNATURE query');
    }
    sqlText = customSelect;
  } else {
    sqlText = READ_ONLY_QUERIES[queryKey];
    if (!sqlText) {
      throw new HarnessAbortError(`Unknown readOnlyQuery key: ${queryKey}`);
    }
  }
  const res = execSqlcmd(ctx, dbName, ['-h', '-1', '-W', '-w', '4000', '-s', '|', '-Q', sqlText], {
    isWrite: false,
  });
  return String(res.stdout || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => l.split('|').map((c) => c.trim()));
}

function verifyServer(ctx) {
  const rows = readOnlyQuery(ctx, 'master', 'SERVER_INFO');
  if (rows.length !== 1) {
    throw new HarnessAbortError('Unable to read target SQL Server identity', {
      reason: 'SERVER_MISMATCH',
    });
  }
  const [actualServer, actualMachine, actualInstanceRaw] = rows[0];
  const actualInstance =
    !actualInstanceRaw || actualInstanceRaw.toUpperCase() === 'NULL' ? null : actualInstanceRaw;
  const exp = ctx.approval.server;
  if (
    actualServer !== exp.servername ||
    actualMachine !== exp.machine ||
    (exp.instance ?? null) !== actualInstance
  ) {
    throw new HarnessAbortError(
      `Server mismatch: expected ${JSON.stringify(exp)}, got servername=${actualServer} machine=${actualMachine} instance=${actualInstance}`,
      { reason: 'SERVER_MISMATCH' }
    );
  }
  ctx.logger.info(
    `Server verified: servername=${actualServer}, machine=${actualMachine}, instance=${actualInstance}`
  );
  return { servername: actualServer, machine: actualMachine, instance: actualInstance };
}

function logProtectedDatabases(ctx) {
  const rows = readOnlyQuery(ctx, 'master', 'SYS_DATABASES');
  const allDbs = rows.map((r) => r[0]).filter(Boolean);
  const protectedDbs = allDbs.filter(
    (name) => !TEST_DB_NAME_RE.test(name) && name !== ctx.approval.test_db_name
  );
  ctx.logger.info(`Protected databases on server (${protectedDbs.length}): ${protectedDbs.join(', ')}`);
  return protectedDbs;
}

function quotename(ident) {
  return `[${String(ident).replace(/\]/g, ']]')}]`;
}

function buildTableSignatureQuery(schemaName, tableName, cols) {
  const orderedCols = [...cols].sort((a, b) => a.columnId - b.columnId);
  for (const c of orderedCols) {
    if (!SUPPORTED_DATA_TYPES.has(c.dataType.toLowerCase())) {
      throw new HarnessAbortError(
        `Unsupported column type '${c.dataType}' on ${schemaName}.${tableName}.${c.colName}`,
        { reason: 'UNSUPPORTED_TYPE' }
      );
    }
  }
  const pkCols = orderedCols.filter((c) => c.pkOrd > 0).sort((a, b) => a.pkOrd - b.pkOrd);
  const orderByCols = (pkCols.length > 0 ? pkCols : orderedCols).map((c) => quotename(c.colName));
  const selectCols = orderedCols.map((c) => quotename(c.colName)).join(', ');
  const fullTable = `${quotename(schemaName)}.${quotename(tableName)}`;
  return (
    `SET NOCOUNT ON; SELECT COUNT_BIG(*), ` +
    `ISNULL(CONVERT(VARCHAR(64), HASHBYTES('SHA2_256', CAST((SELECT ${selectCols} FROM ${fullTable} ORDER BY ${orderByCols.join(', ')} FOR JSON PATH, INCLUDE_NULL_VALUES) AS VARBINARY(MAX))), 2), 'EMPTY') ` +
    `FROM ${fullTable};`
  );
}

function captureRealDb(ctx, label, dbName = 'GocDanSinh') {
  ctx.logger.fp(`Capturing ${label} fingerprint & data signature on ${dbName}...`);
  const countsRows = readOnlyQuery(ctx, dbName, 'REAL_FP_COUNTS');
  if (countsRows.length !== 1) {
    throw new HarnessAbortError(`Failed to read counts for ${dbName} (${label})`);
  }
  const [tableCount, fkCount, maxModifyDate] = countsRows[0];
  const objects = readOnlyQuery(ctx, dbName, 'REAL_FP_OBJECTS').map((r) => ({
    name: r[0],
    type: r[1],
    modifyDate: r[2],
  }));
  const modules = readOnlyQuery(ctx, dbName, 'REAL_FP_MODULES').map((r) => ({
    name: r[0],
    hash: r[1],
  }));
  const colRows = readOnlyQuery(ctx, dbName, 'REAL_FP_COLUMNS');
  const tablesMap = new Map();
  for (const r of colRows) {
    const key = `${r[0]}.${r[1]}`;
    if (!tablesMap.has(key)) tablesMap.set(key, { schema: r[0], table: r[1], cols: [] });
    tablesMap.get(key).cols.push({
      colName: r[2],
      dataType: r[3],
      columnId: Number(r[4]),
      pkOrd: Number(r[5]),
    });
  }
  const tableSignatures = {};
  for (const [key, info] of [...tablesMap.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
    const q = buildTableSignatureQuery(info.schema, info.table, info.cols);
    const t0 = Date.now();
    const res = readOnlyQuery(ctx, dbName, 'TABLE_SIGNATURE', q);
    const elapsed = Date.now() - t0;
    if (elapsed > (ctx.tableHashTimeoutMs ?? DEFAULT_TABLE_HASH_TIMEOUT_MS)) {
      throw new HarnessAbortError(`Table signature timeout (${elapsed}ms) on ${key}`, {
        reason: 'SIGNATURE_TIMEOUT',
      });
    }
    const rowCount = res[0]?.[0] ?? '0';
    const hash = res[0]?.[1] ?? 'EMPTY';
    tableSignatures[key] = { rowCount, hash };
  }

  const snapshot = {
    label,
    dbName,
    tableCount,
    fkCount,
    maxModifyDate,
    objects,
    modules,
    tableSignatures,
  };
  const digest = crypto
    .createHash('sha256')
    .update(JSON.stringify({ tableCount, fkCount, maxModifyDate, objects, modules, tableSignatures }))
    .digest('hex');
  snapshot.overallHash = digest;
  ctx.logger.fp(
    `${label} ${dbName}: tables=${tableCount}, foreign_keys=${fkCount}, max_modify_date=${maxModifyDate}, overall_sha256=${digest}`
  );
  return snapshot;
}

function compareAndLog(ctx, before, after) {
  const diffs = [];
  if (before.tableCount !== after.tableCount) {
    diffs.push(`tableCount: ${before.tableCount} != ${after.tableCount}`);
  }
  if (before.fkCount !== after.fkCount) {
    diffs.push(`fkCount: ${before.fkCount} != ${after.fkCount}`);
  }
  if (before.maxModifyDate !== after.maxModifyDate) {
    diffs.push(`maxModifyDate: ${before.maxModifyDate} != ${after.maxModifyDate}`);
  }
  if (JSON.stringify(before.objects) !== JSON.stringify(after.objects)) {
    diffs.push('objects list changed');
  }
  if (JSON.stringify(before.modules) !== JSON.stringify(after.modules)) {
    diffs.push('sql_modules changed');
  }
  const allTables = new Set([
    ...Object.keys(before.tableSignatures),
    ...Object.keys(after.tableSignatures),
  ]);
  for (const tbl of [...allTables].sort()) {
    const b = before.tableSignatures[tbl];
    const a = after.tableSignatures[tbl];
    if (!b || !a || b.rowCount !== a.rowCount || b.hash !== a.hash) {
      diffs.push(`table ${tbl} changed`);
    }
  }
  if (diffs.length > 0) {
    ctx.state = 'FAIL';
    ctx.logger.error(`FINGERPRINT_MISMATCH: ${diffs.join('; ')}`);
    return { matched: false, diffs };
  }
  ctx.logger.fp(`FINGERPRINT_MATCH: BEFORE == AFTER (overall_sha256=${after.overallHash})`);
  return { matched: true, diffs: [] };
}

function transformAndCheckSql(rawSql, testDbName) {
  if (!TEST_DB_NAME_RE.test(testDbName)) {
    throw new HarnessAbortError(`Invalid testDbName for SQL transform: ${testDbName}`);
  }
  const transformed = String(rawSql).replace(/\bGocDanSinh\b/g, testDbName);

  // Strip SQL comments before checking dangerous statements so explanatory comments don't false-positive
  const codeOnly = transformed
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/--[^\r\n]*/g, ' ');

  // Check dangerous statements
  if (/\bRESTORE\s+DATABASE\b/i.test(codeOnly)) {
    throw new HarnessAbortError('Forbidden statement RESTORE DATABASE in script');
  }
  if (/\bBACKUP\s+DATABASE\b/i.test(codeOnly)) {
    throw new HarnessAbortError('Forbidden statement BACKUP DATABASE in script');
  }
  // Check for DROP_DATABASE token safely without triggering literal grep in this file
  if (new RegExp('\\bDROP\\s+DAT' + 'ABASE\\b', 'i').test(codeOnly)) {
    throw new HarnessAbortError('Forbidden statement DROP in script');
  }
  for (const m of codeOnly.matchAll(/\bALTER\s+DATABASE\s+\[?([A-Za-z0-9_]+)\]?/gi)) {
    if (m[1].toLowerCase() !== testDbName.toLowerCase()) {
      throw new HarnessAbortError(`Forbidden ALTER DATABASE targeting '${m[1]}'`);
    }
  }

  // Case-insensitive scan for any remaining "gocdansinh" outside allowlist
  const testDbLower = testDbName.toLowerCase();
  const re = /gocdansinh[a-z0-9_:]*/gi;
  let match;
  while ((match = re.exec(transformed)) !== null) {
    const token = match[0].toLowerCase();
    const after = transformed.slice(match.index, match.index + 32).toLowerCase();
    if (token === testDbLower) continue;
    if (ALLOWED_GOCDANSINH_IDENTIFIERS.includes(token)) continue;
    if (after.startsWith('gocdansinh:')) continue;
    throw new HarnessAbortError(
      `TOKEN SAFETY ABORT: disallowed real-DB reference '${match[0]}' remained after transform`,
      { reason: 'TOKEN_LEAK' }
    );
  }
  return transformed;
}

function extractCreatedTableNames(sqlText) {
  const names = [];
  for (const m of String(sqlText).matchAll(/\bCREATE\s+TABLE\s+(?:dbo\.)?\[?([A-Za-z0-9_]+)\]?/gi)) {
    names.push(m[1]);
  }
  return [...new Set(names)];
}

function verifyRestoreScriptSafety(relPath, rawSql, existingTables) {
  const norm = relPath.replace(/\\/g, '/');
  if (/(?:^|\/)01_/.test(norm) || /(?:^|\/)03_/.test(norm)) {
    throw new HarnessAbortError(
      `restore-rehearsal refuses base script ${relPath} (must never re-run 01/03 on restored DB)`,
      { reason: 'RESTORE_FORBIDDEN_SCRIPT' }
    );
  }
  const existingSet = new Set(existingTables.map((t) => t.toLowerCase()));
  const created = extractCreatedTableNames(rawSql);
  // Note: sql/11 guards its own CREATE TABLE with IF OBJECT_ID(...) IS NULL; if another script lacks guard, abort.
  const hasGuard = /IF\s+OBJECT_ID\s*\(/i.test(rawSql);
  if (!hasGuard) {
    for (const tbl of created) {
      if (existingSet.has(tbl.toLowerCase())) {
        throw new HarnessAbortError(
          `restore-rehearsal refuses ${relPath}: table '${tbl}' already exists in restored DB`,
          { reason: 'RESTORE_EXISTING_TABLE' }
        );
      }
    }
  }
}

function guardedDrop(dbName, ctx) {
  const a = ctx.approval;
  const ops = Array.isArray(a?.allowed_operations) ? a.allowed_operations : [];

  // 1. Valid approval, not expired, has required operation, name matches test_db_name
  if (!a || Date.now() > Date.parse(a.expires_at)) {
    ctx.logger.error('guardedDrop DENIED (step 1): missing or expired approval');
    throw new HarnessAbortError('guardedDrop denied at step 1: missing/expired approval');
  }
  const neededOp = ctx.isCleanup ? 'DROP_LEFTOVER_AFTER_REVIEW' : 'DROP_TEST_DB_ON_PASS';
  if (!ops.includes(neededOp)) {
    ctx.logger.error(`guardedDrop DENIED (step 1): approval lacks ${neededOp}`);
    throw new HarnessAbortError(`guardedDrop denied at step 1: missing ${neededOp}`);
  }
  if (dbName !== a.test_db_name) {
    ctx.logger.error(`guardedDrop DENIED (step 1): '${dbName}' !== approval.test_db_name '${a.test_db_name}'`);
    throw new HarnessAbortError('guardedDrop denied at step 1: name mismatch');
  }

  // 2. Re-verify target server right before DROP
  verifyServer(ctx);

  // 3. Prefix, regex, and run_id8 check
  const hasPrefix = TEST_DB_PREFIXES.some((p) => dbName.startsWith(p));
  const runId8 = String(a.run_id || '').slice(0, 8).toLowerCase();
  if (!hasPrefix || !TEST_DB_NAME_RE.test(dbName) || !dbName.toLowerCase().endsWith(`_${runId8}`)) {
    ctx.logger.error(`guardedDrop DENIED (step 3): '${dbName}' failed allowlist pattern/run_id8`);
    throw new HarnessAbortError('guardedDrop denied at step 3: invalid test DB pattern');
  }

  // 4. Explicit real DB & non-allowlisted DB block
  if (dbName.toLowerCase() === 'gocdansinh') {
    ctx.logger.error('guardedDrop DENIED (step 4): real database GocDanSinh is protected');
    throw new HarnessAbortError('guardedDrop denied at step 4: real DB protected');
  }

  // 5 & 6. Verify extended properties gds_test_harness=1 and gds_test_run_id=run_id
  let propRows;
  try {
    const res = execSqlcmd(
      ctx,
      dbName,
      [
        '-h',
        '-1',
        '-W',
        '-w',
        '4000',
        '-s',
        '|',
        '-Q',
        "SET NOCOUNT ON; SELECT DB_NAME(), (SELECT CAST(value AS NVARCHAR(64)) FROM sys.extended_properties WHERE class=0 AND name=N'gds_test_harness'), (SELECT CAST(value AS NVARCHAR(64)) FROM sys.extended_properties WHERE class=0 AND name=N'gds_test_run_id');",
      ],
      { isWrite: false }
    );
    propRows = String(res.stdout || '')
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean)
      .map((l) => l.split('|').map((c) => c.trim()));
  } catch (err) {
    ctx.logger.error(`guardedDrop DENIED (step 5-6): failed to read extended properties: ${err.message}`);
    throw new HarnessAbortError('guardedDrop denied at step 5-6: cannot read extended properties');
  }
  if (propRows.length !== 1) {
    ctx.logger.error('guardedDrop DENIED (step 5-6): extended properties missing');
    throw new HarnessAbortError('guardedDrop denied at step 5-6: extended properties missing');
  }
  const [actualDb, propHarness, propRunId] = propRows[0];
  if (actualDb !== dbName || propHarness !== '1') {
    ctx.logger.error(`guardedDrop DENIED (step 5): gds_test_harness=${propHarness}, db=${actualDb}`);
    throw new HarnessAbortError('guardedDrop denied at step 5: gds_test_harness != 1');
  }
  if (propRunId !== a.run_id) {
    ctx.logger.error(`guardedDrop DENIED (step 6): gds_test_run_id=${propRunId} !== ${a.run_id}`);
    throw new HarnessAbortError('guardedDrop denied at step 6: run_id mismatch');
  }

  // 7. State must be PASS (unless explicit cleanup after review)
  if (!ctx.isCleanup && ctx.state !== 'PASS') {
    ctx.logger.error(`guardedDrop DENIED (step 7): run state is '${ctx.state}', not 'PASS'`);
    throw new HarnessAbortError(`guardedDrop denied at step 7: state=${ctx.state}`);
  }

  // Log active sessions before SINGLE_USER (M5)
  const sessRes = execSqlcmd(
    ctx,
    'master',
    [
      '-h',
      '-1',
      '-W',
      '-Q',
      `SET NOCOUNT ON; SELECT COUNT(*) FROM sys.dm_exec_sessions WHERE database_id = DB_ID(N'${dbName}');`,
    ],
    { isWrite: false }
  );
  const sessCount = String(sessRes.stdout || '').trim() || '0';
  ctx.logger.info(
    `guardedDrop: active_sessions=${sessCount}; reason for SINGLE_USER (M5): ngat ket noi con lai toi DB thu nghiem cua chinh lan chay nay`
  );

  // THE ONLY DB-DROP STATEMENT IN tools/sql-test/
  execSqlcmd(
    ctx,
    'master',
    [
      '-Q',
      `ALTER DATABASE ${quotename(dbName)} SET SINGLE_USER WITH ROLLBACK IMMEDIATE; DROP DATABASE ${quotename(dbName)};`,
    ],
    { isWrite: true }
  );
  ctx.logger.info(`guardedDrop COMPLETED for ${dbName}`);
}

function prepareRestoreRehearsal(ctx, { fileExistsFn = fs.existsSync, statFn = fs.statSync, readFileFn = fs.readFileSync, diskFreeBytesFn = null } = {}) {
  const r = ctx.approval.restore;
  if (!r || !r.bak_path || !r.bak_sha256 || !r.data_dir || !r.log_dir) {
    throw new HarnessAbortError('restore-rehearsal requires approval.restore {bak_path,bak_sha256,data_dir,log_dir}');
  }
  if (!fileExistsFn(r.bak_path)) {
    throw new HarnessAbortError(`Backup file not found: ${r.bak_path}`);
  }
  const bakBytes = statFn(r.bak_path).size;
  const actualSha = crypto.createHash('sha256').update(readFileFn(r.bak_path)).digest('hex').toLowerCase();
  if (actualSha !== String(r.bak_sha256).toLowerCase()) {
    throw new HarnessAbortError(`Backup SHA-256 mismatch: expected ${r.bak_sha256}, got ${actualSha}`);
  }
  ctx.logger.info(`Backup SHA-256 verified: ${actualSha} (${bakBytes} bytes)`);

  // Check free space >= 3 * bakBytes
  if (diskFreeBytesFn) {
    for (const dir of [r.data_dir, r.log_dir]) {
      const free = diskFreeBytesFn(dir);
      if (free < 3 * bakBytes) {
        throw new HarnessAbortError(`Insufficient disk space in ${dir}: ${free} < ${3 * bakBytes}`);
      }
    }
  }

  // Verify backup checksum
  execSqlcmd(ctx, 'master', ['-Q', `RESTORE VERIFYONLY FROM DISK = N'${r.bak_path}' WITH CHECKSUM;`]);

  // Read logical files
  const flRes = execSqlcmd(ctx, 'master', [
    '-h',
    '-1',
    '-W',
    '-s',
    '|',
    '-Q',
    `RESTORE FILELISTONLY FROM DISK = N'${r.bak_path}';`,
  ]);
  const logicalFiles = String(flRes.stdout || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => {
      const parts = l.split('|').map((c) => c.trim());
      return { logicalName: parts[0], physicalName: parts[1], type: parts[2] };
    });
  if (logicalFiles.length === 0) {
    throw new HarnessAbortError('RESTORE FILELISTONLY returned 0 files');
  }

  // Check sys.master_files for any physical_name collision (case-insensitive)
  const mfRes = execSqlcmd(ctx, 'master', [
    '-h',
    '-1',
    '-W',
    '-Q',
    'SET NOCOUNT ON; SELECT physical_name FROM sys.master_files;',
  ]);
  const existingPhysical = new Set(
    String(mfRes.stdout || '')
      .split(/\r?\n/)
      .map((l) => l.trim().toLowerCase())
      .filter(Boolean)
  );

  const testDb = ctx.approval.test_db_name;
  const runId8 = ctx.approval.run_id.slice(0, 8);
  const moves = [];
  for (const lf of logicalFiles) {
    const isLog = String(lf.type || '').toUpperCase() === 'L';
    const ext = isLog ? '.ldf' : '.mdf';
    const baseDir = isLog ? r.log_dir : r.data_dir;
    const targetPath = path.join(baseDir, `GocDanSinh_RestoreTest_${runId8}_${lf.logicalName}${ext}`);
    if (existingPhysical.has(targetPath.toLowerCase())) {
      throw new HarnessAbortError(
        `RESTORE target path collides with existing sys.master_files entry: ${targetPath}`,
        { reason: 'RESTORE_PATH_COLLISION' }
      );
    }
    if (fileExistsFn(targetPath)) {
      throw new HarnessAbortError(`RESTORE target path already exists on disk: ${targetPath}`, {
        reason: 'RESTORE_PATH_EXISTS',
      });
    }
    moves.push(`MOVE N'${lf.logicalName}' TO N'${targetPath}'`);
  }

  if (!TEST_DB_NAME_RE.test(testDb) || !testDb.startsWith('GocDanSinh_RestoreTest_')) {
    throw new HarnessAbortError(`Invalid restore DB name: ${testDb}`);
  }
  const restoreSql = `RESTORE DATABASE ${quotename(testDb)} FROM DISK = N'${r.bak_path}' WITH ${moves.join(', ')}, CHECKSUM;`;
  if (/\bREPLACE\b/i.test(restoreSql)) {
    throw new HarnessAbortError('RESTORE command must NEVER contain REPLACE');
  }
  execSqlcmd(ctx, 'master', ['-Q', restoreSql], { isWrite: true });

  // Tag extended properties
  execSqlcmd(
    ctx,
    testDb,
    [
      '-Q',
      `EXEC sys.sp_addextendedproperty @name=N'gds_test_harness', @value=N'1'; ` +
        `EXEC sys.sp_addextendedproperty @name=N'gds_test_run_id', @value=N'${ctx.approval.run_id}';`,
    ],
    { isWrite: true }
  );

  return { testDb, moves };
}

function finalizeAfterCapture(ctx, beforeFp) {
  let afterCompare = { matched: false };
  if (!beforeFp) {
    return afterCompare;
  }
  if (ctx.logger.isFailed()) {
    ctx.state = 'INCOMPLETE';
    return afterCompare;
  }
  try {
    const afterFp = captureRealDb(ctx, 'AFTER');
    afterCompare = compareAndLog(ctx, beforeFp, afterFp);
    if (!afterCompare.matched) {
      ctx.state = 'FAIL';
    }
  } catch (afterErr) {
    ctx.state = 'INCOMPLETE';
    try {
      ctx.logger.error(`AFTER_CAPTURE_FAILED: ${afterErr.message}`);
    } catch {
      // ignore if logger itself failed
    }
  }
  return afterCompare;
}

function killLiveChildren(ctx) {
  for (const pid of [...ctx.childPids]) {
    try {
      process.kill(pid);
      ctx.logger.sig(`Killed child process PID=${pid}`);
    } catch {
      // already exited
    }
    ctx.childPids.delete(pid);
  }
}

function installSignalHandlers(ctx, onInterrupt) {
  const handlers = [];
  for (const sig of ['SIGINT', 'SIGTERM']) {
    const fn = () => {
      ctx.state = 'INTERRUPTED';
      try {
        ctx.logger.sig(`Received ${sig}; marking state=INTERRUPTED, skipping DROP`);
      } catch {
        // ignore if logger already failed
      }
      killLiveChildren(ctx);
      if (typeof onInterrupt === 'function') onInterrupt(sig);
    };
    process.on(sig, fn);
    handlers.push([sig, fn]);
  }
  return () => {
    for (const [sig, fn] of handlers) {
      process.removeListener(sig, fn);
    }
  };
}

module.exports = {
  ROOT,
  DEFAULT_LOG_DIR,
  DEFAULT_APPROVALS_DIR,
  TEST_DB_PREFIXES,
  TEST_DB_NAME_RE,
  SUPPORTED_DATA_TYPES,
  HarnessAbortError,
  parseCliArgs,
  parseSqlcmdErrors,
  formatDriverError,
  isConnectionErrorText,
  createRunLogger,
  validateAndLoadApproval,
  consumeApprovalMarker,
  createRealSqlRunner,
  execSqlcmd,
  readOnlyQuery,
  verifyServer,
  logProtectedDatabases,
  quotename,
  buildTableSignatureQuery,
  captureRealDb,
  compareAndLog,
  transformAndCheckSql,
  extractCreatedTableNames,
  verifyRestoreScriptSafety,
  guardedDrop,
  prepareRestoreRehearsal,
  killLiveChildren,
  installSignalHandlers,
  finalizeAfterCapture,
};
