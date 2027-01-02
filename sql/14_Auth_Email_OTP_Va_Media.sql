-- ============================================================================
-- 14_Auth_Email_OTP_Va_Media.sql - GocDanSinh (SQL Server)
-- Bảng OTP email, ảnh minh họa (file_asset & knowledge_version_media),
-- cấu trúc 6 nhóm thủ tục hành chính, tệp mẫu đơn và tiến độ kiểm duyệt chi tiết.
-- Idempotent: an toàn khi chạy lại nhiều lần.
-- ============================================================================
SET NOCOUNT ON;
GO

-- --- 1. Bảng mã OTP xác minh email (từ 14) ---
IF DB_NAME() = N'master'
BEGIN
    THROW 50000, N'Khong chay script nay tren master.', 1;
END
GO

IF OBJECT_ID(N'dbo.auth_email_otp', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.auth_email_otp (
        id           BIGINT IDENTITY(1,1) NOT NULL CONSTRAINT PK_auth_email_otp PRIMARY KEY,
        email        NVARCHAR(254) NOT NULL,
        purpose      NVARCHAR(20) NOT NULL,
        code_hash    VARBINARY(32) NOT NULL,
        expires_at   DATETIME2(3) NOT NULL,
        attempts     INT NOT NULL CONSTRAINT DF_auth_email_otp_attempts DEFAULT (0),
        consumed_at  DATETIME2(3) NULL,
        created_at   DATETIME2(3) NOT NULL CONSTRAINT DF_auth_email_otp_created DEFAULT (SYSUTCDATETIME()),
        CONSTRAINT CK_auth_email_otp_purpose CHECK (purpose IN (N'register', N'reset_password')),
        CONSTRAINT CK_auth_email_otp_attempts CHECK (attempts >= 0)
    );
END
GO

IF NOT EXISTS (
    SELECT 1 FROM sys.indexes
    WHERE name = N'IX_auth_email_otp_lookup' AND object_id = OBJECT_ID(N'dbo.auth_email_otp')
)
BEGIN
    CREATE INDEX IX_auth_email_otp_lookup
        ON dbo.auth_email_otp (email, purpose, created_at DESC);
END
GO

-- --- 2. Quản lý hình ảnh minh họa (từ 15) ---
GO

IF OBJECT_ID(N'dbo.file_asset', N'U') IS NULL OR OBJECT_ID(N'dbo.knowledge_version', N'U') IS NULL
    THROW 56700, N'Chua du schema co ban (file_asset, knowledge_version). Dung lai.', 1;
GO

-- 1. Mo rong dbo.file_asset de phan biet minh chung PDF (evidence) voi anh minh hoa
IF COL_LENGTH(N'dbo.file_asset', N'asset_kind') IS NULL
    ALTER TABLE dbo.file_asset ADD
        asset_kind NVARCHAR(24) NOT NULL CONSTRAINT DF_file_asset_kind DEFAULT N'evidence';
GO

IF OBJECT_ID(N'dbo.CK_file_asset_kind', N'C') IS NULL
    ALTER TABLE dbo.file_asset WITH CHECK ADD CONSTRAINT CK_file_asset_kind
        CHECK (asset_kind IN (N'evidence', N'media_thumbnail', N'media_inline'));
GO

IF COL_LENGTH(N'dbo.file_asset', N'alt_text') IS NULL
    ALTER TABLE dbo.file_asset ADD
        alt_text NVARCHAR(300) NULL,
        caption NVARCHAR(500) NULL,
        source_credit NVARCHAR(300) NULL,
        license_info NVARCHAR(300) NULL,
        category_tag NVARCHAR(80) NULL,
        created_by BIGINT NULL;
GO

IF OBJECT_ID(N'dbo.FK_file_asset_created_by', N'F') IS NULL
    ALTER TABLE dbo.file_asset ADD
        CONSTRAINT FK_file_asset_created_by FOREIGN KEY (created_by) REFERENCES dbo.app_user(id);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_file_asset_kind' AND object_id = OBJECT_ID(N'dbo.file_asset'))
    CREATE INDEX IX_file_asset_kind ON dbo.file_asset(asset_kind, uploaded_at DESC);
GO

-- 2. Bang lien ket rieng giua knowledge_version va anh minh hoa
-- KHONG dung source_snapshot / knowledge_version_source de tranh nham voi minh chung RAG.
IF OBJECT_ID(N'dbo.knowledge_version_media', N'U') IS NULL
CREATE TABLE dbo.knowledge_version_media (
    id BIGINT IDENTITY(1,1) NOT NULL CONSTRAINT PK_knowledge_version_media PRIMARY KEY,
    version_id BIGINT NOT NULL,
    file_asset_id BIGINT NULL,
    external_url NVARCHAR(500) NULL,
    media_role NVARCHAR(20) NOT NULL CONSTRAINT CK_kvm_role CHECK (media_role IN (N'thumbnail', N'inline')),
    sort_order INT NOT NULL CONSTRAINT DF_kvm_sort DEFAULT 0,
    alt_text NVARCHAR(300) NOT NULL,
    caption NVARCHAR(500) NULL,
    source_credit NVARCHAR(300) NULL,
    license_info NVARCHAR(300) NULL,
    is_cover_document BIT NOT NULL CONSTRAINT DF_kvm_cover DEFAULT 0,
    created_by BIGINT NULL,
    created_at DATETIME2(3) NOT NULL CONSTRAINT DF_kvm_created DEFAULT SYSUTCDATETIME(),
    CONSTRAINT FK_kvm_version FOREIGN KEY (version_id) REFERENCES dbo.knowledge_version(id),
    CONSTRAINT FK_kvm_asset FOREIGN KEY (file_asset_id) REFERENCES dbo.file_asset(id),
    CONSTRAINT FK_kvm_created_by FOREIGN KEY (created_by) REFERENCES dbo.app_user(id),
    CONSTRAINT CK_kvm_target CHECK (file_asset_id IS NOT NULL OR external_url IS NOT NULL)
);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_kvm_version_role' AND object_id = OBJECT_ID(N'dbo.knowledge_version_media'))
    CREATE INDEX IX_kvm_version_role ON dbo.knowledge_version_media(version_id, media_role, sort_order);
GO

IF OBJECT_ID(N'dbo.schema_migration', N'U') IS NOT NULL
   AND NOT EXISTS (SELECT 1 FROM dbo.schema_migration WHERE migration_code = N'M15_MEDIA_ASSETS')
    INSERT INTO dbo.schema_migration(migration_code, description)
    VALUES (N'M15_MEDIA_ASSETS', N'Tai su dung file_asset cho anh minh hoa va tao bang knowledge_version_media tach biet minh chung PDF');
GO
GO

-- --- 3. Cấu trúc 6 nhóm thủ tục hành chính, danh mục BHXH & cơ quan các cấp (từ 22) ---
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
  (N'GDS_ORG_BHXH_HUYEN',N'Bảo hiểm xã hội cơ sở',                          N'government_agency'),
  (N'GDS_ORG_UBND_TINH', N'Ủy ban nhân dân cấp tỉnh/thành phố',             N'local_government'),
  (N'GDS_ORG_UBND_XA',   N'Ủy ban nhân dân cấp xã (xã, phường, đặc khu)',   N'local_government'),
  (N'GDS_ORG_TTPVHCC',   N'Trung tâm Phục vụ hành chính công cấp tỉnh',     N'local_government'),
  (N'GDS_ORG_MOT_CUA_XA',N'Trung tâm Phục vụ hành chính công cấp xã',       N'local_government'),
  (N'GDS_ORG_CA_XA',     N'Công an cấp xã',                                 N'government_agency'),
  (N'GDS_ORG_VP_DKDD',   N'Văn phòng đăng ký đất đai',                      N'government_agency')
) AS v(code, name, org_type)
WHERE NOT EXISTS (
  SELECT 1 FROM dbo.organization o WHERE o.organization_code = v.code OR o.name = v.name
);
GO

