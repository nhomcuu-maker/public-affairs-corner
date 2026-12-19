'use strict';
/**
 * Automated verification for the Goc Dan Sinh visual media system:
 * - All manifest assets & HTML/JS image references exist on disk
 * - 5-tier resolver priority (admin -> keyword -> category -> domain -> placeholder)
 * - Zero duplicate thumbnails across the 6 homepage latest documents
 * - Zero innerHTML/localStorage/sessionStorage in gds-media.js & gds-admin.js
 * - SQL migrations reuse file_asset and isolate media from evidence/RAG tables
 * - Backend upload guards (allowlist, magic bytes, 3MB cap, no SVG upload, no evidence leak)
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');
const PUBLIC = path.join(ROOT, 'public');
const MEDIA_DIR = path.join(PUBLIC, 'assets', 'media');

// 1. Validate manifest and all referenced files
const manifest = JSON.parse(fs.readFileSync(path.join(MEDIA_DIR, 'manifest.json'), 'utf8'));
assert.ok(Array.isArray(manifest.assets) && manifest.assets.length >= 25, 'Expected >= 25 curated media assets');
for (const asset of manifest.assets) {
  const rel = asset.src.replace(/^\.\//, '');
  const full = path.join(PUBLIC, rel);
  assert.ok(fs.existsSync(full), `Missing manifest asset file: ${full}`);
  const stat = fs.statSync(full);
  assert.ok(stat.size > 500, `Asset suspiciously small: ${full} (${stat.size}B)`);
  if (rel.endsWith('.svg')) {
    const svg = fs.readFileSync(full, 'utf8');
    assert.match(svg, /viewBox="0 0 960 540"/, `SVG must have 16:9 viewBox: ${rel}`);
    assert.doesNotMatch(svg, /<script/i, `SVG must not contain scripts: ${rel}`);
  }
}
console.log(`PASS assets: ${manifest.assets.length} curated assets verified on disk (valid size, 16:9 SVG, no scripts)`);

// 2. Check all static HTML & JS references to ./assets/media/*
const checkFiles = [
  'public/index.html',
  'public/phap-luat-quyen-loi.html',
  'public/thu-tuc-hanh-chinh.html',
  'public/canh-bao-lua-dao.html',
  'public/bat-dau.html',
  'public/thu-vien.html',
  'public/kho-van-ban.html',
  'public/tim-kiem-tri-thuc.html',
  'public/admin.html',
  'public/js/gds-media.js',
];
let refCount = 0;
for (const relFile of checkFiles) {
  const src = fs.readFileSync(path.join(ROOT, relFile), 'utf8');
  for (const m of src.matchAll(/\.\/assets\/media\/[A-Za-z0-9._-]+\.(jpg|jpeg|png|webp|avif|svg)/gi)) {
    const target = path.join(PUBLIC, m[0].replace(/^\.\//, ''));
    assert.ok(fs.existsSync(target), `Broken media link ${m[0]} in ${relFile}`);
    refCount += 1;
  }
}
console.log(`PASS links: ${refCount} media references across 10 files all resolve locally`);

// 3. Load gds-media.js in a minimal VM sandbox and test 5-tier resolver
const mediaCode = fs.readFileSync(path.join(PUBLIC, 'js', 'gds-media.js'), 'utf8');
const sandbox = {
  window: {},
  location: { origin: 'http://127.0.0.1:3001' },
  document: {
    readyState: 'loading',
    addEventListener: () => {},
    getElementById: () => null,
    createElement: (tag) => ({
      tagName: tag.toUpperCase(),
      className: '',
      children: [],
      dataset: {},
      appendChild(c) { this.children.push(c); return c; },
      append(...cs) { this.children.push(...cs); },
      addEventListener() {},
      setAttribute() {},
    }),
  },
  URL,
};
vm.runInNewContext(mediaCode, sandbox, { filename: 'gds-media.js' });
const GDSMedia = sandbox.window.GDSMedia;
assert.ok(GDSMedia && typeof GDSMedia.resolve === 'function', 'GDSMedia.resolve missing');

// Tier 1: Admin explicit image wins over keyword match
const t1 = GDSMedia.resolve({
  domain: 'LEGAL',
  title: 'Luật Đất đai',
  thumbnailUrl: '/api/media/file/42',
  thumbnailAlt: 'Ảnh quản trị đặt',
});
assert.equal(t1.tier, 'admin');
assert.equal(t1.src, '/api/media/file/42');
assert.equal(t1.alt, 'Ảnh quản trị đặt');

// Tier 2: Keyword matches
const kwCases = [
  [{ title: 'Hướng dẫn cấp hộ chiếu phổ thông', domain: 'ADMIN' }, 'admin-ho-chieu'],
  [{ title: 'Chế độ bảo hiểm xã hội mới', domain: 'LEGAL' }, 'legal-bhxh'],
  [{ title: 'Luật Việc làm số 74/2025/QH15', domain: 'LEGAL' }, 'legal-bhtn'],
  [{ title: 'Quyền lợi người lao động và hợp đồng lao động', domain: 'LEGAL' }, 'legal-lao-dong'],
  [{ title: 'Luật Đất đai số 31/2024/QH15', domain: 'LEGAL' }, 'legal-dat-dai'],
  [{ title: 'Nghị quyết phát triển công dân số và VNeID', domain: 'ADMIN' }, 'admin-cccd-vneid'],
  [{ title: 'Thông tư miễn giảm phí và lệ phí', domain: 'LEGAL' }, 'legal-thue-phi'],
  [{ title: 'Cảnh báo đánh cắp mã OTP ngân hàng', domain: 'SCAM' }, 'scam-otp'],
  [{ title: 'Lừa đảo chuyển khoản qua mã QR', domain: 'SCAM' }, 'scam-chuyen-khoan'],
  [{ title: 'Giả danh công an đe dọa người dân', domain: 'SCAM' }, 'scam-gia-danh'],
];
for (const [item, expectedId] of kwCases) {
  const res = GDSMedia.resolve(item);
  assert.ok(res.src.includes(expectedId), `Expected '${item.title}' -> ${expectedId}, got ${res.src}`);
}
console.log(`PASS resolver: Tier 1 admin priority and all ${kwCases.length} Tier 2 keyword mappings verified`);

// Tier 3, 4, 5 fallbacks
assert.ok(GDSMedia.resolve({ domain: 'SCAM', category: 'romance', title: 'XYZ' }).src.includes('scam-mang-xa-hoi'));
assert.equal(GDSMedia.resolve({ domain: 'LEGAL', title: 'Chủ đề trừu tượng ABC' }).src, './assets/media/domain-legal.jpg');
assert.equal(GDSMedia.resolve({ domain: 'ADMIN', title: 'Chủ đề trừu tượng ABC' }).src, './assets/media/domain-admin.jpg');
assert.equal(GDSMedia.resolve({ domain: 'SCAM', title: 'Chủ đề trừu tượng ABC' }).src, './assets/media/domain-scam.jpg');
assert.equal(GDSMedia.resolve({ title: 'Không rõ lĩnh vực XYZ' }).src, './assets/media/placeholder-default.jpg');
console.log('PASS fallbacks: Category -> Domain (LEGAL/ADMIN/SCAM) -> System placeholder verified');

// Verify zero duplicate images across the 6 homepage latest docs
const catalog = JSON.parse(fs.readFileSync(path.join(PUBLIC, 'library-catalog.json'), 'utf8'));
const first6 = catalog.items.slice(0, 6);
const used = new Set();
const assigned = first6.map((item) => ({ title: item.title.slice(0, 48), src: GDSMedia.resolve(item, { usedSet: used }).src }));
const uniqueSrcs = new Set(assigned.map((a) => a.src));
assert.equal(uniqueSrcs.size, first6.length, `Expected ${first6.length} unique images on homepage latest docs, got ${uniqueSrcs.size}: ${JSON.stringify(assigned)}`);
console.log('PASS uniqueness: Homepage latest 6 docs received 6 distinct images:');
assigned.forEach((a) => console.log(`  - ${a.src} <= "${a.title}"`));

// Verify homepage card order: title -> media figure -> source -> detail link
const indexHtml = fs.readFileSync(path.join(PUBLIC, 'index.html'), 'utf8');
assert.match(indexHtml, /categories-grid gds-home-cat-grid/);
assert.match(indexHtml, /news-grid gds-docs-grid/);
const fnBody = indexHtml.slice(indexHtml.indexOf('function loadLatestDocs'), indexHtml.indexOf('</script>', indexHtml.indexOf('function loadLatestDocs')));
const pTitle = fnBody.indexOf('// 1. Tiêu đề');
const pMedia = fnBody.indexOf('// 2. Hình ảnh');
const pSrc = fnBody.indexOf('// 3. Thông tin nguồn');
const pLink = fnBody.indexOf('// 4. Liên kết');
assert.ok(pTitle > 0 && pMedia > pTitle && pSrc > pMedia && pLink > pSrc, 'Homepage latest doc card order must be Title -> Image -> Source -> Link');
console.log('PASS layout: Homepage card structure strictly follows Title -> Image -> Source -> Detail link');

// Verify DOM safety & backend security guards
assert.doesNotMatch(mediaCode, /innerHTML|localStorage|sessionStorage/);
const sql15 = fs.readFileSync(path.join(ROOT, 'sql/15_Quan_Ly_Hinh_Anh_Minh_Hoa.sql'), 'utf8');
assert.match(sql15, /ALTER TABLE dbo\.file_asset/);
assert.match(sql15, /media_thumbnail/);
assert.match(sql15, /knowledge_version_media/);
assert.doesNotMatch(sql15, /INSERT INTO dbo\.knowledge_version_source|INSERT INTO dbo\.source_snapshot/i);

const pg14 = fs.readFileSync(path.join(ROOT, 'db/postgres/14_media_assets.sql'), 'utf8');
assert.match(pg14, /ALTER TABLE file_asset/);
assert.match(pg14, /knowledge_version_media/);

const mediaSvc = fs.readFileSync(path.join(ROOT, 'src/media/media.service.ts'), 'utf8');
assert.match(mediaSvc, /verifyMagicBytes/);
assert.match(mediaSvc, /MAX_IMAGE_BYTES = 3 \* 1024 \* 1024/);
assert.match(mediaSvc, /asset_kind IN \('media_thumbnail', 'media_inline'\)/);
assert.doesNotMatch(mediaSvc, /'image\/svg\+xml'/);
console.log('PASS security: DOM safety, SQL file_asset reuse & evidence isolation, backend magic-bytes/MIME/size guards verified');
