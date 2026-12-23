// Kiem thu bo script PostgreSQL/Supabase (db/postgres/01..05) MA KHONG CAN CAI PostgreSQL.
// Dung PGlite (PostgreSQL chay trong Node, du lieu trong RAM, xoa khi ket thuc).
// Chay: npm run test:db-postgres
import { PGlite } from '@electric-sql/pglite';
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const pgDir = path.join(root, 'db', 'postgres');
const scripts = ['01_schema.sql', '02_seed_core.sql', '03_functions.sql', '04_triggers_and_security.sql', '05_quy_trinh_5_buoc_va_hieu_luc.sql', '07_seed_official_scam_published.sql', '08_seed_official_legal_and_admin_published.sql', '09_seed_more_official_docs.sql', '10_seed_full_official_library.sql', '15_fix_dvc_links_and_add_procedures.sql', '16_sua_link_nguon_21122026.sql', '17_nhat_ky_tai_khoan_va_quan_tri.sql', '18_sua_quy_trinh_duyet_21122026.sql', '19_luong_duyet_nhanh_va_tra_lai_21122026.sql', '21_chinh_sua_tai_lieu_da_cong_bo.sql', '22_quan_ly_phien_ban_duy_nhat.sql', '23_thoi_gian_chinh_sua_va_duyet_lai.sql', '24_tai_cau_truc_thu_tuc_hanh_chinh.sql', '25_mau_don_dinh_kem.sql', '26_kiem_duyet_chi_tiet.sql', '27_chuan_hoa_5_vai_tro.sql', '28_hoan_tac_kiem_duyet.sql', '29_phe_duyet_cong_bo.sql'];
const rerun = ['03_functions.sql', '04_triggers_and_security.sql', '05_quy_trinh_5_buoc_va_hieu_luc.sql', '07_seed_official_scam_published.sql', '08_seed_official_legal_and_admin_published.sql', '09_seed_more_official_docs.sql', '10_seed_full_official_library.sql', '15_fix_dvc_links_and_add_procedures.sql', '16_sua_link_nguon_21122026.sql', '17_nhat_ky_tai_khoan_va_quan_tri.sql', '18_sua_quy_trinh_duyet_21122026.sql', '19_luong_duyet_nhanh_va_tra_lai_21122026.sql', '21_chinh_sua_tai_lieu_da_cong_bo.sql', '22_quan_ly_phien_ban_duy_nhat.sql', '23_thoi_gian_chinh_sua_va_duyet_lai.sql', '24_tai_cau_truc_thu_tuc_hanh_chinh.sql', '25_mau_don_dinh_kem.sql', '26_kiem_duyet_chi_tiet.sql', '27_chuan_hoa_5_vai_tro.sql', '28_hoan_tac_kiem_duyet.sql', '29_phe_duyet_cong_bo.sql'];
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

// Tep 16: trang chi tiet (doc source.canonical_url) va tro ly (doc captured_url) phai cung link dung;
// moi ban cong bo chi gan 1 ban luu; chay lai khong sinh them ban luu.
{
  const links = (await db.query(`SELECT ki.business_code AS code, s.title, s.canonical_url AS canon, ss.captured_url AS cap
    FROM knowledge_item ki JOIN knowledge_version kv ON kv.item_id = ki.id AND kv.editorial_status = 'published'
    JOIN knowledge_version_source kvs ON kvs.version_id = kv.id
    JOIN source_snapshot ss ON ss.id = kvs.snapshot_id JOIN source s ON s.id = ss.source_id
    WHERE ki.business_code IN ('GDS-ADMIN-08-THUONG-TRU','GDS-DVC-HT-CAN-BO-XA','GDS-SCAM-01-GIA-DANH')`)).rows;
  const want = {
    'GDS-ADMIN-08-THUONG-TRU': '01a0e614-34b3-7355-929c-9f54d24e6bc0',
    'GDS-DVC-HT-CAN-BO-XA': '019d2bfc-d9d2-72ad-a33e-dae4ebb492df',
    'GDS-SCAM-01-GIA-DANH': '25-kich-ban-lua-dao',
  };
  for (const [code, part] of Object.entries(want)) {
    const r = links.filter(x => x.code === code);
    const titleOk = code.startsWith('GDS-SCAM') ? /25 kịch bản/.test(r[0]?.title || '') : !/lừa đảo/i.test(r[0]?.title || '');
    const ok = r.length === 1 && r[0].canon === r[0].cap && r[0].canon.includes(part) && titleOk;
    if (!ok) failed++;
    console.log(`${ok ? 'PASS' : 'FAIL'}  link-16 ${code}: ${r.map(x => x.title + ' -> ' + x.canon).join(' ; ') || 'khong co'}`);
  }
  const before = (await db.query(`SELECT count(*)::int AS n FROM source_snapshot`)).rows[0].n;
  await db.exec(fs.readFileSync(path.join(pgDir, '16_sua_link_nguon_21122026.sql'), 'utf8'));
  const after = (await db.query(`SELECT count(*)::int AS n FROM source_snapshot`)).rows[0].n;
  if (after !== before) failed++;
  console.log(`${after === before ? 'PASS' : 'FAIL'}  link-16 chay lai khong them ban luu: ${before} -> ${after}`);
}

