/* ============================================================================
   17_Sua_Quy_Trinh_Duyet.sql  -  GocDanSinh (SQL Server 2022)
   BAN DONG BO POSTGRES: db/postgres/18_sua_quy_trinh_duyet_21122026.sql
   ----------------------------------------------------------------------------
   Sua cac loi trang quan tri (CLAUDE.md muc 6), lap 21/12/2026:
     1. Cho phep ghi thao tac undo_withdraw, update_link, dismiss_issue.
     2. Bang dbo.pending_document_relation: quan he van ban nhap luc tiep nhan,
        chi ghi vao dbo.legal_document_relation khi cong bo.
   CACH CHAY: sau 01, 13, 16. CHAY LAI AN TOAN (idempotent). Khong xoa du lieu.
   Khong tu USE ten DB de tranh chay nham DB that.
   ============================================================================ */
SET NOCOUNT ON;
SET XACT_ABORT ON;
GO

IF OBJECT_ID(N'dbo.moderation_event', N'U') IS NULL OR OBJECT_ID(N'dbo.legal_document_relation', N'U') IS NULL
    THROW 56810, N'Chua chay sql/01 va sql/13. Dung lai.', 1;
GO

IF OBJECT_ID(N'dbo.CK_gds_moderation_action', N'C') IS NOT NULL
    ALTER TABLE dbo.moderation_event DROP CONSTRAINT CK_gds_moderation_action;
GO
ALTER TABLE dbo.moderation_event WITH CHECK ADD CONSTRAINT CK_gds_moderation_action
    CHECK (action IN (N'create',N'edit',N'revise',N'submit',N'evidence_attach',N'evidence_check',
                      N'content_check',N'auto_check',N'classify',N'approve',N'reject',
                      N'publish',N'publish_note',N'withdraw',N'undo_withdraw',N'post_review',N'archive',
                      N'update_link',N'dismiss_issue'));
GO

IF OBJECT_ID(N'dbo.pending_document_relation', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.pending_document_relation (
        id BIGINT IDENTITY(1,1) NOT NULL CONSTRAINT PK_pending_document_relation PRIMARY KEY,
        version_id BIGINT NOT NULL CONSTRAINT FK_pending_rel_version REFERENCES dbo.knowledge_version(id),
        from_document_id BIGINT NOT NULL CONSTRAINT FK_pending_rel_from REFERENCES dbo.legal_document(id),
        to_document_id BIGINT NOT NULL CONSTRAINT FK_pending_rel_to REFERENCES dbo.legal_document(id),
        relation_kind NVARCHAR(40) NOT NULL CONSTRAINT CK_pending_rel_kind
            CHECK (relation_kind IN (N'sua_doi',N'bo_sung',N'thay_the',N'thay_the_mot_phan',N'bai_bo',N'bai_bo_mot_phan')),
        effective_on DATE NULL,
        note NVARCHAR(500) NULL,
        created_by BIGINT NOT NULL CONSTRAINT FK_pending_rel_actor REFERENCES dbo.app_user(id),
        created_at DATETIME2(3) NOT NULL CONSTRAINT DF_pending_rel_created DEFAULT SYSUTCDATETIME(),
        applied_at DATETIME2(3) NULL,
        CONSTRAINT CK_pending_rel_diff CHECK (from_document_id <> to_document_id)
    );
    CREATE INDEX IX_pending_rel_version ON dbo.pending_document_relation(version_id) WHERE applied_at IS NULL;
END
GO

IF OBJECT_ID(N'dbo.schema_migration', N'U') IS NOT NULL
   AND NOT EXISTS (SELECT 1 FROM dbo.schema_migration WHERE migration_code = N'M18_SUA_QUY_TRINH_DUYET')
    INSERT dbo.schema_migration(migration_code, description)
    VALUES (N'M18_SUA_QUY_TRINH_DUYET', N'Sua quy trinh duyet: thao tac hoan tac, quan he van ban cho cong bo');
GO

PRINT N'17_Sua_Quy_Trinh_Duyet: xong.';
GO
