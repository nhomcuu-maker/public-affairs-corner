// Nạp lại bản sao lưu do tools/db/sao-luu-postgres.mjs tạo ra.
//
// Thử (mặc định): nạp vào PostgreSQL trong RAM, đếm và so từng dòng. Không đụng CSDL nào.
//   node tools/db/nap-lai-sao-luu.mjs                       (bản sao lưu mới nhất)
//   node tools/db/nap-lai-sao-luu.mjs --thu-muc <đường dẫn>
//
// Nạp thật, chỉ dùng khi mất dữ liệu, vào một dự án Supabase MỚI:
//   1. Chạy trên dự án mới các tệp db/postgres trong danh sách TEP_CAU_TRUC bên dưới, theo thứ tự.
//   2. Đặt biến môi trường NAP_LAI_DATABASE_URL là chuỗi kết nối của dự án mới.
//   3. node tools/db/nap-lai-sao-luu.mjs --vao-csdl --xac-nhan XOA_VA_NAP_LAI
// Lệnh này XÓA dữ liệu đang có ở CSDL đích rồi mới nạp. Công cụ từ chối nếu đích trùng DATABASE_URL đang dùng.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const goc = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const THU_MUC_SAO_LUU = path.join(goc, '.agent-workspace', 'sao-luu');
export const TEP_CAU_TRUC = ['01_schema.sql', '02_seed_core.sql', '03_functions.sql', '04_triggers_and_security.sql',
  '05_quy_trinh_5_buoc_va_hieu_luc.sql', '06_auth_email_otp.sql', '11_public_feedback.sql', '14_media_assets.sql',
  '17_nhat_ky_tai_khoan_va_quan_tri.sql', '18_sua_quy_trinh_duyet_21122026.sql', '19_luong_duyet_nhanh_va_tra_lai_21122026.sql'];

