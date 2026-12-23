-- ============================================================================
-- GocDanSinh - SQL Server
-- Tep 21: Them cot last_edited_at va cho phep tai lieu "Da go cong bo" gui
-- kiem duyet lai (chuyen sang review, van giu withdrawn_at != NULL).
-- Tuong duong db/postgres/23_thoi_gian_chinh_sua_va_duyet_lai.sql.
-- ============================================================================

IF COL_LENGTH(N'dbo.knowledge_version', N'last_edited_at') IS NULL
BEGIN
    ALTER TABLE dbo.knowledge_version ADD last_edited_at DATETIME2 NULL;
END
GO

UPDATE kv
SET kv.last_edited_at = sub.max_at
FROM dbo.knowledge_version kv
JOIN (
    SELECT version_id, MAX(occurred_at) AS max_at
    FROM dbo.moderation_event
    WHERE action IN (N'edit', N'revise')
    GROUP BY version_id
) sub ON sub.version_id = kv.id
WHERE kv.last_edited_at IS NULL;
GO

CREATE OR ALTER TRIGGER dbo.trg_gds_knowledge_published_immutable ON dbo.knowledge_version
AFTER UPDATE, DELETE
AS
BEGIN
    SET NOCOUNT ON;
    IF EXISTS (SELECT 1 FROM deleted d WHERE d.editorial_status IN (N'approved', N'published')
               AND NOT EXISTS (SELECT 1 FROM inserted i WHERE i.id = d.id))
        THROW 53005, N'Approved or published knowledge content is immutable', 1;

    IF EXISTS (
        SELECT 1
        FROM deleted d
        JOIN inserted i ON i.id = d.id
        WHERE (d.editorial_status = N'approved'
               OR (d.editorial_status = N'published' AND d.withdrawn_at IS NULL))
          AND (
               (d.editorial_status = N'published' AND i.editorial_status <> N'published')
            OR (d.editorial_status = N'approved' AND i.editorial_status NOT IN (N'approved', N'published', N'rejected'))
            OR i.item_id <> d.item_id OR i.version_no <> d.version_no
            OR i.title <> d.title OR i.summary <> d.summary OR i.body_markdown <> d.body_markdown
            OR i.content_sha256 <> d.content_sha256
            OR ISNULL(CONVERT(NVARCHAR(10), i.effective_from, 23), N'') <> ISNULL(CONVERT(NVARCHAR(10), d.effective_from, 23), N'')
            OR ISNULL(CONVERT(NVARCHAR(10), i.effective_to, 23), N'') <> ISNULL(CONVERT(NVARCHAR(10), d.effective_to, 23), N'')
            OR (i.editorial_status <> N'rejected' AND (ISNULL(i.approved_by, -1) <> ISNULL(d.approved_by, -1)
                OR ISNULL(CONVERT(NVARCHAR(30), i.approved_at, 127), N'') <> ISNULL(CONVERT(NVARCHAR(30), d.approved_at, 127), N'')))
            OR ISNULL(CONVERT(NVARCHAR(30), i.published_at, 127), N'') <> ISNULL(CONVERT(NVARCHAR(30), d.published_at, 127), N'')
            OR ISNULL(i.created_by, -1) <> ISNULL(d.created_by, -1)
            OR ISNULL(i.supersedes_version_id, -1) <> ISNULL(d.supersedes_version_id, -1)
          )
    )
        THROW 53005, N'Approved or published knowledge content is immutable', 1;

    IF EXISTS (
        SELECT 1
        FROM deleted d
        JOIN inserted i ON i.id = d.id
        WHERE d.editorial_status = N'published' AND d.withdrawn_at IS NOT NULL
          AND (
               i.editorial_status NOT IN (N'published', N'review')
            OR i.item_id <> d.item_id OR i.version_no <> d.version_no
            OR ISNULL(i.approved_by, -1) <> ISNULL(d.approved_by, -1)
            OR ISNULL(CONVERT(NVARCHAR(30), i.approved_at, 127), N'') <> ISNULL(CONVERT(NVARCHAR(30), d.approved_at, 127), N'')
            OR ISNULL(CONVERT(NVARCHAR(30), i.published_at, 127), N'') <> ISNULL(CONVERT(NVARCHAR(30), d.published_at, 127), N'')
            OR ISNULL(i.created_by, -1) <> ISNULL(d.created_by, -1)
            OR ISNULL(i.supersedes_version_id, -1) <> ISNULL(d.supersedes_version_id, -1)
          )
    )
        THROW 53005, N'Approved or published knowledge content is immutable', 1;
END;
GO
