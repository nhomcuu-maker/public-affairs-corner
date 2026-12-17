'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

const root = path.resolve(__dirname, '..');
const src = fs.readFileSync(path.join(root, 'src/search/search.logic.ts'), 'utf8');
const compiled = ts.transpileModule(src, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
  fileName: 'search.logic.ts',
  reportDiagnostics: true,
});
assert.equal(compiled.diagnostics.filter((d) => d.category === ts.DiagnosticCategory.Error).length, 0);

const mod = { exports: {} };
vm.runInNewContext(compiled.outputText, { exports: mod.exports, module: mod }, { filename: 'search.logic.test.js' });
const { NORMALIZER_DICT, normalizeSurface, normalizeForSearch, analyze } = mod.exports;

const dictSize = Object.keys(NORMALIZER_DICT).length;
assert.ok(dictSize >= 150, `Dictionary must have >= 150 entries, got ${dictSize}`);
console.log(`DICT_SIZE=${dictSize} (>= 150 PASS)`);

// >= 80 ca lỗi (90 ca): sai chính tả, thiếu dấu, viết tắt, teencode
const ERROR_CASES = [
  // Viết tắt (30 ca)
  ['bhxh tinh ntn', 'bao hiem xa hoi'],
  ['cap lai the bhyt', 'bao hiem y te'],
  ['ho so huong bhtn', 'bao hiem that nghiep'],
  ['lam cccd o dau', 'can cuoc cong dan'],
  ['doi cmnd sang cccd', 'chung minh nhan dan'],
  ['nop ho so tai ubnd', 'uy ban nhan dan'],
  ['cham dut hdld trai luat', 'hop dong lao dong'],
  ['tra cuu tthc cu tru', 'thu tuc hanh chinh'],
  ['nop qua cong dvc', 'dich vu cong'],
  ['dvcqg co ho tro ko', 'dich vu cong quoc gia'],
  ['xin cap gcn qsdd', 'giay chung nhan quyen su dung dat'],
  ['lam sdd mat bao lau', 'so do'],
  ['tra cuu mst tncn', 'ma so thue thu nhap ca nhan'],
  ['bi lua chuyen vao stk la', 'so tai khoan'],
  ['bi lua ck qua ngan hang', 'chuyen khoan'],
  ['thu tuc doi gplx', 'giay phep lai xe'],
  ['xin gpxd nha o', 'giay phep xay dung'],
  ['dkkd ho kinh doanh', 'dang ky kinh doanh'],
  ['khieu nai len ldtbxh', 'lao dong thuong binh va xa hoi'],
  ['gia danh csgt goi dien', 'canh sat giao thong'],
  ['gia danh vks doa bat', 'vien kiem sat'],
  ['bao tin cho ca phuong', 'cong an'],
  ['o tphcm nop o dau', 'thanh pho ho chi minh'],
  ['tro cap asxh hang thang', 'an sinh xa hoi'],
  ['doi tuong btxh', 'bao tro xa hoi'],
  ['xac nhan hktt', 'ho khau thuong tru'],
  ['dang ky kt3', 'tam tru'],
  ['doi sdt tren vneid', 'so dien thoai'],
  ['lua dao qua mxh', 'mang xa hoi'],
  ['tra cuu vbpl moi', 'van ban phap luat'],

  // Teencode & chat (30 ca)
  ['co dc huong ko', 'duoc'],
  ['k biet lam ntn', 'khong'],
  ['hok bit nop o dau', 'khong biet'],
  ['hem co giay to co dc k', 'khong'],
  ['hong thay kq dau', 'khong'],
  ['mn oi cho tui hoi', 'moi nguoi'],
  ['mng giup mik vs', 'moi nguoi'],
  ['lam sao z mn', 'vay'],
  ['zay co bi sao k', 'vay'],
  ['nop giay to j v', 'gi'],
  ['mun lam thu tuc khai sinh', 'muon'],
  ['mún dk tam tru lun', 'muon'],
  ['tui bi mat the bhyt r', 'toi'],
  ['mik vua lo gui otp rui', 'minh'],
  ['ngta goi dien doi tien', 'nguoi ta'],
  ['phi cap lai bn tien', 'bao nhieu'],
  ['tgian giai quyet bnhiu ngay', 'thoi gian'],
  ['nhiu giay to wa', 'nhieu'],
  ['tui cx bi lua giong v', 'cung'],
  ['cg k ro nua', 'cung'],
  ['tl dum tui cau nay', 'tra loi'],
  ['rep ho mik vs', 'tra loi'],
  ['tvan thu tuc dat dai', 'tu van'],
  ['ktra giay to dum', 'kiem tra'],
  ['xly nhanh nhe', 'xu ly'],
  ['gquyet trong ngayy dc k', 'giải quyet'.replace('ả', 'a')],
  ['đg can cap lai cccd', 'dang'],
  ['trc khi nop hs can j', 'truoc'],
  ['chx co so do co xay nha dc k', 'chua'],
  ['lh cty doi tien luong', 'lien he cong ty'],

  // Thiếu dấu & sai chính tả / lỗi gõ Telex (30 ca)
  ['thuc tuc dang ky thuong tru', 'thu tuc'],
  ['thutuc cap lai the can cuoc', 'thu tuc'],
  ['ho soe xin tro cap that nghiep', 'ho so'],
  ['giay to tuy than can nhung gi', 'giay to'],
  ['dang ky thuongtru o dau', 'thuong tru'],
  ['tamtru can giay to gi', 'tam tru'],
  ['cap lai cancuoc cong dan', 'can cuoc'],
  ['trich luc hotich o xa', 'ho tich'],
  ['dang ky khaisinh cho con', 'khai sinh'],
  ['thu tuc kethon can gi', 'ket hon'],
  ['lam hochieu pho thong', 'ho chieu'],
  ['sang ten datdai mat bao lau', 'dat dai'],
  ['cap sodo lan dau', 'so do'],
  ['xin giay phep xaydung', 'xay dung'],
  ['chuyen truong giaoduc', 'giao duc'],
  ['khieu nai luat laodong', 'lao dong'],
  ['che do thaisan huong bao lau', 'thai san'],
  ['huong tro cap thatnghiep', 'that nghiep'],
  ['trocap cho nguoi ngheo', 'tro cap'],
  ['canh bao luadao qua dien thoai', 'lua dao'],
  ['maodanh can bo bao hiem', 'mao danh'],
  ['giadanh nhan vien ngan hang', 'gia danh'],
  ['lo matkhau va ma otp', 'mat khau'],
  ['khoa taikhoan ngan hang ngay', 'tai khoan'],
  ['bi lua chuyentien qua app', 'chuyen tien'],
  ['chuyenkhoan nham cho ke gian', 'chuyen khoan'],
  ['bao cao len congan phuong', 'cong an'],
  ['goi hotline nganhang khoa the', 'ngan hang'],
  ['bao hime y te het han', 'bao hiem'],
  ['doi tien luowng bi no', 'tien luong'],
];

