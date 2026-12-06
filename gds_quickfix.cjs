'use strict';
// Goc Dan Sinh safety/relevance hotfix. Run from project root with: node gds_quickfix.cjs
const fs = require('node:fs');
const path = require('node:path');
const root = process.cwd();
const triagePath = path.join(root, 'src/assistant/assistant.triage.ts');
const servicePath = path.join(root, 'src/assistant/assistant.service.ts');
for (const p of [triagePath, servicePath]) if (!fs.existsSync(p)) throw new Error('Khong tim thay: ' + p);
let triage = fs.readFileSync(triagePath, 'utf8');
let service = fs.readFileSync(servicePath, 'utf8');
const tag = 'GDS_QUICKFIX_20261027';
if (triage.includes(tag)) { console.log('Ban va da duoc ap dung. Khong can chay lai.'); process.exit(0); }
function once(text, search, replacement, label) {
  const pos = text.indexOf(search);
  if (pos < 0 || text.indexOf(search, pos + search.length) >= 0) throw new Error('Khong tim thay dung 1 vi tri: ' + label + '. Chua sua file nao.');
  return text.slice(0,pos) + replacement + text.slice(pos + search.length);
}
triage = once(triage,
  `  if (recentScam && q.length < 75 && /^(?:qua|chuyen|vao|toi|moi|khong|tui|luc|hom|ngay|mot|hai|ba|\\d)/.test(q))`,
  `  if (recentScam && q.length < 45 && /^(?:qua|chuyen khoan|vao|luc|hom|ngay|so tien|tai khoan|qua facebook|qua zalo)\\b/.test(q))`,
  'scam follow-up');

// Apply relevance to external reference records as well as scam records, not only SCAM.
triage = once(triage,
  `  if (evidence.domain !== 'SCAM') return true;`,
  `  // ${tag}: external catalog must match the user's real topic, not just common words.
  if (evidence.domain !== 'SCAM') {
    if (evidence.sourceStatus !== 'reference_not_verified_in_sql') return true;
    const q = fold(question);
    const about = fold([evidence.title, evidence.summary].join(' '));
    const intents: Array<[RegExp, RegExp]> = [
      [/\\b(?:that nghiep|nghi viec|bhtn)\\b/, /\\b(?:that nghiep|nghi viec|bhtn)\\b/],
      [/\\b(?:tam tru|thuong tru|cu tru|chuyen cho o|chuyen noi o)\\b/, /\\b(?:tam tru|thuong tru|cu tru|noi o)\\b/],
      [/\\b(?:khai sinh|giay khai sinh)\\b/, /\\bkhai sinh\\b/],
      [/\\b(?:ket hon|giay dang ky ket hon)\\b/, /\\bket hon\\b/],
      [/\\b(?:can cuoc|cccd)\\b/, /\\b(?:can cuoc|cccd)\\b/],
      [/\\b(?:bao hiem y te|bhyt)\\b/, /\\b(?:bao hiem y te|bhyt)\\b/],
      [/\\b(?:dat dai|quyen su dung dat|so do|nha dat)\\b/, /\\b(?:dat dai|quyen su dung dat|so do|nha dat)\\b/],
      [/\\b(?:mai tang|khai tu|tu tuat)\\b/, /\\b(?:mai tang|khai tu|tu tuat)\\b/],
    ];
    for (const [questionTopic, sourceTopic] of intents) {
      if (questionTopic.test(q) && !sourceTopic.test(about)) return false;
    }
    // Protect against a linked but irrelevant sub-procedure.
    if (/\\b(?:mat the|mat bao hiem|cap lai)\\b/.test(q) && /\\btre em duoi 6 tuoi\\b/.test(about)) return false;
    if (/\\b(?:ban sao|trich luc)\\b/.test(q) && /\\bket hon\\b/.test(about) && !/\\b(?:ban sao|trich luc)\\b/.test(about)) return false;
    const stop = new Set('toi ban minh co the nao lam gi can muon hoi xin la duoc khong nhu the o tai o dau khi cho ve tren truoc sau hay phai va cua nhung cac thu tuc ho so giay to dang ky tim hieu thong tin quan trong lien quan'.split(' '));
    const tokens = [...new Set(q.split(/\\s+/).filter(w => w.length >= 3 && !stop.has(w)))];
    const words = new Set(about.split(/\\s+/));
    const matched = tokens.filter(t => words.has(t));
    return matched.length >= 2 && matched.length / Math.max(tokens.length, 1) >= 0.4;
  }`,
  'external relevance');

