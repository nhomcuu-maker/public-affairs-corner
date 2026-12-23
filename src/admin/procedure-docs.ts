// Giấy tờ cần chuẩn bị và lệ phí của thủ tục: đọc từ ô nhập "mỗi dòng một mục" ở trang quản trị.
// Không đổi CSDL: số bản chính/bản sao và trường hợp áp dụng ghi vào condition_note theo mẫu cố định
// để đọc ngược lại khi sửa. Trang quản trị (gds-admin.js) có hàm đọc ngược tương ứng.
import { BadRequestException } from '@nestjs/common';
import { createHash } from 'crypto';

export interface RequirementLine {
  name: string;
  original: number;
  copies: number;
  applies: string;
  isRequired: boolean;
  quantity: number;
  conditionNote: string;
}

export interface FeeLine {
  feeKind: string;
  amount: number | null;
  rule: string;
}

const MAX_ITEMS = 40;

function lines(value: unknown): string[] | null {
  if (value === undefined || value === null) return null;
  const raw = typeof value === 'string' ? value : Array.isArray(value) ? value.map(String).join('\n') : '';
  return raw.split(/\r?\n/).map(x => x.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, '').trim()).filter(Boolean);
}

function count(raw: string | undefined, fallback: number, label: string): number {
  const s = (raw ?? '').trim();
  if (!s) return fallback;
  const m = s.match(/^(\d{1,2})(?:\s*(?:bản)?\s*(?:chính|sao)?)?$/i);
  if (!m) throw new BadRequestException(`Giấy tờ cần chuẩn bị: "${s}" không phải số bản (${label})`);
  return Number(m[1]);
}

export function requirementNote(applies: string, original: number, copies: number): string {
  return `${applies ? `Áp dụng: ${applies}. ` : ''}Bản chính: ${original}; bản sao: ${copies}.`;
}

// Mỗi dòng: Tên giấy tờ | số bản chính | số bản sao | trường hợp áp dụng (3 phần sau có thể bỏ trống).
// Ghi "(nếu có)" trong tên hoặc trường hợp thì giấy tờ là không bắt buộc.
export function parseRequirements(value: unknown): RequirementLine[] | null {
  const items = lines(value);
  if (!items) return null;
  if (items.length > MAX_ITEMS) throw new BadRequestException(`Giấy tờ cần chuẩn bị: tối đa ${MAX_ITEMS} dòng`);
  return items.map(line => {
    const [nameRaw, o, c, ...rest] = line.split('|').map(x => x.trim());
    const name = nameRaw.replace(/\s+/g, ' ');
    if (name.length < 3) throw new BadRequestException(`Giấy tờ cần chuẩn bị: thiếu tên giấy tờ ở dòng "${line}"`);
    if (name.length > 220) throw new BadRequestException('Giấy tờ cần chuẩn bị: tên giấy tờ tối đa 220 ký tự');
    const applies = rest.join(' | ').trim();
    if (applies.length > 1000) throw new BadRequestException('Giấy tờ cần chuẩn bị: trường hợp áp dụng tối đa 1000 ký tự');
    const original = count(o, 1, 'bản chính');
    const copies = count(c, 0, 'bản sao');
    const isRequired = !/\(\s*nếu có\s*\)/i.test(name + ' ' + applies);
    return { name, original, copies, applies, isRequired, quantity: Math.max(1, original + copies), conditionNote: requirementNote(applies, original, copies) };
  });
}

// Mỗi dòng: Mô tả mức thu | số tiền (đồng). Không có số tiền thì chỉ ghi mô tả, ví dụ "Miễn lệ phí".
export function parseFees(value: unknown): FeeLine[] | null {
  const items = lines(value);
  if (!items) return null;
  if (items.length > 20) throw new BadRequestException('Lệ phí: tối đa 20 dòng');
  return items.map((line, i) => {
    const [ruleRaw, amountRaw = ''] = line.split('|').map(x => x.trim());
    const rule = ruleRaw.replace(/\s+/g, ' ');
    if (rule.length < 2) throw new BadRequestException(`Lệ phí: thiếu mô tả ở dòng "${line}"`);
    if (rule.length > 1000) throw new BadRequestException('Lệ phí: mỗi dòng tối đa 1000 ký tự');
    let amount: number | null = null;
    if (amountRaw) {
      const digits = amountRaw.replace(/(?:đồng|vnđ|vnd|đ)\s*$/i, '').replace(/[.,\s]/g, '');
      if (!/^\d{1,12}$/.test(digits)) throw new BadRequestException(`Lệ phí: "${amountRaw}" không phải số tiền`);
      amount = Number(digits);
    }
    return { feeKind: `muc_${String(i + 1).padStart(2, '0')}`, amount, rule };
  });
}

// Mã loại giấy tờ ổn định theo tên, để cùng một tên dùng chung một dòng document_type.
export function documentTypeCode(name: string): string {
  const key = name.normalize('NFC').toLowerCase().replace(/\s+/g, ' ').trim();
  return 'TP_' + createHash('sha1').update(key).digest('hex').slice(0, 20);
}

// Chuỗi đưa cho trợ lý. src/search/search.service.ts có bản chép giống hệt; sửa thì sửa cả hai.
export function requirementText(r: { documentName: string; conditionNote?: string | null; isRequired?: boolean | number | null }): string {
  const note = String(r.conditionNote ?? '').trim();
  return `${r.documentName}${note ? ` (${note.replace(/\.$/, '')})` : ''}${r.isRequired === false || r.isRequired === 0 ? ' [nếu có]' : ''}`;
}

export function feeText(f: { amount?: number | string | null; pricingRule?: string | null; currency?: string | null }): string {
  const rule = String(f.pricingRule ?? '').trim();
  const n = f.amount === null || f.amount === undefined || f.amount === '' ? null : Number(f.amount);
  const money = n === null || Number.isNaN(n) ? '' : `${n.toLocaleString('vi-VN')} ${(!f.currency || f.currency === 'VND') ? 'đồng' : f.currency}`;
  return [rule, money].filter(Boolean).join(': ') || 'Chưa ghi mức thu';
}
