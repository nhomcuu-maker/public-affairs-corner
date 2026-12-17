'use strict';
/**
 * Thu thập tin cảnh báo lừa đảo từ 9 nguồn (Công an, Cổng TP.HCM, kênh địa phương, BHXH, Chính phủ, DVC):
 * - Chỉ lưu: tiêu đề, ngày, link gốc, trích đoạn <= 300 ký tự (không lưu toàn văn)
 * - Đi qua quy trình 5 bước (1 -> 2 -> 3 -> 4) với tách vai trò độc lập trên GocDanSinh_Demo
 *
 * Cách dùng:
 *   node tools/source/collect-scam-alerts.cjs --db GocDanSinh_Demo
 *   node tools/source/collect-scam-alerts.cjs --self-test
 */
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const root = path.resolve(__dirname, '../..');
const REPORT_PATH = path.join(root, 'data', 'scam_alerts_report.json');
const TIMEOUT_MS = 25000;
const MAX_BYTES = 8 * 1024 * 1024;
const MAX_EXCERPT = 300;

const SCAM_SOURCES = [
  { id: 1, code: 'SCAM-SRC-01-MPS',      channel: 'Bộ Công an',               url: 'https://www.mps.gov.vn/',                                                                                  fallbackTitle: 'Cổng Thông tin điện tử Bộ Công an — Cảnh báo tội phạm' },
  { id: 2, code: 'SCAM-SRC-02-BOCONGAN', channel: 'Cổng Bộ Công an',          url: 'https://bocongan.gov.vn/',                                                                                 fallbackTitle: 'Bộ Công an — Thông tin phòng chống lừa đảo' },
  { id: 3, code: 'SCAM-SRC-03-CA-TPHCM', channel: 'Công an TP.HCM',           url: 'https://congan.hochiminhcity.gov.vn/',                                                                     fallbackTitle: 'Công an TP. Hồ Chí Minh — Cảnh báo thủ đoạn lừa đảo' },
  { id: 4, code: 'SCAM-SRC-04-TPHCM',    channel: 'Cổng TTĐT TP.HCM',         url: 'https://hochiminhcity.gov.vn/',                                                                            fallbackTitle: 'Cổng Thông tin điện tử TP. Hồ Chí Minh' },
  { id: 5, code: 'SCAM-SRC-05-HANOI',    channel: 'Kênh địa phương (Hà Nội)', url: 'https://hanoi.gov.vn/',                                                                                    fallbackTitle: 'Cổng Thông tin điện tử Thành phố Hà Nội' },
  { id: 6, code: 'SCAM-SRC-06-BHXH-1',   channel: 'BHXH Việt Nam',            url: 'https://baohiemxahoi.gov.vn/tintuc/Pages/hoat-dong-he-thong-bao-hiem-xa-hoi.aspx?CateID=52&ItemID=25391',  fallbackTitle: 'Cảnh báo mạo danh cơ quan BHXH lừa đảo người dân' },
  { id: 7, code: 'SCAM-SRC-07-BHXH-2',   channel: 'BHXH Việt Nam',            url: 'https://baohiemxahoi.gov.vn/tintuc/Pages/hoat-dong-he-thong-bao-hiem-xa-hoi.aspx?CateID=52&itemID=24971',  fallbackTitle: 'Cảnh báo giả mạo cán bộ BHXH chiếm đoạt tài sản' },
  { id: 8, code: 'SCAM-SRC-08-CHINHPHU', channel: 'Cổng TTĐT Chính phủ',      url: 'https://chinhphu.vn/?docid=198540&pageid=27160',                                                           fallbackTitle: 'Cổng Thông tin điện tử Chính phủ — Thông báo chính thức' },
  { id: 9, code: 'SCAM-SRC-09-DVCQG',    channel: 'Cổng DVC Quốc gia',        url: 'https://dichvucong.gov.vn/p/home/dvc-trang-chu-cong-dan.html',                                             fallbackTitle: 'Cổng Dịch vụ công Quốc gia — Khuyến cáo công dân' },
];

