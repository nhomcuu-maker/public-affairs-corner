/**
 * Dựng phần "hướng dẫn có cấu trúc" đi kèm câu trả lời: chỉ chép từ các dòng có nhãn của tài liệu đã công bố
 * và bảng căn cứ pháp lý trong cơ sở dữ liệu. Không dùng mô hình AI, nên không tự thêm thông tin.
 */
import { fold } from '../search/search.logic';
import type { AssistantEvidence } from './assistant.logic';
import { detectFocus, focusSections } from './question-focus';

export type AnswerType = 'LEGAL' | 'PROCEDURE' | 'SCAM' | 'POLICY';
export type GuideSection = { key: string; title: string; items: string[]; ordered?: boolean; tone?: 'warning' };
export type LegalBasis = { documentNumber: string; title: string; issuer: string; status: string; effectiveFrom: string; provisions: string[] };
export type AnswerGuide = {
  type: AnswerType; title: string; urgency?: string;
  sections: GuideSection[]; legalBasis: LegalBasis[]; followUps: string[];
};

const VALIDITY: Record<string, string> = {
  con_hieu_luc: 'Còn hiệu lực', het_hieu_luc: 'Hết hiệu lực', het_hieu_luc_mot_phan: 'Hết hiệu lực một phần',
  ngung_hieu_luc: 'Ngưng hiệu lực', chua_hieu_luc: 'Chưa có hiệu lực', chua_xac_dinh: 'Chưa xác định tình trạng hiệu lực',
};
const RELATION: Record<string, string> = {
  sua_doi: 'sửa đổi', bo_sung: 'bổ sung', thay_the: 'thay thế', thay_the_mot_phan: 'thay thế một phần', bai_bo_mot_phan: 'bãi bỏ một phần',
};

const POLICY_WORDS = /(?:tro cap|bao hiem|an sinh|ho ngheo|can ngheo|thai san|huu tri|tu tuat|mai tang|ho tro|che do|quyen loi|duoc huong|mien giam|nguoi cao tuoi|khuyet tat)/;
const PROCEDURE_WORDS = /(?:thu tuc|ho so|giay to|dang ky|nop|xin cap|cap lai|cap doi|le phi|lam o dau|nop o dau)/;

export function answerType(question: string, domain?: string): AnswerType {
  const q = fold(question);
  if (domain === 'SCAM') return 'SCAM';
  // "Điều kiện hưởng trợ cấp..." là hỏi chính sách dù bài tìm được là một thủ tục.
  if (domain === 'ADMIN') return POLICY_WORDS.test(q) && /(?:dieu kien huong|duoc huong|muc huong|quyen loi)/.test(q) ? 'POLICY' : 'PROCEDURE';
  if (POLICY_WORDS.test(q)) return 'POLICY';
  return PROCEDURE_WORDS.test(q) && domain !== 'LEGAL' ? 'PROCEDURE' : 'LEGAL';
}

/** Gom các dòng "[Nhãn] nội dung"; dòng không nhãn nối vào nhãn trước; sau "[Nội dung]" là thân tài liệu. */
export function parseLabelled(excerpt: string): { fields: Array<{ label: string; value: string }>; body: string[] } {
  const fields: Array<{ label: string; value: string }> = [];
  const body: string[] = [];
  let inBody = false;
  for (const raw of String(excerpt || '').split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    if (line === '[Nội dung]') { inBody = true; continue; }
    const m = inBody ? null : line.match(/^\[([^\]]{2,60})\]\s*(.*)$/);
    if (m) fields.push({ label: m[1], value: m[2].trim() });
    else if (!inBody && fields.length) fields[fields.length - 1].value += ` ${line}`;
    else body.push(line);
  }
  return { fields, body };
}

