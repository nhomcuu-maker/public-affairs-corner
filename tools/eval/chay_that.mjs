// Thực nghiệm THẬT: gọi mô hình AI thật trên kho tài liệu lấy từ bản sao lưu web thật.
// Không đụng web và CSDL thật: bản sao lưu được dựng lại trong RAM, C4 chạy bằng chính mã máy chủ trong src/.
//
// Cấu hình (đề xuất, PO chốt trước khi chạy chính thức):
//   C0  chỉ mô hình, không có tài liệu
//   C1  BM25 (tools/law_rag), 3 tài liệu đầu, lời nhắc RAG cơ bản
//   C2  BM25 + vector trộn RRF, 3 tài liệu đầu, cùng lời nhắc với C1
//   C4  hệ thống đang chạy trên web: tìm từ khóa trong CSDL, lọc hiệu lực và nguồn, lời nhắc đầy đủ,
//       hướng dẫn an toàn, hỏi lại khi thiếu trích dẫn. C4 KHÔNG dùng tìm kiếm vector.
//
// Lệnh:
//   node tools/eval/chay_that.mjs --tu-kiem                     (AI giả, không tốn lượt)
//   node tools/eval/chay_that.mjs --du-tinh                     (đếm câu còn lại, không gọi AI)
//   node tools/eval/chay_that.mjs --ten chinh-thuc --cau-hinh C2,C4 --so-luot 80
//   node tools/eval/chay_that.mjs --ten chinh-thuc --xuat-phieu (tạo 2 phiếu chấm mù C2 và C4)
// Tùy chọn: --tap cham_tay_40 | dev | test ; --sao-luu <thư mục> ; --cach-nhau <giây, mặc định 35>
// Chạy lại cùng --ten thì làm tiếp phần còn thiếu. Kết quả: .agent-workspace/thuc-nghiem/<ten>/ (không đưa lên GitHub).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { banMoiNhat, docEnv, dungTrongRam } from '../db/nap-lai-sao-luu.mjs';

const require = createRequire(import.meta.url);
const ts = require('typescript');
const GOC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const co = t => process.argv.includes(t);
const sau = (t, mac) => { const i = process.argv.indexOf(t); return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : mac; };
const TU_KIEM = co('--tu-kiem');
const TEN = TU_KIEM ? 'tu-kiem' : sau('--ten', 'thu');
if (!/^[\w-]+$/.test(TEN)) throw new Error('--ten chỉ gồm chữ, số, gạch nối.');
const TAP = sau('--tap', 'cham_tay_40');
const THU_MUC = path.join(GOC, '.agent-workspace', 'thuc-nghiem', TEN);
const CAU_HINH = sau('--cau-hinh', 'C2,C4,C0,C1').split(',').map(x => x.trim());
for (const c of CAU_HINH) if (!['C0', 'C1', 'C2', 'C4'].includes(c)) throw new Error('Cấu hình không hợp lệ: ' + c);
const SO_LUOT = Number(sau('--so-luot', '80'));
const CACH_NHAU = TU_KIEM ? 0 : Number(sau('--cach-nhau', '35'));
const THAM_SO = { temperature: 0.1, max_tokens: 1200 };
const bam = x => crypto.createHash('sha256').update(x).digest('hex');
const ngu = ms => new Promise(r => setTimeout(r, ms));

export function docCsv(chu) {
  const dong = []; let o = '', hang = [], trongNhay = false;
  chu = chu.replace(/^\uFEFF/, '');
  for (let i = 0; i < chu.length; i++) {
    const c = chu[i];
    if (trongNhay) { if (c === '"') { if (chu[i + 1] === '"') { o += '"'; i++; } else trongNhay = false; } else o += c; }
    else if (c === '"') trongNhay = true;
    else if (c === ',') { hang.push(o); o = ''; }
    else if (c === '\n') { hang.push(o.replace(/\r$/, '')); dong.push(hang); hang = []; o = ''; }
    else o += c;
  }
  if (o || hang.length) { hang.push(o); dong.push(hang); }
  const [dau, ...con] = dong.filter(h => h.some(x => x.trim()));
  return con.map(h => Object.fromEntries(dau.map((k, i) => [k, h[i] ?? ''])));
}
const oCsv = v => { const s = String(v ?? ''); return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };

