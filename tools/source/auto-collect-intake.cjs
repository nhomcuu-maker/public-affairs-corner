'use strict';
/**
 * Thu thập tự động từ 9 nguồn tin cậy (docs/DANH_SACH_NGUON_TIN_CAY.md):
 * - Tải PDF / HTML qua HTTPS (chỉ 7 tên miền trong allowlist)
 * - Tính SHA-256 của tệp tải về
 * - Trích xuất văn bản (PDF dùng PyMuPDF + tự động OCR Tesseract nếu là tệp quét)
 * - Điền sẵn thông tin & chống trùng (theo URL, mã nghiệp vụ, SHA-256)
 * - Đưa vào Bước 1 (editorial_status='draft', content_checked_by=NULL) chờ Biên tập viên xác nhận
 *
 * Cách dùng:
 *   node tools/source/auto-collect-intake.cjs --db GocDanSinh_Demo
 *   node tools/source/auto-collect-intake.cjs --dry-run
 *   node tools/source/auto-collect-intake.cjs --self-test
 */
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { spawnSync } = require('node:child_process');

const root = path.resolve(__dirname, '../..');
const OUT_DIR = path.join(root, 'evidence', 'review', 'auto_intake');
const REPORT_PATH = path.join(root, 'data', 'auto_intake_report.json');
const PY_EXE = path.join(root, '.venv', 'Scripts', 'python.exe');
const PDF_OCR_SCRIPT = path.join(root, 'tools', 'source', 'extract_pdf_ocr.py');
const TIMEOUT_MS = 30000;
const MAX_BYTES = 12 * 1024 * 1024;

const ALLOWED_HOSTS = new Set([
  'congbao.chinhphu.vn',
  'datafiles.chinhphu.vn',
  'vanban.chinhphu.vn',
  'chinhphu.vn',
  'vbpl.vn',
  'dichvucong.gov.vn',
  'vpcp.dichvucong.gov.vn',
  'baohiemxahoi.gov.vn',
]);

