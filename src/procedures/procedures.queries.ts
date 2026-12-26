import { getDialect, SqlDialect } from '../database/sql-dialect';

// The public API MUST filter publication state + time + withdrawal.
// Date is computed for Vietnam local calendar date (UTC+7, no daylight savings).
export function publicVisibility(d: SqlDialect): string {
  return `
  AND ${d.isPg ? "kv.editorial_status = 'published'" : "kv.editorial_status = N'published'"}
  AND kv.approved_at IS NOT NULL
  AND kv.approved_by IS NOT NULL
  AND kv.published_at IS NOT NULL
  AND kv.published_at <= ${d.now}
  AND kv.withdrawn_at IS NULL
  AND kv.effective_from IS NOT NULL
  AND kv.effective_from <= ${d.vnDate}
  AND (kv.effective_to IS NULL
       OR kv.effective_to > ${d.vnDate})
  -- Defense in depth: a published article must still have accepted, unexpired evidence.
  AND EXISTS (
    SELECT 1 FROM ${d.tbl('knowledge_version_source')} AS e
    WHERE e.version_id = kv.id
  )
  AND NOT EXISTS (
    SELECT 1
    FROM ${d.tbl('knowledge_version_source')} AS e
    ${d.lateralOne(
      'verification',
      `SELECT sv.decision, sv.valid_until
       FROM ${d.tbl('source_verification')} AS sv
       WHERE sv.source_snapshot_id = e.snapshot_id
       ORDER BY sv.verified_at DESC, sv.id DESC`
    )}
    WHERE e.version_id = kv.id
      AND (
        verification.decision IS NULL
        OR ${d.isPg ? "verification.decision <> 'accepted'" : "verification.decision <> N'accepted'"}
        OR (verification.valid_until IS NOT NULL
            AND verification.valid_until <= ${d.now})
      )
  )
`;
}

// Default PostgreSQL constant kept for backwards compatibility
export const PUBLIC_VISIBILITY = publicVisibility(getDialect('postgres'));

export function publicListSql(d: SqlDialect): string {
  return `
  WITH visible AS (
    SELECT
      ki.id AS "itemId", ki.business_code AS "businessCode",
      kv.id AS "versionId", kv.version_no AS "versionNo",
      kv.title, kv.summary, pd.procedure_code AS "procedureCode",
      ROW_NUMBER() OVER (
        PARTITION BY ki.id
        ORDER BY kv.effective_from DESC, kv.version_no DESC
      ) AS rn
    FROM ${d.tbl('knowledge_item')} AS ki
    INNER JOIN ${d.tbl('domain')} AS d ON d.id = ki.domain_id
    INNER JOIN ${d.tbl('knowledge_version')} AS kv ON kv.item_id = ki.id
    LEFT JOIN ${d.tbl('procedure_detail')} AS pd ON pd.version_id = kv.id
    WHERE d.code = 'ADMIN'
      AND ki.kind = 'procedure'
      AND ki.deleted_at IS NULL
      ${publicVisibility(d)}
      AND EXISTS (
        SELECT 1 FROM ${d.tbl('item_scope')} AS sc
        WHERE sc.version_id = kv.id
          AND (sc.scope_kind = 'nationwide'
               OR (${d.isPg ? 'CAST(@provinceCode AS TEXT)' : '@provinceCode'} IS NOT NULL AND sc.scope_kind = 'unit' AND EXISTS (
                 SELECT 1 FROM ${d.tbl('admin_unit')} AS au
                 WHERE au.id = sc.admin_unit_id
                   AND au.official_code = @provinceCode
                   AND au.level = 'province'
                   AND au.valid_from <= ${d.vnDate}
                   AND (au.valid_to IS NULL OR au.valid_to > ${d.vnDate})
               )))
      )
  )
  SELECT ${d.topHead(500)} "itemId", "businessCode", "versionId", "versionNo", title, summary, "procedureCode"
  FROM visible WHERE rn = 1 ORDER BY title ${d.limitTail(500)};
`;
}

export function detailSql(publishedOnly: boolean, d: SqlDialect = getDialect('postgres')): string {
  return `
    SELECT ${d.top1Head}
      ki.id AS "itemId", ki.business_code AS "businessCode",
      kv.id AS "versionId", kv.version_no AS "versionNo",
      kv.editorial_status AS "editorialStatus",
      kv.title, kv.summary, kv.body_markdown AS "bodyMarkdown",
      pd.procedure_code AS "procedureCode",
      pd.eligibility_note AS "eligibilityNote",
      pd.processing_time_text AS "processingTime",
      pd.result_description AS "resultDescription",
      pd.structured_meta AS "structuredMeta"
    FROM ${d.tbl('knowledge_item')} AS ki
    INNER JOIN ${d.tbl('domain')} AS d ON d.id = ki.domain_id
    INNER JOIN ${d.tbl('knowledge_version')} AS kv ON kv.item_id = ki.id
    LEFT JOIN ${d.tbl('procedure_detail')} AS pd ON pd.version_id = kv.id
    WHERE ki.business_code = @businessCode
      AND d.code = 'ADMIN'
      AND ki.kind = 'procedure'
      AND ki.deleted_at IS NULL
      ${publishedOnly ? publicVisibility(d) : ''}
      ${publishedOnly ? `AND EXISTS (
        SELECT 1 FROM ${d.tbl('item_scope')} sc
        WHERE sc.version_id = kv.id AND (
          sc.scope_kind = 'nationwide' OR
          (${d.isPg ? 'CAST(@provinceCode AS TEXT)' : '@provinceCode'} IS NOT NULL AND sc.scope_kind = 'unit' AND EXISTS (
            SELECT 1 FROM ${d.tbl('admin_unit')} au
            WHERE au.id = sc.admin_unit_id AND au.official_code = @provinceCode
              AND au.level = 'province'
              AND au.valid_from <= ${d.vnDate}
              AND (au.valid_to IS NULL OR au.valid_to > ${d.vnDate})
          ))
        )
      )` : ''}
    ORDER BY kv.version_no DESC, kv.id DESC
    ${d.limit1Tail};
  `;
}
