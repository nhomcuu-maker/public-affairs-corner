-- ============================================================================
-- GocDanSinh - SQL Server
-- Tep 24: Bang review_checklist_progress luu tien do danh gia kiem duyet.
-- Tuong duong db/postgres/26_kiem_duyet_chi_tiet.sql.
-- ============================================================================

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
