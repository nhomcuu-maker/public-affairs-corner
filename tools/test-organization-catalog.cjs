'use strict';
// Danh mục cơ quan: mã trên giao diện phải có trong CẢ HAI tệp SQL; không trùng mã, trùng tên.
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');

function seeded(file) {
  const rows = [...read(file).matchAll(/\(N?'([A-Z0-9_]+)',\s*N?'([^']+)',\s*N?'(ministry|government_agency|local_government|service_provider|national_legislature|central_government)'/g)];
  const map = new Map();
  for (const [, code, name] of rows) {
    assert.ok(!map.has(code) || map.get(code) === name, `${file}: mã ${code} có hai tên`);
    map.set(code, name);
  }
  return map;
}

const pg = seeded('db/postgres/02_core_seed_and_rbac.sql');
const ms = seeded('sql/14_Auth_Email_OTP_Va_Media.sql');
for (const [code, name] of ms) assert.strictEqual(pg.get(code), name, `Hai tệp SQL lệch nhau ở ${code}`);
for (const code of pg.keys()) if (code.startsWith('GDS_ORG_')) assert.ok(ms.has(code), `sql/14 thiếu ${code}`);
// BHXH và GDS_ORG_BHXH_VN cùng tên: dòng sau bị bỏ qua khi nạp (điều kiện trùng tên).
const names = [...pg].filter(([c]) => c !== 'GDS_ORG_BHXH_VN').map(([, n]) => n);
assert.strictEqual(new Set(names).size, names.length, 'Có hai cơ quan trùng tên');

const src = read('public/js/gds-procedure-editor.js');
const consts = src.slice(src.indexOf('const orgCodes'), src.indexOf('const pickOrgs'));
const lists = vm.runInNewContext(`${consts}; ({ NOI_TIEP_NHAN, THAM_QUYEN, THUC_HIEN })`);
// Các cơ quan nạp từ sql/01 (BCA, BTC, CHINH_PHU) và dòng BHXH chỉ có ở PostgreSQL.
for (const [list, entries] of Object.entries(lists)) {
  const codes = entries.map((e) => e.code);
  assert.strictEqual(new Set(codes).size, codes.length, `${list} lặp mã`);
  for (const code of codes) assert.ok(pg.has(code), `${list}: ${code} không có trong CSDL`);
}
for (const code of ['GDS_ORG_CUC_XNC', 'GDS_ORG_XNC', 'GDS_ORG_CA_TINH', 'GDS_ORG_UBND_TINH', 'GDS_ORG_UBND_XA']) {
  assert.ok(lists.THAM_QUYEN.some((e) => e.code === code), `THAM_QUYEN thiếu ${code}`);
}
assert.ok(lists.NOI_TIEP_NHAN.some((e) => e.code === 'GDS_ORG_TTPVHCC'));
assert.strictEqual(lists.NOI_TIEP_NHAN.filter((e) => e.group === 'Bộ, cơ quan ngang bộ').length, 17, 'Thiếu bộ, cơ quan ngang bộ');
assert.ok(!lists.NOI_TIEP_NHAN.some((e) => /CHINH_PHU|QUOC_HOI/.test(e.code)), 'Quốc hội, Chính phủ không phải nơi tiếp nhận');

// Mỗi "Loại thủ tục" trên giao diện phải có nhãn cho trợ lý.
const options = src.slice(src.indexOf('const fProcType'), src.indexOf("meta.procedureType || ''"));
const labels = read('src/search/search.service.ts');
const types = [...options.matchAll(/value: '([a-z_]+)', label: '([^']+)'/g)];
assert.ok(types.length >= 30, 'Thiếu loại thủ tục');
assert.ok(types.some(([, v]) => v === 'y_te'), 'Thiếu loại thủ tục y tế');
for (const [, value, label] of types) assert.ok(labels.includes(`  ${value}: '${label}',`), `search.service thiếu nhãn ${value}`);

// Chủ đề bổ sung phải giống nhau ở hai tệp SQL.
const topics = (file) => [...read(file).matchAll(/\(N?'(ADMIN|LEGAL|SCAM)',\s*N?'([A-Z0-9_]+)',\s*N?'([^']+)'\)/g)].map((m) => m.slice(1).join('|'));
const extra = topics('db/postgres/02_core_seed_and_rbac.sql');
const extraMs = new Set(topics('sql/14_Auth_Email_OTP_Va_Media.sql'));
for (const row of extraMs) assert.ok(extra.includes(row), `db/postgres/02 thiếu chủ đề ${row}`);
assert.ok(extraMs.has('ADMIN|VAN_BANG_CHUNG_CHI|Văn bằng, chứng chỉ'), 'Thiếu chủ đề Văn bằng, chứng chỉ');

// Ô tiếp nhận không được chọn sẵn Chính phủ; cơ quan khác ngoài danh sách thì vẫn giữ.
const sandbox = { window: {} };
vm.runInNewContext(src.slice(src.indexOf('const orgCodes'), src.indexOf('// Thêm một lựa chọn vào <select>')), sandbox);
const sample = [{ id: 1, code: 'CHINH_PHU' }, { id: 2, code: 'GDS_ORG_CA_XA' }, { id: 3, code: 'BHXH' }];
const offered = (id) => Array.from(sandbox.window.gdsReceivingOrgs(sample, id), (o) => o.id);
assert.deepStrictEqual(offered(1), [2], 'Chính phủ không được chọn sẵn');
assert.deepStrictEqual(offered(3), [2, 3], 'Giá trị khác đang lưu phải giữ lại');

console.log(`Danh mục cơ quan đạt: ${pg.size} mã trong SQL, tiếp nhận ${lists.NOI_TIEP_NHAN.length}, thẩm quyền ${lists.THAM_QUYEN.length}, thực hiện ${lists.THUC_HIEN.length}.`);