-- ===== BẮT ĐẦU: nơi tiếp nhận hồ sơ (29/12/2026), chạy riêng khối này cũng được =====
-- Đổi tên theo chính quyền hai cấp và thêm nơi nộp còn thiếu. Chạy lại nhiều lần không sinh thêm dữ liệu.
-- Mã phải khớp danh sách NOI_TIEP_NHAN trong public/js/gds-procedure-editor.js.
UPDATE dbo.organization SET name = N'Bảo hiểm xã hội cơ sở' WHERE organization_code = N'GDS_ORG_BHXH_HUYEN';
UPDATE dbo.organization SET name = N'Ủy ban nhân dân cấp xã (xã, phường, đặc khu)' WHERE organization_code = N'GDS_ORG_UBND_XA';
UPDATE dbo.organization SET name = N'Trung tâm Phục vụ hành chính công cấp xã' WHERE organization_code = N'GDS_ORG_MOT_CUA_XA';
UPDATE dbo.organization SET name = N'Công an cấp xã' WHERE organization_code = N'GDS_ORG_CA_XA';

INSERT INTO dbo.organization (organization_code, name, organization_type)
SELECT v.code, v.name, v.org_type
FROM (VALUES
  (N'GDS_ORG_CSGT', N'Phòng Cảnh sát giao thông, Công an tỉnh/thành phố', N'government_agency'),
  (N'GDS_ORG_XNC', N'Phòng Quản lý xuất nhập cảnh, Công an tỉnh/thành phố', N'government_agency'),
  (N'GDS_ORG_QLHC', N'Phòng Cảnh sát quản lý hành chính về trật tự xã hội, Công an tỉnh/thành phố', N'government_agency'),
  (N'GDS_ORG_DVVL', N'Trung tâm Dịch vụ việc làm', N'government_agency'),
  (N'GDS_ORG_CONG_CHUNG', N'Tổ chức hành nghề công chứng', N'service_provider'),
  (N'GDS_ORG_CQ_DAI_DIEN', N'Cơ quan đại diện Việt Nam ở nước ngoài', N'government_agency'),
  (N'GDS_ORG_SO_GDDT', N'Sở Giáo dục và Đào tạo', N'local_government'),
  (N'GDS_ORG_CSGD', N'Cơ sở giáo dục đã cấp văn bằng', N'service_provider'),
  (N'GDS_ORG_SO_NV', N'Sở Nội vụ', N'local_government'),
  (N'GDS_ORG_SO_TP', N'Sở Tư pháp', N'local_government'),
  (N'GDS_ORG_SO_TC', N'Sở Tài chính', N'local_government'),
  (N'GDS_ORG_SO_XD', N'Sở Xây dựng', N'local_government'),
  (N'GDS_ORG_SO_NNMT', N'Sở Nông nghiệp và Môi trường', N'local_government'),
  (N'GDS_ORG_SO_CT', N'Sở Công Thương', N'local_government'),
  (N'GDS_ORG_SO_KHCN', N'Sở Khoa học và Công nghệ', N'local_government'),
  (N'GDS_ORG_SO_VHTTDL', N'Sở Văn hóa, Thể thao và Du lịch', N'local_government'),
  (N'GDS_ORG_SO_YT', N'Sở Y tế', N'local_government'),
  (N'GDS_ORG_THUE_TINH', N'Thuế tỉnh/thành phố', N'government_agency'),
  (N'GDS_ORG_THUE_CO_SO', N'Thuế cơ sở', N'government_agency'),
  (N'GDS_ORG_TOA_KV', N'Tòa án nhân dân khu vực', N'government_agency'),
  (N'GDS_ORG_THADS', N'Cơ quan thi hành án dân sự', N'government_agency'),
  (N'GDS_ORG_KCB', N'Cơ sở khám bệnh, chữa bệnh', N'service_provider'),
  (N'GDS_ORG_DANG_KIEM', N'Trung tâm đăng kiểm xe cơ giới', N'service_provider'),
  (N'GDS_ORG_DIEN_LUC', N'Công ty Điện lực', N'service_provider')
) AS v(code, name, org_type)
WHERE NOT EXISTS (
  SELECT 1 FROM dbo.organization o WHERE o.organization_code = v.code
);
GO
-- ===== KẾT THÚC: nơi tiếp nhận hồ sơ =====
GO