// 9 nguồn thật đã kiểm tra trong docs/DANH_SACH_NGUON_TIN_CAY.md
const TRUSTED_SOURCES = [
  {
    id: 1,
    businessCode: 'AUTO-SRC-01-CONGBAO-74-2025',
    domainCode: 'LEGAL',
    orgCode: 'CHINH_PHU',
    documentNumber: '74/2025/QH15',
    documentKind: 'luat',
    kind: 'html',
    url: 'https://congbao.chinhphu.vn/van-ban/luat-so-74-2025-qh15-45562.htm',
    fallbackTitle: 'Luật Việc làm số 74/2025/QH15 (Công báo điện tử)',
  },
  {
    id: 2,
    businessCode: 'AUTO-SRC-02-PDF-74-2025',
    domainCode: 'LEGAL',
    orgCode: 'QUOC_HOI',
    documentNumber: '74/2025/QH15-PDF',
    documentKind: 'luat',
    kind: 'pdf',
    url: 'https://datafiles.chinhphu.vn/cpp/files/vbpq/2025/7/74qh15.signed.pdf',
    fallbackTitle: 'Luật số 74/2025/QH15 (Bản PDF ký số)',
  },
  {
    id: 3,
    businessCode: 'AUTO-SRC-03-VANBAN-CP',
    domainCode: 'LEGAL',
    orgCode: 'CHINH_PHU',
    documentNumber: 'VBQPPL-CP',
    documentKind: 'khac',
    kind: 'html',
    url: 'https://vanban.chinhphu.vn/',
    fallbackTitle: 'Hệ thống văn bản quy phạm pháp luật — Cổng TTĐT Chính phủ',
  },
  {
    id: 4,
    businessCode: 'AUTO-SRC-04-CHINHPHU-DOC',
    domainCode: 'LEGAL',
    orgCode: 'CHINH_PHU',
    documentNumber: 'CP-198540',
    documentKind: 'khac',
    kind: 'html',
    url: 'https://chinhphu.vn/?docid=198540&pageid=27160',
    fallbackTitle: 'Văn bản chỉ đạo điều hành Chính phủ (docid=198540)',
  },
  {
    id: 5,
    businessCode: 'AUTO-SRC-05-VBPL-BTP',
    domainCode: 'LEGAL',
    orgCode: 'CHINH_PHU',
    documentNumber: 'CSDL-VBPL',
    documentKind: 'khac',
    kind: 'html',
    url: 'https://vbpl.vn/',
    fallbackTitle: 'Cơ sở dữ liệu Quốc gia về văn bản pháp luật (Bộ Tư pháp)',
  },
  {
    id: 6,
    businessCode: 'AUTO-SRC-06-DVC-QUOCGIA',
    domainCode: 'ADMIN',
    orgCode: 'CHINH_PHU',
    documentNumber: 'DVC-QG',
    documentKind: 'khac',
    kind: 'html',
    url: 'https://dichvucong.gov.vn/p/home/dvc-trang-chu-cong-dan.html',
    fallbackTitle: 'Cổng Dịch vụ công Quốc gia — Hướng dẫn công dân',
  },
  {
    id: 7,
    businessCode: 'AUTO-SRC-07-TTHC-1014748',
    domainCode: 'ADMIN',
    orgCode: 'CHINH_PHU',
    documentNumber: 'TTHC-1.014748',
    documentKind: 'khac',
    kind: 'html',
    url: 'https://vpcp.dichvucong.gov.vn/p/home/dvc-chi-tiet-thu-tuc-hanh-chinh.html?ma_thu_tuc=1.014748',
    fallbackTitle: 'Thủ tục hành chính mã 1.014748 (CSDL Quốc gia TTHC)',
  },
  {
    id: 8,
    businessCode: 'AUTO-SRC-08-BHXH-25391',
    domainCode: 'SCAM',
    orgCode: 'CHINH_PHU',
    documentNumber: 'BHXH-CB-25391',
    documentKind: 'cong_van',
    kind: 'html',
    url: 'https://baohiemxahoi.gov.vn/tintuc/Pages/hoat-dong-he-thong-bao-hiem-xa-hoi.aspx?CateID=52&ItemID=25391',
    fallbackTitle: 'Cảnh báo lừa đảo & chính sách BHXH (ItemID=25391)',
  },
  {
    id: 9,
    businessCode: 'AUTO-SRC-09-BHXH-24971',
    domainCode: 'SCAM',
    orgCode: 'CHINH_PHU',
    documentNumber: 'BHXH-CB-24971',
    documentKind: 'cong_van',
    kind: 'html',
    url: 'https://baohiemxahoi.gov.vn/tintuc/Pages/hoat-dong-he-thong-bao-hiem-xa-hoi.aspx?CateID=52&itemID=24971',
    fallbackTitle: 'Cảnh báo mạo danh cán bộ BHXH (ItemID=24971)',
  },
];

function validateUrl(raw) {
  const u = new URL(raw);
  if (u.protocol !== 'https:' || !ALLOWED_HOSTS.has(u.hostname) || u.username || u.password) {
    throw new Error('URL không thuộc danh sách nguồn tin cậy: ' + raw);
  }
  return u;
}

function sha256Buf(buf) {
  return crypto.createHash('sha256').update(buf).digest();
}

function stripHtml(html) {
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch
    ? titleMatch[1].replace(/\s+/g, ' ').replace(/&amp;/g, '&').trim()
    : '';
  const body = html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi, ' ')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style\s*>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;|&#160;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();
  return { title, body };
}

function extractPdfWithOcr(pdfPath) {
  const py = fs.existsSync(PY_EXE) ? PY_EXE : 'python';
  const res = spawnSync(py, [PDF_OCR_SCRIPT, pdfPath], {
    encoding: 'utf8',
    timeout: 90000,
    maxBuffer: 10 * 1024 * 1024,
  });
  if (res.status !== 0) {
    return { ok: false, used_ocr: false, text: '', error: (res.stderr || res.stdout || 'PDF extract failed').trim() };
  }
  try {
    return JSON.parse(res.stdout);
  } catch (e) {
    return { ok: false, used_ocr: false, text: '', error: String(e) };
  }
}

