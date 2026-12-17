'use strict';
/**
 * Lệnh hậu kiểm theo lịch (Bước 5):
 * 1. Gọi dbo.usp_refresh_legal_validity để tự chuyển trạng thái văn bản đến ngày hết hiệu lực (effective_to <= hôm nay -> het_hieu_luc).
 * 2. Lập báo cáo tháng các văn bản cần kiểm tra lại từ dbo.v_post_review_due.
 * 3. Tổng hợp các báo sai của người dùng từ dbo.content_report (pending/reviewing).
 * 4. Ghi báo cáo JSON ra data/post_review_monthly_report.json.
 *
 * Cách dùng:
 *   npm run post-review
 *   node tools/db/run-post-review.cjs --db GocDanSinh_Demo
 */
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '../..');
const REPORT_PATH = path.join(root, 'data', 'post_review_monthly_report.json');

async function main() {
  const args = process.argv.slice(2);
  const dbIdx = args.indexOf('--db');
  const dbName = dbIdx >= 0 && args[dbIdx + 1] ? args[dbIdx + 1] : 'GocDanSinh_Demo';
  if (!['GocDanSinh', 'GocDanSinh_Demo'].includes(dbName)) {
    throw new Error('Chỉ cho phép --db GocDanSinh hoặc GocDanSinh_Demo');
  }

  const native = require('mssql/msnodesqlv8');
  const connectionString = `Driver={ODBC Driver 17 for SQL Server};Server=localhost;Database=${dbName};Trusted_Connection=Yes;Encrypt=Yes;TrustServerCertificate=Yes;`;
  const pool = await new native.ConnectionPool({
    server: 'localhost',
    database: dbName,
    connectionString,
    options: { trustedConnection: true },
  }).connect();

  try {
    await pool.request().query(`EXEC dbo.usp_refresh_legal_validity @as_of = NULL;`);
    const [dueRes, repRes, expRes] = await Promise.all([
      pool.request().query(`
        SELECT target_kind AS targetKind, target_id AS targetId, target_title AS targetTitle,
               due_on AS dueOn, open_notices AS openNotices
        FROM dbo.v_post_review_due
        ORDER BY due_on ASC;
      `),
      pool.request().query(`
        SELECT id, version_id AS versionId, reason_kind AS reasonKind,
               report_text AS reportText, report_status AS reportStatus, created_at AS createdAt
        FROM dbo.content_report
        WHERE report_status IN (N'pending', N'reviewing')
        ORDER BY created_at DESC;
      `),
      pool.request().query(`
        SELECT COUNT(*) AS expiredCount
        FROM dbo.legal_document
        WHERE validity_status = N'het_hieu_luc';
      `),
    ]);

    const report = {
      generatedAt: new Date().toISOString(),
      month: new Date().toISOString().slice(0, 7),
      database: dbName,
      expiredDocumentsCount: Number(expRes.recordset[0]?.expiredCount ?? 0),
      dueForReviewCount: dueRes.recordset.length,
      dueItems: dueRes.recordset,
      pendingUserReportsCount: repRes.recordset.length,
      pendingUserReports: repRes.recordset,
    };

    fs.writeFileSync(REPORT_PATH, JSON.stringify(report, null, 2), 'utf8');
    console.log(
      `POST_REVIEW_OK: db=${dbName} | month=${report.month} | expired=${report.expiredDocumentsCount} | due=${report.dueForReviewCount} | pending_reports=${report.pendingUserReportsCount} -> data/post_review_monthly_report.json`
    );
  } finally {
    await pool.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