assert.ok(ERROR_CASES.length >= 80, `Need >= 80 error cases, got ${ERROR_CASES.length}`);
let passedErr = 0;
for (const [input, expected] of ERROR_CASES) {
  const out = normalizeForSearch(input);
  assert.ok(out.includes(expected), `Failed error case "${input}" -> "${out}" (expected "${expected}")`);
  passedErr++;
}
console.log(`ERROR_CASES: ${passedErr}/${ERROR_CASES.length} PASSED (100%)`);

// Kiểm tra thêm analyze() nhận đúng intent cho câu viết tắt/teencode/sai chính tả
assert.equal(analyze('mik lo gui otp cho ngta rui ntn').intent, 'SAFETY');
assert.equal(analyze('thuc tuc dk bhyt ntn').intent, 'PROCEDURE');
assert.equal(analyze('co dc huong bhtn ko').intent, 'BENEFIT');

// Câu viết đúng KHÔNG bị đổi
const CORRECT_SENTENCES = [
  'Tôi muốn đăng ký thường trú ở đâu?',
  'Thủ tục cấp lại thẻ căn cước công dân cần giấy tờ gì?',
  'Người lao động bị nợ tiền lương phải khiếu nại ở cơ quan nào?',
  'Điều kiện hưởng chế độ thai sản theo quy định hiện hành là gì?',
  'Cách tra cứu quyền lợi khám chữa bệnh bảo hiểm y tế đúng tuyến.',
  'Tôi vừa chuyển tiền cho người lạ giả danh công an thì phải làm gì?',
  'Cơ quan nào tiếp nhận hồ sơ đăng ký khai sinh và kết hôn?',
  'Thủ tục xin cấp giấy chứng nhận quyền sử dụng đất gồm những gì?',
  'Xin giấy phép xây dựng nhà ở riêng lẻ mất bao lâu?',
  'Hồ sơ chuyển trường cho học sinh cần chuẩn bị những giấy tờ nào?',
  'Điều kiện hưởng trợ giúp xã hội hàng tháng cho người cao tuổi.',
  'Làm sao để khóa thẻ ngân hàng khi bị lộ mã xác thực?',
  'Mức hưởng trợ cấp thất nghiệp tối đa hiện nay là bao nhiêu?',
  'Đăng ký tạm trú trực tuyến có cần xác nhận của chủ nhà không?',
  'Thời hạn giải quyết cấp đổi hộ chiếu phổ thông là mấy ngày?',
  'Quy định về hợp đồng lao động và trợ cấp thôi việc mới nhất.',
  'Tra cứu quy hoạch đô thị và nông thôn ở cơ quan nào?',
  'Hỗ trợ chi phí học tập cho học sinh thuộc hộ nghèo.',
  'Cảnh báo thủ đoạn mạo danh nhân viên ngân hàng qua điện thoại.',
  'Kiểm tra tình trạng hiệu lực của văn bản quy phạm pháp luật.',
];

let preserved = 0;
for (const s of CORRECT_SENTENCES) {
  const out = normalizeSurface(s);
  assert.equal(out, s, `Correct sentence was altered:\n  in : ${s}\n  out: ${out}`);
  preserved++;
}
console.log(`CORRECT_SENTENCES_PRESERVED: ${preserved}/${CORRECT_SENTENCES.length} PASSED (100%)`);
