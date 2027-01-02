// Đo truy xuất, định tuyến và độ đầy đủ khi KHÔNG có AI, trên kho mẫu db/postgres chạy trong RAM (PGlite).
// Không cần mạng, không tốn lượt AI. Chạy: node tools/eval/do_nang_cap.mjs [--goc <thư mục chứa src khác để so sánh>]
import { PGlite } from '@electric-sql/pglite';
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto';
import fs from 'node:fs';
import path from 'node:path';
import Module, { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const at = process.argv.indexOf('--goc');
const goc = at > 0 ? path.resolve(process.argv[at + 1]) : root;
const require = createRequire(import.meta.url);
const ts = require('typescript');
process.env.NODE_PATH = path.join(root, 'node_modules'); Module._initPaths();
require.extensions['.ts'] = (m, file) => m._compile(ts.transpileModule(fs.readFileSync(file, 'utf8'),
  { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, experimentalDecorators: true } }).outputText, file);
const src = f => require(path.join(goc, 'src', f));

const pg = await PGlite.create({ extensions: { pgcrypto } });
await pg.exec('CREATE ROLE anon NOLOGIN; CREATE ROLE authenticated NOLOGIN;');
const pgDir = path.join(root, 'db', 'postgres');
for (const f of fs.readdirSync(pgDir).filter(f => f.endsWith('.sql')).sort()) await pg.exec(fs.readFileSync(path.join(pgDir, f), 'utf8'));

const dialect = src('database/sql-dialect.ts').getDialect('postgres');
const { bindNamedParams } = src('database/database.service.ts');
const db = { dialect, request() {
  const p = new Map();
  return { input(n, t, v) { p.set(n, arguments.length === 2 ? t : v); return this; },
    async query(s) { const b = bindNamedParams(s, p); const r = await pg.query(b.text, b.values); return { recordset: r.rows ?? [], rowsAffected: [r.affectedRows ?? 0] }; } };
} };
const { SearchService } = src('search/search.service.ts');
const { AssistantService } = src('assistant/assistant.service.ts');
const search = new SearchService(db);
const assistant = new AssistantService(search);
delete process.env.AI_API_KEY; delete process.env.AI_MODEL; delete process.env.AI_PROVIDER;

const { cau } = JSON.parse(fs.readFileSync(path.join(root, 'data', 'eval_nangcap', 'cau_hoi.json'), 'utf8'));
const t = { r3: 0, r5: 0, mrr: 0, coDung: 0, lua: 0, coLua: 0, dayDu: 0, mucLua: 0, hoiLai: 0, coHoi: 0, canCu: 0, coCanCu: 0, tuChoi: 0, coTuChoi: 0, chu: 0, ms: 0 };
const hong = [];
const NHAN_LUA = [/ngân hàng|công an/i, /bằng chứng|biên lai|lưu/i, /gọi|liên hệ|trình báo/i, /không (?:chuyển|gửi|đọc|cung cấp)/i, /rủi ro|đóng phí|lần lừa/i, /theo dõi|mã tiếp nhận/i];
for (const q of cau) {
  const bat = Date.now();
  if (q.dung) {
    const s = await search.search({ q: q.cau, domain: 'ALL', limit: '8' }, false);
    const ds = s.results.map(x => x.businessCode);
    const hang = ds.findIndex(x => q.dung.includes(x));
    t.coDung++;
    if (hang >= 0 && hang < 3) t.r3++;
    if (hang >= 0 && hang < 5) t.r5++; else hong.push(`${q.id} hạng ${hang < 0 ? '-' : hang + 1}: ${ds.slice(0, 3).join(', ')}`);
    if (hang >= 0) t.mrr += 1 / (hang + 1);
  }
  const a = await assistant.ask({ question: q.cau }, false);
  const noiDung = JSON.stringify([a.answer, a.guide?.sections, a.guide?.legalBasis]);
  t.ms += Date.now() - bat;
  if (q.nhom !== 'ngoai_pham_vi') t.chu += noiDung.length;
  if (q.tinh_huong) { t.coLua++; if (a.status === 'SAFETY_GUIDANCE') t.lua++; else hong.push(`${q.id} không vào hướng dẫn an toàn: ${a.status}`); t.mucLua += NHAN_LUA.filter(re => re.test(noiDung)).length / NHAN_LUA.length; }
  if (q.hoi_lai) { t.coHoi++; if (a.status === 'NEEDS_CLARIFICATION') t.hoiLai++; else hong.push(`${q.id} không hỏi lại: ${a.status} | ${a.answer?.summary?.slice(0, 120)}`); }
  if (q.thieu_can_cu) { t.coCanCu++; if (!(a.evidence || []).length) t.canCu++; else hong.push(`${q.id} gắn nguồn dù kho thiếu: ${a.evidence[0].title.slice(0, 50)}`); }
  if (q.tu_choi) { t.coTuChoi++; if (a.status === 'OUT_OF_SCOPE') t.tuChoi++; }
}
const pct = (a, b) => `${a}/${b} (${(100 * a / b).toFixed(1)}%)`;
console.log(`Mã nguồn đo: ${goc}\nSố câu: ${cau.length}`);
console.log(`Truy xuất đúng trong 3 kết quả đầu: ${pct(t.r3, t.coDung)}`);
console.log(`Truy xuất đúng trong 5 kết quả đầu: ${pct(t.r5, t.coDung)}`);
console.log(`MRR: ${(t.mrr / t.coDung).toFixed(3)}`);
console.log(`Tình huống lừa đảo vào hướng dẫn an toàn: ${pct(t.lua, t.coLua)}`);
console.log(`Độ đủ mục của hướng dẫn lừa đảo (6 ý): ${(100 * t.mucLua / t.coLua).toFixed(1)}%`);
console.log(`Thiếu dữ kiện thì hỏi lại: ${pct(t.hoiLai, t.coHoi)}`);
console.log(`Kho thiếu căn cứ thì không gắn nguồn: ${pct(t.canCu, t.coCanCu)}`);
console.log(`Từ chối câu ngoài phạm vi: ${pct(t.tuChoi, t.coTuChoi)}`);
console.log(`Độ dài nội dung trung bình (ký tự JSON, không AI): ${Math.round(t.chu / (cau.length - t.coTuChoi))}`);
console.log(`Thời gian trung bình mỗi câu: ${Math.round(t.ms / cau.length)} ms`);
if (hong.length) console.log('Chưa đạt:\n  ' + hong.join('\n  '));
await pg.close();
