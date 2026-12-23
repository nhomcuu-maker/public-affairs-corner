-- ============================================================================
-- GocDanSinh - SQL Server
-- Tep 19: Cho phep chinh sua truc tiep tai lieu o trang thai "Da go cong bo"
-- (editorial_status=N'published' AND withdrawn_at IS NOT NULL).
-- Tai lieu DANG CONG BO (withdrawn_at IS NULL) va DA PHE DUYET (approved) van BAT BIEN.
-- Tuong duong db/postgres/21_chinh_sua_tai_lieu_da_cong_bo.sql. Chay lai an toan.
-- ============================================================================

CREATE OR ALTER TRIGGER dbo.trg_gds_knowledge_published_immutable ON dbo.knowledge_version
AFTER UPDATE, DELETE
AS
BEGIN
    SET NOCOUNT ON;
    IF EXISTS (SELECT 1 FROM deleted d WHERE d.editorial_status IN (N'approved', N'published')
               AND NOT EXISTS (SELECT 1 FROM inserted i WHERE i.id = d.id))
        THROW 53005, N'Approved or published knowledge content is immutable', 1;

    -- approved hoac published dang hien thi (withdrawn_at IS NULL): bat bien.
    -- Rieng approved duoc tra ve rejected (Nguoi phe duyet tra lai chinh sua), noi dung giu nguyen.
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

    -- published da go cong bo (withdrawn_at IS NOT NULL): giu nguyen danh tinh/lich su duyet.
    IF EXISTS (
        SELECT 1
        FROM deleted d
        JOIN inserted i ON i.id = d.id
        WHERE d.editorial_status = N'published' AND d.withdrawn_at IS NOT NULL
          AND (
               i.editorial_status <> N'published'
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

-- Cap nhat 14 trigger bang con: chi khoa khi approved hoac (published AND withdrawn_at IS NULL).
DECLARE @guards TABLE (trg_name SYSNAME, tbl_name SYSNAME, col_name SYSNAME);
INSERT INTO @guards VALUES
  (N'trg_gds_item_scope_published_guard', N'item_scope', N'version_id'),
  (N'trg_gds_knowledge_version_source_published_guard', N'knowledge_version_source', N'version_id'),
  (N'trg_gds_procedure_detail_published_guard', N'procedure_detail', N'version_id'),
  (N'trg_gds_procedure_step_published_guard', N'procedure_step', N'version_id'),
  (N'trg_gds_procedure_requirement_published_guard', N'procedure_requirement', N'version_id'),
  (N'trg_gds_procedure_fee_published_guard', N'procedure_fee', N'version_id'),
  (N'trg_gds_procedure_office_published_guard', N'procedure_office', N'version_id'),
  (N'trg_gds_benefit_detail_published_guard', N'benefit_detail', N'version_id'),
  (N'trg_gds_benefit_condition_published_guard', N'benefit_condition', N'version_id'),
  (N'trg_gds_scam_detail_published_guard', N'scam_detail', N'version_id'),
  (N'trg_gds_scam_indicator_published_guard', N'scam_indicator', N'version_id'),
  (N'trg_gds_knowledge_version_chunk_published_guard', N'knowledge_version_chunk', N'version_id'),
  (N'trg_gds_knowledge_basis_document_published_guard', N'knowledge_basis_document', N'knowledge_version_id'),
  (N'trg_gds_knowledge_basis_provision_published_guard', N'knowledge_basis_provision', N'knowledge_version_id');

DECLARE @trg SYSNAME, @tbl SYSNAME, @col SYSNAME, @sql NVARCHAR(MAX);
DECLARE cur CURSOR LOCAL FAST_FORWARD FOR SELECT trg_name, tbl_name, col_name FROM @guards;
OPEN cur;
FETCH NEXT FROM cur INTO @trg, @tbl, @col;
WHILE @@FETCH_STATUS = 0
BEGIN
    SET @sql = N'CREATE OR ALTER TRIGGER dbo.' + QUOTENAME(@trg) + N' ON dbo.' + QUOTENAME(@tbl)
      + N' AFTER INSERT, UPDATE, DELETE AS BEGIN SET NOCOUNT ON; '
      + N'IF EXISTS (SELECT 1 FROM dbo.knowledge_version v '
      + N'WHERE v.id IN (SELECT ' + QUOTENAME(@col) + N' FROM inserted UNION SELECT ' + QUOTENAME(@col) + N' FROM deleted) '
      + N'AND (v.editorial_status = N''approved'' OR (v.editorial_status = N''published'' AND v.withdrawn_at IS NULL))) '
      + N'THROW 53100, N''Approved/published content relations are immutable; create a new version'', 1; END;';
    EXEC sp_executesql @sql;
    FETCH NEXT FROM cur INTO @trg, @tbl, @col;
END;
CLOSE cur;
DEALLOCATE cur;
GO
