// Chép dữ liệu từ PostgreSQL/Supabase (web thật) về SQL Server trên máy, để các tệp sql/ cho kết quả khớp với web.
//
//   node tools/db/dong-bo-ve-sqlserver.mjs            chép một lần
//   node tools/db/dong-bo-ve-sqlserver.mjs --lap 30   cứ 30 giây kiểm tra, web đổi thì chép lại (Ctrl+C để dừng)
//
// MỘT CHIỀU: web -> máy. Phía web chỉ đọc (giao dịch READ ONLY). Phía máy bị THAY TOÀN BỘ dữ liệu:
// mọi thứ sửa trực tiếp trong SQL Server sẽ mất ở lần chép kế tiếp. Không chép phiên đăng nhập và mã OTP.
// Bản chép có email và mật khẩu đã băm của tài khoản thật: không gửi CSDL này cho người ngoài nhóm.
import crypto from 'node:crypto';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const pg = require('pg');
const sql = require('mssql/msnodesqlv8');
const goc = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
require('dotenv').config({ path: path.join(goc, '.env'), quiet: true });

const BO_QUA_DU_LIEU = new Set(['auth_session', 'auth_email_otp']);
const MAY_CHU = process.env.DB_SERVER?.trim() || 'localhost';
const CSDL = process.env.DB_DATABASE?.trim() || 'GocDanSinh';
const DRIVER = process.env.DB_ODBC_DRIVER?.trim() || 'ODBC Driver 17 for SQL Server';
const viTri = process.argv.indexOf('--lap');
const LAP = viTri > 0 ? Math.max(15, Number(process.argv[viTri + 1]) || 60) : 0;

// Giữ nguyên chuỗi ngày giờ, JSON của PostgreSQL để không lệch múi giờ.
for (const oid of [1082, 1114, 1184, 114, 3802]) pg.types.setTypeParser(oid, (v) => v);

async function docWeb() {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) throw new Error('Thiếu DATABASE_URL trong .env');
  const c = new pg.Client({ connectionString: url, ssl: { rejectUnauthorized: false } });
  await c.connect();
  try {
    await c.query('BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY');
    await c.query("SET LOCAL TIME ZONE 'UTC'");
    const bang = (await c.query("SELECT tablename AS t FROM pg_tables WHERE schemaname='public' ORDER BY 1")).rows;
    const duLieu = new Map();
    for (const { t } of bang) {
      const dong = BO_QUA_DU_LIEU.has(t) ? [] : (await c.query(`SELECT * FROM public."${t}" ORDER BY 1`)).rows;
      for (const d of dong) {
        for (const [k, v] of Object.entries(d)) {
          if (Buffer.isBuffer(v)) d[k] = v.toString('base64');
          else if (typeof v === 'string' && /^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d(\.\d+)?\+00$/.test(v)) d[k] = v.slice(0, -3);
        }
      }
      duLieu.set(t, dong);
    }
    return duLieu;
  } finally {
    await c.end();
  }
}

function kieuCot(c) {
  if (/^(n?varchar|n?char|varbinary|binary)$/.test(c.kieu)) {
    const dai = c.max_length === -1 ? 'MAX' : c.kieu.startsWith('n') ? c.max_length / 2 : c.max_length;
    return `${c.kieu}(${dai})`;
  }
  if (/^(decimal|numeric)$/.test(c.kieu)) return `${c.kieu}(${c.precision},${c.scale})`;
  if (/^(datetime2|time|datetimeoffset)$/.test(c.kieu)) return `${c.kieu}(${c.scale})`;
  return c.kieu;
}

