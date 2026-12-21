-- =============================================================================
-- 19_luong_duyet_nhanh_va_tra_lai_21122026.sql  -  GocDanSinh (PostgreSQL / Supabase)
-- BAN DONG BO SQL SERVER: sql/18_Luong_Duyet_Nhanh_Va_Tra_Lai.sql
-- -----------------------------------------------------------------------------
-- Cho CSDL khop quy trinh 5 buoc cua giang vien huong dan (ban chot 20/12/2026,
-- dac ta Admin sua 21/12/2026):
--   1. Luong duyet nhanh: tai lieu rui ro thap (review_track = 'nhanh') di thang toi
--      Nguoi phe duyet (vai tro publisher); Kiem duyet vien KHONG phe duyet loai nay.
--      Tai lieu rui ro cao / chua phan loai: chi Kiem duyet vien (reviewer) phe duyet.
--   2. Nguoi phe duyet tra lai chinh sua tai lieu da duoc Kiem duyet vien xac minh:
--      cho phep chuyen approved -> rejected (noi dung van khong sua duoc).
--   3. Bang withdraw_proposal: Bien tap vien, Kiem duyet vien de xuat go cong bo;
--      Nguoi phe duyet go hoac khong go. De xuat khong tu an bai.
-- CACH CHAY: sau 01..18. CHAY LAI AN TOAN (idempotent). Khong xoa du lieu.
-- Neu sau nay chay lai 03_functions.sql hoac 04_triggers_and_security.sql thi phai
-- chay lai tep nay, vi hai tep do dinh nghia lai cac ham ben duoi.
-- =============================================================================

-- 1. Phe duyet: vai tro duoc phep tuy luong duyet.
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
  IF v_created_by = p_reviewer_user_id THEN PERFORM gds_throw(52023, 'Reviewer must differ from author'); END IF;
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

-- 2. Noi dung da approved/published khong sua duoc. Rieng approved duoc tra ve rejected
--    (Nguoi phe duyet tra lai chinh sua), noi dung giu nguyen.
CREATE OR REPLACE FUNCTION gds_trg_knowledge_published_immutable() RETURNS TRIGGER
LANGUAGE plpgsql AS $$
BEGIN
  IF OLD.editorial_status IN ('approved','published') AND (
       TG_OP = 'DELETE'
       OR (OLD.editorial_status = 'published' AND NEW.editorial_status <> 'published')
       OR (OLD.editorial_status = 'approved' AND NEW.editorial_status NOT IN ('approved','published','rejected'))
       OR NEW.item_id <> OLD.item_id OR NEW.version_no <> OLD.version_no
       OR NEW.title <> OLD.title OR NEW.summary <> OLD.summary OR NEW.body_markdown <> OLD.body_markdown
       OR NEW.content_sha256 <> OLD.content_sha256
       OR NEW.effective_from IS DISTINCT FROM OLD.effective_from
       OR NEW.effective_to IS DISTINCT FROM OLD.effective_to
       OR (NEW.editorial_status <> 'rejected' AND (NEW.approved_by <> OLD.approved_by OR NEW.approved_at <> OLD.approved_at))
       OR NEW.published_at <> OLD.published_at OR NEW.created_by <> OLD.created_by
       OR NEW.created_at <> OLD.created_at
       OR NEW.supersedes_version_id IS DISTINCT FROM OLD.supersedes_version_id) THEN
    PERFORM gds_throw(53005, 'Approved or published knowledge content is immutable');
  END IF;
  IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END;
$$;

-- 3. Đề xuất gỡ công bố (bước 5): Biên tập viên, Kiểm duyệt viên đề xuất; Người phê duyệt quyết định.
--    Đề xuất không tự ẩn bài. Mỗi bài chỉ có tối đa 1 đề xuất đang chờ.
ALTER TABLE moderation_event DROP CONSTRAINT IF EXISTS CK_gds_moderation_action;
ALTER TABLE moderation_event ADD CONSTRAINT CK_gds_moderation_action
  CHECK (action IN ('create','edit','revise','submit','evidence_attach','evidence_check',
                    'content_check','auto_check','classify','approve','reject',
                    'publish','publish_note','withdraw','undo_withdraw','post_review','archive',
                    'update_link','dismiss_issue','propose_withdraw','decline_withdraw'));

CREATE TABLE IF NOT EXISTS withdraw_proposal (
  id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
  version_id BIGINT NOT NULL REFERENCES knowledge_version(id),
  proposed_by BIGINT NOT NULL REFERENCES app_user(id),
  reason_kind TEXT NOT NULL CONSTRAINT ck_withdraw_proposal_kind
    CHECK (reason_kind IN ('sai_noi_dung','het_hieu_luc','nguon_hong','trung_lap','khac')),
  reason_note TEXT NOT NULL CONSTRAINT ck_withdraw_proposal_note CHECK (char_length(reason_note) BETWEEN 15 AND 1000),
  proposal_status TEXT NOT NULL DEFAULT 'pending' CONSTRAINT ck_withdraw_proposal_status
    CHECK (proposal_status IN ('pending','accepted','declined')),
  decided_by BIGINT NULL REFERENCES app_user(id),
  decision_note TEXT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  decided_at TIMESTAMPTZ NULL,
  CONSTRAINT ck_withdraw_proposal_decided CHECK (
    (proposal_status = 'pending' AND decided_by IS NULL AND decided_at IS NULL)
    OR (proposal_status <> 'pending' AND decided_by IS NOT NULL AND decided_at IS NOT NULL))
);
CREATE UNIQUE INDEX IF NOT EXISTS ux_withdraw_proposal_pending ON withdraw_proposal(version_id) WHERE proposal_status = 'pending';
CREATE INDEX IF NOT EXISTS ix_withdraw_proposal_status ON withdraw_proposal(proposal_status, created_at);

ALTER TABLE withdraw_proposal ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON withdraw_proposal FROM PUBLIC;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    EXECUTE 'REVOKE ALL ON withdraw_proposal FROM anon';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    EXECUTE 'REVOKE ALL ON withdraw_proposal FROM authenticated';
  END IF;
END $$;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'schema_migration') THEN
    INSERT INTO schema_migration(migration_code, description)
    VALUES ('M19_LUONG_DUYET_NHANH', 'Luồng duyệt nhanh cho Người phê duyệt; Người phê duyệt trả lại bản đã xác minh; đề xuất gỡ công bố')
    ON CONFLICT (migration_code) DO NOTHING;
  END IF;
END $$;