-- ===== BẮT ĐẦU: cơ quan trung ương, cấp tỉnh, cấp xã (02/01/2027), chạy riêng khối này cũng được =====
-- Chỉ thêm dòng còn thiếu (trùng mã hoặc trùng tên thì bỏ qua). Mã khớp public/js/gds-procedure-editor.js.
INSERT INTO dbo.organization (organization_code, name, organization_type)
SELECT v.code, v.name, v.org_type
FROM (VALUES
  -- Bộ và cơ quan ngang bộ (14 bộ, 3 cơ quan ngang bộ; BCA, BTC đã có)
  (N'GDS_ORG_BQP', N'Bộ Quốc phòng', N'ministry'),
  (N'GDS_ORG_BNG', N'Bộ Ngoại giao', N'ministry'),
  (N'GDS_ORG_BNV', N'Bộ Nội vụ', N'ministry'),
  (N'GDS_ORG_BTP', N'Bộ Tư pháp', N'ministry'),
  (N'GDS_ORG_BCT', N'Bộ Công Thương', N'ministry'),
  (N'GDS_ORG_BNNMT', N'Bộ Nông nghiệp và Môi trường', N'ministry'),
  (N'GDS_ORG_BXD', N'Bộ Xây dựng', N'ministry'),
  (N'GDS_ORG_BVHTTDL', N'Bộ Văn hóa, Thể thao và Du lịch', N'ministry'),
  (N'GDS_ORG_BKHCN', N'Bộ Khoa học và Công nghệ', N'ministry'),
  (N'GDS_ORG_BGDDT', N'Bộ Giáo dục và Đào tạo', N'ministry'),
  (N'GDS_ORG_BYT', N'Bộ Y tế', N'ministry'),
  (N'GDS_ORG_BDTTG', N'Bộ Dân tộc và Tôn giáo', N'ministry'),
  (N'GDS_ORG_NHNN', N'Ngân hàng Nhà nước Việt Nam', N'ministry'),
  (N'GDS_ORG_TTCP', N'Thanh tra Chính phủ', N'ministry'),
  (N'GDS_ORG_VPCP', N'Văn phòng Chính phủ', N'ministry'),
  -- Cục thuộc bộ
  (N'GDS_ORG_CUC_XNC', N'Cục Quản lý xuất nhập cảnh, Bộ Công an', N'government_agency'),
  (N'GDS_ORG_CUC_QLHC', N'Cục Cảnh sát quản lý hành chính về trật tự xã hội, Bộ Công an', N'government_agency'),
  (N'GDS_ORG_CUC_CSGT', N'Cục Cảnh sát giao thông, Bộ Công an', N'government_agency'),
  (N'GDS_ORG_CUC_LANH_SU', N'Cục Lãnh sự, Bộ Ngoại giao', N'government_agency'),
  (N'GDS_ORG_CUC_HCTP', N'Cục Hành chính tư pháp, Bộ Tư pháp', N'government_agency'),
  (N'GDS_ORG_CUC_THUE', N'Cục Thuế, Bộ Tài chính', N'government_agency'),
  (N'GDS_ORG_CUC_VIEC_LAM', N'Cục Việc làm, Bộ Nội vụ', N'government_agency'),
  -- Cấp tỉnh (NĐ 150/2025/NĐ-CP)
  (N'GDS_ORG_CA_TINH', N'Công an tỉnh/thành phố', N'government_agency'),
  (N'GDS_ORG_VP_UBND_TINH', N'Văn phòng Ủy ban nhân dân cấp tỉnh', N'local_government'),
  (N'GDS_ORG_THANH_TRA_TINH', N'Thanh tra tỉnh/thành phố', N'local_government'),
  (N'GDS_ORG_SO_DTTG', N'Sở Dân tộc và Tôn giáo', N'local_government'),
  (N'GDS_ORG_SO_NGOAI_VU', N'Sở Ngoại vụ', N'local_government'),
  (N'GDS_ORG_SO_DU_LICH', N'Sở Du lịch', N'local_government'),
  (N'GDS_ORG_SO_QHKT', N'Sở Quy hoạch - Kiến trúc', N'local_government'),
  -- Phòng chuyên môn cấp xã (NĐ 150/2025/NĐ-CP)
  (N'GDS_ORG_VP_HDND_UBND_XA', N'Văn phòng Hội đồng nhân dân và Ủy ban nhân dân cấp xã', N'local_government'),
  (N'GDS_ORG_PHONG_KINH_TE', N'Phòng Kinh tế cấp xã', N'local_government'),
  (N'GDS_ORG_PHONG_KTHTDT', N'Phòng Kinh tế, Hạ tầng và Đô thị cấp xã', N'local_government'),
  (N'GDS_ORG_PHONG_VHXH', N'Phòng Văn hóa - Xã hội cấp xã', N'local_government'),
  -- Đợt 2: cơ quan trung ương khác
  (N'GDS_ORG_UBTVQH', N'Ủy ban Thường vụ Quốc hội', N'national_legislature'),
  (N'GDS_ORG_CHU_TICH_NUOC', N'Chủ tịch nước', N'central_government'),
  (N'GDS_ORG_TANDTC', N'Tòa án nhân dân tối cao', N'government_agency'),
  (N'GDS_ORG_VKSNDTC', N'Viện kiểm sát nhân dân tối cao', N'government_agency'),
  (N'GDS_ORG_KTNN', N'Kiểm toán nhà nước', N'government_agency'),
  -- Đợt 2: cục, kho bạc
  (N'GDS_ORG_CUC_HO_SO_NV', N'Cục Hồ sơ nghiệp vụ, Bộ Công an', N'government_agency'),
  (N'GDS_ORG_CUC_ANM', N'Cục An ninh mạng và phòng, chống tội phạm sử dụng công nghệ cao, Bộ Công an', N'government_agency'),
  (N'GDS_ORG_CUC_PCCC', N'Cục Cảnh sát phòng cháy, chữa cháy và cứu nạn, cứu hộ, Bộ Công an', N'government_agency'),
  (N'GDS_ORG_CUC_HAI_QUAN', N'Cục Hải quan, Bộ Tài chính', N'government_agency'),
  (N'GDS_ORG_KHO_BAC', N'Kho bạc Nhà nước', N'government_agency'),
  (N'GDS_ORG_CUC_LDNN', N'Cục Quản lý lao động ngoài nước, Bộ Nội vụ', N'government_agency'),
  (N'GDS_ORG_CUC_NCC', N'Cục Người có công, Bộ Nội vụ', N'government_agency'),
  (N'GDS_ORG_CUC_SHTT', N'Cục Sở hữu trí tuệ, Bộ Khoa học và Công nghệ', N'government_agency'),
  (N'GDS_ORG_CUC_DKGDBD', N'Cục Đăng ký giao dịch bảo đảm và Bồi thường nhà nước, Bộ Tư pháp', N'government_agency'),
  (N'GDS_ORG_CUC_THADS', N'Cục Quản lý Thi hành án dân sự, Bộ Tư pháp', N'government_agency'),
  -- Đợt 2: cấp tỉnh
  (N'GDS_ORG_CHU_TICH_TINH', N'Chủ tịch Ủy ban nhân dân cấp tỉnh', N'local_government'),
  (N'GDS_ORG_HDND_TINH', N'Hội đồng nhân dân cấp tỉnh', N'local_government'),
  (N'GDS_ORG_TOA_TINH', N'Tòa án nhân dân cấp tỉnh', N'government_agency'),
  (N'GDS_ORG_VKS_TINH', N'Viện kiểm sát nhân dân cấp tỉnh', N'government_agency'),
  (N'GDS_ORG_PHONG_HSNV', N'Phòng Hồ sơ nghiệp vụ, Công an tỉnh/thành phố', N'government_agency'),
  (N'GDS_ORG_PHONG_ANM', N'Phòng An ninh mạng và phòng, chống tội phạm sử dụng công nghệ cao, Công an tỉnh/thành phố', N'government_agency'),
  (N'GDS_ORG_PHONG_PCCC', N'Phòng Cảnh sát phòng cháy, chữa cháy và cứu nạn, cứu hộ, Công an tỉnh/thành phố', N'government_agency'),
  (N'GDS_ORG_CHQS_TINH', N'Bộ Chỉ huy quân sự tỉnh/thành phố', N'government_agency'),
  (N'GDS_ORG_SO_ATTP', N'Sở An toàn thực phẩm', N'local_government'),
  (N'GDS_ORG_BQL_KCN', N'Ban Quản lý khu công nghiệp, khu kinh tế cấp tỉnh', N'local_government'),
  (N'GDS_ORG_TTTGPL', N'Trung tâm Trợ giúp pháp lý nhà nước', N'local_government'),
  -- Đợt 2: cơ sở, khu vực
  (N'GDS_ORG_VKS_KV', N'Viện kiểm sát nhân dân khu vực', N'government_agency'),
  (N'GDS_ORG_HAI_QUAN_KV', N'Hải quan khu vực', N'government_agency'),
  (N'GDS_ORG_KHO_BAC_KV', N'Kho bạc Nhà nước khu vực', N'government_agency'),
  (N'GDS_ORG_CN_VPDKDD', N'Chi nhánh Văn phòng đăng ký đất đai', N'government_agency'),
  (N'GDS_ORG_BIEN_PHONG', N'Đồn Biên phòng', N'government_agency'),
  -- Đợt 2: cấp xã
  (N'GDS_ORG_CHU_TICH_XA', N'Chủ tịch Ủy ban nhân dân cấp xã', N'local_government'),
  (N'GDS_ORG_HDND_XA', N'Hội đồng nhân dân cấp xã', N'local_government'),
  (N'GDS_ORG_CHQS_XA', N'Ban Chỉ huy quân sự cấp xã', N'government_agency'),
  (N'GDS_ORG_TRAM_Y_TE', N'Trạm Y tế cấp xã', N'local_government'),
  -- Đợt 2: đơn vị dịch vụ
  (N'GDS_ORG_BUU_DIEN', N'Doanh nghiệp bưu chính (Bưu điện)', N'service_provider'),
  (N'GDS_ORG_NGAN_HANG', N'Ngân hàng, tổ chức tín dụng', N'service_provider'),
  (N'GDS_ORG_NHCSXH', N'Ngân hàng Chính sách xã hội', N'government_agency'),
  (N'GDS_ORG_CO_SO_GD', N'Cơ sở giáo dục', N'service_provider'),
  (N'GDS_ORG_LUAT_SU', N'Tổ chức hành nghề luật sư', N'service_provider'),
  (N'GDS_ORG_CAP_NUOC', N'Đơn vị cấp nước', N'service_provider'),
  (N'GDS_ORG_VIEN_THONG', N'Doanh nghiệp viễn thông', N'service_provider')
) AS v(code, name, org_type)
WHERE NOT EXISTS (
  SELECT 1 FROM dbo.organization o WHERE o.organization_code = v.code OR o.name = v.name
);
GO