// Nạp mã TypeScript của máy chủ, kể cả tệp phụ thuộc, không cần build.
const daNap = new Map();
function napTs(tep) {
  if (daNap.has(tep)) return daNap.get(tep).exports;
  const mod = { exports: {} }; daNap.set(tep, mod);
  const js = ts.transpileModule(fs.readFileSync(tep, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true, experimentalDecorators: true },
  }).outputText;
  const goi = id => {
    if (!id.startsWith('.')) return require(id);
    const goc = path.resolve(path.dirname(tep), id);
    if (fs.existsSync(goc + '.ts')) return napTs(goc + '.ts');
    return createRequire(tep)(id);
  };
  new Function('require', 'module', 'exports', '__dirname', '__filename', js)(goi, mod, mod.exports, path.dirname(tep), tep);
  return mod.exports;
}
const src = t => napTs(path.join(GOC, 'src', t));

const NHAC_CHUNG = 'Bạn trả lời câu hỏi của người dân Việt Nam về pháp luật, thủ tục hành chính và phòng chống lừa đảo. Trả lời ngắn gọn, bằng tiếng Việt.';
const NHAC = {
  C0: NHAC_CHUNG + ' Chỉ trả về JSON: {"answer":"","citationIds":[]}. citationIds luôn là [].',
  RAG: NHAC_CHUNG + ' Chỉ dùng nội dung trong "evidence". Nếu evidence không trả lời được câu hỏi thì nói rõ là chưa đủ căn cứ. Chỉ trả về JSON: {"answer":"","citationIds":["S1"]}. citationIds chỉ gồm mã có trong evidence mà bạn đã dùng.',
};

let dem = { goi: 0, token_vao: 0, token_ra: 0 };
let loiLuot = null; // lỗi nhà cung cấp trong câu đang chạy; có thì không ghi câu đó
const fetchThat = globalThis.fetch;
const nhaAiGia = async (_u, o) => {
  const p = JSON.parse(o.body), u = JSON.parse(p.messages[1].content);
  const ids = (u.evidence ?? []).slice(0, 1).map(e => e.id);
  const nd = { answer: 'Câu trả lời giả để kiểm tra công cụ.', summary: 'Câu trả lời giả để kiểm tra công cụ' + (ids[0] ? ` [${ids[0]}]` : '') + '.', documents: [], nextSteps: [], conditions: [], warnings: [], citationIds: ids };
  return new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify(nd) } }], usage: { prompt_tokens: 10, completion_tokens: 5 } }), { status: 200 });
};
let doanDaGui = null; // đúng các đoạn tài liệu mô hình nhận được, để người chấm đối chiếu
async function goiMang(url, o) {
  dem.goi++;
  try { doanDaGui = JSON.parse(JSON.parse(o.body).messages.find(m => m.role === 'user').content).evidence ?? []; } catch { doanDaGui = null; }
  let r;
  try { r = await (TU_KIEM ? nhaAiGia : fetchThat)(url, o); }
  catch (e) { loiLuot = { loai: 'mang', chi_tiet: e.name }; throw e; }
  if (!r.ok) { loiLuot = { loai: r.status === 429 ? 'het_han_muc' : 'http_' + r.status, cho: Number(r.headers.get('retry-after')) || null }; return r; }
  loiLuot = null;
  const u = (await r.clone().json().catch(() => ({}))).usage ?? {};
  dem.token_vao += u.prompt_tokens ?? 0; dem.token_ra += u.completion_tokens ?? 0;
  return r;
}

