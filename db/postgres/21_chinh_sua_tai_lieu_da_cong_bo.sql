-- ============================================================================
-- GocDanSinh - PostgreSQL / Supabase
-- Tep 21: Cho phep chinh sua truc tiep tai lieu o trang thai "Da go cong bo"
-- (editorial_status='published' AND withdrawn_at IS NOT NULL).
-- Tai lieu DANG CONG BO (editorial_status='published' AND withdrawn_at IS NULL)
-- va tai lieu DA PHE DUYET (editorial_status='approved') van BAT BIEN tuyet doi.
-- Chay sau 19_luong_duyet_nhanh_va_tra_lai_21122026.sql. Chay lai an toan.
-- ============================================================================

-- 1. Cap nhat trigger bang knowledge_version:
--    - approved: bat bien hoan toan (chi cho chuyen sang published).
--    - published & withdrawn_at IS NULL (dang cong bo): bat bien hoan toan (chi cho dat withdrawn_at khi go cong bo).
--    - published & withdrawn_at IS NOT NULL (da go cong bo): cho phep sua truc tiep noi dung/metadata
--      de Admin thuc hien phuong an "Go cong bo va chinh sua", hoac khoi phuc (withdrawn_at = NULL) khi hoan tac.
CREATE OR REPLACE FUNCTION gds_trg_knowledge_published_immutable() RETURNS TRIGGER
LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE' AND OLD.editorial_status IN ('approved','published') THEN
    PERFORM gds_throw(53005, 'Approved or published knowledge content is immutable');
  END IF;

  -- Dang cho cong bo (approved) hoac dang cong bo (published & chua go): bat bien.
  -- Rieng approved duoc tra ve rejected (Nguoi phe duyet tra lai chinh sua), noi dung giu nguyen.
  IF OLD.editorial_status = 'approved'
     OR (OLD.editorial_status = 'published' AND OLD.withdrawn_at IS NULL) THEN
    IF (OLD.editorial_status = 'published' AND NEW.editorial_status <> 'published')
       OR (OLD.editorial_status = 'approved' AND NEW.editorial_status NOT IN ('approved','published','rejected'))
       OR NEW.item_id <> OLD.item_id OR NEW.version_no <> OLD.version_no
       OR NEW.title <> OLD.title OR NEW.summary <> OLD.summary OR NEW.body_markdown <> OLD.body_markdown
       OR NEW.content_sha256 <> OLD.content_sha256
       OR NEW.effective_from IS DISTINCT FROM OLD.effective_from
       OR NEW.effective_to IS DISTINCT FROM OLD.effective_to
       OR (NEW.editorial_status <> 'rejected' AND (NEW.approved_by <> OLD.approved_by OR NEW.approved_at <> OLD.approved_at))
       OR NEW.published_at <> OLD.published_at OR NEW.created_by <> OLD.created_by
       OR NEW.created_at <> OLD.created_at
       OR NEW.supersedes_version_id IS DISTINCT FROM OLD.supersedes_version_id THEN
      PERFORM gds_throw(53005, 'Approved or published knowledge content is immutable');
    END IF;
  -- Da go cong bo (published & withdrawn_at IS NOT NULL): giu nguyen danh tinh/lich su phe duyet,
  -- chi cho phep cap nhat noi dung, metadata, ngay hieu luc, hoac khoi phuc withdrawn_at = NULL.
  ELSIF OLD.editorial_status = 'published' AND OLD.withdrawn_at IS NOT NULL THEN
    IF NEW.editorial_status <> 'published'
       OR NEW.item_id <> OLD.item_id OR NEW.version_no <> OLD.version_no
       OR NEW.approved_by IS DISTINCT FROM OLD.approved_by
       OR NEW.approved_at IS DISTINCT FROM OLD.approved_at
       OR NEW.published_at IS DISTINCT FROM OLD.published_at
       OR NEW.created_by IS DISTINCT FROM OLD.created_by
       OR NEW.created_at IS DISTINCT FROM OLD.created_at
       OR NEW.supersedes_version_id IS DISTINCT FROM OLD.supersedes_version_id THEN
      PERFORM gds_throw(53005, 'Approved or published knowledge content is immutable');
    END IF;
  END IF;

  IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END;
$$;

-- 2. Cap nhat trigger bao ve 14 bang con:
--    Chi khoa khi approved HOAC (published AND withdrawn_at IS NULL).
CREATE OR REPLACE FUNCTION gds_trg_published_guard() RETURNS TRIGGER
LANGUAGE plpgsql AS $$
DECLARE col TEXT := TG_ARGV[0]; new_v BIGINT; old_v BIGINT;
BEGIN
  IF TG_OP IN ('INSERT','UPDATE') THEN new_v := (to_jsonb(NEW) ->> col)::BIGINT; END IF;
  IF TG_OP IN ('UPDATE','DELETE') THEN old_v := (to_jsonb(OLD) ->> col)::BIGINT; END IF;
  IF EXISTS (SELECT 1 FROM knowledge_version v
             WHERE v.id IN (new_v, old_v)
               AND (v.editorial_status = 'approved'
                    OR (v.editorial_status = 'published' AND v.withdrawn_at IS NULL))) THEN
    PERFORM gds_throw(53100, 'Approved/published content relations are immutable; create a new version');
  END IF;
  RETURN NULL;
END;
$$;

INSERT INTO schema_migration(migration_code, description)
VALUES ('M21_WITHDRAWN_DIRECT_EDIT', 'Allow direct edit only on withdrawn published versions; keep active published immutable')
ON CONFLICT (migration_code) DO NOTHING;
