import { Injectable } from '@nestjs/common';
import * as sql from '../database/db-types';
import { DatabaseService } from '../database/database.service';

export interface AutoCheckInput {
  domainCode?: unknown;
  businessCode?: unknown;
  title?: unknown;
  summary?: unknown;
  bodyMarkdown?: unknown;
  documentNumber?: unknown;
  issuingOrganizationId?: unknown;
  documentKind?: unknown;
  issuedOn?: unknown;
  effectiveFrom?: unknown;
  effectiveTo?: unknown;
  sourceUrl?: unknown;
  sha256?: unknown;
  relationKind?: unknown;
  targetDocumentId?: unknown;
  excludeVersionId?: number | null;
}

export interface AffectedDocument {
  id: number;
  documentNumber: string;
  title: string;
  reason: string;
}

export interface AutoCheckReport {
  passed: boolean;
  status: 'dat' | 'khong_dat';
  reasons: string[];
  affectedDocuments: AffectedDocument[];
}

export interface RiskClassifyInput {
  domainCode?: unknown;
  sourceUrl?: unknown;
  isStateSource?: unknown;
  usedOcr?: unknown;
  autoCheckStatus?: unknown;
  relationKind?: unknown;
  affectedCount?: unknown;
  effectiveFrom?: unknown;
  scopeOutsideHcm?: unknown;
  hasActionGuidance?: unknown;
  today?: unknown;
}

export interface RiskClassifyReport {
  riskLevel: 'thap' | 'cao';
  reviewTrack: 'nhanh' | 'xac_minh';
  queue: 'CHO_PHE_DUYET' | 'HANG_CHO_KIEM_DUYET';
  nextStep: string;
  reasons: string[];
}

const VALID_DOMAINS = new Set(['LEGAL', 'ADMIN', 'SCAM']);
const AFFECTING_RELATIONS = new Set(['sua_doi', 'bo_sung', 'thay_the', 'thay_the_mot_phan', 'bai_bo', 'bai_bo_mot_phan']);

function str(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function isIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  if (!Number.isFinite(Date.parse(value))) return false;
  return new Date(value).toISOString().slice(0, 10) === value;
}

@Injectable()
export class AutoCheckService {
  constructor(private readonly db: DatabaseService) {}

