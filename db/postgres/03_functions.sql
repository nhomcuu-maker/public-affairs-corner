-- ============================================================================
-- GocDanSinh - PostgreSQL / Supabase: ham va thu tuc
-- Dich 1-1 tu dbo.* cua SQL Server (sql/01 muc 03-04, sql/11). Cung ten, cung
-- tham so, cung ma loi (ma loi nam o DETAIL dang 'GDS-52003').
-- Chay sau 01_schema.sql va 02_seed_core.sql. Chay lai an toan.
-- ============================================================================

-- Nem loi co ma giong SQL Server (THROW 5xxxx).
CREATE OR REPLACE FUNCTION gds_throw(p_code INT, p_msg TEXT) RETURNS VOID
LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION USING MESSAGE = p_msg, DETAIL = 'GDS-' || p_code, ERRCODE = 'P0001';
END;
$$;

-- Bang ma UTF-16LE cua chuoi (giong CONVERT(VARBINARY, NVARCHAR) trong SQL Server)
-- de ban bam SHA-256 cua hai he trung nhau.
CREATE OR REPLACE FUNCTION gds_utf16le(p_text TEXT) RETURNS BYTEA
LANGUAGE plpgsql IMMUTABLE AS $$
DECLARE
  out_hex TEXT := '';
  cp INT; hi INT; lo INT; i INT;
BEGIN
  IF p_text IS NULL THEN RETURN NULL; END IF;
  FOR i IN 1..char_length(p_text) LOOP
    cp := ascii(substr(p_text, i, 1));
    IF cp < 65536 THEN
      out_hex := out_hex || lpad(to_hex(cp & 255), 2, '0') || lpad(to_hex(cp >> 8), 2, '0');
    ELSE
      cp := cp - 65536;
      hi := 55296 + (cp >> 10);
      lo := 56320 + (cp & 1023);
      out_hex := out_hex || lpad(to_hex(hi & 255), 2, '0') || lpad(to_hex(hi >> 8), 2, '0')
                         || lpad(to_hex(lo & 255), 2, '0') || lpad(to_hex(lo >> 8), 2, '0');
    END IF;
  END LOOP;
  RETURN decode(out_hex, 'hex');
END;
$$;

-- Kiem tra nguoi dung dang hoat dong va co mot trong cac vai tro.
CREATE OR REPLACE FUNCTION gds_has_role(p_user_id BIGINT, p_roles TEXT[]) RETURNS BOOLEAN
LANGUAGE sql STABLE AS $$
  SELECT EXISTS (
    SELECT 1 FROM user_role ur
    JOIN role r ON r.id = ur.role_id
    JOIN app_user u ON u.id = ur.user_id
    WHERE ur.user_id = p_user_id AND u.account_status = 'active' AND r.role_code = ANY (p_roles));
$$;

-- Khoa theo muc noi dung (thay cho sp_getapplock 'gocdansinh:item:<id>').
CREATE OR REPLACE FUNCTION gds_lock(p_resource TEXT) RETURNS VOID
LANGUAGE sql AS $$ SELECT pg_advisory_xact_lock(hashtextextended(p_resource, 0)); $$;

-- ---------------------------------------------------------------------------
-- dbo.usp_approve_knowledge_version
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION usp_approve_knowledge_version(
  p_version_id BIGINT,
  p_reviewer_user_id BIGINT,
  p_reason_note TEXT DEFAULT NULL
) RETURNS VOID
LANGUAGE plpgsql AS $$
DECLARE
  v_item_id BIGINT; v_created_by BIGINT; v_status TEXT; v_kind TEXT; v_domain TEXT;
  v_now TIMESTAMPTZ := clock_timestamp();
  v_rows INT;