const q = ten => '"' + ten.replace(/"/g, '""') + '"';

export function banMoiNhat() {
  if (!fs.existsSync(THU_MUC_SAO_LUU)) return '';
  const ds = fs.readdirSync(THU_MUC_SAO_LUU).filter(t => fs.existsSync(path.join(THU_MUC_SAO_LUU, t, 'danh_muc.json'))).sort();
  return ds.length ? path.join(THU_MUC_SAO_LUU, ds.at(-1)) : '';
}

/** Bản sao lưu trước 22/12/2026 tối ghi ngày dạng giờ UTC; đổi về ngày Việt Nam. */
export function suaNgay(v) {
  if (typeof v !== 'string' || !v.includes('T')) return v;
  return new Date(new Date(v).getTime() + 7 * 3600_000).toISOString().slice(0, 10);
}

function docBang(thuMuc, ten, kieu) {
  return fs.readFileSync(path.join(thuMuc, `${ten}.jsonl`), 'utf8').split('\n').filter(Boolean).map(dong => {
    const r = JSON.parse(dong);
    for (const [k, v] of Object.entries(r)) {
      if (v && typeof v === 'object' && '$base64' in v) r[k] = '\\x' + Buffer.from(v.$base64, 'base64').toString('hex');
      else if (kieu.get(k) === 'date') r[k] = suaNgay(v);
    }
    return r;
  });
}

/** chay(sql, thamSo) trả { rows }. Mọi lệnh phải nằm trong cùng một giao dịch do nơi gọi mở. */
export async function napLai(chay, thuMuc) {
  const danhMuc = JSON.parse(fs.readFileSync(path.join(thuMuc, 'danh_muc.json'), 'utf8'));
  const cotDich = (await chay(`SELECT table_name, column_name, is_generated FROM information_schema.columns WHERE table_schema='public'`)).rows;
  const bangDich = new Map();
  for (const c of cotDich) (bangDich.get(c.table_name) ?? bangDich.set(c.table_name, new Map()).get(c.table_name)).set(c.column_name, c.is_generated);
  const thieu = danhMuc.bang.filter(b => !bangDich.has(b.ten)).map(b => b.ten);
  if (thieu.length) throw new Error('CSDL đích thiếu bảng: ' + thieu.join(', '));
  // Tắt trigger và khóa ngoại trong giao dịch này: dữ liệu cũ đã qua kiểm tra khi được ghi lần đầu.
  await chay(`SET LOCAL session_replication_role = replica`);
  await chay(`TRUNCATE ${danhMuc.bang.map(b => 'public.' + q(b.ten)).join(', ')} CASCADE`);
  const ketQua = [];
  for (const b of danhMuc.bang) {
    const kieu = new Map(b.cot.map(c => [c.slice(0, c.indexOf(':')), c.slice(c.indexOf(':') + 1)]));
    const cot = [...kieu.keys()].filter(c => bangDich.get(b.ten).get(c) !== 'ALWAYS');
    const la = cot.filter(c => !bangDich.get(b.ten).has(c));
    if (la.length) throw new Error(`Bảng ${b.ten} ở đích thiếu cột: ${la.join(', ')}`);
    const dong = docBang(thuMuc, b.ten, kieu);
    const ds = cot.map(q).join(', ');
    // json_populate_recordset đổi đúng kiểu theo cột của bảng đích.
    for (let i = 0; i < dong.length; i += 200) {
      await chay(`INSERT INTO public.${q(b.ten)} (${ds}) OVERRIDING SYSTEM VALUE
        SELECT ${ds} FROM json_populate_recordset(NULL::public.${q(b.ten)}, $1::json)`, [JSON.stringify(dong.slice(i, i + 200))]);
    }
    if (kieu.has('id')) {
      const seq = (await chay(`SELECT pg_get_serial_sequence($1, 'id') AS s`, [`public.${q(b.ten)}`])).rows[0].s;
      if (seq) await chay(`SELECT setval($1::regclass, COALESCE((SELECT MAX(id) FROM public.${q(b.ten)}), 1), (SELECT COUNT(*) > 0 FROM public.${q(b.ten)}))`, [seq]);
    }
    // So từng dòng: những dòng trong tệp mà đích không có dòng y hệt.
    const n = Number((await chay(`SELECT COUNT(*) AS n FROM public.${q(b.ten)}`)).rows[0].n);
    let lech = 0;
    for (let i = 0; i < dong.length; i += 200) {
      lech += Number((await chay(`SELECT COUNT(*) AS n FROM (
        SELECT to_jsonb(x)::text FROM (SELECT ${ds} FROM json_populate_recordset(NULL::public.${q(b.ten)}, $1::json)) x
        EXCEPT SELECT to_jsonb(y)::text FROM (SELECT ${ds} FROM public.${q(b.ten)}) y) z`, [JSON.stringify(dong.slice(i, i + 200))])).rows[0].n);
    }
    ketQua.push({ ten: b.ten, mong_doi: b.so_dong, da_nap: n, lech });
  }
  return ketQua;
}

/** Dựng CSDL trong RAM từ kho mã rồi nạp bản sao lưu. */
export async function dungTrongRam(thuMuc) {
  const { PGlite } = await import('@electric-sql/pglite');
  const { pgcrypto } = await import('@electric-sql/pglite/contrib/pgcrypto');
  const db = await PGlite.create({ extensions: { pgcrypto } });
  await db.exec('CREATE ROLE anon NOLOGIN; CREATE ROLE authenticated NOLOGIN;');
  for (const t of TEP_CAU_TRUC) await db.exec(fs.readFileSync(path.join(goc, 'db', 'postgres', t), 'utf8'));
  let ketQua;
  await db.transaction(async tx => { ketQua = await napLai((s, p) => tx.query(s, p), thuMuc); });
  return { db, ketQua };
}

export function docEnv(ten) {
  if (process.env[ten]?.trim()) return process.env[ten].trim();
  const tep = path.join(goc, '.env');
  if (!fs.existsSync(tep)) return '';
  const m = fs.readFileSync(tep, 'utf8').match(new RegExp(`^\\s*${ten}\\s*=\\s*(.*?)\\s*$`, 'm'));
  return m ? m[1].replace(/^['"]|['"]$/g, '').trim() : '';
}

/** Trùng dự án: cùng máy và cùng tài khoản (Supabase đặt mã dự án trong tên tài khoản khi dùng pooler). */
export function cungDich(a, b) {
  try {
    const x = new URL(a), y = new URL(b);
    const ma = u => (u.hostname + ' ' + decodeURIComponent(u.username)).match(/[a-z]{20}/)?.[0] ?? '';
    return (x.hostname === y.hostname && x.username === y.username) || (ma(x) !== '' && ma(x) === ma(y));
  } catch { return true; }
}

async function main() {
  const co = t => process.argv.includes(t);
  const sau = t => { const i = process.argv.indexOf(t); return i > 0 ? process.argv[i + 1] : ''; };
  const thuMuc = sau('--thu-muc') ? path.resolve(sau('--thu-muc')) : banMoiNhat();
  if (!thuMuc || !fs.existsSync(path.join(thuMuc, 'danh_muc.json'))) throw new Error('Không thấy bản sao lưu (cần thư mục có danh_muc.json).');
  console.log('Bản sao lưu:', thuMuc);
  let ketQua;
  if (co('--vao-csdl')) {
    const dich = process.env.NAP_LAI_DATABASE_URL?.trim();
    if (!dich) throw new Error('Chưa đặt NAP_LAI_DATABASE_URL (chuỗi kết nối của dự án MỚI).');
    const dangDung = docEnv('DATABASE_URL');
    if (dangDung && cungDich(dich, dangDung)) throw new Error('Đích trùng CSDL web đang dùng. Từ chối để không xóa nhầm dữ liệu thật.');
    if (sau('--xac-nhan') !== 'XOA_VA_NAP_LAI') throw new Error('Lệnh này xóa dữ liệu ở CSDL đích. Thêm: --xac-nhan XOA_VA_NAP_LAI');
    const pg = (await import('pg')).default;
    const client = new pg.Client({ connectionString: dich, ssl: process.env.PGSSL === 'false' ? false : { rejectUnauthorized: false } });
    await client.connect();
    try {
      await client.query('BEGIN');
      ketQua = await napLai((s, p) => client.query(s, p), thuMuc);
      const loi = ketQua.some(k => k.da_nap !== k.mong_doi || k.lech);
      await client.query(loi ? 'ROLLBACK' : 'COMMIT');
      if (loi) console.log('Có bảng lệch nên đã hoàn tác, CSDL đích không đổi.');
    } catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { await client.end(); }
  } else {
    const r = await dungTrongRam(thuMuc);
    ketQua = r.ketQua;
    await r.db.close();
    console.log('Chế độ thử: nạp vào CSDL trong RAM, không đụng CSDL thật.');
  }
  const loi = ketQua.filter(k => k.da_nap !== k.mong_doi || k.lech);
  for (const k of loi) console.log(`  LỆCH ${k.ten}: cần ${k.mong_doi}, nạp ${k.da_nap}, khác nội dung ${k.lech}`);
  console.log(`Kết quả: ${ketQua.length - loi.length}/${ketQua.length} bảng khớp, ${ketQua.reduce((a, k) => a + k.da_nap, 0)} dòng.`);
  process.exitCode = loi.length ? 2 : 0;
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) main().catch(e => { console.error('Lỗi:', e.message); process.exitCode = 1; });
