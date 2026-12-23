-- ============================================================================
-- GocDanSinh - PostgreSQL / Supabase
-- Tep 23:
--   1. Them cot last_edited_at ghi nhan thoi gian chinh sua noi dung thuc te
--      (khong cap nhat khi chi xem, gui duyet, phe duyet hay cong bo).
--   2. Cho phep tai lieu "Da go cong bo" (editorial_status='published' AND
--      withdrawn_at IS NOT NULL) gui kiem duyet lai (chuyen sang 'review')
--      va hoan tac ve lai 'published' (van giu withdrawn_at != NULL nen
--      van an khoi giao dien nguoi dan).
-- Chay sau 22_quan_ly_phien_ban_duy_nhat.sql. Chay lai an toan.
-- ============================================================================

ALTER TABLE knowledge_version
  ADD COLUMN IF NOT EXISTS last_edited_at TIMESTAMPTZ NULL;

-- Cap nhat du lieu cu tu moderation_event chi cho cac ban ghi thuc su co thao tac edit/revise.
UPDATE knowledge_version kv
SET last_edited_at = sub.max_at
FROM (
  SELECT version_id, MAX(occurred_at) AS max_at
  FROM moderation_event
  WHERE action IN ('edit', 'revise')
  GROUP BY version_id
) sub
WHERE kv.id = sub.version_id
  AND kv.last_edited_at IS NULL;

CREATE OR REPLACE FUNCTION gds_trg_knowledge_published_immutable() RETURNS TRIGGER
LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE' AND OLD.editorial_status IN ('approved','published') THEN
    PERFORM gds_throw(53005, 'Approved or published knowledge content is immutable');
  END IF;

  -- approved hoac published dang cong bo (withdrawn_at IS NULL): bat bien.
  -- Rieng approved duoc tra ve rejected.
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

CREATE INDEX IF NOT EXISTS ix_knowledge_version_last_edited_at
  ON knowledge_version(last_edited_at DESC NULLS LAST);

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'schema_migration') THEN
    INSERT INTO schema_migration(migration_code, description)
    VALUES ('M23_LAST_EDITED_AND_WITHDRAWN_SUBMIT', 'Add last_edited_at column and allow withdrawn published versions to submit for re-review')
    ON CONFLICT (migration_code) DO NOTHING;
  END IF;
END $$;
