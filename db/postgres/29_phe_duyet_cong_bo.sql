-- ============================================================================
-- GocDanSinh - PostgreSQL / Supabase
-- Tep 29: Bo sung truong xac nhan Phe duyet cua Nguoi phe duyet (truoc khi Cong bo)
-- de tach biet ro hai trang thai hien thi:
--   - "Cho phe duyet" : review (luong nhanh) hoac approved (publisher_approved_at IS NULL)
--   - "Da phe duyet"  : approved + publisher_approved_at IS NOT NULL (chua cong bo cong khai)
-- Khong thay doi gia tri editorial_status hien co. Chay lai an toan (idempotent).
-- ============================================================================

ALTER TABLE knowledge_version
  ADD COLUMN IF NOT EXISTS publisher_approved_by BIGINT NULL REFERENCES app_user(id),
  ADD COLUMN IF NOT EXISTS publisher_approved_at TIMESTAMPTZ NULL,
  ADD COLUMN IF NOT EXISTS publisher_approve_note TEXT NULL;

CREATE INDEX IF NOT EXISTS ix_knowledge_version_pub_approved
  ON knowledge_version(editorial_status, publisher_approved_at)
  WHERE editorial_status = 'approved';

CREATE OR REPLACE FUNCTION gds_trg_knowledge_published_immutable() RETURNS TRIGGER
LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE' AND OLD.editorial_status IN ('approved','published') THEN
    PERFORM gds_throw(53005, 'Approved or published knowledge content is immutable');
  END IF;

  -- approved hoac published dang cong bo (withdrawn_at IS NULL): bat bien.
  -- Rieng approved duoc tra ve rejected, hoan tac ve review, hoac cap nhat publisher_approved_*.
  IF OLD.editorial_status = 'approved'
     OR (OLD.editorial_status = 'published' AND OLD.withdrawn_at IS NULL) THEN
    IF (OLD.editorial_status = 'published' AND NEW.editorial_status <> 'published')
       OR (OLD.editorial_status = 'approved' AND NEW.editorial_status NOT IN ('approved','published','rejected','review'))
       OR NEW.item_id <> OLD.item_id OR NEW.version_no <> OLD.version_no
       OR NEW.title <> OLD.title OR NEW.summary <> OLD.summary OR NEW.body_markdown <> OLD.body_markdown
       OR NEW.content_sha256 <> OLD.content_sha256
       OR NEW.effective_from IS DISTINCT FROM OLD.effective_from
       OR NEW.effective_to IS DISTINCT FROM OLD.effective_to
       OR (NEW.editorial_status NOT IN ('rejected','review') AND (NEW.approved_by <> OLD.approved_by OR NEW.approved_at <> OLD.approved_at))
       OR NEW.published_at <> OLD.published_at OR NEW.created_by <> OLD.created_by
       OR NEW.created_at <> OLD.created_at
       OR NEW.supersedes_version_id IS DISTINCT FROM OLD.supersedes_version_id THEN
      PERFORM gds_throw(53005, 'Approved or published knowledge content is immutable');
    END IF;
  -- published da go cong bo (withdrawn_at IS NOT NULL):
  -- cho phep sua truc tiep, cap nhat last_edited_at, hoac gui kiem duyet lai ('review').
  ELSIF OLD.editorial_status = 'published' AND OLD.withdrawn_at IS NOT NULL THEN
    IF NEW.editorial_status NOT IN ('published', 'review')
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

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'schema_migration') THEN
    INSERT INTO schema_migration(migration_code, description)
    VALUES ('M29_PUBLISHER_APPROVAL_STEP', 'Add publisher_approved_by/at/note columns to separate Cho phe duyet vs Da phe duyet before publishing')
    ON CONFLICT (migration_code) DO NOTHING;
  END IF;
END $$;