BEGIN
  SELECT item_id, created_by, editorial_status INTO v_item_id, v_created_by, v_status
  FROM knowledge_version WHERE id = p_version_id FOR UPDATE;
  IF v_item_id IS NULL THEN PERFORM gds_throw(52020, 'Version does not exist'); END IF;
  PERFORM gds_lock('gocdansinh:item:' || v_item_id);
  IF v_status <> 'review' THEN PERFORM gds_throw(52022, 'Only submitted version can be approved'); END IF;
  IF v_created_by = p_reviewer_user_id THEN PERFORM gds_throw(52023, 'Reviewer must differ from author'); END IF;
  IF NOT gds_has_role(p_reviewer_user_id, ARRAY['reviewer','admin']) THEN
    PERFORM gds_throw(52024, 'Reviewer authorization missing');
  END IF;
  SELECT i.kind, d.code INTO v_kind, v_domain
  FROM knowledge_item i JOIN domain d ON d.id = i.domain_id WHERE i.id = v_item_id;
  IF (v_kind = 'procedure' AND v_domain <> 'ADMIN') OR (v_kind = 'benefit' AND v_domain <> 'LEGAL')
     OR (v_kind = 'scam' AND v_domain <> 'SCAM') THEN
    PERFORM gds_throw(52026, 'Incorrect item domain for its kind');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM item_category WHERE item_id = v_item_id AND is_primary)
     OR NOT EXISTS (SELECT 1 FROM item_scope WHERE version_id = p_version_id) THEN
    PERFORM gds_throw(52027, 'Primary category and item scope required before approval');
  END IF;
  IF (v_kind = 'procedure' AND (
        NOT EXISTS (SELECT 1 FROM procedure_detail WHERE version_id = p_version_id) OR
        NOT EXISTS (SELECT 1 FROM procedure_step WHERE version_id = p_version_id) OR
        NOT EXISTS (SELECT 1 FROM procedure_office WHERE version_id = p_version_id)))
     OR (v_kind = 'benefit' AND (
        NOT EXISTS (SELECT 1 FROM benefit_detail WHERE version_id = p_version_id) OR
        NOT EXISTS (SELECT 1 FROM benefit_condition WHERE version_id = p_version_id)))
     OR (v_kind = 'scam' AND (
        NOT EXISTS (SELECT 1 FROM scam_detail WHERE version_id = p_version_id) OR
        NOT EXISTS (SELECT 1 FROM scam_indicator WHERE version_id = p_version_id))) THEN
    PERFORM gds_throw(52028, 'Incomplete subtype content cannot be approved');
  END IF;
  IF (v_kind <> 'procedure' AND EXISTS (SELECT 1 FROM procedure_detail WHERE version_id = p_version_id))
     OR (v_kind <> 'benefit' AND EXISTS (SELECT 1 FROM benefit_detail WHERE version_id = p_version_id))
     OR (v_kind <> 'scam' AND EXISTS (SELECT 1 FROM scam_detail WHERE version_id = p_version_id)) THEN
    PERFORM gds_throw(52029, 'Wrong subtype cannot be approved');
  END IF;
  IF v_kind IN ('procedure','benefit')
     AND NOT EXISTS (SELECT 1 FROM knowledge_basis_document WHERE knowledge_version_id = p_version_id)
     AND NOT EXISTS (SELECT 1 FROM knowledge_basis_provision WHERE knowledge_version_id = p_version_id) THEN
    PERFORM gds_throw(52030, 'Missing legal basis');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM knowledge_version_source WHERE version_id = p_version_id) THEN
    PERFORM gds_throw(52031, 'No evidence snapshot');
  END IF;
  IF v_kind IN ('procedure','benefit') AND NOT EXISTS (
       SELECT 1 FROM knowledge_version_source ks
       JOIN source_snapshot ss ON ss.id = ks.snapshot_id
       JOIN source src ON src.id = ss.source_id
       WHERE ks.version_id = p_version_id AND src.trust_tier <= 2) THEN
    PERFORM gds_throw(52032, 'Legal guidance requires an authoritative source');
  END IF;
  IF EXISTS (
       SELECT 1 FROM knowledge_version_source ks
       LEFT JOIN LATERAL (
         SELECT v.decision, v.valid_until FROM source_verification v
         WHERE v.source_snapshot_id = ks.snapshot_id AND v.verified_at <= v_now
         ORDER BY v.verified_at DESC, v.id DESC LIMIT 1) last_v ON TRUE
       WHERE ks.version_id = p_version_id AND
         (last_v.decision IS NULL OR last_v.decision <> 'accepted' OR
          (last_v.valid_until IS NOT NULL AND last_v.valid_until <= v_now))) THEN
    PERFORM gds_throw(52033, 'Unverified snapshot in evidence set');
  END IF;

  UPDATE knowledge_version
     SET editorial_status = 'approved', approved_at = v_now, approved_by = p_reviewer_user_id
   WHERE id = p_version_id AND editorial_status = 'review';
  GET DIAGNOSTICS v_rows = ROW_COUNT;
  IF v_rows <> 1 THEN PERFORM gds_throw(52025, 'Approval state conflict'); END IF;
  INSERT INTO moderation_event(version_id, actor_id, action, from_status, to_status, reason_note, occurred_at)
  VALUES (p_version_id, p_reviewer_user_id, 'approve', 'review', 'approved', p_reason_note, v_now);