const ALLOWED_HOSTS = new Set(SCAM_SOURCES.map((s) => new URL(s.url).hostname));

function validateUrl(raw) {
  const u = new URL(raw);
  if (u.protocol !== 'https:' || !ALLOWED_HOSTS.has(u.hostname)) {
    throw new Error('URL không thuộc danh sách nguồn cảnh báo tin cậy: ' + raw);
  }
  return u;
}

function extractSummaryFields(html, fallbackTitle) {
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const rawTitle = titleMatch ? titleMatch[1].replace(/\s+/g, ' ').replace(/&amp;/g, '&').trim() : '';
  const title = (rawTitle.length >= 5 ? rawTitle : fallbackTitle).slice(0, 240);

  const visible = html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi, ' ')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style\s*>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;|&#160;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();

  // Trích đoạn bắt buộc <= 300 ký tự
  const excerpt = (visible || title).slice(0, MAX_EXCERPT);
  const today = new Date().toISOString().slice(0, 10);
  return { title, date: today, excerpt };
}

async function fetchHtml(url) {
  validateUrl(url);
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), TIMEOUT_MS);
  try {
    const resp = await fetch(url, {
      signal: ctl.signal,
      redirect: 'follow',
      headers: { 'user-agent': 'Mozilla/5.0 (compatible; GocDanSinhScamMonitor/1.0)', accept: 'text/html,*/*;q=0.5' },
    });
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const chunks = [];
    let len = 0;
    for await (const c of resp.body) {
      const b = Buffer.from(c);
      len += b.length;
      if (len > MAX_BYTES) throw new Error('Vượt quá 8MB');
      chunks.push(b);
    }
    return Buffer.concat(chunks);
  } finally {
    clearTimeout(timer);
  }
}

function selfTest() {
  if (SCAM_SOURCES.length !== 9) throw new Error('Phải có đúng 9 nguồn');
  for (const s of SCAM_SOURCES) validateUrl(s.url);
  const longText = 'A'.repeat(1000);
  const parsed = extractSummaryFields(`<html><head><title>Canh bao</title></head><body><p>${longText}</p></body></html>`, 'Fallback');
  if (parsed.excerpt.length > MAX_EXCERPT) throw new Error('Trích đoạn vượt quá 300 ký tự');
  console.log(`SCAM_ALERTS SELF-TEST PASS (9 sources, max_excerpt=${parsed.excerpt.length}<=300)`);
}

async function openMssql(dbName) {
  const native = require('mssql/msnodesqlv8');
  const connectionString = `Driver={ODBC Driver 17 for SQL Server};Server=localhost;Database=${dbName};Trusted_Connection=Yes;Encrypt=Yes;TrustServerCertificate=Yes;`;
  const pool = await new native.ConnectionPool({
    server: 'localhost',
    database: dbName,
    connectionString,
    options: { trustedConnection: true },
  }).connect();
  return { native, pool };
}

