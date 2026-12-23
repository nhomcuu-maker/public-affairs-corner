-- ============================================================================
-- GocDanSinh - PostgreSQL / Supabase
-- Tep 27: Chuan hoa he thong phan quyen tu 6 vai tro -> 5 vai tro:
--   1. user      (Nguoi dan)
--   2. editor    (Bien tap vien - gop toan bo quyen author + editor)
--   3. reviewer  (Nguoi kiem duyet)
--   4. publisher (Nguoi phe duyet)
--   5. admin     (Quan tri vien he thong)
--
-- An toan, chay lai nhieu lan duoc (idempotent):
-- - Khong xoa tai khoan, tai lieu, created_by hay nhat ky hoat dong.
-- - Chuyen toan bo tai khoan co vai tro 'author' sang 'editor'.
-- - Neu tai khoan co ca 'author' va 'editor', chi giu 'editor'.
-- - Giu nguyen cac vai tro nghiep vu khac cua tai khoan.
-- - Cap nhat ham usp_site_feedback_list bo 'author'.
-- ============================================================================

-- 1. Dam bao 5 vai tro chuan ton tai va cap nhat ten hien thi
INSERT INTO role(role_code, role_name) VALUES
  ('user',      'Người dân'),
  ('editor',    'Biên tập viên'),
  ('reviewer',  'Người kiểm duyệt'),
  ('publisher', 'Người phê duyệt'),
  ('admin',     'Quản trị viên')
ON CONFLICT (role_code) DO UPDATE SET role_name = EXCLUDED.role_name;

-- Danh dau vai tro cu 'author' la da gop (khong xoa cung de bao toan tham chieu lich su)
UPDATE role
SET role_name = 'Tác giả (đã gộp vào Biên tập viên)'
WHERE role_code = 'author';

-- 2. Chuyen toan bo user_role tu 'author' sang 'editor'
DO $$
DECLARE
  v_author_id BIGINT;
  v_editor_id BIGINT;
  v_migrated  INT := 0;
  v_removed   INT := 0;
BEGIN
  SELECT id INTO v_author_id FROM role WHERE role_code = 'author';
  SELECT id INTO v_editor_id FROM role WHERE role_code = 'editor';

  IF v_author_id IS NOT NULL AND v_editor_id IS NOT NULL THEN
    -- Cap quyen 'editor' cho moi tai khoan dang co 'author' nhung chua co 'editor'
    INSERT INTO user_role(user_id, role_id, granted_at)
    SELECT ur.user_id, v_editor_id, COALESCE(ur.granted_at, NOW())
    FROM user_role ur
    WHERE ur.role_id = v_author_id
      AND NOT EXISTS (
        SELECT 1 FROM user_role ur2
        WHERE ur2.user_id = ur.user_id AND ur2.role_id = v_editor_id
      )
    ON CONFLICT DO NOTHING;
    GET DIAGNOSTICS v_migrated = ROW_COUNT;

    -- Go bo lien ket 'author' khoi user_role (giu nguyen cac vai tro khac)
    DELETE FROM user_role WHERE role_id = v_author_id;
    GET DIAGNOSTICS v_removed = ROW_COUNT;

    RAISE NOTICE 'M27_FIVE_ROLES: da chuyen % tai khoan author -> editor, go bo % lien ket author cu.', v_migrated, v_removed;
  END IF;
END $$;

-- 3. Cap nhat ham SQL xem hang cho phan hoi (loai bo 'author', chi giu 5 vai tro chuan)
CREATE OR REPLACE FUNCTION usp_site_feedback_list(
  p_staff_user_id BIGINT, p_status TEXT DEFAULT NULL, p_top INT DEFAULT 100)
RETURNS TABLE (id BIGINT, feedback_kind TEXT, subject TEXT, message TEXT, contact_email TEXT, status TEXT,
               related_item_id BIGINT, related_business_code TEXT, public_reply TEXT,
               created_at TIMESTAMPTZ, updated_at TIMESTAMPTZ, handled_by BIGINT, handled_at TIMESTAMPTZ)
LANGUAGE plpgsql STABLE AS $$
BEGIN
  IF NOT gds_has_role(p_staff_user_id, ARRAY['admin','reviewer','editor']) THEN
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
END $$;

-- 4. Ghi nhan migration
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'schema_migration') THEN
    INSERT INTO schema_migration(migration_code, description)
    VALUES ('M27_FIVE_ROLES', 'Standardize role system from 6 roles to 5 roles by merging author into editor')
    ON CONFLICT (migration_code) DO NOTHING;
  END IF;
END $$;