END;
$$;

-- ---------------------------------------------------------------------------
-- dbo.usp_publish_knowledge_version
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION usp_publish_knowledge_version(
  p_version_id BIGINT,
  p_publisher_user_id BIGINT
) RETURNS VOID
LANGUAGE plpgsql AS $$
DECLARE
  v_item_id BIGINT; v_kind TEXT; v_domain TEXT; v_from DATE; v_to DATE;
  v_created_by BIGINT; v_approved_by BIGINT; v_status TEXT; v_approved_at TIMESTAMPTZ;
  v_now TIMESTAMPTZ := clock_timestamp();
  v_rows INT;
BEGIN
  SELECT v.item_id, i.kind, d.code, v.effective_from, v.effective_to, v.created_by, v.approved_by,
         v.approved_at, v.editorial_status
    INTO v_item_id, v_kind, v_domain, v_from, v_to, v_created_by, v_approved_by, v_approved_at, v_status
  FROM knowledge_version v
  JOIN knowledge_item i ON i.id = v.item_id
  JOIN domain d ON d.id = i.domain_id
  WHERE v.id = p_version_id
  FOR UPDATE OF v;
  IF v_item_id IS NULL THEN PERFORM gds_throw(52001, 'Missing knowledge version'); END IF;
  PERFORM gds_lock('gocdansinh:item:' || v_item_id);
  IF v_status <> 'approved' OR v_approved_by IS NULL OR v_approved_at IS NULL THEN
    PERFORM gds_throw(52003, 'Version not approved');
  END IF;
  IF v_from IS NULL THEN PERFORM gds_throw(52004, 'Effective-from required'); END IF;
  IF v_approved_by = v_created_by THEN PERFORM gds_throw(52005, 'Self-approval forbidden'); END IF;
  IF v_approved_at > v_now THEN PERFORM gds_throw(52006, 'Approval timestamp is in future'); END IF;
  IF NOT gds_has_role(p_publisher_user_id, ARRAY['publisher','admin']) THEN
    PERFORM gds_throw(52007, 'Publisher role missing');
  END IF;
  IF (v_kind = 'procedure' AND v_domain <> 'ADMIN') OR (v_kind = 'benefit' AND v_domain <> 'LEGAL')
     OR (v_kind = 'scam' AND v_domain <> 'SCAM') THEN
    PERFORM gds_throw(52008, 'Kind/domain mismatch');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM item_category ic WHERE ic.item_id = v_item_id AND ic.is_primary) THEN
    PERFORM gds_throw(52009, 'Primary category missing');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM item_scope WHERE version_id = p_version_id) THEN
    PERFORM gds_throw(52010, 'Scope missing');
  END IF;
  IF (v_kind = 'procedure' AND (
        NOT EXISTS (SELECT 1 FROM procedure_detail WHERE version_id = p_version_id) OR
        NOT EXISTS (SELECT 1 FROM procedure_step WHERE version_id = p_version_id) OR
        NOT EXISTS (SELECT 1 FROM procedure_office WHERE version_id = p_version_id)))
     OR (v_kind = 'benefit' AND (
        NOT EXISTS (SELECT 1 FROM benefit_detail WHERE version_id = p_version_id) OR
        NOT EXISTS (SELECT 1 FROM benefit_condition WHERE version_id = p_version_id)))
     OR (v_kind = 'scam' AND (
        NOT EXISTS (SELECT 1 FROM scam_detail WHERE version_id = p_version_id) OR
        NOT EXISTS (SELECT 1 FROM scam_indicator WHERE version_id = p_version_id))) THEN
    PERFORM gds_throw(52011, 'Required subtype/detail missing');
  END IF;
  IF (v_kind <> 'procedure' AND EXISTS (SELECT 1 FROM procedure_detail WHERE version_id = p_version_id))
     OR (v_kind <> 'benefit' AND EXISTS (SELECT 1 FROM benefit_detail WHERE version_id = p_version_id))
     OR (v_kind <> 'scam' AND EXISTS (SELECT 1 FROM scam_detail WHERE version_id = p_version_id)) THEN
    PERFORM gds_throw(52012, 'Wrong subtype');
  END IF;
  IF v_kind IN ('procedure','benefit')
     AND NOT EXISTS (SELECT 1 FROM knowledge_basis_document WHERE knowledge_version_id = p_version_id)
     AND NOT EXISTS (SELECT 1 FROM knowledge_basis_provision WHERE knowledge_version_id = p_version_id) THEN
    PERFORM gds_throw(52013, 'Legal basis missing');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM knowledge_version_source WHERE version_id = p_version_id) THEN
    PERFORM gds_throw(52014, 'Evidence snapshots missing');
  END IF;
  IF v_kind IN ('procedure','benefit') AND NOT EXISTS (
       SELECT 1 FROM knowledge_version_source ks
       JOIN source_snapshot ss ON ss.id = ks.snapshot_id
       JOIN source src ON src.id = ss.source_id
       WHERE ks.version_id = p_version_id AND src.trust_tier <= 2) THEN
    PERFORM gds_throw(52018, 'Official-level source required for legal guidance');
  END IF;
  IF EXISTS (
       SELECT 1 FROM knowledge_version_source ks
       LEFT JOIN LATERAL (
         SELECT sv.decision, sv.valid_until FROM source_verification sv
         WHERE sv.source_snapshot_id = ks.snapshot_id AND sv.verified_at <= v_now
         ORDER BY sv.verified_at DESC, sv.id DESC LIMIT 1) recent ON TRUE
       WHERE ks.version_id = p_version_id AND
         (recent.decision IS NULL OR recent.decision <> 'accepted' OR
          (recent.valid_until IS NOT NULL AND recent.valid_until <= v_now))) THEN
    PERFORM gds_throw(52015, 'Evidence not currently verified');
  END IF;
  -- Cung pham vi thi khong duoc chong thoi gian hieu luc voi ban dang cong bo.
  IF EXISTS (
       SELECT 1 FROM item_scope s
       JOIN knowledge_version v2 ON v2.item_id = v_item_id AND v2.id <> p_version_id
            AND v2.editorial_status = 'published' AND v2.withdrawn_at IS NULL
       JOIN item_scope s2 ON s2.version_id = v2.id AND s2.scope_kind = s.scope_kind
            AND (s2.admin_unit_id = s.admin_unit_id OR (s2.admin_unit_id IS NULL AND s.admin_unit_id IS NULL))
       WHERE s.version_id = p_version_id
         AND (v_to IS NULL OR v2.effective_from < v_to)
         AND (v2.effective_to IS NULL OR v_from < v2.effective_to)) THEN
    PERFORM gds_throw(52016, 'Effective period overlaps existing published version');
  END IF;

  UPDATE knowledge_version SET editorial_status = 'published', published_at = v_now
   WHERE id = p_version_id AND editorial_status = 'approved';
  GET DIAGNOSTICS v_rows = ROW_COUNT;
  IF v_rows <> 1 THEN PERFORM gds_throw(52017, 'Concurrent state modification'); END IF;
  INSERT INTO moderation_event(version_id, actor_id, action, from_status, to_status, reason_note, occurred_at)
  VALUES (p_version_id, p_publisher_user_id, 'publish', 'approved', 'published',
          'Published through controlled transaction', v_now);