export function legalBasisOf(excerpt: string): LegalBasis[] {
  const { fields } = parseLabelled(excerpt);
  const out: LegalBasis[] = fields.filter(f => f.label === 'Văn bản căn cứ').map(f => {
    const [documentNumber = '', title = '', issuer = '', status = '', effectiveFrom = ''] = f.value.split(' | ').map(x => x.trim());
    return { documentNumber, title, issuer, status: VALIDITY[status] ?? status, effectiveFrom: /^\d{4}-\d{2}-\d{2}$/.test(effectiveFrom) ? effectiveFrom : '', provisions: [] };
  }).filter(x => x.documentNumber);
  for (const f of fields.filter(x => x.label === 'Điều khoản')) {
    const [label, number] = f.value.split(' của ');
    out.find(x => x.documentNumber === number?.trim())?.provisions.push(label.trim());
  }
  return out;
}

type SectionSpec = { key: string; title: string; labels: RegExp; ordered?: boolean; tone?: 'warning' };
const S = (key: string, title: string, labels: RegExp, extra: Partial<SectionSpec> = {}): SectionSpec => ({ key, title, labels, ...extra });

const SPECS: Record<AnswerType, SectionSpec[]> = {
  PROCEDURE: [
    S('audience', 'Đối tượng và điều kiện thực hiện', /^(?:Đối tượng thực hiện|Điều kiện thực hiện|Điều kiện)$/),
    S('documents', 'Hồ sơ cần chuẩn bị', /^(?:Giấy tờ|Giấy tờ phải nộp|Giấy tờ phải xuất trình|Lưu ý giấy tờ phải nộp|Lưu ý giấy tờ phải xuất trình)$/),
    S('steps', 'Trình tự thực hiện', /^Bước \d+$/, { ordered: true }),
    S('office', 'Cơ quan tiếp nhận và cách nộp', /^(?:Cơ quan|Cấp thực hiện|Cách thức thực hiện)$/),
    S('time', 'Thời hạn giải quyết', /^Thời hạn$/),
    S('fee', 'Phí và lệ phí', /^Lệ phí$/),
    S('result', 'Kết quả nhận được', /^(?:Kết quả|Kết quả giải quyết)$/),
    S('basis', 'Căn cứ ghi trong thủ tục', /^Căn cứ pháp lý - /),
  ],
  POLICY: [
    S('audience', 'Đối tượng thụ hưởng', /^Đối tượng thực hiện$/),
    S('conditions', 'Điều kiện hưởng', /^(?:Điều kiện|Điều kiện thực hiện)$/),
    S('entitlement', 'Quyền lợi được nhận', /^Quyền lợi$/),
    S('documents', 'Hồ sơ cần chuẩn bị', /^(?:Giấy tờ|Giấy tờ phải nộp)$/),
    S('steps', 'Thủ tục thực hiện', /^(?:Bước \d+|Hướng dẫn|Cách thức thực hiện)$/, { ordered: true }),
    S('office', 'Cơ quan giải quyết', /^Cơ quan$/),
    S('time', 'Thời hạn giải quyết', /^Thời hạn$/),
    S('basis', 'Căn cứ ghi trong tài liệu', /^Căn cứ pháp lý - /),
  ],
  LEGAL: [
    S('audience', 'Đối tượng áp dụng', /^Đối tượng thực hiện$/),
    S('conditions', 'Điều kiện', /^(?:Điều kiện|Điều kiện thực hiện)$/),
    S('entitlement', 'Quyền lợi', /^Quyền lợi$/),
    S('steps', 'Cách thực hiện', /^(?:Bước \d+|Hướng dẫn)$/, { ordered: true }),
    S('basis', 'Căn cứ ghi trong tài liệu', /^Căn cứ pháp lý - /),
  ],
  SCAM: [
    S('signs', 'Dấu hiệu nhận biết', /^Dấu hiệu$/),
    S('now', 'Việc cần làm ngay', /^Xử lý ngay$/, { tone: 'warning' }),
    S('contacts', 'Nơi trình báo', /^Nơi trình báo$/),
  ],
};

