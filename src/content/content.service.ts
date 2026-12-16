import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import * as sql from '../database/db-types';
import { DatabaseService } from '../database/database.service';
import { publicVisibility } from '../procedures/procedures.queries';

const DOMAINS = ['LEGAL', 'ADMIN', 'SCAM'] as const;
function checkDomain(domain?: string): string {
  if (!domain || !DOMAINS.includes(domain as typeof DOMAINS[number])) {
    throw new BadRequestException('domain must be LEGAL, ADMIN or SCAM');
  }
  return domain;
}
function checkKeyword(q?: string): string {
  if (!q) return '';
  const text = q.trim();
  if (text.length > 80) throw new BadRequestException('Search text is too long');
  return text;
}

@Injectable()
export class ContentService {
  constructor(private readonly db: DatabaseService) {}

  async categories(domain?: string) {
    const d = this.db.dialect;
    const code = checkDomain(domain);
    const result = await this.db.request().input('domain', sql.NVarChar(24), code).query(`
      SELECT c.id, c.code, c.name
      FROM ${d.tbl('category')} AS c
      INNER JOIN ${d.tbl('domain')} AS d ON d.id = c.domain_id
      WHERE d.code = @domain AND d.is_active = ${d.boolTrue} AND c.is_active = ${d.boolTrue}
      ORDER BY c.name;
    `);
    return result.recordset;
  }

  async list(domain?: string, q?: string) {
    const d = this.db.dialect;
    const code = checkDomain(domain);
    const keyword = checkKeyword(q);
    // Escape SQL LIKE metacharacters; all values are bound parameters.
    const pattern = '%' + keyword.replace(/[\\%_\[]/g, (s) => '\\' + s) + '%';
    const result = await this.db.request()
      .input('domain', sql.NVarChar(24), code)
      .input('keyword', sql.NVarChar(80), keyword)
      .input('pattern', sql.NVarChar(250), pattern)
      .query(`
        WITH visible AS (
          SELECT ki.business_code AS "businessCode", ki.kind,
                 kv.id AS "versionId", kv.title, kv.summary,
                 kv.effective_from AS "effectiveFrom",
                 primaryCategory.code AS "primaryCategoryCode",
                 primaryCategory.name AS "primaryCategoryName",
                 ROW_NUMBER() OVER (
                   PARTITION BY ki.id ORDER BY kv.effective_from DESC, kv.version_no DESC, kv.id DESC
                 ) AS rn
          FROM ${d.tbl('knowledge_item')} AS ki
          INNER JOIN ${d.tbl('domain')} AS d ON d.id = ki.domain_id
          INNER JOIN ${d.tbl('knowledge_version')} AS kv ON kv.item_id = ki.id
          ${d.lateralOne(
            'primaryCategory',
            `SELECT c.code, c.name
             FROM ${d.tbl('item_category')} AS ic
             INNER JOIN ${d.tbl('category')} AS c ON c.id = ic.category_id AND c.domain_id = ki.domain_id
             WHERE ic.item_id = ki.id AND ic.is_primary = ${d.boolTrue} AND c.is_active = ${d.boolTrue}
             ORDER BY c.id`
          )}
          WHERE d.code = @domain AND ki.deleted_at IS NULL
            AND (@keyword = '' OR kv.title ${d.like} @pattern ESCAPE '\\'
                 OR kv.summary ${d.like} @pattern ESCAPE '\\')
            ${publicVisibility(d)}
        )
        SELECT ${d.topHead(50)} "businessCode", kind, "versionId", title, summary,
               "effectiveFrom", "primaryCategoryCode", "primaryCategoryName"
        FROM visible WHERE rn = 1 ORDER BY title ${d.limitTail(50)};
      `);
    return result.recordset;
  }

  async detail(businessCode: string) {
    const d = this.db.dialect;
    if (!/^[A-Za-z0-9_-]{1,100}$/.test(businessCode)) {
      throw new BadRequestException('Invalid business code');
    }
    const result = await this.db.request()
      .input('code', sql.NVarChar(100), businessCode)
      .query(`
        SELECT ${d.top1Head} ki.business_code AS "businessCode", d.code AS domain,
               ki.kind, kv.id AS "versionId", kv.title, kv.summary,
               kv.body_markdown AS "bodyMarkdown",
               kv.effective_from AS "effectiveFrom", kv.effective_to AS "effectiveTo",
               primaryCategory.code AS "primaryCategoryCode",
               primaryCategory.name AS "primaryCategoryName"
        FROM ${d.tbl('knowledge_item')} AS ki
        INNER JOIN ${d.tbl('domain')} AS d ON d.id = ki.domain_id
        INNER JOIN ${d.tbl('knowledge_version')} AS kv ON kv.item_id = ki.id
        ${d.lateralOne(
          'primaryCategory',
          `SELECT c.code, c.name
           FROM ${d.tbl('item_category')} AS ic
           INNER JOIN ${d.tbl('category')} AS c ON c.id = ic.category_id AND c.domain_id = ki.domain_id
           WHERE ic.item_id = ki.id AND ic.is_primary = ${d.boolTrue} AND c.is_active = ${d.boolTrue}
           ORDER BY c.id`
        )}
        WHERE ki.business_code = @code AND ki.deleted_at IS NULL
          ${publicVisibility(d)}
        ORDER BY kv.effective_from DESC, kv.version_no DESC, kv.id DESC
        ${d.limit1Tail};
      `);
    if (!result.recordset.length) throw new NotFoundException('Published content not found');
    const record = result.recordset[0];
    // Only show sources that are linked to THIS published version and whose latest
    // independent verification is accepted and still valid. Never expose draft candidates.
    const sources = await this.db.request()
      .input('versionId', sql.BigInt, record.versionId)
      .query(`
        SELECT DISTINCT s.title, s.canonical_url AS url
        FROM ${d.tbl('knowledge_version_source')} AS kvs
        JOIN ${d.tbl('source_snapshot')} AS ss ON ss.id = kvs.snapshot_id
        JOIN ${d.tbl('source')} AS s ON s.id = ss.source_id
        ${d.lateralOne(
          'verification',
          `SELECT sv.decision, sv.valid_until
           FROM ${d.tbl('source_verification')} AS sv
           WHERE sv.source_snapshot_id = ss.id
           ORDER BY sv.verified_at DESC, sv.id DESC`
        )}
        WHERE kvs.version_id = @versionId
          AND verification.decision = 'accepted'
          AND (verification.valid_until IS NULL
               OR verification.valid_until > ${d.now})
          AND s.canonical_url LIKE 'https://%'
        ORDER BY s.title;
      `);
    return { ...record, sources: sources.recordset };
  }
}
