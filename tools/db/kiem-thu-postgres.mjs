// Kiem thu bo script PostgreSQL/Supabase (db/postgres/01..05) MA KHONG CAN CAI PostgreSQL.
// Dung PGlite (PostgreSQL chay trong Node, du lieu trong RAM, xoa khi ket thuc).
// Chay: npm run test:db-postgres
import { PGlite } from '@electric-sql/pglite';
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const pgDir = path.join(root, 'db', 'postgres');
const scripts = ['01_schema.sql', '02_seed_core.sql', '03_functions.sql', '04_triggers_and_security.sql', '05_quy_trinh_5_buoc_va_hieu_luc.sql', '07_seed_official_scam_published.sql', '08_seed_official_legal_and_admin_published.sql', '09_seed_more_official_docs.sql', '10_seed_full_official_library.sql'];
const rerun = ['03_functions.sql', '04_triggers_and_security.sql', '05_quy_trinh_5_buoc_va_hieu_luc.sql', '07_seed_official_scam_published.sql', '08_seed_official_legal_and_admin_published.sql', '09_seed_more_official_docs.sql', '10_seed_full_official_library.sql'];
const testFile = path.join(pgDir, 'tests', 'kiem_thu_quy_trinh_5_buoc.sql');

const db = await PGlite.create({ extensions: { pgcrypto } });
// Gia lap hai vai tro cua Supabase Data API de kiem tra viec thu quyen.
await db.exec(`CREATE ROLE anon NOLOGIN; CREATE ROLE authenticated NOLOGIN;`);
let failed = 0;
const run = async (label, file) => {
  try { await db.exec(fs.readFileSync(file, 'utf8')); console.log(`OK    ${label}`); }
  catch (e) { failed++; console.log(`LOI   ${label}: ${e.message}${e.detail ? ' (' + e.detail + ')' : ''}`); }
};
for (const f of scripts) await run(f, path.join(pgDir, f));
for (const f of rerun) await run(`${f} (chay lai)`, path.join(pgDir, f));
if (failed) { console.log(`\nKET QUA: ${failed} script loi`); process.exit(1); }

const results = await db.exec(fs.readFileSync(testFile, 'utf8'));
const rows = results.flatMap(r => r.rows).filter(r => r.label !== undefined);
for (const r of rows) {
  const bad = String(r.result).startsWith('FAIL');
  if (bad) failed++;
  console.log(`${bad ? 'FAIL' : 'PASS'}  ${r.label}: ${r.result}`);
}
const s = (await db.query(`SELECT
  (SELECT count(*) FROM pg_tables WHERE schemaname='public')::int AS bang,
  (SELECT count(*) FROM pg_tables WHERE schemaname='public' AND rowsecurity)::int AS bang_bat_rls,
  (SELECT count(*) FROM pg_trigger WHERE NOT tgisinternal)::int AS trigger,
  has_table_privilege('anon','app_user','SELECT') AS anon_doc_duoc_app_user,
  has_function_privilege('anon','usp_publish_knowledge_version(bigint,bigint)','EXECUTE') AS anon_goi_duoc_cong_bo`)).rows[0];
console.log('\nTong quan:', JSON.stringify(s));
if (s.bang !== s.bang_bat_rls || s.anon_doc_duoc_app_user || s.anon_goi_duoc_cong_bo) { failed++; console.log('FAIL  Bao mat Supabase chua dat'); }
console.log(failed ? `\nKET QUA: ${failed} muc FAIL` : `\nKET QUA: TAT CA DAT (${rows.length} kich ban)`);
await db.close();
process.exit(failed ? 1 : 0);
