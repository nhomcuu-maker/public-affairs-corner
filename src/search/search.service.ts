import { BadRequestException, Injectable } from '@nestjs/common';
import * as sql from '../database/db-types';
import { DatabaseService } from '../database/database.service';
import { publicVisibility } from '../procedures/procedures.queries';
import { SearchLink, SearchParams, SearchRow, reviewMeta, searchGraph, stripInternalCode, pickPassages } from './search.logic';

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
        LEFT JOIN ${d.tbl('app_user')} ap ON ap.id=kv.approved_by
        WHERE i.deleted_at IS NULL AND d.code IN ('LEGAL','ADMIN','SCAM')
          ${visibility}
      )
      SELECT ${d.topHead(MAX_CANDIDATES)} "itemId","versionId","businessCode",domain,category,title,
             summary,sample,"editorialStatus","effectiveFrom","effectiveTo","publishedAt","reviewTrack","approvedByEmail"
      FROM eligible WHERE rn=1 ORDER BY "createdAt" DESC,"versionId" DESC
      ${d.limitTail(MAX_CANDIDATES)};
    `);
    const rowsRaw = candidatesResult.recordset as SearchRow[];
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
          validityStatus?: string;
          newDocNumber?: string;
          newTitle?: string;
          relationKind?: string;
          effectiveOn?: string | Date;
        }>) {
          const vid = Number(vr.versionId);
          if (['het_hieu_luc', 'ngung_hieu_luc', 'chua_hieu_luc'].includes(String(vr.validityStatus ?? ''))) {
            expiredVersions.add(vid);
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
      SELECT kv.id AS "versionId", kv.summary, LEFT(kv.body_markdown, 100000) AS excerpt,
             pd.processing_time_text AS "processingTime", pd.result_description AS "resultDescription",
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
    for(const row of query.recordset as Array<Record<string, unknown>>) {
      const vid = Number(row.versionId);
      const parts: string[] = [];
      const steps = stepsMap.get(vid);
      if (steps?.length) parts.push(...steps);
      const docs = docMap.get(vid);
      if (docs?.length) parts.push(...docs);
      if (row.processingTime) parts.push(`[Thời hạn] ${String(row.processingTime)}`);
      if (row.resultDescription) parts.push(`[Kết quả] ${String(row.resultDescription)}`);
      if (row.entitlementText) parts.push(`[Quyền lợi] ${String(row.entitlementText)}`);
      if (row.claimGuidance) parts.push(`[Hướng dẫn] ${String(row.claimGuidance)}`);
      const conds = condMap.get(vid);
      if (conds?.length) parts.push(...conds);
      if (row.warningSigns) parts.push(`[Dấu hiệu] ${String(row.warningSigns)}`);
      if (row.immediateActions) parts.push(`[Xử lý ngay] ${String(row.immediateActions)}`);
      if (row.reportingGuidance) parts.push(`[Nơi trình báo] ${String(row.reportingGuidance)}`);
      // Trợ lý cắt mỗi tài liệu còn khoảng 2.200 ký tự: rút ngắn phần nội dung dài để không mất bước, giấy tờ, lệ phí.
      const structured = parts.filter(Boolean).join('\n');
      const body = pickPassages(stripInternalCode(row.excerpt), question, Math.max(600, 2100 - structured.length));
      result.set(vid, [body, structured].filter(Boolean).join('\n'));
    }
    return result;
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
