'use strict';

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

const { RetentionCleanupService } = loadTsModule('src/database/retention-cleanup.service.ts', {
  './database.service': { DatabaseService: class {} },
});

async function run() {
  // 1. PostgreSQL dialect
  const pgQueries = [];
  const pgSvc = new RetentionCleanupService({
    dialect: { isPg: true, tbl: (n) => n },
    request: () => ({
      query: async (sqlText) => {
        pgQueries.push(sqlText);
        if (/auth_email_otp/i.test(sqlText)) return { recordset: [], rowsAffected: [4] };
        if (/auth_session/i.test(sqlText)) return { recordset: [], rowsAffected: [2] };
        return { recordset: [], rowsAffected: [0] };
      },
    }),
  });
  const resPg = await pgSvc.runCleanupOnce();
  assert.equal(resPg.conversations, true);
  assert.equal(resPg.otpsDeleted, 4);
  assert.equal(resPg.sessionsDeleted, 2);
  assert.ok(pgQueries.some((q) => /usp_purge_expired_conversations\(500\)/.test(q)));

  // 2. SQL Server dialect + graceful failure on first query
  const msQueries = [];
  const msSvc = new RetentionCleanupService({
    dialect: { isPg: false, tbl: (n) => `dbo.${n}` },
    request: () => ({
      query: async (sqlText) => {
        msQueries.push(sqlText);
        if (/usp_purge_expired_conversations/i.test(sqlText)) {
          throw new Error('Could not find stored procedure');
        }
        return { recordset: [], rowsAffected: [1] };
      },
    }),
  });
  const resMs = await msSvc.runCleanupOnce();
  assert.equal(resMs.conversations, false);
  assert.equal(resMs.otpsDeleted, 1);
  assert.equal(resMs.sessionsDeleted, 1);
  assert.ok(msQueries.some((q) => /EXEC dbo\.usp_purge_expired_conversations @batch_size = 500/.test(q)));
  assert.ok(msQueries.some((q) => /DELETE TOP \(500\) FROM dbo\.auth_email_otp/.test(q)));

  console.log('RETENTION CLEANUP UNIT TESTS: 2/2 PASS');
}

run().catch((err) => {
  console.error('FAIL:', err);
  process.exitCode = 1;
});