export function suggestFollowUps(type: AnswerType, title: string, present: Set<string>): string[] {
  // Tên văn bản ("Luật ... số .../QH15: ...") ghép vào câu hỏi gợi ý nghe không tự nhiên: dùng phần chủ đề.
  const name = title.replace(/^Thủ tục\s+/i, '').split(/[:(–]/)[0].replace(/\s+số\s+\S*\d\S*/i, '').trim().slice(0, 70);
  if (!name) return [];
  const byType: Record<AnswerType, Array<[string, string]>> = {
    PROCEDURE: [['documents', `Hồ sơ ${name} gồm những giấy tờ gì?`], ['fee', `Lệ phí ${name} là bao nhiêu?`], ['time', `${name} giải quyết trong bao lâu?`], ['office', `Nộp hồ sơ ${name} ở đâu?`]],
    POLICY: [['conditions', `Điều kiện hưởng ${name} là gì?`], ['documents', `Hồ sơ đề nghị ${name} gồm gì?`], ['office', `Cơ quan nào giải quyết ${name}?`]],
    LEGAL: [['conditions', `${name} áp dụng cho những ai?`], ['steps', `${name} quy định người dân cần làm gì?`], ['basis', `${name} còn hiệu lực không?`]],
    SCAM: [['signs', `Dấu hiệu nhận biết ${name} là gì?`], ['contacts', `Bị ${name} thì trình báo ở đâu?`]],
  };
  // Ưu tiên gợi ý mà kho có dữ liệu để trả lời.
  return byType[type].sort((a, b) => Number(present.has(b[0])) - Number(present.has(a[0]))).slice(0, 3).map(x => x[1].charAt(0).toUpperCase() + x[1].slice(1, 240));
}

/** Dựng từ MỘT tài liệu chính (tài liệu đầu tiên được dẫn), không trộn điều kiện của tài liệu khác. */
export function buildGuide(question: string, evidence: AssistantEvidence | undefined, amendments: Array<{ documentNumber: string; title: string; relationKind: string; effectiveOn: string }> = []): AnswerGuide | null {
  if (!evidence) return null;
  const type = answerType(question, evidence.domain);
  const { fields, body } = parseLabelled(evidence.excerpt);
  const sections: GuideSection[] = [];
  for (const spec of SPECS[type]) {
    const items = [...new Set(fields.filter(f => spec.labels.test(f.label) && f.value).map(f =>
      /^(?:Giấy tờ phải xuất trình)$/.test(f.label) ? `Xuất trình: ${f.value}`
        : /^Lưu ý/.test(f.label) ? `Lưu ý: ${f.value}` : f.value))].slice(0, 20);
    if (items.length) sections.push({ key: spec.key, title: spec.title, items, ordered: spec.ordered, tone: spec.tone });
  }
  // Thân tài liệu: luôn trích khi chưa có dữ liệu có cấu trúc; với luật và chính sách thì kèm thêm phần
  // diễn giải chưa nằm trong các mục trên.
  if (!sections.length || type === 'LEGAL' || type === 'POLICY') {
    const said = fold([evidence.summary, ...fields.map(f => f.value)].join(' '));
    const items = [...new Set(body.map(line => line.replace(/^#{1,6}\s+|\*\*/g, '').trim()))]
      .filter(line => fold(line).length > 0 && !said.includes(fold(line)) && fold(line) !== fold(evidence.title)).slice(0, 8);
    if (items.length) sections.push({ key: 'content', title: 'Trích nội dung tài liệu', items });
  }
  if (amendments.length) sections.push({ key: 'amendments', title: 'Lưu ý về hiệu lực', tone: 'warning',
    items: amendments.map(a => `Đã được ${RELATION[a.relationKind] ?? 'thay đổi'} bởi ${a.documentNumber}${a.title ? ` (${a.title})` : ''}${a.effectiveOn ? `, từ ${a.effectiveOn}` : ''}.`) });
  const legalBasis = legalBasisOf(evidence.excerpt);
  const present = new Set(sections.map(s => s.key));
  if (legalBasis.length) present.add('basis');
  return { type, title: evidence.title, sections: focusSections(sections, detectFocus(question)), legalBasis, followUps: suggestFollowUps(type, evidence.title, present) };
}
