// Sao lưu dữ liệu PostgreSQL/Supabase (web thật) ra tệp trên máy. CHỈ ĐỌC: chạy trong giao dịch READ ONLY.
//
// Chạy:  node tools/db/sao-luu-postgres.mjs                 (đọc DATABASE_URL trong .env)
//        node tools/db/sao-luu-postgres.mjs --thu-muc <đường dẫn>
//
// Kết quả: .agent-workspace/sao-luu/postgres_<ngày giờ>/
//   - <bảng>.jsonl   mỗi dòng một bản ghi (JSON); bytea ghi dạng {"$base64": "..."}
//   - danh_muc.json  danh sách bảng, số dòng, cột, thời điểm chụp
// Mọi bảng được chụp trong cùng một giao dịch REPEATABLE READ nên khớp nhau tại một thời điểm.
// Chỉ sao lưu DỮ LIỆU của schema public. Cấu trúc bảng tạo lại từ db/postgres/*.sql trong kho mã.
// Nạp lại: node tools/db/nap-lai-sao-luu.mjs (mặc định chỉ thử trong RAM).
// Thư mục .agent-workspace/ không đưa lên GitHub. Không gửi bản sao lưu cho người ngoài nhóm: có email, nhật ký.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

const goc = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

function docEnv() {
  if (process.env.DATABASE_URL?.trim()) return process.env.DATABASE_URL.trim();
  const tep = path.join(goc, '.env');
  if (!fs.existsSync(tep)) return '';
  for (const dong of fs.readFileSync(tep, 'utf8').split(/\r?\n/)) {
    const m = dong.match(/^\s*DATABASE_URL\s*=\s*(.*)\s*$/);
    if (m) return m[1].replace(/^['"]|['"]$/g, '').trim();
  }
  return '';
}

function giaTri(v) {
  if (Buffer.isBuffer(v)) return { $base64: v.toString('base64') };
  if (Array.isArray(v)) return v.map(giaTri);
  return v;
}

const viTri = process.argv.indexOf('--thu-muc');
const nhan = new Date().toISOString().replace(/[-:]/g, '').replace('T', '_').slice(0, 15);
const thuMuc = viTri > 0 ? path.resolve(process.argv[viTri + 1]) : path.join(goc, '.agent-workspace', 'sao-luu', `postgres_${nhan}`);

const url = docEnv();
if (!url) {
  console.error('Không thấy DATABASE_URL (trong biến môi trường hoặc .env). Dừng.');
  process.exit(1);
}
const may = (() => { try { return new URL(url).hostname; } catch { return '(không đọc được tên máy)'; } })();

// Giữ nguyên chữ của ngày và giờ. Để thư viện tự đổi sang Date thì ngày 18/12 (giờ Việt Nam) bị ghi thành 17/12 UTC.
for (const kieu of [1082, 1114, 1184]) pg.types.setTypeParser(kieu, x => x);

const client = new pg.Client({
  connectionString: url,
  ssl: process.env.PGSSL === 'false' ? false : { rejectUnauthorized: false },
  application_name: 'gds-sao-luu-chi-doc',
});

await client.connect();
try {
  await client.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
  const bang = (await client.query(
    `SELECT table_name FROM information_schema.tables
     WHERE table_schema='public' AND table_type='BASE TABLE' ORDER BY table_name`)).rows.map(r => r.table_name);
  fs.mkdirSync(thuMuc, { recursive: true });
  console.log(`Máy CSDL: ${may}. ${bang.length} bảng. Ghi vào: ${thuMuc}`);

  const danhMuc = { ngay_gio: 'nguyen_van', thoi_diem: new Date().toISOString(), may_csdl: may, schema: 'public', che_do: 'READ ONLY, REPEATABLE READ', bang: [] };
  let tong = 0;
  for (const ten of bang) {
    const ident = '"' + ten.replace(/"/g, '""') + '"';
    const cot = (await client.query(
      `SELECT column_name, data_type FROM information_schema.columns
       WHERE table_schema='public' AND table_name=$1 ORDER BY ordinal_position`, [ten])).rows;
    const { rows } = await client.query(`SELECT * FROM public.${ident}`);
    const out = fs.createWriteStream(path.join(thuMuc, `${ten}.jsonl`), { encoding: 'utf8' });
    for (const r of rows) {
      const ra = {};
      for (const [k, v] of Object.entries(r)) ra[k] = giaTri(v);
      out.write(JSON.stringify(ra) + '\n');
    }
    await new Promise((ok, loi) => { out.end(ok); out.on('error', loi); });
    danhMuc.bang.push({ ten, so_dong: rows.length, cot: cot.map(c => `${c.column_name}:${c.data_type}`) });
    tong += rows.length;
    console.log(`  ${ten.padEnd(40)} ${String(rows.length).padStart(7)} dòng`);
  }
  // Đếm lại bằng COUNT(*) trong cùng giao dịch để chắc tệp đủ dòng.
  let lech = 0;
  for (const b of danhMuc.bang) {
    const n = Number((await client.query(`SELECT COUNT(*) AS n FROM public."${b.ten.replace(/"/g, '""')}"`)).rows[0].n);
    const trongTep = fs.readFileSync(path.join(thuMuc, `${b.ten}.jsonl`), 'utf8').split('\n').filter(Boolean).length;
    b.dem_lai = n;
    if (n !== b.so_dong || trongTep !== b.so_dong) { lech++; console.log(`  LỆCH: ${b.ten} CSDL ${n}, đã đọc ${b.so_dong}, trong tệp ${trongTep}`); }
  }
  danhMuc.tong_so_dong = tong;
  danhMuc.so_bang_lech = lech;
  fs.writeFileSync(path.join(thuMuc, 'danh_muc.json'), JSON.stringify(danhMuc, null, 2), 'utf8');
  await client.query('ROLLBACK');
  console.log(`\nXong: ${bang.length} bảng, ${tong} dòng. Đối chiếu số dòng: ${lech === 0 ? 'khớp hết' : lech + ' bảng lệch'}.`);
  process.exitCode = lech === 0 ? 0 : 2;
} catch (e) {
  await client.query('ROLLBACK').catch(() => {});
  console.error('Sao lưu lỗi:', e.message);
  process.exitCode = 1;
} finally {
  await client.end();
}