  async evaluate(input: AutoCheckInput): Promise<AutoCheckReport> {
    const reasons: string[] = [];
    const affectedDocuments: AffectedDocument[] = [];

    const domainCode = str(input.domainCode).toUpperCase();
    const businessCode = str(input.businessCode);
    const title = str(input.title);
    const summary = str(input.summary);
    const bodyMarkdown = str(input.bodyMarkdown);
    const documentNumber = str(input.documentNumber);
    const issuingOrgId = str(input.issuingOrganizationId);
    const documentKind = str(input.documentKind);
    const issuedOn = str(input.issuedOn);
    const effectiveFrom = str(input.effectiveFrom);
    const effectiveTo = str(input.effectiveTo);
    const sourceUrl = str(input.sourceUrl);
    const sha256 = str(input.sha256).toLowerCase();
    const relationKind = str(input.relationKind);
    const targetDocumentId = str(input.targetDocumentId);

    // 1. Kiểm tra đủ trường bắt buộc
    const missing: string[] = [];
    if (!VALID_DOMAINS.has(domainCode)) missing.push('Nhóm (LEGAL/ADMIN/SCAM)');
    if (businessCode.length < 3) missing.push('Mã nghiệp vụ');
    if (title.length < 5) missing.push('Tiêu đề');
    if (summary.length < 10) missing.push('Tóm tắt');
    if (bodyMarkdown.length < 20) missing.push('Nội dung chính');
    if (documentNumber.length < 2) missing.push('Số hiệu văn bản');
    if (!/^[1-9]\d{0,14}$/.test(issuingOrgId)) missing.push('Cơ quan ban hành');
    if (documentKind.length < 2) missing.push('Loại văn bản');
    if (!issuedOn) missing.push('Ngày ban hành');
    if (!effectiveFrom) missing.push('Ngày hiệu lực');
    if (!sourceUrl) missing.push('URL nguồn');
    if (!sha256) missing.push('Mã SHA-256');
    if (missing.length) {
      reasons.push(`Thiếu hoặc chưa đủ trường bắt buộc: ${missing.join(', ')}`);
    }

    // 2. Kiểm tra URL hợp lệ và bắt buộc HTTPS
    let normalizedUrl = '';
    if (sourceUrl) {
      try {
        const parsed = new URL(sourceUrl);
        if (parsed.protocol !== 'https:') {
          reasons.push('URL nguồn phải sử dụng giao thức HTTPS (https://)');
        } else {
          normalizedUrl = parsed.toString();
        }
      } catch {
        reasons.push('URL nguồn không đúng định dạng đường dẫn hợp lệ');
      }
    }

    // 3. Kiểm tra SHA-256 hợp lệ (64 ký tự hex)
    const validSha = /^[0-9a-f]{64}$/.test(sha256);
    if (sha256 && !validSha) {
      reasons.push('Mã SHA-256 không hợp lệ (phải gồm đúng 64 ký tự hex)');
    }

    // 4. Kiểm tra ngày tháng hợp lý
    const issuedOk = issuedOn ? isIsoDate(issuedOn) : false;
    const effFromOk = effectiveFrom ? isIsoDate(effectiveFrom) : false;
    const effToOk = !effectiveTo || isIsoDate(effectiveTo);
    if ((issuedOn && !issuedOk) || (effectiveFrom && !effFromOk) || (effectiveTo && !effToOk)) {
      reasons.push('Ngày tháng phải đúng định dạng YYYY-MM-DD hợp lệ');
    } else if (issuedOk && effFromOk) {
      if (effectiveFrom < issuedOn) {
        reasons.push('Ngày hiệu lực không được trước ngày ban hành');
      }
      if (effectiveTo && effectiveTo <= effectiveFrom) {
        reasons.push('Ngày hết hiệu lực phải sau ngày hiệu lực');
      }
    }

    // 5. Kiểm tra trùng lặp (mã nghiệp vụ, URL nguồn, SHA-256) và phát hiện văn bản cũ bị ảnh hưởng
    const d = this.db.dialect;
    if (businessCode.length >= 3) {
      const dupCode = await this.db.request().input('code', sql.NVarChar(60), businessCode).query(`
        SELECT ${d.top1Head} id FROM ${d.tbl('knowledge_item')} WHERE business_code=@code ${d.limit1Tail};
      `);
      if (dupCode.recordset.length) {
        reasons.push(`Trùng lặp mã nghiệp vụ "${businessCode}"`);
      }
    }

    if (normalizedUrl) {
      const dupUrl = await this.db.request().input('pat', sql.NVarChar(520), `%${normalizedUrl}%`).query(`
        SELECT ${d.top1Head} id, document_number AS "documentNumber"
        FROM ${d.tbl('legal_document')}
        WHERE official_status_note ${d.like} @pat ${d.limit1Tail};
      `);
      if (dupUrl.recordset.length) {
        reasons.push(`Trùng lặp URL nguồn với văn bản "${dupUrl.recordset[0].documentNumber}"`);
      }
    }

    if (validSha) {
      const shaHexSql = d.isPg
        ? `encode(content_sha256, 'hex') = LOWER(@shaHex)`
        : `LOWER(CONVERT(VARCHAR(64), content_sha256, 2)) = LOWER(@shaHex)`;
      const dupSha = await this.db.request().input('shaHex', sql.NVarChar(64), sha256).query(`
        SELECT ${d.top1Head} id FROM ${d.tbl('knowledge_version')} WHERE ${shaHexSql} ${d.limit1Tail};
      `);
      if (dupSha.recordset.length) {
        reasons.push('Trùng lặp mã SHA-256 với phiên bản tài liệu đã tồn tại');
      }
    }

    // Phát hiện văn bản cũ bị ảnh hưởng (trùng số hiệu hoặc có quan hệ sửa đổi/thay thế/bãi bỏ)
    if (documentNumber.length >= 2) {
      const sameNum = await this.db.request().input('num', sql.NVarChar(100), documentNumber).query(`
        SELECT id, document_number AS "documentNumber", title
        FROM ${d.tbl('legal_document')}
        WHERE document_number = @num;
      `);
      for (const row of sameNum.recordset as Array<{ id: number; documentNumber: string; title: string }>) {
        affectedDocuments.push({
          id: Number(row.id),
          documentNumber: row.documentNumber,
          title: row.title,
          reason: 'Trùng số hiệu với văn bản đang có',
        });
      }
    }

    if (relationKind && AFFECTING_RELATIONS.has(relationKind) && /^[1-9]\d{0,14}$/.test(targetDocumentId)) {
      const targetDoc = await this.db.request().input('tid', sql.BigInt, Number(targetDocumentId)).query(`
        SELECT ${d.top1Head} id, document_number AS "documentNumber", title
        FROM ${d.tbl('legal_document')}
        WHERE id = @tid ${d.limit1Tail};
      `);
      for (const row of targetDoc.recordset as Array<{ id: number; documentNumber: string; title: string }>) {
        if (!affectedDocuments.some((x) => x.id === Number(row.id))) {
          affectedDocuments.push({
            id: Number(row.id),
            documentNumber: row.documentNumber,
            title: row.title,
            reason: `Bị tác động bởi quan hệ "${relationKind}"`,
          });
        }
      }
    }

    const passed = reasons.length === 0;
    return {
      passed,
      status: passed ? 'dat' : 'khong_dat',
      reasons,
      affectedDocuments,
    };
  }