END;
$$;

-- ---------------------------------------------------------------------------
-- dbo.usp_withdraw_knowledge_version
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION usp_withdraw_knowledge_version(
  p_version_id BIGINT, p_publisher_user_id BIGINT, p_reason TEXT
) RETURNS VOID
LANGUAGE plpgsql AS $$
DECLARE
  v_item_id BIGINT; v_already TIMESTAMPTZ; v_status TEXT; v_now TIMESTAMPTZ := clock_timestamp();
BEGIN
  SELECT item_id, withdrawn_at, editorial_status INTO v_item_id, v_already, v_status
  FROM knowledge_version WHERE id = p_version_id FOR UPDATE;
  IF v_item_id IS NULL THEN PERFORM gds_throw(54009, 'Knowledge version missing'); END IF;
  IF v_status <> 'published' OR v_already IS NOT NULL THEN
    PERFORM gds_throw(54010, 'Only active published versions can be withdrawn');
  END IF;
  IF NULLIF(btrim(p_reason), '') IS NULL THEN PERFORM gds_throw(54011, 'Withdrawal reason required'); END IF;
  PERFORM gds_lock('gocdansinh:item:' || v_item_id);
  IF NOT gds_has_role(p_publisher_user_id, ARRAY['publisher','admin']) THEN
    PERFORM gds_throw(54013, 'Publisher authorization required');
  END IF;
  UPDATE knowledge_version SET withdrawn_at = v_now WHERE id = p_version_id;
  INSERT INTO moderation_event(version_id, actor_id, action, from_status, to_status, reason_note, occurred_at)
  VALUES (p_version_id, p_publisher_user_id, 'withdraw', 'published', 'published', p_reason, v_now);