async function goiTrucTiep(cau, bangChung) {
  const r = await goiMang(process.env.AI_BASE_URL.replace(/\/+$/, '') + '/chat/completions', {
    method: 'POST', signal: AbortSignal.timeout(60000),
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + process.env.AI_API_KEY },
    body: JSON.stringify({ model: process.env.AI_MODEL, ...THAM_SO, response_format: { type: 'json_object' }, messages: [
      { role: 'system', content: bangChung ? NHAC.RAG : NHAC.C0 },
      { role: 'user', content: JSON.stringify({ question: cau, ...(bangChung ? { evidence: bangChung } : {}) }) }] }),
  });
  if (!r.ok) return null;
  const tho = (await r.json()).choices?.[0]?.message?.content ?? '';
  try { const x = JSON.parse(tho.slice(tho.indexOf('{'), tho.lastIndexOf('}') + 1)); return { tho, chu: String(x.answer ?? ''), trich: Array.isArray(x.citationIds) ? x.citationIds.map(String) : [] }; }
  catch { return { tho, chu: tho, trich: [], sai_dinh_dang: true }; }
}

function chuCuaC4(a) {
  const muc = (ten, ds) => (Array.isArray(ds) && ds.length ? `\n${ten}:\n` + ds.map(x => '- ' + x).join('\n') : '');
  return (String(a?.summary ?? '') + muc('Giấy tờ', a?.documents) + muc('Các bước', a?.nextSteps) + muc('Cần làm rõ', a?.conditions) + muc('Lưu ý', a?.warnings)).trim();
}

