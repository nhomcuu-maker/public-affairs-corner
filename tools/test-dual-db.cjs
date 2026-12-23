'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const ROOT = path.resolve(__dirname, '..');

function loadTs(relPath, mocks = {}) {
  const full = path.join(ROOT, relPath);
  const src = fs.readFileSync(full, 'utf8');
  const out = ts.transpileModule(src, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
  }).outputText;
  const mod = { exports: {} };
  const fn = new Function('require', 'module', 'exports', '__dirname', '__filename', out);
  const customRequire = (id) => {
    if (mocks[id]) return mocks[id];
    if (id.startsWith('./') || id.startsWith('../')) {
      const target = path.resolve(path.dirname(full), id);
      if (fs.existsSync(target + '.ts')) return loadTs(path.relative(ROOT, target + '.ts'), mocks);
    }
    return require(id);
  };
  fn(customRequire, mod, mod.exports, path.dirname(full), full);
  return mod.exports;
}

const dbTypes = loadTs('src/database/db-types.ts');
const dialectMod = loadTs('src/database/sql-dialect.ts');
const dbMod = loadTs('src/database/database.service.ts');
const procQueries = loadTs('src/procedures/procedures.queries.ts');

// 1. Engine resolution
assert.equal(dbMod.resolveDbEngine({}), 'mssql');
assert.equal(dbMod.resolveDbEngine({ DATABASE_URL: 'postgres://u:p@host:5432/db' }), 'postgres');
assert.equal(dbMod.resolveDbEngine({ DB_ENGINE: 'mssql', DATABASE_URL: 'postgres://x' }), 'mssql');
assert.equal(dbMod.resolveDbEngine({ DB_ENGINE: 'postgres' }), 'postgres');
assert.equal(dbMod.resolveDbEngine({ DB_ENGINE: 'pg' }), 'postgres');
assert.equal(dbMod.resolveDbEngine({ DB_ENGINE: 'sqlserver' }), 'mssql');
assert.throws(() => dbMod.resolveDbEngine({ DB_ENGINE: 'sqlite' }), /DB_ENGINE must be/);

// 2. Named parameter binding for PostgreSQL
const bound = dbMod.bindNamedParams(
  "SELECT * FROM app_user WHERE email=@email AND note='@email' AND id=@id OR email=@email",
  new Map([['email', 'a@b.c'], ['id', 42]])
);
assert.equal(bound.text, "SELECT * FROM app_user WHERE email=$1 AND note='@email' AND id=$2 OR email=$1");
assert.deepEqual(bound.values, ['a@b.c', 42]);

// 3. Dialect & MSSQL type mapping
const pgD = dialectMod.getDialect('postgres');
const msD = dialectMod.getDialect('mssql');
assert.equal(pgD.now, 'NOW()');
assert.equal(msD.now, 'SYSUTCDATETIME()');
assert.equal(pgD.tbl('domain'), 'domain');
assert.equal(msD.tbl('domain'), 'dbo.[domain]');
assert.ok(procQueries.publicListSql(pgD).includes('LIMIT 500'));
assert.ok(procQueries.publicListSql(msD).includes('TOP (500)'));
assert.ok(procQueries.detailSql(true, pgD).includes('LEFT JOIN LATERAL'));
assert.ok(procQueries.detailSql(true, msD).includes('OUTER APPLY (SELECT TOP (1)'));
assert.ok(dbMod.toMssqlType(dbTypes.NVarChar(100)));
assert.ok(dbMod.toMssqlType(dbTypes.BigInt));

console.log('PASS DUAL-DB: engine selection, PgRequest param binding, MSSQL type mapping, and both SQL dialects verified.');
