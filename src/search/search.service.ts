import { BadRequestException, Injectable } from '@nestjs/common';
import * as sql from '../database/db-types';
import { DatabaseService } from '../database/database.service';
import { publicVisibility } from '../procedures/procedures.queries';
import { SearchLink, SearchParams, SearchRow, reviewMeta, searchGraph, stripInternalCode } from './search.logic';
import { assembleContext } from './chunking';
import { expandQuery, rerank } from './ranking';

// Giống requirementText/feeText trong src/admin/procedure-docs.ts (chép lại để mô-đun tìm kiếm không phụ thuộc mô-đun quản trị).
function requirementText(r: { documentName: string; conditionNote?: string | null; isRequired?: boolean | number | null }): string {
  const note = String(r.conditionNote ?? '').trim();
  return `${r.documentName}${note ? ` (${note.replace(/\.$/, '')})` : ''}${r.isRequired === false || r.isRequired === 0 ? ' [nếu có]' : ''}`;
}
function feeText(f: { amount?: number | string | null; pricingRule?: string | null; currency?: string | null }): string {
  const rule = String(f.pricingRule ?? '').trim();
  const n = f.amount === null || f.amount === undefined || f.amount === '' ? null : Number(f.amount);
  const money = n === null || Number.isNaN(n) ? '' : `${n.toLocaleString('vi-VN')} ${(!f.currency || f.currency === 'VND') ? 'đồng' : f.currency}`;
  return [rule, money].filter(Boolean).join(': ') || 'Chưa ghi mức thu';
}

