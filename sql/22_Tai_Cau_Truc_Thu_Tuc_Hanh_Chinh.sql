-- ============================================================================
-- GocDanSinh - SQL Server
-- Tep 22: Tai cau truc thu tuc hanh chinh (ADMIN) theo 6 nhom thong tin.
-- Tuong duong db/postgres/24_tai_cau_truc_thu_tuc_hanh_chinh.sql.
-- ============================================================================

IF COL_LENGTH(N'dbo.procedure_detail', N'structured_meta') IS NULL
BEGIN
    ALTER TABLE dbo.procedure_detail ADD structured_meta NVARCHAR(MAX) NULL;
END
GO

INSERT INTO dbo.category (domain_id, code, name, is_active)
SELECT d.id, N'BHXH_AN_SINH', N'Bảo hiểm xã hội và an sinh xã hội', 1
FROM dbo.domain d
WHERE d.code = N'ADMIN'
  AND NOT EXISTS (
    SELECT 1 FROM dbo.category c WHERE c.domain_id = d.id AND c.code = N'BHXH_AN_SINH'
  );
GO

INSERT INTO dbo.organization (organization_code, name, organization_type)
SELECT v.code, v.name, v.org_type
FROM (VALUES
  (N'GDS_ORG_BHXH_VN',   N'Bảo hiểm xã hội Việt Nam',                       N'government_agency'),
  (N'GDS_ORG_BHXH_TINH', N'Bảo hiểm xã hội tỉnh/thành phố',                 N'government_agency'),
  (N'GDS_ORG_BHXH_HUYEN',N'Bảo hiểm xã hội cơ sở / cấp huyện',              N'government_agency'),
  (N'GDS_ORG_UBND_TINH', N'Ủy ban nhân dân cấp tỉnh/thành phố',             N'local_government'),
  (N'GDS_ORG_UBND_XA',   N'Ủy ban nhân dân cấp xã/phường/thị trấn',         N'local_government'),
  (N'GDS_ORG_TTPVHCC',   N'Trung tâm Phục vụ hành chính công cấp tỉnh',     N'local_government'),
  (N'GDS_ORG_MOT_CUA_XA',N'Bộ phận Một cửa cấp xã/phường/thị trấn',         N'local_government'),
  (N'GDS_ORG_CA_XA',     N'Công an cấp xã/phường/thị trấn',                 N'government_agency'),
  (N'GDS_ORG_VP_DKDD',   N'Văn phòng đăng ký đất đai',                      N'government_agency')
) AS v(code, name, org_type)
WHERE NOT EXISTS (
  SELECT 1 FROM dbo.organization o WHERE o.organization_code = v.code OR o.name = v.name
);
GO