async function fetchSource(url) {
  validateUrl(url);
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), TIMEOUT_MS);
  try {
    const resp = await fetch(url, {
      signal: ctl.signal,
      redirect: 'follow',
      headers: {
        'user-agent': 'Mozilla/5.0 (compatible; GocDanSinhAutoCollector/1.0)',
        accept: 'application/pdf,text/html;q=0.9,*/*;q=0.5',
      },
    });
    validateUrl(resp.url);
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const chunks = [];
    let total = 0;
    for await (const chunk of resp.body) {
      const b = Buffer.from(chunk);
      total += b.length;
      if (total > MAX_BYTES) throw new Error('Tệp vượt quá 12MB');
      chunks.push(b);
    }
    return {
      bytes: Buffer.concat(chunks),
      finalUrl: resp.url,
      contentType: resp.headers.get('content-type') || '',
    };
  } finally {
    clearTimeout(timer);
  }
}

function selfTest() {
  for (const s of TRUSTED_SOURCES) validateUrl(s.url);
  const parsed = stripHtml('<html><head><title>Test Title</title></head><body><script>x()</script><p>Noi dung hop le</p></body></html>');
  if (parsed.title !== 'Test Title' || !parsed.body.includes('Noi dung hop le')) {
    throw new Error('stripHtml self-test failed');
  }
  const h = sha256Buf(Buffer.from('abc')).toString('hex');
  if (h.length !== 64) throw new Error('sha256 self-test failed');
  console.log(`AUTO_COLLECT SELF-TEST PASS (${TRUSTED_SOURCES.length} sources validated)`);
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

async function insertStep1Mssql(dbConn, item) {
  const { native, pool } = dbConn;
  // Chống trùng theo business_code, content_sha256 hoặc sourceUrl
  const dup = await pool
    .request()
    .input('code', native.NVarChar(60), item.businessCode)
    .input('sha', native.VarBinary(32), item.shaBuf)
    .input('urlPattern', native.NVarChar(520), `%${item.url}%`)
    .query(`
      SELECT TOP (1) ki.id
      FROM dbo.knowledge_item ki
      JOIN dbo.knowledge_version kv ON kv.item_id = ki.id
      WHERE ki.business_code = @code OR kv.content_sha256 = @sha
      UNION ALL
      SELECT TOP (1) ld.id
      FROM dbo.legal_document ld
      WHERE ld.official_status_note LIKE @urlPattern;
    `);
  if (dup.recordset.length > 0) {
    return { status: 'DUPLICATE_SKIPPED', existingId: dup.recordset[0].id };
  }

  const domKind = item.domainCode === 'LEGAL' ? 'benefit' : item.domainCode === 'ADMIN' ? 'procedure' : 'scam';
  const tx = pool.transaction();
  await tx.begin();
  try {
    const actorRes = await tx.request().query(`
      SELECT TOP (1) u.id
      FROM dbo.app_user u
      JOIN dbo.user_role ur ON ur.user_id = u.id
      JOIN dbo.[role] r ON r.id = ur.role_id
      WHERE u.account_status = N'active' AND r.role_code IN (N'author', N'editor', N'admin')
      ORDER BY u.id;
    `);
    const actorId = Number(actorRes.recordset[0]?.id ?? 1);

    const domRes = await tx
      .request()
      .input('dom', native.NVarChar(20), item.domainCode)
      .query(`SELECT TOP (1) id FROM dbo.domain WHERE code = @dom;`);
    const domainId = Number(domRes.recordset[0].id);

    const catRes = await tx
      .request()
      .input('did', native.BigInt, domainId)
      .query(`SELECT TOP (1) id FROM dbo.category WHERE domain_id = @did AND is_active = 1 ORDER BY id;`);
    const catId = Number(catRes.recordset[0].id);

    const orgRes = await tx
      .request()
      .input('ocode', native.NVarChar(40), item.orgCode)
      .query(`SELECT TOP (1) id FROM dbo.organization WHERE organization_code = @ocode;`);
    const orgId = Number(orgRes.recordset[0]?.id ?? 1);

    const itemRes = await tx
      .request()
      .input('did', native.BigInt, domainId)
      .input('kind', native.NVarChar(20), domKind)
      .input('code', native.NVarChar(60), item.businessCode)
      .input('title', native.NVarChar(300), item.title.slice(0, 300))
      .input('actor', native.BigInt, actorId)
      .query(`
        INSERT INTO dbo.knowledge_item(domain_id, kind, business_code, canonical_title, created_by, created_at)
        VALUES (@did, @kind, @code, @title, @actor, SYSUTCDATETIME());
        SELECT CONVERT(BIGINT, SCOPE_IDENTITY()) AS id;
      `);
    const itemId = Number(itemRes.recordset[0].id);

    await tx
      .request()
      .input('item', native.BigInt, itemId)
      .input('cat', native.BigInt, catId)
      .input('did', native.BigInt, domainId)
      .query(`INSERT INTO dbo.item_category(item_id, category_id, domain_id, is_primary) VALUES (@item, @cat, @did, 1);`);

    const today = new Date().toISOString().slice(0, 10);
    // Đưa vào Bước 1: editorial_status = 'draft', content_checked_by = NULL (chờ Biên tập viên đối chiếu & xác nhận)
    const verRes = await tx
      .request()
      .input('item', native.BigInt, itemId)
      .input('title', native.NVarChar(300), item.title.slice(0, 300))
      .input('summary', native.NVarChar(2000), item.summary.slice(0, 2000))
      .input('body', native.NVarChar(native.MAX), item.bodyMarkdown)
      .input('eff', native.Date, today)
      .input('sha', native.VarBinary(32), item.shaBuf)
      .input('actor', native.BigInt, actorId)
      .query(`
        INSERT INTO dbo.knowledge_version(
          item_id, version_no, title, summary, body_markdown, editorial_status,
          effective_from, content_sha256, created_by, created_at
        )
        VALUES (
          @item, 1, @title, @summary, @body, N'draft',
          @eff, @sha, @actor, SYSUTCDATETIME()
        );
        SELECT CONVERT(BIGINT, SCOPE_IDENTITY()) AS id;
      `);
    const versionId = Number(verRes.recordset[0].id);

    const note = `[AUTO-COLLECT] Tải từ ${item.url} | SHA-256=${item.shaHex}${item.usedOcr ? ' | Đã chạy OCR Tesseract' : ''}. Chờ Biên tập viên đối chiếu bản gốc (Bước 1).`.slice(0, 1000);
    await tx
      .request()
      .input('ver', native.BigInt, versionId)
      .input('actor', native.BigInt, actorId)
      .input('note', native.NVarChar(1000), note)
      .query(`
        INSERT INTO dbo.moderation_event(version_id, actor_id, action, from_status, to_status, reason_note, occurred_at)
        VALUES (@ver, @actor, N'create', N'draft', N'draft', @note, SYSUTCDATETIME());
      `);

    const docRes = await tx
      .request()
      .input('oid', native.BigInt, orgId)
      .input('num', native.NVarChar(100), item.documentNumber)
      .input('title', native.NVarChar(300), item.title.slice(0, 300))
      .input('dkind', native.NVarChar(50), item.documentKind)
      .input('issued', native.Date, today)
      .input('eff', native.Date, today)
      .input('note', native.NVarChar(500), `Thu thập tự động: ${item.url}`.slice(0, 500))
      .query(`
        INSERT INTO dbo.legal_document(issuing_organization_id, document_number, title, document_kind, issued_on, effective_from, official_status_note)
        VALUES (@oid, @num, @title, @dkind, @issued, @eff, @note);
        SELECT CONVERT(BIGINT, SCOPE_IDENTITY()) AS id;
      `);
    const documentId = Number(docRes.recordset[0].id);

    await tx
      .request()
      .input('ver', native.BigInt, versionId)
      .input('doc', native.BigInt, documentId)
      .query(`INSERT INTO dbo.knowledge_basis_document(knowledge_version_id, legal_document_id, basis_role) VALUES (@ver, @doc, N'primary');`);

    await tx.commit();
    return { status: 'INSERTED_STEP1_DRAFT', versionId, itemId, documentId };
  } catch (err) {
    await tx.rollback().catch(() => undefined);
    throw err;
  }
}

async function main() {
  const args = process.argv.slice(2);
  if (args.includes('--self-test')) {
    selfTest();
    return;
  }
  const dryRun = args.includes('--dry-run');
  const dbIdx = args.indexOf('--db');
  const dbName = dbIdx >= 0 && args[dbIdx + 1] ? args[dbIdx + 1] : 'GocDanSinh_Demo';
  if (!['GocDanSinh', 'GocDanSinh_Demo'].includes(dbName)) {
    throw new Error('Chỉ cho phép --db GocDanSinh hoặc GocDanSinh_Demo');
  }

  fs.mkdirSync(OUT_DIR, { recursive: true });
  const dbConn = dryRun ? null : await openMssql(dbName);
  const results = [];

  try {
    for (const src of TRUSTED_SOURCES) {
      const entry = { id: src.id, businessCode: src.businessCode, url: src.url, kind: src.kind };
      try {
        const dl = await fetchSource(src.url);
        const shaBuf = sha256Buf(dl.bytes);
        const shaHex = shaBuf.toString('hex');
        const ext = src.kind === 'pdf' || dl.contentType.includes('pdf') ? '.pdf' : '.html';
        const fileName = `${src.businessCode.toLowerCase()}_${shaHex.slice(0, 12)}${ext}`;
        const savedPath = path.join(OUT_DIR, fileName);
        if (!fs.existsSync(savedPath)) {
          fs.writeFileSync(savedPath, dl.bytes);
        }

        let title = src.fallbackTitle;
        let bodyText = '';
        let usedOcr = false;
        if (ext === '.pdf') {
          const ex = extractPdfWithOcr(savedPath);
          bodyText = ex.text || '';
          usedOcr = Boolean(ex.used_ocr);
          if (!ex.ok) entry.extractWarning = ex.error;
        } else {
          const parsed = stripHtml(dl.bytes.toString('utf8'));
          if (parsed.title && parsed.title.length >= 5) title = parsed.title;
          bodyText = parsed.body;
        }

        const summary = (bodyText || title).slice(0, 400);
        const bodyMarkdown = [
          `# ${title}`,
          '',
          `- **Nguồn:** ${src.url}`,
          `- **SHA-256 tệp tải về:** \`${shaHex}\``,
          `- **Số hiệu gợi ý:** ${src.documentNumber}`,
          usedOcr ? '- **Ghi chú trích xuất:** Đã chạy OCR Tesseract (tệp quét)' : '',
          '',
          '## Nội dung trích xuất sơ bộ (Chờ Biên tập viên đối chiếu bản gốc)',
          '',
          bodyText.slice(0, 15000) || '(Trang dùng JS hoặc chưa trích xuất được nội dung văn bản — Biên tập viên mở URL nguồn để đối chiếu).',
        ]
          .filter(Boolean)
          .join('\n');

        let dbResult = { status: 'DRY_RUN_OK' };
        if (!dryRun && dbConn) {
          dbResult = await insertStep1Mssql(dbConn, {
            ...src,
            title,
            summary,
            bodyMarkdown,
            shaBuf,
            shaHex,
            usedOcr,
          });
        }

        entry.sha256 = shaHex;
        entry.bytes = dl.bytes.length;
        entry.usedOcr = usedOcr;
        entry.extractedChars = bodyText.length;
        entry.title = title;
        entry.result = dbResult;
        console.log(`[${src.id}/9] OK ${src.businessCode} | bytes=${dl.bytes.length} | sha256=${shaHex.slice(0, 12)} | ocr=${usedOcr} | ${dbResult.status}`);
      } catch (err) {
        entry.result = { status: 'ERROR', error: err.message || String(err) };
        console.error(`[${src.id}/9] ERR ${src.businessCode} | ${entry.result.error}`);
      }
      results.push(entry);
    }
  } finally {
    if (dbConn) await dbConn.pool.close();
  }

  fs.writeFileSync(
    REPORT_PATH,
    JSON.stringify({ collectedAt: new Date().toISOString(), db: dryRun ? null : dbName, total: results.length, results }, null, 2),
    'utf8'
  );
  console.log(`DONE: ${results.filter((r) => r.result.status !== 'ERROR').length}/${results.length} sources processed -> data/auto_intake_report.json`);
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