function parseMeta(raw: unknown): Record<string, unknown> {
  if (!raw) return {};
  if (typeof raw === 'object' && !Array.isArray(raw)) return raw as Record<string, unknown>;
  if (typeof raw !== 'string') return {};
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? (parsed as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

function str(v: unknown): string {
  return typeof v === 'string' ? v.trim() : (typeof v === 'number' && Number.isFinite(v) ? String(v) : '');
}

function excerptBudgetForQuestion(question: string): number {
  const q = String(question || '').toLowerCase();
  const limit = Number(process.env.AI_CONTEXT_CHARS_PER_DOC);
  if (Number.isInteger(limit) && limit >= 800 && limit <= 12000) return limit;
  if (/(giấy tờ|giay to|hồ sơ|ho so|xuất trình|xuat trinh|bước|buoc|trình tự|trinh tu|quy trình|quy trinh|lệ phí|le phi|phí|phi|trực tuyến|truc tuyen|online|ở đâu|o dau|cơ quan|co quan|nơi nộp|noi nop|căn cứ|can cu|điều kiện|dieu kien|mẫu đơn|mau don)/.test(q)) {
    return 3000;
  }
  return 2200;
}

/**
 * Giữ văn bản căn cứ khi có dấu hiệu gắn đúng: bài nhắc số hiệu hoặc tên văn bản, tên bài trùng chủ đề,
 * hoặc căn cứ được gắn tới tận điều khoản. Dữ liệu mẫu từng gắn chung một văn bản cho nhiều bài.
 */
function plausibleBasis(title: string, text: string, lines: string[]): string[] {
  const norm = (v: string) => v.normalize('NFC').toLowerCase().replace(/\s+/g, ' ');
  const haystack = norm(text);
  const heading = norm(title);
  const keep = new Set<string>();
  for (const line of lines) {
    if (!line.startsWith('[Văn bản căn cứ]')) continue;
    const [num = '', name = ''] = line.slice('[Văn bản căn cứ]'.length).split('|').map(x => x.trim());
    const full = norm(name).replace(/\s*\(?\s*số\s+\S*\d.*$/, '').replace(/\s+(năm\s+)?\d{4}\)?$/, '').trim();
    const topic = full.replace(/^(bộ luật|luật|nghị định|thông tư|nghị quyết|pháp lệnh|quyết định)\s+/, '');
    const hasProvision = lines.some(l => l.startsWith('[Điều khoản]') && l.endsWith(`của ${num}`));
    if (hasProvision || haystack.includes(norm(num))
      || (full !== topic && haystack.includes(full))
      || (topic.split(' ').length >= 2 && heading.includes(topic))) keep.add(num);
  }
  return lines.filter(l => l.startsWith('[Điều khoản]')
    ? [...keep].some(num => l.endsWith(`của ${num}`))
    : [...keep].some(num => l.startsWith(`[Văn bản căn cứ] ${num} |`)));
}

// Nhãn của ô "Loại thủ tục" (public/js/gds-procedure-editor.js), để trợ lý không nhận mã thô.
const PROCEDURE_TYPES: Record<string, string> = {
  thong_thuong: 'Thủ tục hành chính thông thường',
  luat_giao: 'TTHC được luật giao quy định chi tiết',
  khong_luat_giao: 'TTHC không được luật giao cho địa phương quy định chi tiết',
  dac_thu: 'Thủ tục đặc thù của địa phương',
  lien_thong: 'Thủ tục liên thông',
  noi_bo: 'Thủ tục hành chính nội bộ',
  dich_vu_cong: 'Dịch vụ công trực tuyến',
  y_te: 'Y tế',
  bao_hiem_y_te: 'Bảo hiểm y tế',
  bao_hiem_xa_hoi: 'Bảo hiểm xã hội',
  ho_tich: 'Hộ tịch',
  cu_tru_giay_to: 'Cư trú và giấy tờ tùy thân',
  xuat_nhap_canh: 'Hộ chiếu, xuất nhập cảnh',
  hon_nhan_gia_dinh: 'Hôn nhân và gia đình',
  giao_duc: 'Giáo dục và đào tạo',
  lao_dong_viec_lam: 'Lao động và việc làm',
  nguoi_co_cong: 'Người có công và trợ giúp xã hội',
  dat_dai_nha_o: 'Đất đai, nhà ở và xây dựng',
  giao_thong: 'Giao thông và phương tiện',
  sat_hach_gplx: 'Sát hạch, cấp giấy phép lái xe',
  tu_phap: 'Tư pháp, chứng thực và lý lịch tư pháp',
  kinh_doanh: 'Kinh doanh, doanh nghiệp và hộ kinh doanh',
  thue_phi: 'Thuế, phí và lệ phí',
  an_ninh_trat_tu: 'An ninh, trật tự và phòng cháy chữa cháy',
  quan_su: 'Nghĩa vụ quân sự',
  khieu_nai: 'Khiếu nại, tố cáo và khiếu kiện',
  nong_nghiep_mt: 'Nông nghiệp và môi trường',
  van_hoa_du_lich: 'Văn hóa, thể thao và du lịch',
  dien_nuoc: 'Điện, nước và dịch vụ thiết yếu',
  van_bang_chung_chi: 'Văn bằng, chứng chỉ',
  quoc_tich_con_nuoi: 'Quốc tịch và nuôi con nuôi',
  nguoi_nuoc_ngoai: 'Xuất nhập cảnh và người nước ngoài',
  lao_dong_nuoc_ngoai: 'Đi làm việc ở nước ngoài',
  tre_em_binh_dang_gioi: 'Trẻ em và bình đẳng giới',
  dan_toc_ton_giao: 'Dân tộc, tín ngưỡng và tôn giáo',
  an_toan_thuc_pham: 'An toàn thực phẩm',
  duoc_hanh_nghe_y: 'Dược, mỹ phẩm và hành nghề y, dược',
  can_bo_cong_chuc: 'Cán bộ, công chức, viên chức',
  thi_dua_khen_thuong: 'Thi đua, khen thưởng',
  hoi_quy: 'Hội, quỹ và tổ chức phi chính phủ',
  van_thu_luu_tru: 'Văn thư, lưu trữ',
  khcn_shtt: 'Khoa học, công nghệ và sở hữu trí tuệ',
  thong_tin_truyen_thong: 'Thông tin, truyền thông, viễn thông và bưu chính',
  cong_thuong: 'Công thương và thương mại',
  ngan_hang_bao_hiem: 'Ngân hàng, tín dụng và bảo hiểm thương mại',
  toa_an_thi_hanh_an: 'Tòa án và thi hành án dân sự',
  tro_giup_phap_ly: 'Trợ giúp pháp lý và bồi thường nhà nước',
  khac: 'Khác',
};

function formatStructuredMeta(meta: Record<string, unknown>, hasDbSteps: boolean, hasDbReqs: boolean, hasDbFees: boolean): string[] {
  const lines: string[] = [];
  const procType = str(meta.procedureType);
  const decisionNo = str(meta.decisionNumber);
  if (procType) lines.push(`[Loại thủ tục] ${PROCEDURE_TYPES[procType] ?? procType}`);
  if (decisionNo) lines.push(`[Số QĐ công bố] ${decisionNo}`);

  const audiences = Array.isArray(meta.targetAudiences) ? meta.targetAudiences.map(str).filter(Boolean) : [];
  const otherAud = str(meta.otherTargetAudience);
  if (otherAud) audiences.push(otherAud);
  if (audiences.length) lines.push(`[Đối tượng thực hiện] ${audiences.join('; ')}`);

  const levels = Array.isArray(meta.implementationLevels) ? meta.implementationLevels.map(str).filter(Boolean) : [];
  const otherLvl = str(meta.otherImplementationLevel);
  if (otherLvl) levels.push(otherLvl);
  if (levels.length) lines.push(`[Cấp thực hiện] ${levels.join('; ')}`);

  const orgParts: string[] = [];
  const execOrg = str(meta.executingOrgName);
  const compOrg = str(meta.competentOrgName);
  const recvAddr = str(meta.receivingAddress);
  const delegOrg = str(meta.delegatedOrgName);
  const coordOrg = str(meta.coordinatingOrgName);
  if (execOrg) orgParts.push(`Cơ quan thực hiện: ${execOrg}`);
  if (compOrg) orgParts.push(`Cơ quan có thẩm quyền: ${compOrg}`);
  if (recvAddr) orgParts.push(`Địa chỉ tiếp nhận: ${recvAddr}`);
  if (delegOrg) orgParts.push(`Cơ quan được ủy quyền: ${delegOrg}`);
  if (coordOrg) orgParts.push(`Cơ quan phối hợp: ${coordOrg}`);
  if (orgParts.length) lines.push(`[Cơ quan] ${orgParts.join(' | ')}`);

  const docsMeta = Array.isArray(meta.documentsMeta) ? meta.documentsMeta : [];
  if (docsMeta.length && !hasDbReqs) {
    for (const d of docsMeta.slice(0, 18)) {
      if (!d || typeof d !== 'object') continue;
      const obj = d as Record<string, unknown>;
      const name = str(obj.name);
      if (!name) continue;
      const orig = str(obj.originalCount);
      const copy = str(obj.copyCount);
      const qty = [orig ? `${orig} bản chính` : '', copy ? `${copy} bản sao` : ''].filter(Boolean).join(', ');
      const note = str(obj.note || obj.conditionNote);
      const formName = str(obj.formName || obj.templateName);
      const formUrl = str(obj.formUrl || obj.templateUrl);
      const reqFlag = obj.isRequired === false || obj.required === false ? ' [nếu có]' : '';
      const extra = [qty, note, formName ? `Mẫu đơn: ${formName}` : '', formUrl ? `Tải mẫu: ${formUrl}` : ''].filter(Boolean).join('; ');
      lines.push(`[Giấy tờ phải nộp] ${name}${extra ? ` (${extra})` : ''}${reqFlag}`);
    }
  } else if (meta.noDocumentsRequired === true && !hasDbReqs) {
    lines.push('[Giấy tờ phải nộp] Không yêu cầu giấy tờ');
  }

  const group3Notes = str(meta.group3Notes);
  if (group3Notes) lines.push(`[Lưu ý giấy tờ phải nộp] ${group3Notes}`);

  const presentDocs = Array.isArray(meta.presentDocuments) ? meta.presentDocuments : [];
  for (const d of presentDocs.slice(0, 12)) {
    if (!d || typeof d !== 'object') continue;
    const obj = d as Record<string, unknown>;
    const name = str(obj.name);
    if (!name) continue;
    const orig = str(obj.originalCount);
    const copy = str(obj.copyCount);
    const qty = [orig ? `${orig} bản chính` : '', copy ? `${copy} bản sao` : ''].filter(Boolean).join(', ');
    const note = str(obj.note || obj.conditionNote);
    const reqFlag = obj.isRequired === false || obj.required === false ? ' [nếu có]' : '';
    const extra = [qty, note].filter(Boolean).join('; ');
    lines.push(`[Giấy tờ phải xuất trình] ${name}${extra ? ` (${extra})` : ''}${reqFlag}`);
  }

  const presentNotes = str(meta.presentNotes);
  if (presentNotes) lines.push(`[Lưu ý giấy tờ phải xuất trình] ${presentNotes}`);

  const stepsMeta = Array.isArray(meta.stepsMeta) ? meta.stepsMeta : [];
  if (stepsMeta.length && !hasDbSteps) {
    stepsMeta.slice(0, 12).forEach((s, idx) => {
      if (!s || typeof s !== 'object') return;
      const obj = s as Record<string, unknown>;
      const title = str(obj.title || obj.stepTitle);
      const detail = str(obj.instruction || obj.description || obj.detail);
      if (!title && !detail) return;
      lines.push(`[Bước ${idx + 1}] ${[title, detail].filter(Boolean).join(': ')}`);
    });
  }

  const methods = Array.isArray(meta.submissionMethods) ? meta.submissionMethods : [];
  if (methods.length) {
    for (const m of methods.slice(0, 6)) {
      if (!m || typeof m !== 'object') continue;
      const obj = m as Record<string, unknown>;
      const channel = str(obj.method || obj.channel || obj.type);
      const pTime = str(obj.processingTime);
      const feeType = str(obj.feeType);
      const feeAmt = str(obj.feeAmount);
      const lePhiType = str(obj.lePhiType);
      const lePhiAmt = str(obj.lePhiAmount);
      const desc = str(obj.description || obj.instruction || obj.onlineUrl);
      const feeParts: string[] = [];
      if (!hasDbFees) {
        if (feeType === 'free' || feeType === 'mien_phi') feeParts.push('Miễn phí');
        else if (feeAmt) feeParts.push(`Phí: ${feeAmt}`);
        if (lePhiType === 'free' || lePhiType === 'mien_phi') feeParts.push('Miễn lệ phí');
        else if (lePhiAmt) feeParts.push(`Lệ phí: ${lePhiAmt}`);
      }
      const chunks = [
        channel ? `Hình thức: ${channel}` : '',
        pTime ? `Thời hạn: ${pTime}` : '',
        feeParts.length ? feeParts.join(', ') : '',
        desc ? `Hướng dẫn: ${desc}` : '',
      ].filter(Boolean);
      if (chunks.length) lines.push(`[Cách thức thực hiện] ${chunks.join(' | ')}`);
    }
  }

  const results = Array.isArray(meta.results) ? meta.results : [];
  if (results.length) {
    const resNames = results
      .map(r => (r && typeof r === 'object' ? str((r as Record<string, unknown>).name) : str(r)))
      .filter(Boolean);
    if (resNames.length) lines.push(`[Kết quả giải quyết] ${resNames.join('; ')}`);
  }

  const basisItems = Array.isArray(meta.basisItemsMeta) ? meta.basisItemsMeta : [];
  for (const b of basisItems.slice(0, 10)) {
    if (!b || typeof b !== 'object') continue;
    const obj = b as Record<string, unknown>;
    const num = str(obj.documentNumber);
    const title = str(obj.title);
    const clause = str(obj.clause);
    const role = obj.basisRole === 'supporting' ? 'tham khảo bổ sung' : 'căn cứ chính';
    if (!num && !title) continue;
    lines.push(`[Căn cứ pháp lý - ${role}] ${[num, title, clause ? `(${clause})` : ''].filter(Boolean).join(' ')}`);
  }

  const related = Array.isArray(meta.relatedProcedures) ? meta.relatedProcedures : [];
  const relNames = related
    .map(r => (r && typeof r === 'object' ? str((r as Record<string, unknown>).title || (r as Record<string, unknown>).name) : str(r)))
    .filter(Boolean)
    .slice(0, 5);
  if (relNames.length) lines.push(`[Thủ tục liên quan] ${relNames.join('; ')}`);

  return lines;
}

const MAX_CANDIDATES = 1500; // bounded MVP scan; replace with indexed retrieval at scale

function parseQuery(q: Record<string, unknown>): SearchParams {
  if (typeof q.q !== 'string' || q.q.trim().length < 2 || q.q.trim().length > 240) {
    throw new BadRequestException('Câu hỏi phải từ 2 đến 240 ký tự.');
  }
  const domain = q.domain === undefined ? 'ALL' : q.domain;
  if (!['ALL', 'LEGAL', 'ADMIN', 'SCAM'].includes(String(domain))) {
    throw new BadRequestException('domain phải là ALL, LEGAL, ADMIN hoặc SCAM.');
  }
  const rawLimit = q.limit === undefined ? '8' : q.limit;
  if (typeof rawLimit !== 'string' || !/^\d{1,2}$/.test(rawLimit)) {
    throw new BadRequestException('limit phải là số từ 1 đến 20.');
  }
  const limit = Number(rawLimit);
  if (limit < 1 || limit > 20) throw new BadRequestException('limit phải từ 1 đến 20.');
  const validityRaw = q.validity === undefined ? 'ALL' : String(q.validity).trim();
  if (!['ALL', 'con_hieu_luc', 'het_hieu_luc_mot_phan'].includes(validityRaw)) {
    throw new BadRequestException('validity phải là ALL, con_hieu_luc hoặc het_hieu_luc_mot_phan.');
  }
  return { question: q.q.trim(), domain: domain as SearchParams['domain'], limit, validity: validityRaw } as SearchParams & { validity: string };
}

type RefRow = { itemId?: number; versionId?: number; title: string; url: string | null; reviewStatus: string; verifiedAt?:string|null; validUntil?:string|null };

@Injectable()
export class SearchService {
  constructor(private readonly db: DatabaseService) {}

  async search(query: Record<string, unknown>, staff: boolean) {
    const d = this.db.dialect;
    const params = parseQuery(query);
    // Public mode uses exactly the same security predicate as the existing public content API.
    const visibility = staff ? "AND kv.editorial_status <> 'archived'" : publicVisibility(d);
    const candidatesResult = await this.db.request().query(`
      WITH eligible AS (
        SELECT i.id AS "itemId", kv.id AS "versionId", i.business_code AS "businessCode",
               d.code AS domain, kv.title, kv.summary,
               LEFT(kv.body_markdown, 4000) AS sample,
               pd.procedure_code AS "procedureCode",
               pd.structured_meta AS "structuredMeta",
               (SELECT ${d.top1Head} c.name FROM ${d.tbl('item_category')} ic
                  JOIN ${d.tbl('category')} c ON c.id=ic.category_id
                  WHERE ic.item_id=i.id ORDER BY ic.is_primary DESC, c.id ${d.limit1Tail}) AS category,
               kv.editorial_status AS "editorialStatus",
               kv.effective_from AS "effectiveFrom", kv.effective_to AS "effectiveTo",
               kv.published_at AS "publishedAt",
               kv.review_track AS "reviewTrack", ap.email AS "approvedByEmail",
               ROW_NUMBER() OVER(PARTITION BY i.id ORDER BY kv.version_no DESC, kv.id DESC) AS rn,
               kv.created_at AS "createdAt"
        FROM ${d.tbl('knowledge_item')} i
        JOIN ${d.tbl('domain')} d ON d.id=i.domain_id AND d.is_active=${d.boolTrue}
        JOIN ${d.tbl('knowledge_version')} kv ON kv.item_id=i.id
        LEFT JOIN ${d.tbl('procedure_detail')} pd ON pd.version_id=kv.id
        LEFT JOIN ${d.tbl('app_user')} ap ON ap.id=kv.approved_by
        WHERE i.deleted_at IS NULL AND d.code IN ('LEGAL','ADMIN','SCAM')
          ${visibility}
      )
      SELECT ${d.topHead(MAX_CANDIDATES)} "itemId","versionId","businessCode",domain,category,title,
             summary,sample,"procedureCode","structuredMeta","editorialStatus","effectiveFrom","effectiveTo","publishedAt","reviewTrack","approvedByEmail"
      FROM eligible WHERE rn=1 ORDER BY "createdAt" DESC,"versionId" DESC
      ${d.limitTail(MAX_CANDIDATES)};
    `);
    const rowsRaw = (candidatesResult.recordset as Array<SearchRow & { procedureCode?: string | null; structuredMeta?: unknown }>).map((r) => {
      const extraMeta = r.procedureCode ? ` ${r.procedureCode}` : '';
      const metaObj = parseMeta(r.structuredMeta);
      const kw = str(metaObj.keywords);
      const org = [str(metaObj.executingOrgName), str(metaObj.competentOrgName)].filter(Boolean).join(' ');
      const extra = [extraMeta, kw, org].filter(Boolean).join(' ');
      return extra ? { ...r, sample: `${String(r.sample ?? '')} ${extra}` } : r;
    });
    const amendmentsMap = new Map<number, Array<{ documentNumber: string; title: string; relationKind: string; effectiveOn: string }>>();
    let rows = rowsRaw;
    if (!staff) {
      const todayIso = new Date(Date.now() + 7 * 3600 * 1000).toISOString().slice(0, 10);
      rows = rowsRaw.filter((r) => {
        if (r.editorialStatus && r.editorialStatus !== 'published') return false;
        if (r.effectiveTo) {
          const effTo = String(r.effectiveTo).slice(0, 10);
          if (/^\d{4}-\d{2}-\d{2}$/.test(effTo) && effTo <= todayIso) return false;
        }
        return true;
      });
    }
    if (!staff && rows.length) {
      try {
        const valRes = await this.db.request().query(`
          SELECT kbd.knowledge_version_id AS "versionId",
                 kbd.basis_role AS "basisRole",
                 ld.validity_status AS "validityStatus",
                 fd.document_number AS "newDocNumber",
                 fd.title AS "newTitle",
                 r.relation_kind AS "relationKind",
                 r.effective_on AS "effectiveOn"
          FROM ${d.tbl('knowledge_basis_document')} kbd
          JOIN ${d.tbl('legal_document')} ld ON ld.id = kbd.legal_document_id
          LEFT JOIN ${d.tbl('legal_document_relation')} r ON r.to_document_id = ld.id
          LEFT JOIN ${d.tbl('legal_document')} fd ON fd.id = r.from_document_id
          WHERE ld.validity_status IS NOT NULL;
        `);
        const expiredVersions = new Set<number>();
        for (const vr of valRes.recordset as Array<{
          versionId: number;
          basisRole?: string | null;
          validityStatus?: string;
          newDocNumber?: string;
          newTitle?: string;
          relationKind?: string;
          effectiveOn?: string | Date;
        }>) {
          const vid = Number(vr.versionId);
          const isSupporting = String(vr.basisRole ?? '').toLowerCase() === 'supporting';
          if (['het_hieu_luc', 'ngung_hieu_luc', 'chua_hieu_luc'].includes(String(vr.validityStatus ?? ''))) {
            // Chỉ loại tài liệu khi văn bản căn cứ chính hết hiệu lực; nguồn tham khảo bổ sung hết hiệu lực chỉ bỏ riêng nguồn đó.
            if (!isSupporting) {
              expiredVersions.add(vid);
            }
          } else if (
            vr.newDocNumber &&
            (vr.validityStatus === 'het_hieu_luc_mot_phan' ||
              ['sua_doi', 'bo_sung', 'thay_the_mot_phan', 'bai_bo_mot_phan'].includes(String(vr.relationKind ?? '')))
          ) {
            const arr = amendmentsMap.get(vid) ?? [];
            arr.push({
              documentNumber: String(vr.newDocNumber),
              title: String(vr.newTitle ?? ''),
              relationKind: String(vr.relationKind ?? ''),
              effectiveOn: vr.effectiveOn ? String(vr.effectiveOn).slice(0, 10) : '',
            });
            amendmentsMap.set(vid, arr);
          }
        }
        if (expiredVersions.size) {
          rows = rows.filter((r) => !expiredVersions.has(Number(r.versionId)));
        }
        const validityFilter = (params as SearchParams & { validity?: string }).validity ?? 'ALL';
        if (validityFilter === 'het_hieu_luc_mot_phan') {
          rows = rows.filter((r) => amendmentsMap.has(Number(r.versionId)));
        } else if (validityFilter === 'con_hieu_luc') {
          rows = rows.filter((r) => !amendmentsMap.has(Number(r.versionId)));
        }
      } catch {
        // Older schema or unit-test mock without validity_status; continue safely.
      }
    }

    // Only relationships whose BOTH endpoints passed the same visibility policy survive.
    // The SQL query itself returns no end-user output until the graph is restricted.
    let links: SearchLink[] = [];

try {
  const linkResult = await this.db.request().query(`
    SELECT ${d.topHead(5000)}
      l.from_item_id AS "fromId",
      l.to_item_id AS "toId",
      a.business_code AS "fromCode",
      b.business_code AS "toCode",
      l.relation_type AS "relationType",
      l.relation_note AS note
    FROM ${d.tbl('knowledge_item_link')} l
    JOIN ${d.tbl('knowledge_item')} a ON a.id = l.from_item_id
    JOIN ${d.tbl('knowledge_item')} b ON b.id = l.to_item_id
    WHERE a.deleted_at IS NULL
      AND b.deleted_at IS NULL
    ORDER BY l.id
    ${d.limitTail(5000)};
  `);

  links = linkResult.recordset as SearchLink[];
} catch (error: unknown) {
  const sqlError = error as {
    code?: string;
    number?: number;
    originalError?: { code?: number };
  };

  const missingTable =
    sqlError.code === '42P01' ||
    sqlError.number === 208 ||
    sqlError.originalError?.code === 208;

  if (!missingTable) {
    throw error;
  }

  // Missing relationship table: continue with content search without related-item links.
  links = [];
}

const graph = searchGraph(rows, links, params);
    // Mở rộng câu hỏi bằng từ đồng nghĩa rồi xếp hạng lại (BM25 + độ khớp tên tài liệu).
    const variants = expandQuery(params.question);
    const pool = searchGraph(rows, links, { ...params, limit: 20 }).primary;
    const seenIds = new Set(pool.map(r => Number(r.versionId)));
    let expandedCount = 0;
    for (const variant of variants) {
      for (const item of searchGraph(rows, links, { ...params, question: variant, limit: 20 }).primary) {
        if (seenIds.has(Number(item.versionId))) continue;
        seenIds.add(Number(item.versionId));
        pool.push({ ...item, score: Math.round(item.score * 0.8) });
        expandedCount++;
      }
    }
    const primary = rerank([params.question, ...variants], pool, rows.map(r => ({ ...r, score: 0 }))).slice(0, params.limit);
    const primaryIds = new Set(primary.map(r => Number(r.itemId)));
    graph.primary = primary;
    graph.related = graph.related.filter(r => !primaryIds.has(Number(r.itemId)));
    graph.matchedCount += expandedCount;
const displayed = [...graph.primary, ...graph.related];

    const refs = await this.sources(displayed, staff);
    const project = (item: (typeof displayed)[number]) => ({
      businessCode: item.businessCode, domain: item.domain, category: item.category,
      title: item.title, summary: item.summary, versionId: item.versionId,
      editorialStatus: item.editorialStatus, effectiveFrom: item.effectiveFrom,
      effectiveTo: item.effectiveTo, publishedAt: item.publishedAt,
      score: item.score, matchedTerms: item.hits,
      ...reviewMeta(item),
      sources: refs.get(Number(item.versionId)) ?? [],
      amendments: amendmentsMap.get(Number(item.versionId)) ?? [],
    });

    return {
      mode: staff ? 'STAFF_PREVIEW' : 'PUBLISHED_ONLY',
      retrieval: 'RULE_BASED_LEXICAL',
      ranking: 'QUERY_EXPANSION_BM25_RERANK',
      intent: graph.analysis.intent,
      missingInformation: graph.analysis.missingInformation,
      urgentSafety: graph.analysis.urgentSafety,
      matchedCount: graph.matchedCount,
      results: graph.primary.map(project),
      related: graph.related.map(project),
      links: graph.links.map(x => ({fromCode:x.fromCode,toCode:x.toCode,relationType:x.relationType,note:x.note})),
      scope: {domain:params.domain, limit:params.limit, candidateCap:MAX_CANDIDATES},
      warning: staff
        ? 'Chế độ NỘI BỘ: có thể gồm DRAFT và nguồn CHỜ XÁC MINH. Không dùng để tư vấn pháp lý chính thức hoặc công bố.'
        : 'Chỉ tìm nội dung đã công bố và có nguồn được xác minh. Không đủ căn cứ thì không đưa ra kết luận. Đây chưa phải AI/RAG.',
    };
  }


  // Internal evidence excerpts for grounded synthesis. IDs come ONLY from guarded search results.
  // Re-apply the same public visibility predicate (defense in depth).
  async excerptsForAssistant(items: Array<{versionId:number}>, staff:boolean, question = ''): Promise<Map<number,string>> {
    const result=new Map<number,string>();
    if (!items.length) return result;
    const d = this.db.dialect;
    const req=this.db.request();
    const ids=items.slice(0,12).map((item,i)=>{
      req.input('aid'+i,sql.BigInt,item.versionId);
      return '@aid'+i;
    });
    const visibility=staff ? "AND kv.editorial_status <> 'archived'" : publicVisibility(d);
    const query=await req.query(`
      SELECT kv.id AS "versionId", kv.title AS "title", kv.summary, LEFT(kv.body_markdown, 100000) AS excerpt,
             kv.effective_from AS "effectiveFrom", kv.effective_to AS "effectiveTo",
             pd.procedure_code AS "procedureCode",
             pd.eligibility_note AS "eligibilityNote",
             pd.processing_time_text AS "processingTime", pd.result_description AS "resultDescription",
             pd.structured_meta AS "structuredMeta",
             bd.entitlement_text AS "entitlementText", bd.claim_guidance AS "claimGuidance",
             sd.warning_signs AS "warningSigns", sd.immediate_actions AS "immediateActions", sd.reporting_guidance AS "reportingGuidance"
      FROM ${d.tbl('knowledge_version')} kv
      JOIN ${d.tbl('knowledge_item')} ki ON ki.id=kv.item_id
      LEFT JOIN ${d.tbl('procedure_detail')} pd ON pd.version_id=kv.id
      LEFT JOIN ${d.tbl('benefit_detail')} bd ON bd.version_id=kv.id
      LEFT JOIN ${d.tbl('scam_detail')} sd ON sd.version_id=kv.id
      WHERE kv.id IN (${ids.join(',')}) AND ki.deleted_at IS NULL
      ${visibility};
    `);
    const stepsMap = new Map<number, string[]>();
    try {
      const sReq = this.db.request();
      const sIds = items.slice(0,12).map((item,i)=>{ sReq.input('sid'+i,sql.BigInt,item.versionId); return '@sid'+i; });
      const sRes = await sReq.query(`
        SELECT version_id AS "versionId", step_no AS "stepNo", step_title AS "stepTitle", instruction
        FROM ${d.tbl('procedure_step')}
        WHERE version_id IN (${sIds.join(',')})
        ORDER BY version_id, step_no;
      `);
      for (const r of sRes.recordset as Array<{versionId:number; stepNo:number; stepTitle:string; instruction:string}>) {
        const vid = Number(r.versionId);
        const list = stepsMap.get(vid) ?? [];
        list.push(`[Bước ${r.stepNo}] ${String(r.stepTitle||'').trim()}: ${String(r.instruction||'').trim()}`);
        stepsMap.set(vid, list);
      }
    } catch { /* ignore if table absent in minimal unit tests */ }
    // Giấy tờ cần chuẩn bị và lệ phí: để trợ lý trả lời được "cần giấy tờ gì", "phí bao nhiêu".
    const docMap = new Map<number, string[]>();
    try {
      const rReq = this.db.request();
      const rIds = items.slice(0,12).map((item,i)=>{ rReq.input('rid'+i,sql.BigInt,item.versionId); return '@rid'+i; });
      const rRes = await rReq.query(`
        SELECT pr.version_id AS "versionId", dt.name AS "documentName", pr.condition_note AS "conditionNote", pr.is_required AS "isRequired"
        FROM ${d.tbl('procedure_requirement')} pr
        JOIN ${d.tbl('document_type')} dt ON dt.id=pr.document_type_id
        WHERE pr.version_id IN (${rIds.join(',')})
        ORDER BY pr.version_id, pr.requirement_no;
      `);
      for (const r of rRes.recordset as Array<{versionId:number; documentName:string; conditionNote:string|null; isRequired:boolean|number|null}>) {
        const vid = Number(r.versionId);
        const list = docMap.get(vid) ?? [];
        list.push(`[Giấy tờ] ${requirementText(r)}`);
        docMap.set(vid, list);
      }
      const fReq = this.db.request();
      const fIds = items.slice(0,12).map((item,i)=>{ fReq.input('fid'+i,sql.BigInt,item.versionId); return '@fid'+i; });
      const fRes = await fReq.query(`
        SELECT version_id AS "versionId", amount, currency_code AS currency, pricing_rule AS "pricingRule"
        FROM ${d.tbl('procedure_fee')}
        WHERE version_id IN (${fIds.join(',')})
        ORDER BY version_id, fee_kind;
      `);
      for (const r of fRes.recordset as Array<{versionId:number; amount:number|string|null; currency:string|null; pricingRule:string|null}>) {
        const vid = Number(r.versionId);
        const list = docMap.get(vid) ?? [];
        list.push(`[Lệ phí] ${feeText(r)}`);
        docMap.set(vid, list);
      }
    } catch { /* ignore if table absent in minimal unit tests */ }
    const condMap = new Map<number, string[]>();
    try {
      const cReq = this.db.request();
      const cIds = items.slice(0,12).map((item,i)=>{ cReq.input('cid'+i,sql.BigInt,item.versionId); return '@cid'+i; });
      const cRes = await cReq.query(`
        SELECT version_id AS "versionId", condition_text AS "conditionText"
        FROM ${d.tbl('benefit_condition')}
        WHERE version_id IN (${cIds.join(',')})
        ORDER BY version_id, condition_no;
      `);
      for (const r of cRes.recordset as Array<{versionId:number; conditionText:string}>) {
        const vid = Number(r.versionId);
        const list = condMap.get(vid) ?? [];
        list.push(`[Điều kiện] ${String(r.conditionText||'').trim()}`);
        condMap.set(vid, list);
      }
    } catch { /* ignore if table absent in minimal unit tests */ }
    const basisMap = await this.legalBasis(items);
    const totalBudget = excerptBudgetForQuestion(question);
    for(const row of query.recordset as Array<Record<string, unknown>>) {
      const vid = Number(row.versionId);
      const parts: string[] = [];
      const steps = stepsMap.get(vid);
      const docs = docMap.get(vid);
      const hasDbSteps = Boolean(steps?.length);
      const hasDbReqs = Boolean(docs?.some(l => l.startsWith('[Giấy tờ]')));
      const hasDbFees = Boolean(docs?.some(l => l.startsWith('[Lệ phí]')));
      const meta = parseMeta(row.structuredMeta);
      const metaLines = formatStructuredMeta(meta, hasDbSteps, hasDbReqs, hasDbFees);

      if (row.procedureCode) parts.push(`[Mã thủ tục] ${String(row.procedureCode)}`);
      if (row.eligibilityNote) parts.push(`[Điều kiện thực hiện] ${String(row.eligibilityNote)}`);
      if (steps?.length) parts.push(...steps);
      if (docs?.length) parts.push(...docs);
      if (metaLines.length) parts.push(...metaLines);
      if (row.processingTime) parts.push(`[Thời hạn] ${String(row.processingTime)}`);
      if (row.resultDescription && !metaLines.some(l => l.startsWith('[Kết quả giải quyết]'))) {
        parts.push(`[Kết quả] ${String(row.resultDescription)}`);
      }
      if (row.entitlementText) parts.push(`[Quyền lợi] ${String(row.entitlementText)}`);
      if (row.claimGuidance) parts.push(`[Hướng dẫn] ${String(row.claimGuidance)}`);
      const conds = condMap.get(vid);
      if (conds?.length) parts.push(...conds);
      if (row.warningSigns) parts.push(`[Dấu hiệu] ${String(row.warningSigns)}`);
      if (row.immediateActions) parts.push(`[Xử lý ngay] ${String(row.immediateActions)}`);
      if (row.reportingGuidance) parts.push(`[Nơi trình báo] ${String(row.reportingGuidance)}`);
      // Chỉ nêu văn bản căn cứ khi bài có nhắc tới, tránh hiện nhầm căn cứ do dữ liệu gắn sai.
      const itemText = [row.title, row.summary, row.excerpt, ...parts].join(' ');
      parts.push(...plausibleBasis(String(row.title ?? ''), itemText, basisMap.get(vid) ?? []));
      // Ưu tiên thông tin có cấu trúc (giấy tờ, bước, lệ phí, cơ quan, căn cứ) trước khi cắt ngắn body_markdown.
      const structured = parts.filter(Boolean).join('\n');
      const bodyBudget = Math.max(450, totalBudget - structured.length);
      const body = assembleContext(stripInternalCode(row.excerpt), question, bodyBudget);
      // Dòng "[Nội dung]" đánh dấu hết phần có cấu trúc, bắt đầu phần thân tài liệu.
      result.set(vid, [structured, structured && body ? '[Nội dung]' : '', body].filter(Boolean).join('\n').slice(0, totalBudget));
    }
    return result;
  }

  /** Số hiệu, tên, cơ quan ban hành, tình trạng hiệu lực và điều khoản được ghi là căn cứ của tài liệu. */
  private async legalBasis(items: Array<{versionId:number}>): Promise<Map<number, string[]>> {
    const map = new Map<number, string[]>();
    const d = this.db.dialect;
    const add = (vid: number, line: string) => {
      const list = map.get(vid) ?? [];
      if (list.length < 8 && !list.includes(line)) list.push(line);
      map.set(vid, list);
    };
    const clean = (v: unknown) => String(v ?? '').replace(/[|\r\n]+/g, ' ').trim();
    const inList = (req: ReturnType<DatabaseService['request']>, prefix: string) =>
      items.slice(0,12).map((item,i)=>{ req.input(prefix+i,sql.BigInt,item.versionId); return '@'+prefix+i; }).join(',');
    try {
      const req = this.db.request();
      const res = await req.query(`
        SELECT kbd.knowledge_version_id AS "versionId", ld.document_number AS "documentNumber", ld.title AS "documentTitle",
               o.name AS "issuer", ld.effective_from AS "effectiveFrom", ld.validity_status AS "validityStatus"
        FROM ${d.tbl('knowledge_basis_document')} kbd
        JOIN ${d.tbl('legal_document')} ld ON ld.id = kbd.legal_document_id
        LEFT JOIN ${d.tbl('organization')} o ON o.id = ld.issuing_organization_id
        WHERE kbd.knowledge_version_id IN (${inList(req, 'bid')})
        ORDER BY kbd.knowledge_version_id, ld.id;
      `);
      for (const r of res.recordset as Array<Record<string, unknown>>) {
        if (!clean(r.documentNumber)) continue;
        const from = r.effectiveFrom instanceof Date ? r.effectiveFrom.toISOString().slice(0, 10) : clean(r.effectiveFrom).slice(0, 10);
        add(Number(r.versionId), `[Văn bản căn cứ] ${[r.documentNumber, r.documentTitle, r.issuer, r.validityStatus, from].map(clean).join(' | ')}`);
      }
      const pReq = this.db.request();
      const pRes = await pReq.query(`
        SELECT kbp.knowledge_version_id AS "versionId", ld.document_number AS "documentNumber", lp.provision_label AS "label"
        FROM ${d.tbl('knowledge_basis_provision')} kbp
        JOIN ${d.tbl('legal_provision_version')} pv ON pv.id = kbp.provision_version_id
        JOIN ${d.tbl('legal_provision')} lp ON lp.id = pv.provision_id
        JOIN ${d.tbl('legal_document')} ld ON ld.id = lp.legal_document_id
        WHERE kbp.knowledge_version_id IN (${inList(pReq, 'pid')})
        ORDER BY kbp.knowledge_version_id, lp.sequence_no;
      `);
      for (const r of pRes.recordset as Array<Record<string, unknown>>) {
        if (clean(r.label)) add(Number(r.versionId), `[Điều khoản] ${clean(r.label)} của ${clean(r.documentNumber)}`);
      }
    } catch { /* lược đồ cũ hoặc kiểm thử giả lập không có bảng căn cứ */ }
    return map;
  }

  private async sources(items: Array<{itemId: number; versionId: number}>, staff: boolean) {
    const result = new Map<number, Array<{title:string;url:string|null;status:string;verifiedAt:string|Date|null;validUntil:string|Date|null}>>();
    if (!items.length) return result;
    // Item identifiers are produced by our SQL query, not by the browser.
    const d = this.db.dialect;
    const request = this.db.request();
    const values = items.map((x,i) => {
      request.input('id'+i,sql.BigInt,staff?x.itemId:x.versionId);
      return '@id'+i;
    });
    const query = staff ? `
      -- STAFF-ONLY: read snapshots linked to exact version, including pending review.
      -- Do not misrepresent these rows as accepted/verified public evidence.
      SELECT e.version_id AS "versionId", s.title,
        COALESCE(ss.captured_url,s.canonical_url) AS url,
        COALESCE(latest.decision,'pending_review') AS "reviewStatus",
        latest.verified_at AS "verifiedAt", latest.valid_until AS "validUntil"
      FROM ${d.tbl('knowledge_version_source')} e
      JOIN ${d.tbl('source_snapshot')} ss ON ss.id=e.snapshot_id
      JOIN ${d.tbl('source')} s ON s.id=ss.source_id AND s.archived_at IS NULL
      ${d.lateralOne(
        'latest',
        `SELECT v.decision,v.verified_at,v.valid_until
         FROM ${d.tbl('source_verification')} v WHERE v.source_snapshot_id=ss.id
         ORDER BY v.verified_at DESC,v.id DESC`
      )}
      WHERE e.version_id IN (${items.map((x,i)=>{request.input('v'+i,sql.BigInt,x.versionId);return '@v'+i;}).join(',')})
      UNION ALL
      -- Older draft items may have candidate sources but no captured snapshot yet.
      SELECT kv.id AS "versionId",s.title,s.canonical_url AS url,
        'pending_review' AS "reviewStatus",${d.nullTimestamptz()} AS "verifiedAt",${d.nullTimestamptz()} AS "validUntil"
      FROM ${d.tbl('knowledge_source_candidate')} c
      JOIN ${d.tbl('knowledge_version')} kv ON kv.item_id=c.item_id
      JOIN ${d.tbl('source')} s ON s.id=c.source_id AND s.archived_at IS NULL
      WHERE kv.id IN (${items.map((x,i)=>'@v'+i).join(',')})
        AND NOT EXISTS (
          SELECT 1 FROM ${d.tbl('knowledge_version_source')} kvs
          JOIN ${d.tbl('source_snapshot')} snap ON snap.id=kvs.snapshot_id
          WHERE kvs.version_id=kv.id AND snap.source_id=c.source_id
        )
` : `
      SELECT e.version_id AS "versionId",s.title,
             COALESCE(ss.captured_url,s.canonical_url) AS url,
             latest.decision AS "reviewStatus",latest.verified_at AS "verifiedAt",latest.valid_until AS "validUntil"
      FROM ${d.tbl('knowledge_version_source')} e
      JOIN ${d.tbl('source_snapshot')} ss ON ss.id=e.snapshot_id
      JOIN ${d.tbl('source')} s ON s.id=ss.source_id
      ${d.lateralOne(
        'latest',
        `SELECT sv.decision,sv.verified_at,sv.valid_until FROM ${d.tbl('source_verification')} sv
         WHERE sv.source_snapshot_id=ss.id ORDER BY sv.verified_at DESC,sv.id DESC`,
        false
      )}
      WHERE e.version_id IN (${values.join(',')})
        AND latest.decision='accepted'
        AND (latest.valid_until IS NULL OR latest.valid_until>${d.now})
        AND s.archived_at IS NULL
      ORDER BY s.id;
    `;
    const q = await request.query(query);
    for (const row of q.recordset as RefRow[]) {
      const version = Number(row.versionId);
      if (!result.has(version)) result.set(version, []);
      const bucket = result.get(version)!;
      if (bucket.length < 8) bucket.push({title:row.title,url:row.url,status:row.reviewStatus,verifiedAt:row.verifiedAt??null,validUntil:row.validUntil??null});
    }
    return result;
  }
}