END;
$$;

-- ---------------------------------------------------------------------------
-- dbo.v_latest_snapshot_verification, fn_legal_provision_as_of, fn_knowledge_for_date_and_unit
-- ---------------------------------------------------------------------------
CREATE OR REPLACE VIEW v_latest_snapshot_verification AS
SELECT DISTINCT ON (v.source_snapshot_id)
       v.id, v.source_snapshot_id, v.decision, v.verified_at, v.valid_until
FROM source_verification v
ORDER BY v.source_snapshot_id, v.verified_at DESC, v.id DESC;

CREATE OR REPLACE FUNCTION fn_legal_provision_as_of(p_legal_date DATE)
RETURNS TABLE (legal_document_id BIGINT, provision_id BIGINT, locator_path TEXT,
               provision_version_id BIGINT, revision_no INT, provision_text TEXT,
               effective_from DATE, effective_to DATE, change_kind TEXT)
LANGUAGE sql STABLE AS $$
  SELECT lp.legal_document_id, lp.id, lp.locator_path, v.id, v.revision_no, v.provision_text,
         v.effective_from, v.effective_to, v.change_kind
  FROM legal_provision lp
  JOIN legal_provision_version v ON v.provision_id = lp.id
  WHERE v.effective_from <= p_legal_date AND (v.effective_to IS NULL OR p_legal_date < v.effective_to);
$$;

-- Tra phien ban tot nhat theo ngay hieu luc phap ly va dia ban; hoa nhau -> CONFLICT.
CREATE OR REPLACE FUNCTION fn_knowledge_for_date_and_unit(
  p_legal_date DATE, p_admin_unit_id BIGINT, p_observed_at TIMESTAMPTZ)
RETURNS TABLE (item_id BIGINT, version_id BIGINT, version_no INT, title TEXT,
               scope_id BIGINT, priority INT, resolution_status TEXT)
LANGUAGE sql STABLE AS $$
  WITH RECURSIVE ancestors AS (
    SELECT a.id, a.parent_id, 0 AS distance
    FROM admin_unit a
    WHERE a.id = p_admin_unit_id AND a.valid_from <= p_legal_date
      AND (a.valid_to IS NULL OR p_legal_date < a.valid_to)
    UNION ALL
    SELECT p.id, p.parent_id, anc.distance + 1
    FROM admin_unit p JOIN ancestors anc ON p.id = anc.parent_id
    WHERE p.valid_from <= p_legal_date AND (p.valid_to IS NULL OR p_legal_date < p.valid_to)
  ), scoped AS (
    SELECT v.id AS version_id, v.item_id, v.version_no, v.title, s.id AS scope_id,
           CASE WHEN s.scope_kind = 'nationwide' THEN 100000 ELSE a.distance END AS priority
    FROM knowledge_version v
    JOIN item_scope s ON s.version_id = v.id
    LEFT JOIN ancestors a ON a.id = s.admin_unit_id
    WHERE v.editorial_status = 'published' AND v.published_at <= p_observed_at
      AND (v.withdrawn_at IS NULL OR p_observed_at < v.withdrawn_at)
      AND v.effective_from <= p_legal_date AND (v.effective_to IS NULL OR p_legal_date < v.effective_to)
      AND (s.scope_kind = 'nationwide' OR a.id IS NOT NULL)
  ), ranked AS (
    SELECT s.*, MIN(priority) OVER (PARTITION BY s.item_id) AS best_priority FROM scoped s
  ), best AS (
    SELECT r.*, COUNT(*) OVER (PARTITION BY r.item_id) AS tied_candidates
    FROM ranked r WHERE r.priority = r.best_priority
  )
  SELECT b.item_id, b.version_id, b.version_no, b.title, b.scope_id, b.priority,
         CASE WHEN b.tied_candidates > 1 THEN 'CONFLICT' ELSE 'OK' END
  FROM best b;