-- Danh mục chủ đề của thủ tục hành chính (02/01/2027).
INSERT INTO dbo.category (domain_id, code, name, is_active)
SELECT d.id, v.code, v.name, 1
FROM (VALUES
  (N'DAT_DAI_NHA_O', N'Đất đai, nhà ở và xây dựng'),
  (N'GIAO_THONG', N'Giao thông và phương tiện'),
  (N'SAT_HACH_GPLX', N'Sát hạch, cấp giấy phép lái xe'),
  (N'Y_TE', N'Y tế và bảo hiểm y tế'),
  (N'GIAO_DUC', N'Giáo dục và đào tạo'),
  (N'LAO_DONG_VIEC_LAM', N'Lao động và việc làm'),
  (N'HON_NHAN_GIA_DINH', N'Hôn nhân và gia đình'),
  (N'TU_PHAP', N'Tư pháp, chứng thực và lý lịch tư pháp'),
  (N'NGUOI_CO_CONG', N'Người có công và trợ giúp xã hội'),
  (N'KINH_DOANH', N'Kinh doanh, doanh nghiệp và hộ kinh doanh'),
  (N'THUE_PHI', N'Thuế, phí và lệ phí'),
  (N'AN_NINH_TRAT_TU', N'An ninh, trật tự và phòng cháy chữa cháy'),
  (N'KHIEU_NAI', N'Khiếu nại, tố cáo và khiếu kiện'),
  (N'NONG_NGHIEP_MT', N'Nông nghiệp và môi trường'),
  (N'VAN_HOA_DU_LICH', N'Văn hóa, thể thao và du lịch'),
  (N'DIEN_NUOC', N'Điện, nước và dịch vụ thiết yếu'),
  (N'QUAN_SU', N'Nghĩa vụ quân sự'),
  (N'LINH_VUC_KHAC', N'Lĩnh vực khác')
) AS v(code, name)
JOIN dbo.domain d ON d.code = N'ADMIN'
WHERE NOT EXISTS (
  SELECT 1 FROM dbo.category c WHERE c.domain_id = d.id AND (c.code = v.code OR c.name = v.name)
);
GO
-- Bổ sung chủ đề còn thiếu cho cả 3 lĩnh vực (02/01/2027).
INSERT INTO dbo.category (domain_id, code, name, is_active)
SELECT d.id, v.code, v.name, 1
FROM (VALUES
  (N'ADMIN', N'VAN_BANG_CHUNG_CHI', N'Văn bằng, chứng chỉ'),
  (N'ADMIN', N'QUOC_TICH_CON_NUOI', N'Quốc tịch và nuôi con nuôi'),
  (N'ADMIN', N'NGUOI_NUOC_NGOAI', N'Xuất nhập cảnh và người nước ngoài'),
  (N'ADMIN', N'LAO_DONG_NUOC_NGOAI', N'Đi làm việc ở nước ngoài'),
  (N'ADMIN', N'TRE_EM_BINH_DANG_GIOI', N'Trẻ em và bình đẳng giới'),
  (N'ADMIN', N'DAN_TOC_TON_GIAO', N'Dân tộc, tín ngưỡng và tôn giáo'),
  (N'ADMIN', N'AN_TOAN_THUC_PHAM', N'An toàn thực phẩm'),
  (N'ADMIN', N'DUOC_HANH_NGHE_Y', N'Dược, mỹ phẩm và hành nghề y, dược'),
  (N'ADMIN', N'CAN_BO_CONG_CHUC', N'Cán bộ, công chức, viên chức'),
  (N'ADMIN', N'THI_DUA_KHEN_THUONG', N'Thi đua, khen thưởng'),
  (N'ADMIN', N'HOI_QUY', N'Hội, quỹ và tổ chức phi chính phủ'),
  (N'ADMIN', N'VAN_THU_LUU_TRU', N'Văn thư, lưu trữ'),
  (N'ADMIN', N'KHCN_SHTT', N'Khoa học, công nghệ và sở hữu trí tuệ'),
  (N'ADMIN', N'THONG_TIN_TRUYEN_THONG', N'Thông tin, truyền thông, viễn thông và bưu chính'),
  (N'ADMIN', N'CONG_THUONG', N'Công thương và thương mại'),
  (N'ADMIN', N'NGAN_HANG_BAO_HIEM', N'Ngân hàng, tín dụng và bảo hiểm thương mại'),
  (N'ADMIN', N'TOA_AN_THI_HANH_AN', N'Tòa án và thi hành án dân sự'),
  (N'ADMIN', N'TRO_GIUP_PHAP_LY', N'Trợ giúp pháp lý và bồi thường nhà nước'),
  (N'LEGAL', N'VAN_BANG_CHUNG_CHI', N'Văn bằng, chứng chỉ'),
  (N'LEGAL', N'Y_TE', N'Y tế và khám chữa bệnh'),
  (N'LEGAL', N'NHA_O_XAY_DUNG', N'Nhà ở và xây dựng'),
  (N'LEGAL', N'DOANH_NGHIEP', N'Doanh nghiệp và hộ kinh doanh'),
  (N'LEGAL', N'HINH_SU', N'Hình sự và tố tụng'),
  (N'LEGAL', N'XU_PHAT_HANH_CHINH', N'Xử phạt vi phạm hành chính'),
  (N'LEGAL', N'KHIEU_NAI_TO_CAO', N'Khiếu nại, tố cáo và khiếu kiện'),
  (N'LEGAL', N'NGUOI_CO_CONG', N'Người có công và trợ giúp xã hội'),
  (N'LEGAL', N'TRE_EM', N'Trẻ em, người cao tuổi và người khuyết tật'),
  (N'LEGAL', N'NGUOI_TIEU_DUNG', N'Bảo vệ người tiêu dùng'),
  (N'LEGAL', N'AN_NINH_MANG_DU_LIEU', N'An ninh mạng và dữ liệu cá nhân'),
  (N'LEGAL', N'MOI_TRUONG', N'Môi trường'),
  (N'LEGAL', N'QUAN_SU', N'Nghĩa vụ quân sự'),
  (N'SCAM', N'DEEPFAKE_AI', N'Giả giọng nói, hình ảnh bằng AI (deepfake)'),
  (N'SCAM', N'LAY_LAI_TIEN', N'Giả hỗ trợ lấy lại tiền bị lừa'),
  (N'SCAM', N'DU_LICH_VE', N'Đặt phòng, tour, vé máy bay giả'),
  (N'SCAM', N'TU_THIEN', N'Kêu gọi từ thiện, quyên góp giả'),
  (N'SCAM', N'SIM_THONG_TIN', N'Chiếm đoạt SIM và thông tin cá nhân'),
  (N'SCAM', N'HOC_TAP_VAN_BANG', N'Lừa đảo học tập, du học, văn bằng giả'),
  (N'SCAM', N'NHA_DAT', N'Lừa đảo mua bán, cho thuê nhà đất')
) AS v(domain_code, code, name)
JOIN dbo.domain d ON d.code = v.domain_code
WHERE NOT EXISTS (
  SELECT 1 FROM dbo.category c WHERE c.domain_id = d.id AND (c.code = v.code OR c.name = v.name)
);
GO
-- ===== KẾT THÚC: cơ quan trung ương, cấp tỉnh, cấp xã =====
GO

