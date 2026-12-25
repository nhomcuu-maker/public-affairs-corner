'use strict';

require('dotenv/config');
const { Pool } = require('pg');

async function main() {
  const email = (process.argv[2] || 'gocdansinh@gmail.com').trim().toLowerCase();
  const connectionString = process.env.DATABASE_URL?.trim();
  if (!connectionString) {
    console.error('Thiếu DATABASE_URL trong .env. Hãy cấu hình DATABASE_URL (Supabase/PostgreSQL) hoặc chạy db/postgres/02_core_seed_and_rbac.sql trực tiếp trên Supabase SQL Editor.');
    process.exit(1);
  }
  const pool = new Pool({
    connectionString,
    ssl: process.env.PGSSL === 'false' ? false : { rejectUnauthorized: false },
  });
  try {
    await pool.query(
      `INSERT INTO role (role_code, role_name) VALUES ('admin', 'Quản trị viên hệ thống') ON CONFLICT (role_code) DO NOTHING;`
    );
    const userRes = await pool.query(
      `SELECT id, email, display_name FROM app_user WHERE LOWER(email) = LOWER($1) LIMIT 1;`,
      [email]
    );
    if (!userRes.rows.length) {
      console.error(`Không tìm thấy tài khoản "${email}" trong bảng app_user. Hãy vào trang register.html đăng ký email này trước, rồi chạy lại lệnh.`);
      process.exit(1);
    }
    const user = userRes.rows[0];
    await pool.query(
      `INSERT INTO user_role (user_id, role_id, granted_at)
       SELECT $1, r.id, NOW() FROM role r WHERE r.role_code IN ('admin', 'author', 'editor', 'reviewer', 'publisher')
       ON CONFLICT (user_id, role_id) DO NOTHING;`,
      [user.id]
    );
    console.log(`Đã cấp full quyền admin (admin, author, editor, reviewer, publisher) cho ${user.email} (id=${user.id}).`);
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  console.error('Lỗi cấp quyền admin:', err.message);
  process.exit(1);
});
