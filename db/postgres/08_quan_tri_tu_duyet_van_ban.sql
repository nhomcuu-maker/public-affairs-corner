-- Chạy một lần trên CSDL đang có dữ liệu (chạy lại không sao). Không xóa hay sửa dòng dữ liệu nào.
-- Chỉ tài khoản Quản trị chính được tự duyệt bài mình; cơ quan tiếp nhận hồ sơ không còn bắt buộc.

CREATE OR REPLACE FUNCTION gds_super_admin_email() RETURNS TEXT
LANGUAGE sql STABLE AS $$ SELECT 'gocdansinh@gmail.com'::TEXT $$;

CREATE OR REPLACE FUNCTION gds_is_super_admin(p_user_id BIGINT) RETURNS BOOLEAN
LANGUAGE sql STABLE AS $$
  SELECT gds_has_role(p_user_id, ARRAY['admin']) AND EXISTS (
    SELECT 1 FROM app_user u WHERE u.id = p_user_id AND lower(u.email) = gds_super_admin_email());
$$;

CREATE OR REPLACE FUNCTION usp_approve_knowledge_version(
  p_version_id BIGINT,
  p_reviewer_user_id BIGINT,
  p_reason_note TEXT DEFAULT NULL
) RETURNS VOID
LANGUAGE plpgsql AS $$
DECLARE
  v_item_id BIGINT; v_created_by BIGINT; v_status TEXT; v_kind TEXT; v_domain TEXT; v_track TEXT;
  v_now TIMESTAMPTZ := clock_timestamp();
  v_rows INT;
BEGIN
  SELECT item_id, created_by, editorial_status, review_track INTO v_item_id, v_created_by, v_status, v_track
  FROM knowledge_version WHERE id = p_version_id FOR UPDATE;
  IF v_item_id IS NULL THEN PERFORM gds_throw(52020, 'Version does not exist'); END IF;
  PERFORM gds_lock('gocdansinh:item:' || v_item_id);
  IF v_status <> 'review' THEN PERFORM gds_throw(52022, 'Only submitted version can be approved'); END IF;
  IF v_created_by = p_reviewer_user_id AND NOT gds_is_super_admin(p_reviewer_user_id) THEN PERFORM gds_throw(52023, 'Reviewer must differ from author'); END IF;
  IF coalesce(v_track, 'xac_minh') = 'nhanh' THEN
    -- Buoc 3 -> 4: rui ro thap di thang toi Nguoi phe duyet.
    IF NOT gds_has_role(p_reviewer_user_id, ARRAY['publisher','admin']) THEN
      PERFORM gds_throw(52024, 'Fast track: only the approver (publisher) may approve');
    END IF;
  ELSE
    IF NOT gds_has_role(p_reviewer_user_id, ARRAY['reviewer','admin']) THEN
      PERFORM gds_throw(52024, 'Reviewer authorization missing');
    END IF;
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
        NOT EXISTS (SELECT 1 FROM procedure_step WHERE version_id = p_version_id)))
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
     SET editorial_status = 'approved', approved_at = v_now, approved_by = p_reviewer_user_id,
         published_at = NULL, withdrawn_at = NULL
   WHERE id = p_version_id AND editorial_status = 'review';
  GET DIAGNOSTICS v_rows = ROW_COUNT;
  IF v_rows <> 1 THEN PERFORM gds_throw(52025, 'Approval state conflict'); END IF;
  INSERT INTO moderation_event(version_id, actor_id, action, from_status, to_status, reason_note, occurred_at)
  VALUES (p_version_id, p_reviewer_user_id, 'approve', 'review', 'approved', p_reason_note, v_now);
END;
$$;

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
  IF v_approved_by = v_created_by AND NOT gds_is_super_admin(p_publisher_user_id) THEN PERFORM gds_throw(52005, 'Self-approval forbidden'); END IF;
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
        NOT EXISTS (SELECT 1 FROM procedure_step WHERE version_id = p_version_id)))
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

CREATE OR REPLACE FUNCTION usp_classify_knowledge_version(
  p_version_id BIGINT, p_actor_user_id BIGINT, p_risk_level TEXT, p_note TEXT)