triage = once(triage,
  `const OUT_SCOPE =`,
  `// ${tag}: ordinary citizen questions should not be dismissed for missing a fixed keyword.
const CITIZEN_EXTRA = /(?:mat the|mat giay to|cap lai|ban sao|trich luc|no luong|bi no luong|chua tra luong|thu phi|tien dien|tien nuoc|mat dien|mat nuoc|day dien|rac thai|dot rac|tien hoc|hoc sinh|hoc nghe|tuyen sinh|lop mot|lop 1|tre bi bao hanh|bao hanh|bat nat|bao ve tre em|tro giup|ho tro|ho ngheo|can ngheo|nguoi khuyet tat|nguoi cao tuoi|dich vu y te|dong bao hiem|phong tro|tien coc|chu tro|via he|tran chap|lan chiem|phan anh|bao tin|bao cao|gop y|nguy hiem|khac phuc|hoa giai|boi thuong|bi de doa|anh rieng tu|gia dinh kho khan|dien thoai thong minh|ho so bi tra|qua ngay hen)/;
const OUT_SCOPE =`,
  'scope extension');
triage = once(triage,
  `if (IN_SCOPE.test(q) || CITIZEN_TOPICS.test(q)) return 'IN_SCOPE';`,
  `if (IN_SCOPE.test(q) || CITIZEN_TOPICS.test(q) || CITIZEN_EXTRA.test(q)) return 'IN_SCOPE';`,
  'scope check');
triage = once(triage,
  `return q.split(' ').length >= 5 ? 'OUT_OF_SCOPE' : 'CLARIFY_SCOPE';`,
  `return 'CLARIFY_SCOPE'; // Ambiguous citizen query: ask, don't incorrectly reject.`,
  'scope default');

// Limited first aid in clearly high-risk situations; never claim a legal entitlement.
triage = once(triage,
  `export function routeScope(question: string, history: string[] = []): ScopeRoute {`,
  `// ${tag}: immediate non-legal safety directions for narrowly identifiable emergencies.
export function citizenEmergencyFirstAid(question: string): AssistantAnswer | null {
  const q = fold(question);
  const response = (summary: string, nextSteps: string[]): AssistantAnswer => ({
    summary, nextSteps, conditions: [], warnings: ['Nếu có nguy hiểm trực tiếp, ưu tiên bảo vệ an toàn và liên hệ dịch vụ khẩn cấp tại địa phương.'], citationIds: [],
  });
  if (/(?:co giat|bat tinh|kho tho|khong tho duoc)/.test(q)) return response(
    'Đây có thể là tình huống cấp cứu. Hãy gọi cấp cứu 115 hoặc đến cơ sở y tế gần nhất ngay.',
    ['Không trì hoãn để tìm hồ sơ hay quy định.', 'Nếu người bệnh co giật, tránh vật cứng xung quanh, không ghì giữ và không đặt đồ vật vào miệng.']);
  if (/(?:day dien.*(?:dut|roi)|dien giat|day dien tran)/.test(q)) return response(
    'Có nguy cơ điện giật. Không đến gần hay chạm vào dây điện hoặc nước gần dây điện.',
    ['Giữ người khác tránh xa khu vực.', 'Báo ngay đơn vị điện lực và lực lượng cứu hộ theo kênh chính thức; không tự đấu nối.']);
  if (/(?:mui gas|ro ri gas|binh gas.*(?:xi|ro))/.test(q)) return response(
    'Nghi rò rỉ gas là tình huống nguy hiểm: hãy ra khỏi khu vực ngay.',
    ['Không bật/tắt công tắc điện, dùng lửa hoặc tạo tia lửa.', 'Từ nơi an toàn, gọi lực lượng cứu hỏa 114 và đơn vị cung cấp gas.']);
  if (/(?:chay nha|chay chung cu|chay.*tang|co dam chay)/.test(q)) return response(
    'Có nguy cơ cháy: di chuyển khỏi khu vực nguy hiểm theo lối thoát an toàn và gọi 114.',
    ['Không sử dụng thang máy khi thoát khỏi đám cháy.', 'Nếu lối thoát bị khói/lửa chặn, tìm vị trí an toàn và báo vị trí cho lực lượng cứu hộ.']);
  if (/(?:cho can|meo can|dong vat.*can)/.test(q)) return response(
    'Vết động vật cắn, kể cả vết nhỏ, cần được cơ sở y tế đánh giá sớm về nguy cơ nhiễm trùng và bệnh dại.',
    ['Rửa kỹ vết thương dưới vòi nước với xà phòng nếu có thể.', 'Đến cơ sở y tế sớm để được đánh giá và tư vấn dự phòng phù hợp.']);
  if (/(?:dang bi.*(?:danh|bao hanh)|bi bao hanh|tre.*bi bao hanh|de doa.*(?:tung anh|dua tien|ep))/.test(q)) return response(
    'Ưu tiên rời khỏi nơi nguy hiểm và tìm người/cơ quan có thể bảo vệ bạn, thay vì đối đầu trực tiếp.',
    ['Liên hệ công an 113 khi có nguy hiểm tức thời; với trẻ em có thể liên hệ tổng đài bảo vệ trẻ em 111.', 'Giữ bằng chứng nếu an toàn, không chuyển tiền theo lời đe dọa.']);
  return null;
}
export function routeScope(question: string, history: string[] = []): ScopeRoute {`,
  'emergency triage');

