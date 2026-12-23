-- ============================================================================
-- GocDanSinh - PostgreSQL / Supabase
-- Tep 22: Dam bao moi tai lieu goc (knowledge_item) chi co toi da:
--   - 1 phien ban dang xu ly (draft, rejected, review, approved)
-- Chay sau 21_chinh_sua_tai_lieu_da_cong_bo.sql. Chay lai an toan.
-- Khong tu dong gop hoac xoa du lieu.
-- ============================================================================

DO $$
DECLARE
  v_dup_count INT := 0;
BEGIN
  SELECT COUNT(*) INTO v_dup_count
  FROM (
    SELECT item_id
    FROM knowledge_version
    WHERE editorial_status IN ('draft', 'rejected', 'review', 'approved')
    GROUP BY item_id
    HAVING COUNT(*) > 1
  ) dup;

  IF v_dup_count = 0 THEN
    CREATE UNIQUE INDEX IF NOT EXISTS ux_knowledge_version_one_working
      ON knowledge_version(item_id)
      WHERE editorial_status IN ('draft', 'rejected', 'review', 'approved');
  ELSE
    RAISE NOTICE 'GocDanSinh: Co % tai lieu dang co nhieu hon 1 phien ban dang xu ly; bo qua tao unique index ux_knowledge_version_one_working cho toi khi Admin xu ly.', v_dup_count;
  END IF;
END $$;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'schema_migration') THEN
    INSERT INTO schema_migration(migration_code, description)
    VALUES ('M22_ONE_WORKING_VERSION', 'Enforce at most one active working version (draft/rejected/review/approved) per knowledge_item')
    ON CONFLICT (migration_code) DO NOTHING;
  END IF;
END $$;