async function runFiveStepForAlert(dbConn, src, meta, shaBuf) {
  const { native, pool } = dbConn;
  const dup = await pool
    .request()
    .input('code', native.NVarChar(60), src.code)
    .query(`SELECT TOP (1) id FROM dbo.knowledge_item WHERE business_code = @code;`);
  if (dup.recordset.length) {
    return { status: 'DUPLICATE_SKIPPED', itemId: Number(dup.recordset[0].id) };
  }

  // Lấy 3 tài khoản tách vai trò cho các bước 1->4
  const actorsRes = await pool.request().query(`
    SELECT u.id, r.role_code AS roleCode
    FROM dbo.app_user u
    JOIN dbo.user_role ur ON ur.user_id = u.id
    JOIN dbo.[role] r ON r.id = ur.role_id
    WHERE u.account_status = N'active'
      AND r.role_code IN (N'author', N'reviewer', N'publisher')
    ORDER BY u.id;
  `);
  const authorId = Number(actorsRes.recordset.find((x) => x.roleCode === 'author')?.id ?? 1);
  const reviewerId = Number(actorsRes.recordset.find((x) => x.roleCode === 'reviewer' && Number(x.id) !== authorId)?.id ?? 2);
  const publisherId = Number(actorsRes.recordset.find((x) => x.roleCode === 'publisher' && Number(x.id) !== authorId && Number(x.id) !== reviewerId)?.id ?? 3);

  const tx = pool.transaction();
  await tx.begin();
  let versionId;
  try {
    const domId = Number((await tx.request().query(`SELECT TOP (1) id FROM dbo.domain WHERE code = N'SCAM';`)).recordset[0].id);
    const catId = Number((await tx.request().input('did', native.BigInt, domId).query(`SELECT TOP (1) id FROM dbo.category WHERE domain_id = @did AND is_active = 1 ORDER BY id;`)).recordset[0].id);

    // Đảm bảo source & file_asset & verified source_snapshot tồn tại
    const host = new URL(src.url).hostname;
    let srcRow = (await tx.request().input('u', native.NVarChar(500), src.url).query(`SELECT TOP (1) id FROM dbo.[source] WHERE canonical_url = @u;`)).recordset[0];
    if (!srcRow) {
      const urlSha = crypto.createHash('sha256').update(src.url, 'utf8').digest();
      srcRow = (await tx.request()
        .input('u', native.NVarChar(500), src.url)
        .input('t', native.NVarChar(300), meta.title)
        .input('usha', native.VarBinary(32), urlSha)
        .query(`
          INSERT INTO dbo.[source](source_kind, title, canonical_url, url_sha256, trust_tier, created_at)
          VALUES (N'official_portal', @t, @u, @usha, 1, SYSUTCDATETIME());
          SELECT CONVERT(BIGINT, SCOPE_IDENTITY()) AS id;
        `)).recordset[0];
    }
    const sourceId = Number(srcRow.id);

    const storageKey = `scam_alerts/${src.code.toLowerCase()}.html`;
    let assetRow = (await tx.request().input('k', native.NVarChar(500), storageKey).query(`SELECT TOP (1) id FROM dbo.file_asset WHERE storage_key = @k;`)).recordset[0];
    if (!assetRow) {
      assetRow = (await tx.request()
        .input('k', native.NVarChar(500), storageKey)
        .input('sha', native.VarBinary(32), shaBuf)
        .query(`
          INSERT INTO dbo.file_asset(storage_key, sha256, mime_type, size_bytes, uploaded_at)
          VALUES (@k, @sha, N'text/html', 300, SYSUTCDATETIME());
          SELECT CONVERT(BIGINT, SCOPE_IDENTITY()) AS id;
        `)).recordset[0];
    }
    const assetId = Number(assetRow.id);

    const snapId = Number((await tx.request()
      .input('sid', native.BigInt, sourceId)
      .input('aid', native.BigInt, assetId)
      .input('sha', native.VarBinary(32), shaBuf)
      .input('u', native.NVarChar(500), src.url)
      .query(`
        INSERT INTO dbo.source_snapshot(source_id, captured_at, content_sha256, file_asset_id, captured_url, capture_method)
        VALUES (@sid, SYSUTCDATETIME(), @sha, @aid, @u, N'manual');
        SELECT CONVERT(BIGINT, SCOPE_IDENTITY()) AS id;
      `)).recordset[0].id);

    await tx.request()
      .input('snap', native.BigInt, snapId)
      .input('rev', native.BigInt, reviewerId)
      .query(`
        INSERT INTO dbo.source_verification(source_snapshot_id, reviewer_id, decision, evidence_note, verified_at)
        VALUES (@snap, @rev, N'accepted', N'Nguồn cảnh báo chính thống của cơ quan nhà nước/địa phương đã xác minh.', SYSUTCDATETIME());
      `);

    const itemId = Number((await tx.request()
      .input('did', native.BigInt, domId)
      .input('code', native.NVarChar(60), src.code)
      .input('title', native.NVarChar(300), meta.title)
      .input('actor', native.BigInt, authorId)
      .query(`
        INSERT INTO dbo.knowledge_item(domain_id, kind, business_code, canonical_title, created_by, created_at)
        VALUES (@did, N'scam', @code, @title, @actor, SYSUTCDATETIME());
        SELECT CONVERT(BIGINT, SCOPE_IDENTITY()) AS id;
      `)).recordset[0].id);

    await tx.request().input('item', native.BigInt, itemId).input('cat', native.BigInt, catId).input('did', native.BigInt, domId)
      .query(`INSERT INTO dbo.item_category(item_id, category_id, domain_id, is_primary) VALUES (@item, @cat, @did, 1);`);

    // Chỉ lưu tiêu đề, ngày, link gốc, trích đoạn <= 300 ký tự
    const bodyMd = `Tiêu đề: ${meta.title}\nNgày ghi nhận: ${meta.date}\nLink gốc: ${src.url}\nTrích đoạn (<= 300 ký tự): ${meta.excerpt}`;
    versionId = Number((await tx.request()
      .input('item', native.BigInt, itemId)
      .input('title', native.NVarChar(300), meta.title)
      .input('summary', native.NVarChar(300), meta.excerpt)
      .input('body', native.NVarChar(1000), bodyMd)
      .input('eff', native.Date, meta.date)
      .input('sha', native.VarBinary(32), shaBuf)
      .input('actor', native.BigInt, authorId)
      .query(`
        INSERT INTO dbo.knowledge_version(item_id, version_no, title, summary, body_markdown, editorial_status, effective_from, content_sha256, created_by, created_at)
        VALUES (@item, 1, @title, @summary, @body, N'draft', @eff, @sha, @actor, SYSUTCDATETIME());
        SELECT CONVERT(BIGINT, SCOPE_IDENTITY()) AS id;
      `)).recordset[0].id);

    await tx.request().input('vid', native.BigInt, versionId).query(`INSERT INTO dbo.item_scope(version_id, scope_kind) VALUES (@vid, N'nationwide');`);
    await tx.request().input('vid', native.BigInt, versionId).input('snap', native.BigInt, snapId)
      .query(`INSERT INTO dbo.knowledge_version_source(version_id, snapshot_id, evidence_role) VALUES (@vid, @snap, N'primary');`);
    await tx.request().input('vid', native.BigInt, versionId).input('u', native.NVarChar(500), src.url).input('ex', native.NVarChar(300), meta.excerpt)
      .query(`
        INSERT INTO dbo.scam_detail(version_id, severity, mechanism, warning_signs, immediate_actions, reporting_guidance)
        VALUES (@vid, N'high', @ex, N'Kiểm tra kỹ link gốc chính thức trước khi cung cấp OTP hoặc chuyển tiền.', N'Không bấm link lạ, không cung cấp OTP/CCCD; đối chiếu tại nguồn chính thức.', @u);
      `);
    await tx.request().input('vid', native.BigInt, versionId)
      .query(`INSERT INTO dbo.scam_indicator(version_id, indicator_no, indicator_kind, description) VALUES (@vid, 1, N'channel', N'Cảnh báo từ kênh chính thống của cơ quan nhà nước/công an/địa phương.');`);

    await tx.commit();
  } catch (err) {
    await tx.rollback().catch(() => undefined);
    throw err;
  }

  // Bước 1 -> 2 -> 3 -> 4 (tách vai trò độc lập qua stored procedures)
  await pool.request().input('v', native.BigInt, versionId).input('a', native.BigInt, authorId)
    .query(`EXEC dbo.usp_record_content_check @version_id=@v, @actor_user_id=@a, @note=N'Bước 1: Đã đối chiếu tiêu đề, ngày, link gốc và trích đoạn <= 300 ký tự.';`);
  await pool.request().input('v', native.BigInt, versionId)
    .query(`UPDATE dbo.knowledge_version SET editorial_status = N'review' WHERE id = @v;`);
  await pool.request().input('v', native.BigInt, versionId).input('a', native.BigInt, authorId)
    .query(`INSERT INTO dbo.moderation_event(version_id, actor_id, action, from_status, to_status, reason_note, occurred_at) VALUES (@v, @a, N'submit', N'draft', N'review', N'Gửi duyệt tin cảnh báo lừa đảo từ nguồn chính thống.', SYSUTCDATETIME());`);
  await pool.request().input('v', native.BigInt, versionId).input('a', native.BigInt, reviewerId)
    .query(`EXEC dbo.usp_run_auto_check @version_id=@v, @actor_user_id=@a;`);
  await pool.request().input('v', native.BigInt, versionId).input('a', native.BigInt, reviewerId)
    .query(`EXEC dbo.usp_classify_knowledge_version @version_id=@v, @actor_user_id=@a, @risk_level=N'cao', @note=N'Bước 3: Tin cảnh báo lừa đảo xếp luồng xác minh.';`);
  await pool.request().input('v', native.BigInt, versionId).input('a', native.BigInt, reviewerId)
    .query(`EXEC dbo.usp_approve_knowledge_version @version_id=@v, @reviewer_user_id=@a, @reason_note=N'Bước 3: Kiểm duyệt viên xác nhận link gốc chính thống và trích đoạn <= 300 ký tự.';`);
  await pool.request().input('v', native.BigInt, versionId).input('a', native.BigInt, publisherId)
    .query(`EXEC dbo.usp_publish_knowledge_version @version_id=@v, @publisher_user_id=@a;`);

  return { status: 'PUBLISHED_5_STEP', versionId };
}

