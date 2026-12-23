-- ============================================================================
-- GocDanSinh - SQL Server
-- Tep 27: Bo sung truong xac nhan Phe duyet cua Nguoi phe duyet (truoc khi Cong bo)
-- Chay sau 26_Hoan_Tac_Kiem_Duyet.sql. Idempotent.
-- ============================================================================

SET NOCOUNT ON;

IF COL_LENGTH('dbo.knowledge_version', 'publisher_approved_by') IS NULL
  ALTER TABLE dbo.knowledge_version ADD publisher_approved_by BIGINT NULL REFERENCES dbo.app_user(id);

IF COL_LENGTH('dbo.knowledge_version', 'publisher_approved_at') IS NULL
  ALTER TABLE dbo.knowledge_version ADD publisher_approved_at DATETIME2 NULL;

IF COL_LENGTH('dbo.knowledge_version', 'publisher_approve_note') IS NULL
  ALTER TABLE dbo.knowledge_version ADD publisher_approve_note NVARCHAR(1000) NULL;

IF OBJECT_ID('dbo.schema_migration', 'U') IS NOT NULL
   AND NOT EXISTS (SELECT 1 FROM dbo.schema_migration WHERE migration_code = 'M27_PUBLISHER_APPROVAL_STEP')
BEGIN
  INSERT INTO dbo.schema_migration(migration_code, description)
  VALUES ('M27_PUBLISHER_APPROVAL_STEP', N'Add publisher_approved_by/at/note columns to separate Cho phe duyet vs Da phe duyet before publishing');
END;
GO
