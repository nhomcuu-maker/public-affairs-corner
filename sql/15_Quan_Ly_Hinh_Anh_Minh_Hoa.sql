/* ============================================================================
   15_Quan_Ly_Hinh_Anh_Minh_Hoa.sql  -  GocDanSinh (SQL Server 2022)
   BAN DONG BO POSTGRES: db/postgres/14_media_assets.sql
   ----------------------------------------------------------------------------
   Muc dich: Tai su dung bang dbo.file_asset cho thu vien anh minh hoa (thumbnail
   va anh trong noi dung), tach biet hoan toan khoi minh chung PDF / source_snapshot
   phuc vu kiem duyet va RAG.

   CACH CHAY: sau 01, 03, 13. CHAY LAI AN TOAN (idempotent).
   Khong tu USE ten DB de tranh chay nham DB that.
   ============================================================================ */
SET NOCOUNT ON;
SET XACT_ABORT ON;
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