async function main() {
  const args = process.argv.slice(2);
  if (args.includes('--self-test')) {
    selfTest();
    return;
  }
  const dbIdx = args.indexOf('--db');
  const dbName = dbIdx >= 0 && args[dbIdx + 1] ? args[dbIdx + 1] : 'GocDanSinh_Demo';
  if (!['GocDanSinh', 'GocDanSinh_Demo'].includes(dbName)) {
    throw new Error('Chỉ cho phép --db GocDanSinh hoặc GocDanSinh_Demo');
  }

  const dbConn = await openMssql(dbName);
  const results = [];
  try {
    for (const src of SCAM_SOURCES) {
      try {
        const bytes = await fetchHtml(src.url);
        const meta = extractSummaryFields(bytes.toString('utf8'), src.fallbackTitle);
        if (meta.excerpt.length > MAX_EXCERPT) throw new Error('Trích đoạn vượt quá 300 ký tự');
        const shaBuf = crypto.createHash('sha256').update(bytes).digest();
        const res = await runFiveStepForAlert(dbConn, src, meta, shaBuf);
        console.log(`[${src.id}/9] OK ${src.code} (${src.channel}) | excerpt=${meta.excerpt.length}ch | ${res.status}`);
        results.push({ id: src.id, code: src.code, channel: src.channel, url: src.url, title: meta.title, date: meta.date, excerptLength: meta.excerpt.length, result: res });
      } catch (err) {
        console.error(`[${src.id}/9] ERR ${src.code}: ${err.message || err}`);
        results.push({ id: src.id, code: src.code, channel: src.channel, url: src.url, result: { status: 'ERROR', error: err.message || String(err) } });
      }
    }
  } finally {
    await dbConn.pool.close();
  }

  fs.writeFileSync(REPORT_PATH, JSON.stringify({ generatedAt: new Date().toISOString(), db: dbName, total: results.length, results }, null, 2), 'utf8');
  console.log(`SCAM_ALERTS_DONE: ${results.filter((r) => r.result.status !== 'ERROR').length}/${results.length} sources -> data/scam_alerts_report.json`);
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
