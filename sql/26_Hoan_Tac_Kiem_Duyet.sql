-- ============================================================================
-- GocDanSinh - SQL Server
-- Tep 26: Cho phep hoan tac thao tac Thong qua kiem duyet (approved -> review).
-- Chay sau 25_Chuan_Hoa_5_Vai_Tro.sql. Idempotent.
-- ============================================================================

SET NOCOUNT ON;
GO

CREATE OR ALTER TRIGGER dbo.trg_knowledge_published_immutable
ON dbo.knowledge_version
AFTER UPDATE, DELETE
AS
BEGIN
  SET NOCOUNT ON;

  IF EXISTS (
    SELECT 1 FROM deleted d
    WHERE d.editorial_status IN (N'approved', N'published')
      AND NOT EXISTS (SELECT 1 FROM inserted i WHERE i.id = d.id)
  )
    THROW 53005, 'Approved or published knowledge content is immutable', 1;

  IF EXISTS (
    SELECT 1
    FROM deleted d
    JOIN inserted i ON i.id = d.id
    WHERE (d.editorial_status = N'approved' OR (d.editorial_status = N'published' AND d.withdrawn_at IS NULL))
      AND (
        (d.editorial_status = N'published' AND i.editorial_status <> N'published')
        OR (d.editorial_status = N'approved' AND i.editorial_status NOT IN (N'approved', N'published', N'rejected', N'review'))
        OR i.item_id <> d.item_id OR i.version_no <> d.version_no
        OR i.title <> d.title OR i.summary <> d.summary OR i.body_markdown <> d.body_markdown
        OR i.content_sha256 <> d.content_sha256
        OR ISNULL(i.effective_from, '1900-01-01') <> ISNULL(d.effective_from, '1900-01-01')
        OR ISNULL(i.effective_to, '1900-01-01') <> ISNULL(d.effective_to, '1900-01-01')
        OR (i.editorial_status NOT IN (N'rejected', N'review') AND (
            ISNULL(i.approved_by, -1) <> ISNULL(d.approved_by, -1)
            OR ISNULL(i.approved_at, '1900-01-01') <> ISNULL(d.approved_at, '1900-01-01')
        ))
        OR ISNULL(i.published_at, '1900-01-01') <> ISNULL(d.published_at, '1900-01-01')
        OR i.created_by <> d.created_by
        OR i.created_at <> d.created_at
        OR ISNULL(i.supersedes_version_id, -1) <> ISNULL(d.supersedes_version_id, -1)
      )
  )
    THROW 53005, 'Approved or published knowledge content is immutable', 1;
END;
GO

IF OBJECT_ID('dbo.schema_migration', 'U') IS NOT NULL
   AND NOT EXISTS (SELECT 1 FROM dbo.schema_migration WHERE migration_code = 'M26_UNDO_APPROVE_TO_REVIEW')
BEGIN
  INSERT INTO dbo.schema_migration(migration_code, description)
  VALUES ('M26_UNDO_APPROVE_TO_REVIEW', N'Allow approved -> review transition for 30-second reviewer undo while keeping content immutable');
END;
GO
