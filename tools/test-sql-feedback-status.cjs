'use strict';
// Offline static check (T-S1): verify CK_assistant_feedback_status in sql/10,
// sql/11, and sql/12 matches ALLOWED_ANSWER_STATUSES in src/feedback/feedback.logic.ts.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const ts = require('typescript');

const root = path.resolve(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

function loadAllowedStatuses() {
  const src = read('src/feedback/feedback.logic.ts');
  const out = ts.transpileModule(src, {
    fileName: 'src/feedback/feedback.logic.ts',
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
    reportDiagnostics: true,
  });
  assert.equal(
    (out.diagnostics || []).filter((d) => d.category === ts.DiagnosticCategory.Error).length,
    0,
    'feedback.logic.ts must transpile cleanly'
  );
  const mod = { exports: {} };
  new Function('require', 'module', 'exports', out.outputText)(
    (id) => { throw new Error('Unexpected require: ' + id); },
    mod,
    mod.exports
  );
  assert.ok(Array.isArray(mod.exports.ALLOWED_ANSWER_STATUSES), 'ALLOWED_ANSWER_STATUSES must be exported');
  return [...mod.exports.ALLOWED_ANSWER_STATUSES];
}

function extractCheckStatuses(sqlText, fileLabel) {
  const re = /CONSTRAINT\s+\[?CK_assistant_feedback_status\]?\s+CHECK\s*\(\s*\[?answer_status\]?\s+IN\s*\(([\s\S]*?)\)\s*\)/i;
  const match = sqlText.match(re);
  assert.ok(match, `Missing CK_assistant_feedback_status CHECK IN (...) in ${fileLabel}`);
  const values = [];
  for (const m of match[1].matchAll(/N'([^']+)'/g)) {
    values.push(m[1]);
  }
  assert.ok(values.length > 0, `No N'...' status literals found in ${fileLabel}`);
  return values;
}

const backendStatuses = loadAllowedStatuses();
const backendSet = new Set(backendStatuses);
assert.equal(backendSet.size, backendStatuses.length, 'Backend ALLOWED_ANSWER_STATUSES must not have duplicates');

const sqlFiles = [
  'sql/10_Tao_Bang_Phan_Hoi_Tro_Ly.sql',
  'sql/11_Schema_Bo_Sung_RSS.sql',
  'sql/12_Mo_Rong_Trang_Thai_Phan_Hoi.sql',
];

const parsedByFile = {};
for (const rel of sqlFiles) {
  const values = extractCheckStatuses(read(rel), rel);
  const unique = new Set(values);
  assert.equal(unique.size, values.length, `Duplicate status in ${rel}: ${values.join(', ')}`);

  const missing = backendStatuses.filter((s) => !unique.has(s));
  const extra = values.filter((s) => !backendSet.has(s));
  assert.deepEqual(missing, [], `Missing statuses in ${rel}: ${missing.join(', ')}`);
  assert.deepEqual(extra, [], `Extra statuses in ${rel}: ${extra.join(', ')}`);
  parsedByFile[rel] = [...unique].sort();
}

// Verify all 3 SQL files have identical sets
const base = parsedByFile[sqlFiles[0]];
for (const rel of sqlFiles.slice(1)) {
  assert.deepEqual(parsedByFile[rel], base, `Mismatch between ${sqlFiles[0]} and ${rel}`);
}

console.log(
  `PASS SQL FEEDBACK STATUS (T-S1): 3 SQL files (10, 11, 12) match ALLOWED_ANSWER_STATUSES (${backendStatuses.length} statuses, 0 missing, 0 extra, 0 duplicates)`
);