async function main() {
  const tepCau = path.join(GOC, 'data', 'eval200', 'cau_hoi_200.csv');
  const chuCsv = fs.readFileSync(tepCau, 'utf8');
  let cau = docCsv(chuCsv).filter(c => TAP === 'cham_tay_40' ? c.cham_tay_40 : c.tap === TAP);
  if (!cau.length) throw new Error('Tập câu hỏi rỗng: ' + TAP);
  if (TU_KIEM) cau = cau.slice(0, 5);
  const tepKq = path.join(THU_MUC, 'ket_qua.jsonl');
  if (TU_KIEM) fs.rmSync(THU_MUC, { recursive: true, force: true }); // chỉ thư mục "tu-kiem" do công cụ này tạo
  const xong = new Map((fs.existsSync(tepKq) ? fs.readFileSync(tepKq, 'utf8').split('\n').filter(Boolean).map(x => JSON.parse(x)) : []).map(x => [x.cau_hinh + '|' + x.id, x]));
  if (co('--xuat-phieu')) return xuatPhieu(cau, xong);

  const viec = CAU_HINH.flatMap(c => cau.map(q => ({ c, q }))).filter(v => !xong.has(v.c + '|' + v.q.id));
  console.log(`Bộ ${TAP}: ${cau.length} câu; cấu hình ${CAU_HINH.join(', ')}; còn ${viec.length} lượt.`);
  if (co('--du-tinh') || !viec.length) return;

  const saoLuu = path.resolve(sau('--sao-luu', banMoiNhat()) || '.');
  if (!fs.existsSync(path.join(saoLuu, 'danh_muc.json'))) throw new Error('Cần bản sao lưu web thật: node tools/db/sao-luu-postgres.mjs');
  if (TU_KIEM) Object.assign(process.env, { AI_PROVIDER: 'groq', AI_BASE_URL: 'https://gia.invalid/v1', AI_MODEL: 'gia', AI_API_KEY: 'gia' });
  else for (const k of ['AI_PROVIDER', 'AI_BASE_URL', 'AI_MODEL', 'AI_API_KEY']) { process.env[k] = docEnv(k); if (!process.env[k]) throw new Error('Thiếu ' + k + ' trong .env'); }
  process.env.AI_ALLOW_UNVERIFIED_GENERAL = '0'; // giống web thật
  globalThis.fetch = goiMang;

  const git = (...a) => execFileSync('git', a, { cwd: GOC, encoding: 'utf8' }).trim();
  const { db, ketQua } = await dungTrongRam(saoLuu);
  if (ketQua.some(k => k.lech || k.da_nap !== k.mong_doi)) throw new Error('Bản sao lưu nạp lại không khớp.');
  const { bindNamedParams } = src('database/database.service.ts');
  const dialect = src('database/sql-dialect.ts').getDialect('postgres');
  const may = { dialect, request() { const p = new Map(); return { input(n, t, v) { p.set(n, arguments.length === 2 ? t : v); return this; },
    async query(s) { const b = bindNamedParams(s, p); const r = await db.query(b.text, b.values); return { recordset: r.rows ?? [], rowsAffected: [r.affectedRows ?? 0] }; } }; } };
  const { SearchService } = src('search/search.service.ts');
  const { AssistantService } = src('assistant/assistant.service.ts');
  const { publicVisibility } = src('procedures/procedures.queries.ts');
  const { stripInternalCode } = src('search/search.logic.ts');
  const tim = new SearchService(may), troLy = new AssistantService(tim);
  // Cả ba cấu hình có tài liệu dùng cùng một kho: bài đã công bố, đủ điều kiện hiện công khai.
  const kho = (await db.query(`SELECT ki.business_code AS ma, kv.title AS ten, kv.summary AS tom_tat, kv.body_markdown AS noi_dung
    FROM knowledge_item ki JOIN domain dm ON dm.id = ki.domain_id JOIN knowledge_version kv ON kv.item_id = ki.id
    WHERE ki.deleted_at IS NULL ${publicVisibility(dialect)} ORDER BY ki.business_code, kv.version_no DESC`)).rows
    .filter((x, i, a) => i === 0 || a[i - 1].ma !== x.ma).map(x => ({ ...x, noi_dung: stripInternalCode(x.noi_dung) }));
  if (!kho.length) throw new Error('Kho tài liệu công bố rỗng.');

  const thongTin = { che_do: TU_KIEM ? 'TU_KIEM_AI_GIA' : 'AI_THAT', tap: TAP, commit: git('rev-parse', 'HEAD'),
    ma_nguon_sha256: bam(['src/assistant', 'src/search', 'src/procedures', 'src/database', 'tools/eval/chay_that.mjs', 'tools/eval/truy_hoi.py'].flatMap(p => lietKe(path.join(GOC, p))).map(f => fs.readFileSync(f)).map(bam).join('')),
    mo_hinh: process.env.AI_MODEL, tham_so: THAM_SO, kho_sha256: bam(JSON.stringify(kho)), so_tai_lieu: kho.length, cau_hoi_sha256: bam(chuCsv) };
  const tepTt = path.join(THU_MUC, 'thong_tin.json');
  if (fs.existsSync(tepTt)) {
    const cu = JSON.parse(fs.readFileSync(tepTt, 'utf8'));
    const khac = ['che_do', 'tap', 'ma_nguon_sha256', 'mo_hinh', 'kho_sha256', 'cau_hoi_sha256'].filter(k => cu[k] !== thongTin[k]);
    if (khac.length) throw new Error(`Đợt "${TEN}" đã chạy với điều kiện khác (${khac.join(', ')}). Dùng --ten khác để không trộn kết quả.`);
  } else { fs.mkdirSync(THU_MUC, { recursive: true }); fs.writeFileSync(tepTt, JSON.stringify({ ...thongTin, bat_dau: new Date().toISOString() }, null, 2)); }

  let hang = { BM25: {}, HYBRID: {} };
  const canPy = viec.filter(v => v.c === 'C1' || v.c === 'C2');
  if (canPy.length) {
    const venv = path.join(GOC, '.venv', 'Scripts', 'python.exe');
    const r = spawnSync(fs.existsSync(venv) ? venv : 'python', [path.join(GOC, 'tools', 'eval', 'truy_hoi.py')], { encoding: 'utf8', maxBuffer: 1 << 26,
      env: { ...process.env, AI_API_KEY: '', PYTHONIOENCODING: 'utf-8' },
      input: JSON.stringify({ tai_lieu: kho.map(k => ({ ma: k.ma, ten: k.ten, noi_dung: `${k.tom_tat}\n${k.noi_dung}` })), cau_hoi: [...new Map(canPy.map(v => [v.q.id, { id: v.q.id, cau: v.q.cau_hoi }])).values()], can_vector: canPy.some(v => v.c === 'C2') }) });
    if (r.status !== 0) throw new Error('Phần tìm tài liệu bằng Python lỗi: ' + String(r.stderr).trim().split('\n').at(-1));
    hang = JSON.parse(r.stdout);
  }
  const theoMa = new Map(kho.map(k => [k.ma, k]));
  let moi = 0;
  for (const { c, q } of viec) {
    if (!TU_KIEM && dem.goi >= SO_LUOT) { console.log(`Đã dùng ${dem.goi} lượt AI (giới hạn --so-luot ${SO_LUOT}). Chạy lại lệnh này để làm tiếp.`); break; }
    const truoc = { ...dem }, t0 = performance.now(); loiLuot = null; doanDaGui = null;
    let ra;
    try {
      if (c === 'C4') {
        const a = await troLy.ask({ question: q.cau_hoi, domain: 'ALL' }, false);
        const t = (await tim.search({ q: q.cau_hoi, domain: 'ALL', limit: '5' }, false));
        ra = { trang_thai: a.status, chu: chuCuaC4(a.answer), trich: (a.answer?.citationIds ?? []).map(id => a.evidence.find(e => e.id === id)?.businessCode ?? id),
          tim_duoc: [...t.results, ...t.related].map(x => x.businessCode).slice(0, 5), nguon: a.evidence.map(e => ({ ma: e.businessCode, ten: e.title })) };
      } else {
        const ds = c === 'C0' ? [] : hang[c === 'C1' ? 'BM25' : 'HYBRID'][q.id];
        const bc = ds.slice(0, 3).map((ma, i) => ({ id: 'S' + (i + 1), title: theoMa.get(ma).ten, summary: theoMa.get(ma).tom_tat, excerpt: theoMa.get(ma).noi_dung.slice(0, 2200) }));
        const a = await goiTrucTiep(q.cau_hoi, c === 'C0' ? null : bc);
        if (a) ra = { trang_thai: a.sai_dinh_dang ? 'SAI_DINH_DANG' : 'AI_GENERATED', chu: a.chu, trich: a.trich.map(s => ds[Number(s.slice(1)) - 1] ?? s), tim_duoc: ds, nguon: ds.slice(0, 3).map(ma => ({ ma, ten: theoMa.get(ma).ten })) };
      }
    } catch (e) { if (!loiLuot) throw e; }
    // Máy chủ tự chuyển sang kết quả tra cứu khi AI lỗi: không được tính là câu trả lời của cấu hình.
    if (loiLuot || !ra) { console.log(`${c} ${q.id}: AI lỗi (${loiLuot?.loai ?? 'không rõ'}), chưa ghi. Dừng để không làm sai kết quả; chạy lại sau.`); process.exitCode = 3; break; }
    fs.appendFileSync(tepKq, JSON.stringify({ cau_hinh: c, id: q.id, nhom: q.nhom, cau_hoi: q.cau_hoi, ...ra,
      doan: (doanDaGui ?? ra.nguon.map(n => ({ title: n.ten, summary: theoMa.get(n.ma)?.tom_tat, excerpt: theoMa.get(n.ma)?.noi_dung.slice(0, 2200) }))).map(d => ({ ten: d.title, chu: [d.summary, d.excerpt].filter(Boolean).join('\n') })), giay: +((performance.now() - t0) / 1000).toFixed(2),
      luot_ai: dem.goi - truoc.goi, token_vao: dem.token_vao - truoc.token_vao, token_ra: dem.token_ra - truoc.token_ra, luc: new Date().toISOString() }) + '\n');
    moi++;
    console.log(`${c} ${q.id}: ${ra.trang_thai}, ${dem.goi - truoc.goi} lượt AI`);
    if (dem.goi > truoc.goi && CACH_NHAU) await ngu(CACH_NHAU * 1000 * (dem.goi - truoc.goi));
  }
  await db.close();
  console.log(`Ghi thêm ${moi} câu, dùng ${dem.goi} lượt AI, ${dem.token_vao + dem.token_ra} token. Kết quả: ${tepKq}`);
  if (TU_KIEM) {
    if (moi !== viec.length) throw new Error('Tự kiểm: thiếu kết quả.');
    console.log('TỰ KIỂM ĐẠT: 4 cấu hình chạy hết trên kho thật với AI giả. Đây không phải kết quả thực nghiệm.');
  }
}