service = once(service,
  `evidenceMatchesQuestion, financialEmergencyFirstAid, otpFirstAid,`,
  `citizenEmergencyFirstAid, evidenceMatchesQuestion, financialEmergencyFirstAid, otpFirstAid,`,
  'service import');
service = once(service,
  `    const scope = routeScope(safeQuestion, recent);`,
  `    const citizenEmergency = citizenEmergencyFirstAid(safeQuestion);
    if (citizenEmergency) return {
      mode: staff ? 'STAFF_DRAFT_PREVIEW' : 'PUBLISHED_ONLY', status: 'SAFETY_GUIDANCE',
      modelActive: false, intent: 'SAFETY', urgentSafety: true,
      missingInformation: [], evidence: [], links: [], answer: citizenEmergency,
      disclaimer: 'Hướng dẫn an toàn ban đầu, không thay thế cơ quan cứu hộ hoặc nhân viên y tế.',
    };
    const scope = routeScope(safeQuestion, recent);`,
  'service emergency hook');
// Don't waste Ollama calls where external references will always be blocked.
service = once(service,
  `    // Lack of published evidence is NOT a reason to suppress the real model.`,
  `    // ${tag}: reference-only evidence cannot support freeform official legal guidance.
    // Return the grounded fallback *before* calling slow Ollama (the old guard below remains defensive).
    if (evidence.length && evidence.every(e => e.sourceStatus === 'reference_not_verified_in_sql')) {
      return { ...base, status: 'RETRIEVAL_ONLY', answer: fallback, modelActive: false,
        notice: 'Đã tìm thấy liên kết tham khảo liên quan nhưng chưa kiểm duyệt trong SQL; vui lòng kiểm tra tại nguồn.' };
    }
    // Lack of published evidence is NOT a reason to suppress the real model.`,
  'early external guard');
// Save only after all replacements have succeeded; keep exact original backups.
const stamp = new Date().toISOString().replace(/[:.]/g,'-');
for (const [p, content] of [[triagePath,triage],[servicePath,service]]) {
  fs.copyFileSync(p, `${p}.before-gds-quickfix-${stamp}.bak`);
  fs.writeFileSync(p, content, 'utf8');
}
console.log('Da sua 2 file, co backup:', stamp);
console.log('Chay: npm run build; npm run test:assistant; npm run test:assistant-mock');
console.log('Chay them: node tools/test-ai-intent.cjs; node tools/test-domain-assistant.cjs');