-- --- 4. Tệp mẫu đơn, tờ khai đính kèm (từ 23) ---
IF OBJECT_ID(N'dbo.form_template_file', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.form_template_file (
        id BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        version_id BIGINT NOT NULL REFERENCES dbo.knowledge_version(id),
        original_name NVARCHAR(300) NOT NULL,
        ext NVARCHAR(10) NOT NULL CHECK (ext IN (N'pdf', N'doc', N'docx', N'xls', N'xlsx')),
        mime_type NVARCHAR(120) NOT NULL,
        size_bytes INT NOT NULL CHECK (size_bytes > 0),
        sha256 VARBINARY(32) NOT NULL,
        storage_backend NVARCHAR(20) NOT NULL DEFAULT N'db' CHECK (storage_backend IN (N'supabase', N'db')),
        storage_path NVARCHAR(500) NULL,
        file_bytes VARBINARY(MAX) NULL,
        uploaded_by BIGINT NULL REFERENCES dbo.app_user(id),
        uploaded_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
    );
    CREATE INDEX ix_form_template_file_version ON dbo.form_template_file(version_id, uploaded_at DESC);
END
GO
GO

-- --- 5. Tiến độ kiểm duyệt chi tiết theo từng tiêu chí (từ 24) ---
IF OBJECT_ID(N'dbo.review_checklist_progress', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.review_checklist_progress (
        id BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        version_id BIGINT NOT NULL REFERENCES dbo.knowledge_version(id),
        reviewer_id BIGINT NOT NULL REFERENCES dbo.app_user(id),
        criteria_json NVARCHAR(MAX) NOT NULL DEFAULT N'{}',
        overall_note NVARCHAR(2000) NULL,
        updated_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
        CONSTRAINT ux_review_progress_version_reviewer UNIQUE (version_id, reviewer_id)
    );
    CREATE INDEX ix_review_progress_version ON dbo.review_checklist_progress(version_id, updated_at DESC);
END
GO
GO
