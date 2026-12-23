-- ============================================================================
-- GocDanSinh - SQL Server
-- Tep 20: Dam bao moi tai lieu goc (knowledge_item) chi co toi da 1 phien ban
-- dang xu ly (draft, rejected, review, approved).
-- Tuong duong db/postgres/22_quan_ly_phien_ban_duy_nhat.sql. Chay lai an toan.
-- ============================================================================

IF NOT EXISTS (
    SELECT 1 FROM sys.indexes
    WHERE name = N'ux_knowledge_version_one_working'
      AND object_id = OBJECT_ID(N'dbo.knowledge_version')
)
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM dbo.knowledge_version
        WHERE editorial_status IN (N'draft', N'rejected', N'review', N'approved')
        GROUP BY item_id
        HAVING COUNT(*) > 1
    )
    BEGIN
        CREATE UNIQUE NONCLUSTERED INDEX ux_knowledge_version_one_working
            ON dbo.knowledge_version(item_id)
            WHERE editorial_status IN (N'draft', N'rejected', N'review', N'approved');
    END
    ELSE
    BEGIN
        PRINT N'GocDanSinh: Co tai lieu dang co nhieu hon 1 phien ban dang xu ly; vui long xac minh truoc khi tao index ux_knowledge_version_one_working.';
    END
END
GO