$$;

-- ---------------------------------------------------------------------------
-- dbo.usp_finalize_generated_answer
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION usp_finalize_generated_answer(p_answer_id BIGINT) RETURNS VOID
LANGUAGE plpgsql AS $$
DECLARE
  v_query_id BIGINT; v_status TEXT; v_is_final BOOLEAN; v_text TEXT;
  v_now TIMESTAMPTZ := clock_timestamp(); v_rows INT;
BEGIN
  SELECT query_id, generation_status, is_final, answer_text INTO v_query_id, v_status, v_is_final, v_text
  FROM generated_answer WHERE id = p_answer_id FOR UPDATE;
  IF v_query_id IS NULL THEN PERFORM gds_throw(54001, 'Generated answer does not exist'); END IF;
  IF v_is_final THEN PERFORM gds_throw(54002, 'Generated answer already final'); END IF;
  IF v_status <> 'succeeded' OR v_text IS NULL THEN
    PERFORM gds_throw(54003, 'Only successful nonempty answers may be final');
  END IF;
  PERFORM 1 FROM answer_citation WHERE answer_id = p_answer_id FOR UPDATE;
  IF NOT FOUND THEN PERFORM gds_throw(54004, 'Final answer requires at least one grounded citation'); END IF;
  IF EXISTS (
       SELECT 1
       FROM answer_citation ac
       JOIN retrieval_result rr ON rr.id = ac.retrieval_result_id
       JOIN content_chunk cc ON cc.id = ac.chunk_id
       JOIN source_verification sv ON sv.id = ac.verification_id
       LEFT JOIN LATERAL (
         SELECT v.id, v.decision, v.valid_until FROM source_verification v
         WHERE v.source_snapshot_id = ac.snapshot_id AND v.verified_at <= v_now
         ORDER BY v.verified_at DESC, v.id DESC LIMIT 1) lv ON TRUE
       WHERE ac.answer_id = p_answer_id AND (
         NOT rr.eligible OR lv.id IS NULL OR lv.id <> ac.verification_id OR
         lv.decision <> 'accepted' OR
         (lv.valid_until IS NOT NULL AND lv.valid_until <= v_now) OR
         sv.decision <> 'accepted' OR
         (ac.quote_end IS NOT NULL AND ac.quote_end > char_length(cc.chunk_text)))) THEN
    PERFORM gds_throw(54005, 'Citation has ineligible chunk, invalid offset, or stale verification');
  END IF;
  IF EXISTS (
       SELECT 1 FROM answer_citation ac
       JOIN query_analysis qa ON qa.id = ac.query_id
       WHERE ac.answer_id = p_answer_id
         AND NOT EXISTS (
           SELECT 1 FROM fn_knowledge_for_date_and_unit(qa.requested_as_of, qa.requested_admin_unit_id, v_now) rv
           JOIN knowledge_version_chunk kvc ON rv.version_id = kvc.version_id
           WHERE kvc.chunk_id = ac.chunk_id AND rv.resolution_status = 'OK')
         AND NOT EXISTS (
           SELECT 1 FROM provision_version_chunk pvc
           JOIN legal_provision_version lpv ON lpv.id = pvc.provision_version_id
           WHERE pvc.chunk_id = ac.chunk_id
             AND lpv.change_kind <> 'repealed'
             AND lpv.effective_from <= qa.requested_as_of
             AND (lpv.effective_to IS NULL OR qa.requested_as_of < lpv.effective_to))) THEN
    PERFORM gds_throw(54014, 'Citation chunk is not attached to valid published knowledge or legal provision');
  END IF;
  UPDATE generated_answer SET is_final = TRUE WHERE id = p_answer_id AND NOT is_final;
  GET DIAGNOSTICS v_rows = ROW_COUNT;
  IF v_rows <> 1 THEN PERFORM gds_throw(54006, 'Finalization concurrency conflict'); END IF;
