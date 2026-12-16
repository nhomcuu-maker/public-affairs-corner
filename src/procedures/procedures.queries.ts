// The public API MUST filter publication state + time + withdrawal.
// Date is computed for Vietnam local calendar date (UTC+7, no daylight savings).
export const PUBLIC_VISIBILITY = `
  AND kv.editorial_status = 'published'
  AND kv.approved_at IS NOT NULL
  AND kv.approved_by IS NOT NULL
  AND kv.published_at IS NOT NULL
  AND kv.published_at <= NOW()
  AND kv.withdrawn_at IS NULL
  AND kv.effective_from IS NOT NULL
  AND kv.effective_from <= (NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh')::DATE
  AND (kv.effective_to IS NULL
       OR kv.effective_to > (NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh')::DATE)
  -- Defense in depth: a published article must still have accepted, unexpired evidence.
  AND EXISTS (
    SELECT 1 FROM knowledge_version_source AS e
    WHERE e.version_id = kv.id
  )
  AND NOT EXISTS (
    SELECT 1
    FROM knowledge_version_source AS e
    LEFT JOIN LATERAL (
      SELECT sv.decision, sv.valid_until
      FROM source_verification AS sv
      WHERE sv.source_snapshot_id = e.snapshot_id
      ORDER BY sv.verified_at DESC, sv.id DESC
      LIMIT 1
    ) AS verification ON TRUE
    WHERE e.version_id = kv.id
      AND (
        verification.decision IS NULL
        OR verification.decision <> 'accepted'
        OR (verification.valid_until IS NOT NULL
            AND verification.valid_until <= NOW())
      )
  )
`;

export const PUBLIC_LIST_SQL = `
  WITH visible AS (
    SELECT
      ki.id AS "itemId", ki.business_code AS "businessCode",
      kv.id AS "versionId", kv.version_no AS "versionNo",
      kv.title, kv.summary, pd.procedure_code AS "procedureCode",
      ROW_NUMBER() OVER (
        PARTITION BY ki.id
        ORDER BY kv.effective_from DESC, kv.version_no DESC
      ) AS rn
    FROM knowledge_item AS ki
    INNER JOIN domain AS d ON d.id = ki.domain_id
    INNER JOIN knowledge_version AS kv ON kv.item_id = ki.id
    INNER JOIN procedure_detail AS pd ON pd.version_id = kv.id
    WHERE d.code = 'ADMIN'
      AND ki.kind = 'procedure'
      AND ki.deleted_at IS NULL
      ${PUBLIC_VISIBILITY}
      AND EXISTS (
        SELECT 1 FROM item_scope AS sc
        WHERE sc.version_id = kv.id
          AND (sc.scope_kind = 'nationwide'
               OR (@provinceCode IS NOT NULL AND sc.scope_kind = 'unit' AND EXISTS (
                 SELECT 1 FROM admin_unit AS au
                 WHERE au.id = sc.admin_unit_id
                   AND au.official_code = @provinceCode
                   AND au.level = 'province'
                   AND au.valid_from <= (NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh')::DATE
                   AND (au.valid_to IS NULL OR au.valid_to > (NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh')::DATE)
               )))
      )
  )
  SELECT "itemId", "businessCode", "versionId", "versionNo", title, summary, "procedureCode"
  FROM visible WHERE rn = 1 ORDER BY title LIMIT 50;
`;

export function detailSql(publishedOnly: boolean): string {
  return `
    SELECT
      ki.id AS "itemId", ki.business_code AS "businessCode",
      kv.id AS "versionId", kv.version_no AS "versionNo",
      kv.editorial_status AS "editorialStatus",
      kv.title, kv.summary, kv.body_markdown AS "bodyMarkdown",
      pd.procedure_code AS "procedureCode",
      pd.eligibility_note AS "eligibilityNote",
      pd.processing_time_text AS "processingTime",
      pd.result_description AS "resultDescription"
    FROM knowledge_item AS ki
    INNER JOIN domain AS d ON d.id = ki.domain_id
    INNER JOIN knowledge_version AS kv ON kv.item_id = ki.id
    INNER JOIN procedure_detail AS pd ON pd.version_id = kv.id
    WHERE ki.business_code = @businessCode
      AND d.code = 'ADMIN'
      AND ki.kind = 'procedure'
      AND ki.deleted_at IS NULL
      ${publishedOnly ? PUBLIC_VISIBILITY : ''}
      ${publishedOnly ? `AND EXISTS (
        SELECT 1 FROM item_scope sc
        WHERE sc.version_id = kv.id AND (
          sc.scope_kind = 'nationwide' OR
          (@provinceCode IS NOT NULL AND sc.scope_kind = 'unit' AND EXISTS (
            SELECT 1 FROM admin_unit au
            WHERE au.id = sc.admin_unit_id AND au.official_code = @provinceCode
              AND au.level = 'province'
              AND au.valid_from <= (NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh')::DATE
              AND (au.valid_to IS NULL OR au.valid_to > (NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh')::DATE)
          ))
        )
      )` : ''}
    ORDER BY kv.version_no DESC, kv.id DESC
    LIMIT 1;
  `;
}