RETURNS VOID LANGUAGE plpgsql AS $$
DECLARE v_status TEXT; v_created_by BIGINT; v_checked_by BIGINT; v_auto TEXT; v_track TEXT; v_now TIMESTAMPTZ := clock_timestamp();
BEGIN
  SELECT editorial_status, created_by, content_checked_by, auto_check_result
    INTO v_status, v_created_by, v_checked_by, v_auto
  FROM knowledge_version WHERE id = p_version_id FOR UPDATE;
  IF v_status IS NULL THEN PERFORM gds_throw(56130, 'Knowledge version missing'); END IF;
  IF v_status <> 'review' THEN PERFORM gds_throw(56131, 'Only submitted (review) versions can be classified'); END IF;
  IF p_risk_level IS NULL OR p_risk_level NOT IN ('thap','cao') THEN PERFORM gds_throw(56132, 'Risk level must be thap or cao'); END IF;
  IF v_auto IS NULL THEN PERFORM gds_throw(56133, 'Run the automatic check before classification'); END IF;
  IF v_auto = 'canh_bao' AND p_risk_level = 'thap' THEN
    PERFORM gds_throw(56134, 'Automatic check has warnings; low-risk fast track not allowed');
  END IF;
  IF NOT gds_has_role(p_actor_user_id, ARRAY['reviewer','publisher','admin']) THEN
    PERFORM gds_throw(56135, 'Reviewer or publisher role required');
  END IF;
  IF (p_actor_user_id = v_created_by OR p_actor_user_id = v_checked_by)
     AND NOT gds_is_super_admin(p_actor_user_id) THEN
    PERFORM gds_throw(56136, 'Author/content checker cannot classify own content');
  END IF;
  v_track := CASE WHEN p_risk_level = 'thap' THEN 'nhanh' ELSE 'xac_minh' END;
  UPDATE knowledge_version SET risk_level = p_risk_level, review_track = v_track,
         classified_by = p_actor_user_id, classified_at = v_now
   WHERE id = p_version_id;
  INSERT INTO moderation_event(version_id, actor_id, action, from_status, to_status, reason_note, occurred_at)
  VALUES (p_version_id, p_actor_user_id, 'classify', v_status, v_status,
          left(p_risk_level || '/' || v_track || ': ' || coalesce(p_note, ''), 1000), v_now);
END;
$$;

CREATE OR REPLACE FUNCTION gds_trg_five_step_rules() RETURNS TRIGGER
LANGUAGE plpgsql AS $$
DECLARE v RECORD; v_submitter BIGINT; v_kind TEXT;
BEGIN
  IF NEW.action NOT IN ('approve','publish') THEN RETURN NULL; END IF;
  SELECT * INTO v FROM knowledge_version WHERE id = NEW.version_id;
  -- Buoc 2: ket qua kiem tra tu dong "khong_dat" chan phe duyet va cong bo.
  IF v.auto_check_result = 'khong_dat' THEN
    PERFORM gds_throw(56103, 'Automatic check failed (khong_dat); fix content and re-run the check');
  END IF;
  -- Nguoi kiem duyet/cong bo khong duoc la nguoi tao, nguoi gui duyet hoac nguoi doi chieu (buoc 1).
  SELECT m.actor_id INTO v_submitter FROM moderation_event m
   WHERE m.version_id = NEW.version_id AND m.action = 'submit' AND m.id < NEW.id
   ORDER BY m.occurred_at DESC, m.id DESC LIMIT 1;
  IF NOT gds_is_super_admin(NEW.actor_id)
     AND (NEW.actor_id = v.created_by OR NEW.actor_id = v_submitter OR NEW.actor_id = v.content_checked_by) THEN
    PERFORM gds_throw(56104, 'Self-approval forbidden: reviewer/publisher must differ from author, submitter and content checker');
  END IF;
  IF NEW.action = 'publish' THEN
    -- Buoc 3-4: luong xac minh (rui ro cao hoac chua phan loai) can nguoi cong bo KHAC nguoi kiem duyet.
    IF NOT gds_is_super_admin(NEW.actor_id)
       AND coalesce(v.review_track, 'xac_minh') = 'xac_minh' AND NEW.actor_id = v.approved_by THEN
      PERFORM gds_throw(56105, 'Verification track requires a publisher different from the reviewer');
    END IF;
    -- Buoc 5: dat lich hau kiem mac dinh khi cong bo.
    IF v.next_review_at IS NULL THEN
      SELECT kind INTO v_kind FROM knowledge_item WHERE id = v.item_id;
      UPDATE knowledge_version SET next_review_at = NEW.occurred_at::DATE + CASE WHEN v_kind = 'scam' THEN 90 ELSE 180 END
       WHERE id = NEW.version_id;
    END IF;
  END IF;
  RETURN NULL;
END;
$$;

-- Văn bản căn cứ: người duyệt/công bố phải khác người nhập, TRỪ Quản trị chính (PO chốt 02/01/2027).
ALTER TABLE legal_document DROP CONSTRAINT IF EXISTS CK_gds_legal_no_self_approval;
ALTER TABLE legal_document DROP CONSTRAINT IF EXISTS CK_gds_legal_no_self_publish;
CREATE OR REPLACE FUNCTION gds_trg_legal_no_self() RETURNS TRIGGER
LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.approved_by = NEW.entered_by AND NOT gds_is_super_admin(NEW.approved_by) THEN
    PERFORM gds_throw(56160, 'Self-approval forbidden for legal document');
  END IF;
  IF (NEW.published_by = NEW.entered_by OR NEW.published_by = NEW.approved_by)
     AND NOT gds_is_super_admin(NEW.published_by) THEN
    PERFORM gds_throw(56161, 'Self-publish forbidden for legal document');
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS trg_gds_legal_no_self ON legal_document;
CREATE TRIGGER trg_gds_legal_no_self BEFORE INSERT OR UPDATE OF entered_by, approved_by, published_by ON legal_document
  FOR EACH ROW EXECUTE FUNCTION gds_trg_legal_no_self();