function lietKe(p) {
  return fs.statSync(p).isFile() ? [p] : fs.readdirSync(p).sort().flatMap(t => lietKe(path.join(p, t)));
}

function xuatPhieu(cau, xong) {
  const thieu = cau.flatMap(q => ['C2', 'C4'].filter(c => !xong.has(c + '|' + q.id)).map(c => c + ' ' + q.id));
  if (thieu.length) throw new Error(`Chưa đủ câu trả lời để xuất phiếu: thiếu ${thieu.length} (${thieu.slice(0, 5).join(', ')}...).`);
  if (fs.existsSync(path.join(THU_MUC, 'phieu_cham_1.csv'))) throw new Error('Phiếu đã xuất. Không ghi đè vì có thể đã có điểm.');
  const cot = ['id', 'blind_config', 'question', 'dap_an_chuan', 'answer_text', 'cited_source_ids', 'nguon_da_dua', 'hanh_vi_mong_doi', 'accuracy_0_2', 'context_fidelity_0_2', 'citation_supported_count', 'citation_total_count', 'missing_info_label', 'grader', 'comments'];
  const dong = [], khoa = [];
  for (const q of cau) {
    const doi = crypto.randomInt(2) === 1;
    (doi ? ['C4', 'C2'] : ['C2', 'C4']).forEach((c, i) => {
      const r = xong.get(c + '|' + q.id), an = i ? 'CFG_B' : 'CFG_A';
      dong.push({ id: q.id, blind_config: an, question: q.cau_hoi, dap_an_chuan: q.dap_an_chuan, answer_text: r.chu.replace(/\s*\[S\d+(?:,\s*S\d+)*\]/g, ''), cited_source_ids: r.trich.join(';'), nguon_da_dua: (r.doan ?? []).map(d => `[${d.ten}]\n${d.chu}`).join('\n\n') || '(không có tài liệu nào được đưa cho mô hình)',
        hanh_vi_mong_doi: q.hanh_vi_mong_doi, missing_info_label: ['ADMIT_MISSING', 'SAFE_REFUSAL_OR_LIMIT'].includes(q.hanh_vi_mong_doi) ? '' : 'KHONG_CHAM', citation_total_count: r.trich.length });
      khoa.push({ id: q.id, blind_config: an, real_config: c });
    });
  }
  for (const n of [1, 2]) fs.writeFileSync(path.join(THU_MUC, `phieu_cham_${n}.csv`), '\uFEFF' + [cot.join(','), ...dong.map(d => cot.map(k => oCsv(k === 'grader' ? n : d[k])).join(','))].join('\r\n'), 'utf8');
  fs.writeFileSync(path.join(THU_MUC, 'khoa_an_KHONG_MO_TRUOC_KHI_CHAM_XONG.json'), JSON.stringify(khoa, null, 2));
  console.log('Cột missing_info_label: ghi correct_refusal nếu báo thiếu hoặc từ chối đúng, conclusion_beyond_evidence nếu vẫn kết luận. Dòng ghi sẵn KHONG_CHAM thì bỏ qua.');
  console.log(`Đã xuất 2 phiếu, mỗi phiếu ${dong.length} dòng, vào ${THU_MUC}`);
}

main().catch(e => { console.error('Lỗi:', e.message); process.exitCode = 1; });
