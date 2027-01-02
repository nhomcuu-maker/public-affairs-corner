'use strict';
// Các bộ kiểm thử tự biên dịch từng mô-đun TypeScript; tệp này cấp sẵn những mô-đun trợ lý được tách thêm.
const fs = require('node:fs'), path = require('node:path'), ts = require('typescript');
const root = path.resolve(__dirname, '..', '..');
function load(file, deps = {}) {
  const out = ts.transpileModule(fs.readFileSync(path.join(root, file), 'utf8'),
    { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const mod = { exports: {} };
  new Function('require', 'module', 'exports', out)(s => { if (s in deps) return deps[s]; throw new Error('unexpected dependency ' + s); }, mod, mod.exports);
  return mod.exports;
}
const searchLogic = load('src/search/search.logic.ts');
const textNormalize = load('src/search/text-normalize.ts');
const ranking = load('src/search/ranking.ts', { './search.logic': searchLogic });
const chunking = load('src/search/chunking.ts', { './text-normalize': textNormalize, './ranking': ranking });
const questionFocus = load('src/assistant/question-focus.ts', { '../search/search.logic': searchLogic });
const answerStructure = load('src/assistant/answer-structure.ts', { '../search/search.logic': searchLogic, './question-focus': questionFocus });
const scamPlaybook = load('src/assistant/scam-playbook.ts', { '../search/search.logic': searchLogic });

const moneyLost = load('src/assistant/money-lost.ts', { '../search/search.logic': searchLogic, './scam-playbook': scamPlaybook });

module.exports = {
  searchModules: { './chunking': chunking, './ranking': ranking },
  assistantModules: { './question-focus': questionFocus, './answer-structure': answerStructure, './scam-playbook': scamPlaybook, './money-lost': moneyLost },
  searchLogic, textNormalize, ranking, chunking, questionFocus, answerStructure, scamPlaybook, moneyLost,
};