// 9 thu tuc them o tep 15 khong co dong procedure_detail: trang chi tiet va danh sach van phai tra ve (truoc day 404).
{
  const require = createRequire(import.meta.url);
  const ts = require('typescript');
  const load = (rel, mocks = {}) => {
    const js = ts.transpileModule(fs.readFileSync(path.join(root, rel), 'utf8'), { compilerOptions: { module: 1, target: 9 } }).outputText;
    const m = { exports: {} };
    new Function('require', 'module', 'exports', js)(id => mocks[id] ?? require(id), m, m.exports);
    return m.exports;
  };
  const dialect = load('src/database/sql-dialect.ts');
  const q = load('src/procedures/procedures.queries.ts', { '../database/sql-dialect': dialect });
  const pg = dialect.getDialect('postgres');
  const bind = (sql, vals) => { const v = []; return [sql.replace(/@(\w+)/g, (_, k) => { v.push(vals[k] ?? null); return '$' + v.length; }), v]; };
  const codes = (await db.query(`SELECT business_code AS c FROM knowledge_item WHERE business_code LIKE 'GDS-DVC-%' ORDER BY 1`)).rows.map(r => r.c);
  const missing = [];
  for (const c of codes) {
    const r = await db.query(...bind(q.detailSql(true, pg), { businessCode: c, provinceCode: null }));
    if (r.rows.length !== 1) missing.push(c);
  }
  const listed = new Set((await db.query(...bind(q.publicListSql(pg), { provinceCode: null }))).rows.map(r => r.businessCode));
  const notListed = codes.filter(c => !listed.has(c));
  const ok = codes.length === 9 && !missing.length && !notListed.length;
  if (!ok) failed++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  thu-tuc-15 mo duoc ${codes.length - missing.length}/${codes.length} trang chi tiet, co trong danh sach ${codes.length - notListed.length}/${codes.length}`);
}

// Tep 17: Quan tri cao nhat chi giu vai tro admin; tai khoan khac giu nguyen; bang nhat ky ghi duoc.
{
  const ids = (await db.query(`INSERT INTO app_user(display_name, email, account_status, created_at)
    VALUES ('Quan tri thu', 'GocDanSinh@gmail.com', 'active', NOW()), ('Nhan su thu', 'nhansu17@example.invalid', 'active', NOW())
    RETURNING id`)).rows.map(r => r.id);
  await db.query(`INSERT INTO user_role(user_id, role_id, granted_at)
    SELECT u.id, r.id, NOW() FROM app_user u JOIN role r ON r.role_code IN ('admin','author','editor','reviewer','publisher')
    WHERE u.id = $1
    UNION ALL
    SELECT u.id, r.id, NOW() FROM app_user u JOIN role r ON r.role_code IN ('author','reviewer')
    WHERE u.id = $2
    ON CONFLICT DO NOTHING`, ids);
  await db.exec(fs.readFileSync(path.join(pgDir, '17_nhat_ky_tai_khoan_va_quan_tri.sql'), 'utf8'));
  const rolesOf = async id => (await db.query(`SELECT string_agg(r.role_code, ',' ORDER BY r.role_code) AS v
    FROM user_role ur JOIN role r ON r.id = ur.role_id WHERE ur.user_id = $1`, [id])).rows[0].v;
  const a = await rolesOf(ids[0]), b = await rolesOf(ids[1]);
  const okA = a === 'admin', okB = b === 'author,reviewer';
  if (!okA) failed++; if (!okB) failed++;
  console.log(`${okA ? 'PASS' : 'FAIL'}  quan-tri-17 Quan tri cao nhat chi con admin: ${a}`);
  console.log(`${okB ? 'PASS' : 'FAIL'}  quan-tri-17 tai khoan khac giu nguyen vai tro: ${b}`);
  await db.exec(fs.readFileSync(path.join(pgDir, '27_chuan_hoa_5_vai_tro.sql'), 'utf8'));
  const b27 = await rolesOf(ids[1]);
  const okB27 = b27 === 'editor,reviewer';
  if (!okB27) failed++;
  console.log(`${okB27 ? 'PASS' : 'FAIL'}  phan-quyen-27 author chuyen sang editor, giu nguyen reviewer: ${b27}`);
  let okLog = true;
  try {
    await db.query(`INSERT INTO account_admin_log(action, target_user_id, actor_id, before_value, after_value, reason_note)
      VALUES ('roles', $2, $1, 'author', 'author,reviewer', 'Kiem thu ghi nhat ky')`, ids);
  } catch (e) { okLog = false; }
  let okCheck = false;
  try { await db.query(`INSERT INTO account_admin_log(action, target_user_id, actor_id) VALUES ('xoa_tai_khoan', $1, $1)`, [ids[0]]); }
  catch { okCheck = true; }
  if (!okLog) failed++; if (!okCheck) failed++;
  console.log(`${okLog ? 'PASS' : 'FAIL'}  quan-tri-17 ghi duoc nhat ky doi quyen`);
  console.log(`${okCheck ? 'PASS' : 'FAIL'}  quan-tri-17 chan thao tac la (CHECK action)`);
  await db.query(`DELETE FROM account_admin_log`);
  await db.query(`DELETE FROM user_role WHERE user_id = ANY($1)`, [ids]);
  await db.query(`DELETE FROM app_user WHERE id = ANY($1)`, [ids]);
}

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