END;
$$;

-- ---------------------------------------------------------------------------
-- Gop y nguoi dan: dbo.usp_site_feedback_submit / _track / _list / _resolve (sql/11)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION usp_site_feedback_submit(
  p_feedback_kind TEXT, p_subject TEXT, p_message TEXT,
  p_contact_email TEXT DEFAULT NULL, p_related_item_id BIGINT DEFAULT NULL)
RETURNS TABLE (tracking_code TEXT)
LANGUAGE plpgsql AS $$
DECLARE
  alphabet CONSTANT TEXT := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_subject TEXT := btrim(p_subject);
  v_message TEXT := btrim(p_message);
  v_email TEXT := NULLIF(lower(btrim(p_contact_email)), '');
  v_code TEXT; v_hash BYTEA; v_rnd BYTEA; i INT; attempt INT := 0;
BEGIN
  IF p_feedback_kind NOT IN ('suggestion','content_error','question','scam_tip','other') THEN
    PERFORM gds_throw(59701, 'Loai phan hoi khong hop le.');
  END IF;
  IF v_subject IS NULL OR char_length(v_subject) < 3 THEN PERFORM gds_throw(59702, 'Tieu de qua ngan (toi thieu 3 ky tu).'); END IF;
  IF v_message IS NULL OR char_length(v_message) < 10 THEN PERFORM gds_throw(59703, 'Noi dung qua ngan (toi thieu 10 ky tu).'); END IF;
  IF p_related_item_id IS NOT NULL AND NOT EXISTS (
       SELECT 1 FROM knowledge_item WHERE id = p_related_item_id AND deleted_at IS NULL) THEN
    PERFORM gds_throw(59704, 'Bai viet lien quan khong ton tai.');
  END IF;
  WHILE attempt < 5 LOOP
    attempt := attempt + 1;
    v_rnd := gen_random_bytes(12);
    v_code := '';
    FOR i IN 0..11 LOOP
      v_code := v_code || substr(alphabet, (get_byte(v_rnd, i) % 32) + 1, 1);
    END LOOP;
    v_hash := digest(gds_utf16le(v_code), 'sha256');
    EXIT WHEN NOT EXISTS (SELECT 1 FROM site_feedback WHERE tracking_hash = v_hash);
    v_hash := NULL;
  END LOOP;
  IF v_hash IS NULL THEN PERFORM gds_throw(59705, 'Khong tao duoc ma theo doi, vui long thu lai.'); END IF;
  INSERT INTO site_feedback(tracking_hash, feedback_kind, related_item_id, subject, message, contact_email)
  VALUES (v_hash, p_feedback_kind, p_related_item_id, v_subject, v_message, v_email);
  tracking_code := 'PH-' || substr(v_code, 1, 4) || '-' || substr(v_code, 5, 4) || '-' || substr(v_code, 9, 4);
  RETURN NEXT;
END;
$$;

CREATE OR REPLACE FUNCTION usp_site_feedback_track(p_tracking_code TEXT)
RETURNS TABLE (feedback_kind TEXT, subject TEXT, status TEXT, public_reply TEXT,
               created_at TIMESTAMPTZ, updated_at TIMESTAMPTZ)
LANGUAGE plpgsql STABLE AS $$
DECLARE
  v_norm TEXT := upper(replace(replace(btrim(coalesce(p_tracking_code, '')), '-', ''), ' ', ''));
