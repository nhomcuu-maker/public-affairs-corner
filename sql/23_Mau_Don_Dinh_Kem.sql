-- ============================================================================
-- GocDanSinh - SQL Server
-- Tep 23: Bang form_template_file luu tru tep mau don, to khai dinh kem.
-- Tuong duong db/postgres/25_mau_don_dinh_kem.sql.
-- ============================================================================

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