async function ghiMay(duLieu) {
  const pool = await new sql.ConnectionPool({
    connectionString: `Driver={${DRIVER}};Server=${MAY_CHU};Database=${CSDL};Trusted_Connection=Yes;`,
    requestTimeout: 120000,
  }).connect();
  const tx = new sql.Transaction(pool);
  let daMo = false;
  try {
    const cot = (await pool.request().query(`
      SELECT t.name AS bang, c.name AS cot, TYPE_NAME(c.system_type_id) AS kieu, c.max_length, c.precision, c.scale, c.is_identity
      FROM sys.tables t JOIN sys.columns c ON c.object_id=t.object_id
      WHERE SCHEMA_NAME(t.schema_id)='dbo' AND c.is_computed=0 AND c.system_type_id<>189`)).recordset;
    const theoBang = Map.groupBy ? Map.groupBy(cot, (c) => c.bang)
      : cot.reduce((m, c) => m.set(c.bang, [...(m.get(c.bang) ?? []), c]), new Map());

    // Thiếu bảng hoặc cột thì dừng ngay, không chép thiếu trong im lặng.
    const thieu = [];
    for (const [t, dong] of duLieu) {
      if (!theoBang.has(t)) { thieu.push(t); continue; }
      const co = new Set(theoBang.get(t).map((c) => c.cot));
      for (const k of Object.keys(dong[0] ?? {})) if (!co.has(k)) thieu.push(`${t}.${k}`);
    }
    if (thieu.length) throw new Error(`SQL Server thiếu: ${thieu.join(', ')}. Chạy các tệp sql/10, 13, 14, 15 trước.`);

    // OPENJSON cắt chuỗi quá dài mà không báo, nên phải tự kiểm trước.
    const dai = [];
    for (const [t, dong] of duLieu) {
      for (const c of theoBang.get(t)) {
        if (!/^n(var)?char$/.test(c.kieu) || c.max_length === -1) continue;
        const n = dong.reduce((m, d) => Math.max(m, d[c.cot]?.length ?? 0), 0);
        if (n > c.max_length / 2) dai.push(`${t}.${c.cot}: cột ${c.max_length / 2}, web ${n}`);
      }
    }
    if (dai.length) throw new Error(`Cột SQL Server quá ngắn: ${dai.join('; ')}`);

    await tx.begin();
    daMo = true;
    const chay = (lenh, ten, giaTri) => {
      const r = new sql.Request(tx);
      if (ten) r.input(ten, sql.NVarChar(sql.MAX), giaTri);
      return r.batch(lenh);
    };
    await chay('SET XACT_ABORT ON;');
    for (const t of duLieu.keys()) await chay(`ALTER TABLE dbo.[${t}] DISABLE TRIGGER ALL; ALTER TABLE dbo.[${t}] NOCHECK CONSTRAINT ALL;`);
    for (const t of duLieu.keys()) await chay(`DELETE FROM dbo.[${t}];`);
    for (const [t, dong] of duLieu) {
      if (!dong.length) continue;
      const dung = theoBang.get(t).filter((c) => c.cot in dong[0]);
      const ten = dung.map((c) => `[${c.cot}]`).join(',');
      const dinhNghia = dung.map((c) => `[${c.cot}] ${kieuCot(c)} '$."${c.cot}"'`).join(',');
      const tuTang = dung.some((c) => c.is_identity);
      try {
        await chay(`${tuTang ? `SET IDENTITY_INSERT dbo.[${t}] ON;` : ''}
          INSERT INTO dbo.[${t}] (${ten}) SELECT ${ten} FROM OPENJSON(@j) WITH (${dinhNghia});
          ${tuTang ? `SET IDENTITY_INSERT dbo.[${t}] OFF;` : ''}`, 'j', JSON.stringify(dong));
      } catch (e) {
        throw new Error(`Bảng ${t}: ${e.message}`);
      }
    }
    for (const t of duLieu.keys()) {
      try {
        await chay(`ALTER TABLE dbo.[${t}] WITH CHECK CHECK CONSTRAINT ALL; ALTER TABLE dbo.[${t}] ENABLE TRIGGER ALL;`);
      } catch (e) {
        throw new Error(`Ràng buộc bảng ${t}: ${e.message}`);
      }
    }
    const lech = [];
    for (const [t, dong] of duLieu) {
      const n = (await chay(`SELECT COUNT(*) AS n FROM dbo.[${t}];`)).recordset[0].n;
      if (n !== dong.length) lech.push(`${t}: web ${dong.length}, máy ${n}`);
    }
    if (lech.length) throw new Error(`Số dòng không khớp: ${lech.join('; ')}`);
    await tx.commit();
    daMo = false;
  } finally {
    if (daMo) await tx.rollback().catch(() => {});
    await pool.close();
  }
}

let dauCu = '';
async function motLuot() {
  const duLieu = await docWeb();
  const dau = crypto.createHash('sha256').update(JSON.stringify([...duLieu])).digest('hex');
  if (dau === dauCu) return;
  await ghiMay(duLieu);
  dauCu = dau;
  const tong = [...duLieu.values()].reduce((s, d) => s + d.length, 0);
  console.log(`${new Date().toLocaleTimeString('vi-VN')}  Đã chép ${duLieu.size} bảng, ${tong} dòng vào ${MAY_CHU}/${CSDL}; số dòng khớp.`);
}

do {
  try {
    await motLuot();
  } catch (e) {
    console.error(`LỖI: ${e.message ?? JSON.stringify(e)}`);
    if (!LAP) process.exitCode = 1;
  }
  if (LAP) await new Promise((r) => setTimeout(r, LAP * 1000));
} while (LAP);