  classifyRisk(input: RiskClassifyInput): RiskClassifyReport {
    const reasons: string[] = [];
    const domainCode = str(input.domainCode).toUpperCase();
    const sourceUrl = str(input.sourceUrl);
    const autoCheckStatus = str(input.autoCheckStatus) || 'dat';
    const relationKind = str(input.relationKind);
    const effectiveFrom = str(input.effectiveFrom);
    const today = isIsoDate(str(input.today)) ? str(input.today) : new Date().toISOString().slice(0, 10);
    const affectedCount = Number(input.affectedCount ?? 0);

    if (!sourceUrl) {
      reasons.push('Nhập tay không có URL nguồn');
    }
    if (input.isStateSource === false) {
      reasons.push('Nguồn ngoài nhà nước hoặc báo chí');
    }
    if (input.usedOcr === true) {
      reasons.push('Tệp quét (OCR) cần đối chiếu lại bản gốc');
    }
    if (autoCheckStatus !== 'dat') {
      reasons.push('Kiểm tra tự động chưa đạt hoàn toàn (' + autoCheckStatus + ')');
    }
    if ((relationKind && AFFECTING_RELATIONS.has(relationKind)) || affectedCount > 0) {
      reasons.push('Sửa đổi, bổ sung, thay thế hoặc bãi bỏ văn bản hiện có');
    }
    if (effectiveFrom && isIsoDate(effectiveFrom) && effectiveFrom > today) {
      reasons.push('Văn bản chưa đến ngày hiệu lực (' + effectiveFrom + ')');
    }
    if (input.scopeOutsideHcm === true) {
      reasons.push('Phạm vi áp dụng khác địa bàn TP.HCM');
    }
    if (domainCode === 'SCAM' && input.hasActionGuidance === true) {
      reasons.push('Cảnh báo lừa đảo có hướng dẫn hành động');
    }

    const isHigh = reasons.length > 0;
    return isHigh
      ? {
          riskLevel: 'cao',
          reviewTrack: 'xac_minh',
          queue: 'HANG_CHO_KIEM_DUYET',
          nextStep: 'Vào hàng chờ Kiểm duyệt viên (TV-B) xác minh đối chiếu bản gốc trước khi phê duyệt công bố.',
          reasons,
        }
      : {
          riskLevel: 'thap',
          reviewTrack: 'nhanh',
          queue: 'CHO_PHE_DUYET',
          nextStep: 'Luồng nhanh: đi thẳng sang hàng chờ Người phê duyệt công bố (TV-C).',
          reasons: ['Nguồn nhà nước tin cậy, qua đủ Bước 2, còn hiệu lực và không thay thế/sửa đổi văn bản khác.'],
        };
  }
}
