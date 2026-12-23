-- ============================================================================
-- GocDanSinh - PostgreSQL / Supabase
-- Tep 24: Tai cau truc thu tuc hanh chinh (ADMIN) theo 6 nhom thong tin.
--   - Khong xoa bang, khong xoa du lieu cu, chay lai an toan (idempotent).
--   - Bo sung danh muc "Bao hiem xa hoi va an sinh xa hoi" cho nhom ADMIN.
--   - Bo sung mot so co quan thuc hien / tiep nhan pho bien cac cap.
--   - Them cot structured_meta JSONB tren procedure_detail de luu du lieu
--     cau truc 6 nhom (van dong bo procedure_step, procedure_requirement,
--     procedure_fee, procedure_office de giu nguyen AI/search/duyet).
-- Chay sau 23_thoi_gian_chinh_sua_va_duyet_lai.sql.
-- ============================================================================

-- 1. Them cot structured_meta tren procedure_detail (khong anh huong du lieu cu)
ALTER TABLE procedure_detail
  ADD COLUMN IF NOT EXISTS structured_meta JSONB NULL;

-- 2. Bo sung danh muc "Bao hiem xa hoi va an sinh xa hoi" cho linh vuc ADMIN
INSERT INTO category (domain_id, code, name, is_active)
SELECT d.id, 'BHXH_AN_SINH', 'Bảo hiểm xã hội và an sinh xã hội', TRUE
FROM domain d
WHERE d.code = 'ADMIN'
  AND NOT EXISTS (
    SELECT 1 FROM category c WHERE c.domain_id = d.id AND c.code = 'BHXH_AN_SINH'
  );

-- 3. Bo sung co quan hanh chinh va don vi thuc hien cac cap (neu chua co)
INSERT INTO organization (organization_code, name, organization_type)
SELECT v.code, v.name, v.org_type
FROM (VALUES
  ('GDS_ORG_BHXH_VN',   'Bảo hiểm xã hội Việt Nam',                       'government_agency'),
  ('GDS_ORG_BHXH_TINH', 'Bảo hiểm xã hội tỉnh/thành phố',                 'government_agency'),
  ('GDS_ORG_BHXH_HUYEN','Bảo hiểm xã hội cơ sở / cấp huyện',              'government_agency'),
  ('GDS_ORG_UBND_TINH', 'Ủy ban nhân dân cấp tỉnh/thành phố',             'local_government'),
  ('GDS_ORG_UBND_XA',   'Ủy ban nhân dân cấp xã/phường/thị trấn',         'local_government'),
  ('GDS_ORG_TTPVHCC',   'Trung tâm Phục vụ hành chính công cấp tỉnh',     'local_government'),
  ('GDS_ORG_MOT_CUA_XA','Bộ phận Một cửa cấp xã/phường/thị trấn',         'local_government'),
  ('GDS_ORG_CA_XA',     'Công an cấp xã/phường/thị trấn',                 'government_agency'),
  ('GDS_ORG_VP_DKDD',   'Văn phòng đăng ký đất đai',                      'government_agency')
) AS v(code, name, org_type)
WHERE NOT EXISTS (
  SELECT 1 FROM organization o WHERE o.organization_code = v.code OR o.name = v.name
);

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'schema_migration') THEN
    INSERT INTO schema_migration(migration_code, description)
    VALUES ('M24_PROCEDURE_6GROUPS', 'Restructure ADMIN procedures into 6 structured groups with BHXH category and local agencies')
    ON CONFLICT (migration_code) DO NOTHING;
  END IF;
END $$;