BEGIN
  IF left(v_norm, 2) = 'PH' AND char_length(v_norm) = 14 THEN v_norm := substr(v_norm, 3, 12); END IF;
  IF char_length(v_norm) <> 12 THEN RETURN; END IF;
  RETURN QUERY
    SELECT f.feedback_kind, f.subject, f.status, f.public_reply, f.created_at, f.updated_at
    FROM site_feedback f WHERE f.tracking_hash = digest(gds_utf16le(v_norm), 'sha256');
END;
$$;

CREATE OR REPLACE FUNCTION usp_site_feedback_list(
  p_staff_user_id BIGINT, p_status TEXT DEFAULT NULL, p_top INT DEFAULT 100)
RETURNS TABLE (id BIGINT, feedback_kind TEXT, subject TEXT, message TEXT, contact_email TEXT, status TEXT,
               related_item_id BIGINT, related_business_code TEXT, public_reply TEXT,
               created_at TIMESTAMPTZ, updated_at TIMESTAMPTZ, handled_by BIGINT, handled_at TIMESTAMPTZ)
LANGUAGE plpgsql STABLE AS $$
BEGIN
  IF NOT gds_has_role(p_staff_user_id, ARRAY['admin','reviewer','editor','author']) THEN
    PERFORM gds_throw(59711, 'Khong co quyen xem hang cho phan hoi.');
  END IF;
  IF p_top IS NULL OR p_top < 1 OR p_top > 500 THEN p_top := 100; END IF;
  RETURN QUERY
    SELECT f.id, f.feedback_kind, f.subject, f.message, f.contact_email, f.status,
           f.related_item_id, ki.business_code, f.public_reply, f.created_at, f.updated_at,
           f.handled_by, f.handled_at
    FROM site_feedback f LEFT JOIN knowledge_item ki ON ki.id = f.related_item_id
    WHERE (p_status IS NULL OR f.status = p_status)
    ORDER BY CASE f.status WHEN 'received' THEN 0 WHEN 'in_review' THEN 1 ELSE 2 END, f.created_at DESC
    LIMIT p_top;
END;
$$;

CREATE OR REPLACE FUNCTION usp_site_feedback_resolve(
  p_feedback_id BIGINT, p_staff_user_id BIGINT, p_new_status TEXT, p_public_reply TEXT DEFAULT NULL)
RETURNS VOID
LANGUAGE plpgsql AS $$
DECLARE
  v_old TEXT; v_now TIMESTAMPTZ := clock_timestamp(); v_reply TEXT := NULLIF(btrim(p_public_reply), '');
  v_json TEXT;
BEGIN
  IF p_new_status NOT IN ('in_review','resolved','rejected') THEN PERFORM gds_throw(59721, 'Trang thai moi khong hop le.'); END IF;
  IF NOT gds_has_role(p_staff_user_id, ARRAY['admin','reviewer']) THEN
    PERFORM gds_throw(59722, 'Chi admin/reviewer duoc xu ly phan hoi.');
  END IF;
  IF p_new_status IN ('resolved','rejected') AND v_reply IS NULL THEN
    PERFORM gds_throw(59723, 'Dong hoac tu choi phan hoi phai kem noi dung tra loi cho nguoi gui.');
  END IF;
  SELECT status INTO v_old FROM site_feedback WHERE id = p_feedback_id FOR UPDATE;
  IF v_old IS NULL THEN PERFORM gds_throw(59724, 'Khong tim thay phan hoi.'); END IF;
  IF v_old IN ('resolved','rejected') THEN PERFORM gds_throw(59725, 'Phan hoi da dong, khong sua lai.'); END IF;
  UPDATE site_feedback
     SET status = p_new_status, public_reply = COALESCE(v_reply, public_reply),
         updated_at = v_now, handled_by = p_staff_user_id, handled_at = v_now
   WHERE id = p_feedback_id;
  v_json := json_build_object('from_status', v_old, 'to_status', p_new_status,
                              'has_reply', CASE WHEN v_reply IS NULL THEN 0 ELSE 1 END)::text;
  INSERT INTO audit_log(actor_id, entity_name, entity_id, action, change_json, occurred_at, entry_sha256)
  VALUES (p_staff_user_id, 'site_feedback', p_feedback_id, 'feedback_status_change', v_json, v_now,
          digest(gds_utf16le(v_json), 'sha256'));
END;
$$;
