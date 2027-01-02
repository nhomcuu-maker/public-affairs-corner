/* ============================================================================
   13_Quy_Trinh_5_Buoc_Va_Hieu_Luc.sql  -  GocDanSinh (SQL Server 2022)
   BAN DONG BO POSTGRES: db/postgres/05_quy_trinh_5_buoc_va_hieu_luc.sql
   ----------------------------------------------------------------------------
   Muc dich: va cac cho ho cua CSDL theo quy trinh 5 buoc GVHD da duyet:
     (1) Tiep nhan & doi chieu  (Bien tap vien - role author/editor)
     (2) Kiem tra tu dong       (thu tuc usp_run_auto_check)
     (3) Phan loai & kiem duyet (rui ro thap -> duyet nhanh; rui ro cao -> xac minh)
     (4) Phe duyet cong bo      (Nguoi phe duyet cong bo - role publisher, khong tu duyet)
     (5) Quan ly hieu luc & hau kiem (thay the, bai bo, het hieu luc, thong bao, luu tru)
   Kem theo: dong y & xoa hoi thoai theo Luat 91/2025/QH15 + ND 356/2025/ND-CP,
   rang buoc gia tri liet ke, so dang ky phien ban schema, vai tro viewer.

   CACH CHAY: sau 01, 03, 07, 10, 11, 12. CHAY LAI AN TOAN (idempotent).
   BAT BUOC sao luu CSDL (.bak) truoc khi chay tren CSDL that.
   Ten CSDL lay theo ket noi hien tai (USE truoc khi chay); file KHONG tu USE.
   Ma loi moi: 561xx - 566xx.
   ============================================================================ */
SET NOCOUNT ON;
SET XACT_ABORT ON;
SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
GO
IF OBJECT_ID(N'dbo.knowledge_version',N'U') IS NULL OR OBJECT_ID(N'dbo.auth_credential',N'U') IS NULL
   OR OBJECT_ID(N'dbo.assistant_feedback',N'U') IS NULL OR OBJECT_ID(N'dbo.site_feedback',N'U') IS NULL
    THROW 56100, N'Chua du schema (can chay 01, 03, 10, 11 truoc). Dung lai.', 1;
GO

/* ============ 0. SO DANG KY PHIEN BAN SCHEMA ============ */
IF OBJECT_ID(N'dbo.schema_migration',N'U') IS NULL
CREATE TABLE dbo.schema_migration (
    migration_code NVARCHAR(64) NOT NULL CONSTRAINT PK_schema_migration PRIMARY KEY,
    description NVARCHAR(400) NOT NULL,
    applied_at DATETIME2(3) NOT NULL CONSTRAINT DF_schema_migration_applied DEFAULT SYSUTCDATETIME(),
    applied_by NVARCHAR(128) NOT NULL CONSTRAINT DF_schema_migration_by DEFAULT SUSER_SNAME()
);
GO
IF NOT EXISTS (SELECT 1 FROM dbo.schema_migration WHERE migration_code=N'M00_BASELINE_01_12')
    INSERT dbo.schema_migration(migration_code,description)
    VALUES (N'M00_BASELINE_01_12', N'Baseline: sql/01, 03, 07, 10, 11, 12 da co truoc khi co bang dang ky');
GO

/* ============ 1. VAI TRO ============ */
MERGE dbo.[role] AS t
USING (VALUES
   (N'author',   N'Biên tập viên (tiếp nhận và đối chiếu)'),
   (N'editor',   N'Biên tập viên chính'),
   (N'reviewer', N'Kiểm duyệt viên (xác minh nội dung rủi ro cao)'),
   (N'publisher',N'Người phê duyệt công bố'),
   (N'admin',    N'Quản trị hệ thống'),
   (N'viewer',   N'Người xem (chỉ đọc)')
) AS s(role_code,role_name) ON t.role_code=s.role_code
WHEN MATCHED AND t.role_name<>s.role_name THEN UPDATE SET role_name=s.role_name
WHEN NOT MATCHED THEN INSERT(role_code,role_name) VALUES(s.role_code,s.role_name);
GO

/* ============ 2. RANG BUOC GIA TRI LIET KE ============ */
IF OBJECT_ID(N'dbo.CK_gds_account_status',N'C') IS NULL
    ALTER TABLE dbo.app_user WITH CHECK ADD CONSTRAINT CK_gds_account_status
    CHECK (account_status IN (N'active',N'pending',N'disabled',N'locked'));
IF OBJECT_ID(N'dbo.CK_gds_source_kind',N'C') IS NULL
    ALTER TABLE dbo.[source] WITH CHECK ADD CONSTRAINT CK_gds_source_kind
    CHECK (source_kind IN (N'official_legal',N'official_portal',N'official_procedure',N'official_warning',
                           N'official_rss',N'official_news',N'police_warning',N'local_authority',
                           N'press',N'synthetic',N'other'));
IF OBJECT_ID(N'dbo.CK_gds_document_kind',N'C') IS NULL
    ALTER TABLE dbo.legal_document WITH CHECK ADD CONSTRAINT CK_gds_document_kind
    CHECK (document_kind IN (N'hien_phap',N'bo_luat',N'luat',N'nghi_quyet',N'phap_lenh',N'lenh',
                             N'nghi_dinh',N'quyet_dinh',N'thong_tu',N'thong_tu_lien_tich',N'chi_thi',
                             N'van_ban_hop_nhat',N'cong_van',N'huong_dan',N'khac'));
IF OBJECT_ID(N'dbo.CK_gds_moderation_action',N'C') IS NOT NULL
    ALTER TABLE dbo.moderation_event DROP CONSTRAINT CK_gds_moderation_action;
ALTER TABLE dbo.moderation_event WITH CHECK ADD CONSTRAINT CK_gds_moderation_action
    CHECK (action IN (N'create',N'edit',N'revise',N'submit',N'evidence_attach',N'evidence_check',
                      N'content_check',N'auto_check',N'classify',N'approve',N'reject',
                      N'publish',N'publish_note',N'withdraw',N'undo_withdraw',N'post_review',N'archive',
                      N'update_link',N'dismiss_issue',N'propose_withdraw',N'decline_withdraw'));
-- Quan he van ban: from = van ban MOI (tac dong), to = van ban CU (bi tac dong).
IF OBJECT_ID(N'dbo.CK_gds_relation_kind',N'C') IS NULL
    ALTER TABLE dbo.legal_document_relation WITH CHECK ADD CONSTRAINT CK_gds_relation_kind
    CHECK (relation_kind IN (N'sua_doi',N'bo_sung',N'thay_the',N'thay_the_mot_phan',N'bai_bo',
                             N'bai_bo_mot_phan',N'huong_dan',N'dinh_chinh',N'dan_chieu'));
GO
-- content_report: noi dung nguoi dan gui, KHONG duoc chua so dien thoai/CCCD/email.
UPDATE dbo.content_report
   SET report_text=N'[Đã ẩn vì có thể chứa dữ liệu cá nhân]'
 WHERE report_text LIKE N'%[0-9][0-9][0-9][0-9][0-9][0-9][0-9][0-9][0-9]%'
    OR report_text LIKE N'%_@_%._%';
IF OBJECT_ID(N'dbo.CK_gds_report_reason',N'C') IS NULL
    ALTER TABLE dbo.content_report WITH CHECK ADD CONSTRAINT CK_gds_report_reason
    CHECK (reason_kind IN (N'incorrect',N'outdated',N'missing_source',N'unclear',N'unsafe',N'other'));
IF OBJECT_ID(N'dbo.CK_gds_report_status',N'C') IS NULL
    ALTER TABLE dbo.content_report WITH CHECK ADD CONSTRAINT CK_gds_report_status
    CHECK (report_status IN (N'pending',N'reviewing',N'resolved',N'dismissed'));
IF OBJECT_ID(N'dbo.CK_gds_report_resolved',N'C') IS NULL
    ALTER TABLE dbo.content_report WITH CHECK ADD CONSTRAINT CK_gds_report_resolved
    CHECK (report_status NOT IN (N'resolved',N'dismissed') OR (resolved_by IS NOT NULL AND resolved_at IS NOT NULL));
IF OBJECT_ID(N'dbo.CK_gds_report_text_safe',N'C') IS NULL
    ALTER TABLE dbo.content_report WITH CHECK ADD CONSTRAINT CK_gds_report_text_safe
    CHECK (LEN(report_text) BETWEEN 1 AND 1000
       AND report_text NOT LIKE N'%[0-9][0-9][0-9][0-9][0-9][0-9][0-9][0-9][0-9]%'
       AND report_text NOT LIKE N'%_@_%._%');
GO

/* ============ 3. VAN BAN PHAP LUAT: HIEU LUC + QUY TRINH DUYET ============ */
IF COL_LENGTH(N'dbo.legal_document',N'validity_status') IS NULL
    ALTER TABLE dbo.legal_document ADD
        validity_status NVARCHAR(24) NOT NULL CONSTRAINT DF_gds_legal_validity DEFAULT N'chua_xac_dinh',
        applicable_scope NVARCHAR(400) NULL,
        editorial_status NVARCHAR(24) NOT NULL CONSTRAINT DF_gds_legal_editorial DEFAULT N'draft',
        is_legacy_import BIT NOT NULL CONSTRAINT DF_gds_legal_legacy DEFAULT 0,
        entered_by BIGINT NULL,
        content_checked_at DATETIME2(3) NULL,
        approved_by BIGINT NULL,
        approved_at DATETIME2(3) NULL,
        published_by BIGINT NULL,
        published_at DATETIME2(3) NULL,
        last_checked_at DATETIME2(3) NULL,
        last_checked_by BIGINT NULL,
        next_check_at DATE NULL;
GO
-- Van ban da nap truoc quy trinh: coi la da cong bo (legacy) va dua vao hang doi hau kiem ngay.
IF NOT EXISTS (SELECT 1 FROM dbo.schema_migration WHERE migration_code=N'M13_QUY_TRINH_5_BUOC')
    UPDATE dbo.legal_document
       SET editorial_status=N'published', is_legacy_import=1,
           published_at=SYSUTCDATETIME(), next_check_at=CAST(SYSUTCDATETIME() AS DATE)
     WHERE editorial_status=N'draft' AND published_at IS NULL;
GO
IF OBJECT_ID(N'dbo.FK_gds_legal_entered_by',N'F') IS NULL
    ALTER TABLE dbo.legal_document ADD
      CONSTRAINT FK_gds_legal_entered_by FOREIGN KEY (entered_by) REFERENCES dbo.app_user(id),
      CONSTRAINT FK_gds_legal_approved_by FOREIGN KEY (approved_by) REFERENCES dbo.app_user(id),
      CONSTRAINT FK_gds_legal_published_by FOREIGN KEY (published_by) REFERENCES dbo.app_user(id),
      CONSTRAINT FK_gds_legal_checked_by FOREIGN KEY (last_checked_by) REFERENCES dbo.app_user(id),
      CONSTRAINT CK_gds_legal_validity CHECK (validity_status IN
          (N'chua_xac_dinh',N'chua_hieu_luc',N'con_hieu_luc',N'het_hieu_luc_mot_phan',N'het_hieu_luc',N'ngung_hieu_luc')),
      CONSTRAINT CK_gds_legal_editorial CHECK (editorial_status IN
          (N'draft',N'review',N'rejected',N'approved',N'published',N'archived')),
      CONSTRAINT CK_gds_legal_approved CHECK (editorial_status NOT IN (N'approved',N'published',N'archived')
          OR is_legacy_import=1 OR (approved_by IS NOT NULL AND approved_at IS NOT NULL)),
      CONSTRAINT CK_gds_legal_published CHECK (editorial_status NOT IN (N'published',N'archived') OR published_at IS NOT NULL);
GO
-- Van ban can cu: nguoi duyet/cong bo phai khac nguoi nhap, TRU Quan tri (02/01/2027).
IF OBJECT_ID(N'dbo.CK_gds_legal_no_self_approval',N'C') IS NOT NULL
    ALTER TABLE dbo.legal_document DROP CONSTRAINT CK_gds_legal_no_self_approval;
IF OBJECT_ID(N'dbo.CK_gds_legal_no_self_publish',N'C') IS NOT NULL
    ALTER TABLE dbo.legal_document DROP CONSTRAINT CK_gds_legal_no_self_publish;
GO
CREATE OR ALTER TRIGGER dbo.trg_gds_legal_no_self ON dbo.legal_document AFTER INSERT, UPDATE AS
BEGIN
    SET NOCOUNT ON;
    IF NOT (UPDATE(entered_by) OR UPDATE(approved_by) OR UPDATE(published_by)) RETURN;
    IF EXISTS (SELECT 1 FROM inserted i
        CROSS APPLY (VALUES (CASE WHEN i.approved_by=i.entered_by THEN i.approved_by END),
                            (CASE WHEN i.published_by=i.entered_by OR i.published_by=i.approved_by THEN i.published_by END)) x(actor_id)
        WHERE x.actor_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM dbo.user_role ur JOIN dbo.role r ON r.id=ur.role_id
              WHERE ur.user_id=x.actor_id AND r.role_code=N'admin'))
        THROW 56160,N'Self-approval forbidden for legal document',1;
END;
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name=N'IX_gds_legal_next_check' AND object_id=OBJECT_ID(N'dbo.legal_document'))
    CREATE INDEX IX_gds_legal_next_check ON dbo.legal_document(next_check_at) INCLUDE(validity_status,editorial_status)
    WHERE next_check_at IS NOT NULL;
GO
-- Lich su duyet van ban (chi them, khong sua/xoa).
IF OBJECT_ID(N'dbo.legal_document_event',N'U') IS NULL
CREATE TABLE dbo.legal_document_event (
    id BIGINT IDENTITY(1,1) NOT NULL CONSTRAINT PK_legal_document_event PRIMARY KEY,
    legal_document_id BIGINT NOT NULL CONSTRAINT FK_gds_legal_event_doc REFERENCES dbo.legal_document(id),
    actor_id BIGINT NOT NULL CONSTRAINT FK_gds_legal_event_actor REFERENCES dbo.app_user(id),
    action NVARCHAR(24) NOT NULL,
    from_status NVARCHAR(24) NOT NULL,
    to_status NVARCHAR(24) NOT NULL,
    reason_note NVARCHAR(1000) NULL,
    occurred_at DATETIME2(3) NOT NULL CONSTRAINT DF_gds_legal_event_at DEFAULT SYSUTCDATETIME(),
    CONSTRAINT CK_gds_legal_event_action CHECK (action IN
        (N'submit',N'content_check',N'approve',N'reject',N'publish',N'archive',N'post_check'))
);
GO
CREATE OR ALTER TRIGGER dbo.trg_gds_legal_document_event_immutable ON dbo.legal_document_event
AFTER UPDATE,DELETE
AS
BEGIN
    SET NOCOUNT ON;
    IF EXISTS (SELECT 1 FROM deleted) THROW 56101,N'Legal document event rows may not be updated or deleted',1;
END;
GO
-- Thong bao hieu luc: van ban doi trang thai, noi dung dang cong bo co can cu het hieu luc.
IF OBJECT_ID(N'dbo.validity_notice',N'U') IS NULL
CREATE TABLE dbo.validity_notice (
    id BIGINT IDENTITY(1,1) NOT NULL CONSTRAINT PK_validity_notice PRIMARY KEY,
    legal_document_id BIGINT NOT NULL CONSTRAINT FK_gds_notice_doc REFERENCES dbo.legal_document(id),
    knowledge_version_id BIGINT NULL CONSTRAINT FK_gds_notice_version REFERENCES dbo.knowledge_version(id),
    notice_kind NVARCHAR(24) NOT NULL,
    old_status NVARCHAR(24) NULL,
    new_status NVARCHAR(24) NOT NULL,
    created_at DATETIME2(3) NOT NULL CONSTRAINT DF_gds_notice_at DEFAULT SYSUTCDATETIME(),
    resolved_by BIGINT NULL CONSTRAINT FK_gds_notice_resolver REFERENCES dbo.app_user(id),
    resolved_at DATETIME2(3) NULL,
    resolution_note NVARCHAR(1000) NULL,
    CONSTRAINT CK_gds_notice_kind CHECK (notice_kind IN (N'doi_trang_thai',N'can_cu_het_hieu_luc')),
    CONSTRAINT CK_gds_notice_target CHECK ((notice_kind=N'can_cu_het_hieu_luc' AND knowledge_version_id IS NOT NULL) OR (notice_kind=N'doi_trang_thai' AND knowledge_version_id IS NULL)),
    CONSTRAINT CK_gds_notice_resolved CHECK (((resolved_by IS NULL AND resolved_at IS NULL) OR (resolved_by IS NOT NULL AND resolved_at IS NOT NULL)))
);
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name=N'UX_gds_notice_open' AND object_id=OBJECT_ID(N'dbo.validity_notice'))
    CREATE UNIQUE INDEX UX_gds_notice_open ON dbo.validity_notice(legal_document_id,knowledge_version_id,notice_kind,new_status)
    WHERE resolved_at IS NULL;
GO

/* ============ 4. NOI DUNG: COT CHO QUY TRINH 5 BUOC + HAU KIEM ============ */
IF COL_LENGTH(N'dbo.knowledge_version',N'risk_level') IS NULL
    ALTER TABLE dbo.knowledge_version ADD
        content_checked_by BIGINT NULL,
        content_checked_at DATETIME2(3) NULL,
        auto_check_result NVARCHAR(16) NULL,
        auto_check_note NVARCHAR(2000) NULL,
        auto_checked_at DATETIME2(3) NULL,
        risk_level NVARCHAR(8) NULL,
        review_track NVARCHAR(16) NULL,
        classified_by BIGINT NULL,
        classified_at DATETIME2(3) NULL,
        next_review_at DATE NULL,
        last_reviewed_at DATETIME2(3) NULL,
        last_reviewed_by BIGINT NULL;
GO
IF OBJECT_ID(N'dbo.CK_gds_version_risk',N'C') IS NULL
    ALTER TABLE dbo.knowledge_version ADD
      CONSTRAINT FK_gds_version_checked_by FOREIGN KEY (content_checked_by) REFERENCES dbo.app_user(id),
      CONSTRAINT FK_gds_version_classified_by FOREIGN KEY (classified_by) REFERENCES dbo.app_user(id),
      CONSTRAINT FK_gds_version_reviewed_by FOREIGN KEY (last_reviewed_by) REFERENCES dbo.app_user(id),
      CONSTRAINT CK_gds_version_auto_check CHECK (auto_check_result IS NULL OR auto_check_result IN (N'dat',N'canh_bao',N'khong_dat')),
      CONSTRAINT CK_gds_version_risk CHECK (risk_level IS NULL OR risk_level IN (N'thap',N'cao')),
      CONSTRAINT CK_gds_version_track CHECK (review_track IS NULL OR review_track IN (N'nhanh',N'xac_minh')),
      CONSTRAINT CK_gds_version_track_needs_risk CHECK (((risk_level IS NULL AND review_track IS NULL) OR (risk_level IS NOT NULL AND review_track IS NOT NULL))),
      CONSTRAINT CK_gds_version_high_risk_verify CHECK (risk_level IS NULL OR risk_level<>N'cao' OR review_track=N'xac_minh'),
      CONSTRAINT CK_gds_version_checked_pair CHECK (((content_checked_by IS NULL AND content_checked_at IS NULL) OR (content_checked_by IS NOT NULL AND content_checked_at IS NOT NULL))),
      CONSTRAINT CK_gds_version_auto_pair CHECK (((auto_check_result IS NULL AND auto_checked_at IS NULL) OR (auto_check_result IS NOT NULL AND auto_checked_at IS NOT NULL))),
      CONSTRAINT CK_gds_version_classified_pair CHECK (((classified_by IS NULL AND classified_at IS NULL) OR (classified_by IS NOT NULL AND classified_at IS NOT NULL)) AND ((classified_by IS NULL AND risk_level IS NULL) OR (classified_by IS NOT NULL AND risk_level IS NOT NULL))),
      CONSTRAINT CK_gds_version_reviewed_pair CHECK (((last_reviewed_by IS NULL AND last_reviewed_at IS NULL) OR (last_reviewed_by IS NOT NULL AND last_reviewed_at IS NOT NULL)));
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name=N'IX_gds_version_next_review' AND object_id=OBJECT_ID(N'dbo.knowledge_version'))
    CREATE INDEX IX_gds_version_next_review ON dbo.knowledge_version(next_review_at) INCLUDE(item_id,editorial_status,withdrawn_at)
    WHERE next_review_at IS NOT NULL;
GO
-- Ban da cong bo truoc quy trinh: dat lich hau kiem 180 ngay (lua dao: 90 ngay).
IF NOT EXISTS (SELECT 1 FROM dbo.schema_migration WHERE migration_code=N'M13_QUY_TRINH_5_BUOC')
    UPDATE v SET next_review_at=DATEADD(DAY, CASE WHEN i.kind=N'scam' THEN 90 ELSE 180 END, CAST(v.published_at AS DATE))
    FROM dbo.knowledge_version v JOIN dbo.knowledge_item i ON i.id=v.item_id
    WHERE v.editorial_status=N'published' AND v.next_review_at IS NULL;
GO
-- Cac cot cua buoc 1-3 bi khoa khi phien ban da approved/published (cot hau kiem van sua duoc).
CREATE OR ALTER TRIGGER dbo.trg_gds_version_workflow_locked ON dbo.knowledge_version
AFTER UPDATE
AS
BEGIN
    SET NOCOUNT ON;
    IF EXISTS (SELECT 1 FROM deleted d JOIN inserted i ON i.id=d.id
       WHERE d.editorial_status IN (N'approved',N'published') AND (
         ISNULL(i.content_checked_by,-1)<>ISNULL(d.content_checked_by,-1) OR
         ISNULL(i.content_checked_at,'00010101')<>ISNULL(d.content_checked_at,'00010101') OR
         ISNULL(i.auto_check_result,N'')<>ISNULL(d.auto_check_result,N'') OR
         ISNULL(i.auto_check_note,N'')<>ISNULL(d.auto_check_note,N'') OR
         ISNULL(i.auto_checked_at,'00010101')<>ISNULL(d.auto_checked_at,'00010101') OR
         ISNULL(i.risk_level,N'')<>ISNULL(d.risk_level,N'') OR
         ISNULL(i.review_track,N'')<>ISNULL(d.review_track,N'') OR
         ISNULL(i.classified_by,-1)<>ISNULL(d.classified_by,-1) OR
         ISNULL(i.classified_at,'00010101')<>ISNULL(d.classified_at,'00010101')))
        THROW 56102,N'Workflow fields (steps 1-3) are locked after approval',1;
END;
GO
-- Luat 4 mat cua quy trinh 5 buoc, ap ngay khi ghi su kien approve/publish (trong giao dich cua thu tuc).
CREATE OR ALTER TRIGGER dbo.trg_gds_five_step_rules ON dbo.moderation_event
AFTER INSERT
AS
BEGIN
    SET NOCOUNT ON;
    -- Buoc 2: ket qua kiem tra tu dong "khong_dat" chan phe duyet va cong bo.
    IF EXISTS (SELECT 1 FROM inserted e JOIN dbo.knowledge_version v ON v.id=e.version_id
               WHERE e.action IN (N'approve',N'publish') AND v.auto_check_result=N'khong_dat')
        THROW 56103,N'Automatic check failed (khong_dat); fix content and re-run the check',1;
    -- Nguoi kiem duyet/cong bo khong duoc la nguoi tao, nguoi gui duyet hoac nguoi doi chieu (buoc 1).
    IF EXISTS (
        SELECT 1 FROM inserted e JOIN dbo.knowledge_version v ON v.id=e.version_id
        OUTER APPLY (SELECT TOP (1) m.actor_id FROM dbo.moderation_event m
                     WHERE m.version_id=e.version_id AND m.action=N'submit' AND m.id<e.id
                     ORDER BY m.occurred_at DESC, m.id DESC) sub
        WHERE e.action IN (N'approve',N'publish')
          AND (e.actor_id=v.created_by OR e.actor_id=sub.actor_id OR e.actor_id=v.content_checked_by)
          AND NOT EXISTS (SELECT 1 FROM dbo.user_role ur JOIN dbo.role r ON r.id=ur.role_id WHERE ur.user_id=e.actor_id AND r.role_code=N'admin'))
        THROW 56104,N'Self-approval forbidden: reviewer/publisher must differ from author, submitter and content checker',1;
    -- Buoc 3-4: luong xac minh (rui ro cao hoac chua phan loai) can nguoi cong bo KHAC nguoi kiem duyet.
    IF EXISTS (SELECT 1 FROM inserted e JOIN dbo.knowledge_version v ON v.id=e.version_id
               WHERE e.action=N'publish' AND ISNULL(v.review_track,N'xac_minh')=N'xac_minh' AND e.actor_id=v.approved_by
               AND NOT EXISTS (SELECT 1 FROM dbo.user_role ur JOIN dbo.role r ON r.id=ur.role_id WHERE ur.user_id=e.actor_id AND r.role_code=N'admin'))
        THROW 56105,N'Verification track requires a publisher different from the reviewer',1;
    -- Buoc 5: dat lich hau kiem mac dinh khi cong bo.
    UPDATE v SET next_review_at=DATEADD(DAY, CASE WHEN i.kind=N'scam' THEN 90 ELSE 180 END, CAST(e.occurred_at AS DATE))
    FROM inserted e JOIN dbo.knowledge_version v ON v.id=e.version_id JOIN dbo.knowledge_item i ON i.id=v.item_id
    WHERE e.action=N'publish' AND v.next_review_at IS NULL;
END;
GO

/* ============ 5. THU TUC BUOC 1-3 VA HAU KIEM ============ */
-- Buoc 1: Bien tap vien xac nhan da doi chieu noi dung voi van ban goc.
CREATE OR ALTER PROCEDURE dbo.usp_record_content_check
    @version_id BIGINT, @actor_user_id BIGINT, @note NVARCHAR(1000)
AS
BEGIN
    SET NOCOUNT ON; SET XACT_ABORT ON;
    DECLARE @status NVARCHAR(24), @now DATETIME2(3)=SYSUTCDATETIME();
    BEGIN TRY
      BEGIN TRANSACTION;
      SELECT @status=editorial_status FROM dbo.knowledge_version WITH (UPDLOCK,HOLDLOCK) WHERE id=@version_id;
      IF @status IS NULL THROW 56110,N'Knowledge version missing',1;
      IF @status NOT IN (N'draft',N'review') THROW 56111,N'Content check only for draft/review versions',1;
      IF NULLIF(LTRIM(RTRIM(@note)),N'') IS NULL THROW 56112,N'Content check note required',1;
      IF NOT EXISTS (SELECT 1 FROM dbo.user_role ur JOIN dbo.[role] r ON r.id=ur.role_id JOIN dbo.app_user u ON u.id=ur.user_id
                     WHERE ur.user_id=@actor_user_id AND u.account_status=N'active' AND r.role_code IN (N'author',N'editor',N'admin'))
          THROW 56113,N'Editor role required',1;
      UPDATE dbo.knowledge_version SET content_checked_by=@actor_user_id, content_checked_at=@now WHERE id=@version_id;
      INSERT dbo.moderation_event(version_id,actor_id,action,from_status,to_status,reason_note,occurred_at)
      VALUES (@version_id,@actor_user_id,N'content_check',@status,@status,@note,@now);
      COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH IF @@TRANCOUNT>0 ROLLBACK TRANSACTION; THROW; END CATCH;
END;
GO
-- Buoc 2: kiem tra tu dong. khong_dat = thieu dieu kien bat buoc; canh_bao = can nguoi xem xet.
CREATE OR ALTER PROCEDURE dbo.usp_run_auto_check
    @version_id BIGINT, @actor_user_id BIGINT
AS
BEGIN
    SET NOCOUNT ON; SET XACT_ABORT ON;
    DECLARE @status NVARCHAR(24), @kind NVARCHAR(20), @item_id BIGINT, @from DATE, @to DATE,
            @title NVARCHAR(400), @summary NVARCHAR(MAX), @body NVARCHAR(MAX),
            @now DATETIME2(3)=SYSUTCDATETIME(), @fail NVARCHAR(2000)=N'', @warn NVARCHAR(2000)=N'',
            @result NVARCHAR(16), @note NVARCHAR(2000);
    BEGIN TRY
      BEGIN TRANSACTION;
      SELECT @status=v.editorial_status, @kind=i.kind, @item_id=v.item_id, @from=v.effective_from, @to=v.effective_to,
             @title=v.title, @summary=v.summary, @body=v.body_markdown
      FROM dbo.knowledge_version v WITH (UPDLOCK,HOLDLOCK) JOIN dbo.knowledge_item i ON i.id=v.item_id
      WHERE v.id=@version_id;
      IF @status IS NULL THROW 56120,N'Knowledge version missing',1;
      IF @status NOT IN (N'draft',N'review') THROW 56121,N'Automatic check only for draft/review versions',1;
      IF NOT EXISTS (SELECT 1 FROM dbo.app_user WHERE id=@actor_user_id AND account_status=N'active')
          THROW 56122,N'Active actor required',1;

      IF LEN(LTRIM(RTRIM(@title)))<5 SET @fail+=N'Tiêu đề quá ngắn; ';
      IF LEN(LTRIM(RTRIM(@body)))<50 SET @fail+=N'Nội dung quá ngắn; ';
      IF LEN(LTRIM(RTRIM(@summary)))<10 SET @warn+=N'Tóm tắt quá ngắn; ';
      IF @from IS NULL SET @fail+=N'Thiếu ngày hiệu lực; ';
      IF NOT EXISTS (SELECT 1 FROM dbo.item_scope WHERE version_id=@version_id) SET @fail+=N'Thiếu phạm vi áp dụng; ';
      IF NOT EXISTS (SELECT 1 FROM dbo.knowledge_version_source WHERE version_id=@version_id) SET @fail+=N'Thiếu nguồn chứng cứ; ';
      IF EXISTS (
         SELECT 1 FROM dbo.knowledge_version_source ks
         OUTER APPLY (SELECT TOP (1) sv.decision,sv.valid_until FROM dbo.source_verification sv
                      WHERE sv.source_snapshot_id=ks.snapshot_id AND sv.verified_at<=@now
                      ORDER BY sv.verified_at DESC, sv.id DESC) r
         WHERE ks.version_id=@version_id AND (r.decision IS NULL OR r.decision<>N'accepted' OR (r.valid_until IS NOT NULL AND r.valid_until<=@now)))
          SET @warn+=N'Có nguồn chưa được xác minh hoặc đã hết hạn xác minh; ';
      IF @kind IN (N'procedure',N'benefit') AND NOT EXISTS (
         SELECT 1 FROM dbo.knowledge_version_source ks JOIN dbo.source_snapshot ss ON ss.id=ks.snapshot_id
         JOIN dbo.[source] s ON s.id=ss.source_id WHERE ks.version_id=@version_id AND s.trust_tier<=2)
          SET @fail+=N'Hướng dẫn pháp lý cần nguồn chính thống (mức tin cậy 1-2); ';
      IF @kind IN (N'procedure',N'benefit')
         AND NOT EXISTS (SELECT 1 FROM dbo.knowledge_basis_document WHERE knowledge_version_id=@version_id)
         AND NOT EXISTS (SELECT 1 FROM dbo.knowledge_basis_provision WHERE knowledge_version_id=@version_id)
          SET @fail+=N'Thiếu căn cứ pháp lý; ';
      IF EXISTS (
         SELECT 1 FROM dbo.legal_document d
         WHERE d.validity_status IN (N'het_hieu_luc',N'ngung_hieu_luc')
           AND (d.id IN (SELECT legal_document_id FROM dbo.knowledge_basis_document WHERE knowledge_version_id=@version_id)
             OR d.id IN (SELECT lp.legal_document_id FROM dbo.knowledge_basis_provision kbp
                         JOIN dbo.legal_provision_version lpv ON lpv.id=kbp.provision_version_id
                         JOIN dbo.legal_provision lp ON lp.id=lpv.provision_id
                         WHERE kbp.knowledge_version_id=@version_id)))
          SET @fail+=N'Căn cứ pháp lý đã hết hiệu lực hoặc bị ngưng hiệu lực; ';
      IF EXISTS (
         SELECT 1 FROM dbo.legal_document d
         WHERE (d.validity_status IN (N'het_hieu_luc_mot_phan',N'chua_xac_dinh') OR d.editorial_status NOT IN (N'published'))
           AND d.id IN (SELECT legal_document_id FROM dbo.knowledge_basis_document WHERE knowledge_version_id=@version_id))
          SET @warn+=N'Căn cứ pháp lý hết hiệu lực một phần, chưa xác định hiệu lực hoặc chưa được công bố; ';
      IF EXISTS (SELECT 1 FROM dbo.knowledge_version v2
                 WHERE v2.item_id=@item_id AND v2.id<>@version_id AND v2.editorial_status IN (N'draft',N'review'))
          SET @warn+=N'Mục này đang có bản nháp/bản chờ duyệt khác; ';

      SET @result = CASE WHEN @fail<>N'' THEN N'khong_dat' WHEN @warn<>N'' THEN N'canh_bao' ELSE N'dat' END;
      SET @note = LEFT(CASE WHEN @fail<>N'' THEN N'LỖI: '+@fail ELSE N'' END
                     + CASE WHEN @warn<>N'' THEN N'CẢNH BÁO: '+@warn ELSE N'' END
                     + CASE WHEN @result=N'dat' THEN N'Đạt tất cả tiêu chí tự động.' ELSE N'' END, 2000);
      UPDATE dbo.knowledge_version SET auto_check_result=@result, auto_check_note=@note, auto_checked_at=@now WHERE id=@version_id;
      INSERT dbo.moderation_event(version_id,actor_id,action,from_status,to_status,reason_note,occurred_at)
      VALUES (@version_id,@actor_user_id,N'auto_check',@status,@status,LEFT(@result+N': '+@note,1000),@now);
      COMMIT TRANSACTION;
      SELECT @result AS auto_check_result, @note AS auto_check_note;
    END TRY
    BEGIN CATCH IF @@TRANCOUNT>0 ROLLBACK TRANSACTION; THROW; END CATCH;
END;
GO
-- Buoc 3: Kiem duyet vien phan loai rui ro. thap -> nhanh (duyet nhanh); cao -> xac_minh (bat buoc).
CREATE OR ALTER PROCEDURE dbo.usp_classify_knowledge_version
    @version_id BIGINT, @actor_user_id BIGINT, @risk_level NVARCHAR(8), @note NVARCHAR(1000)
AS
BEGIN
    SET NOCOUNT ON; SET XACT_ABORT ON;
    DECLARE @status NVARCHAR(24), @created_by BIGINT, @checked_by BIGINT, @auto NVARCHAR(16),
            @track NVARCHAR(16), @now DATETIME2(3)=SYSUTCDATETIME();
    BEGIN TRY
      BEGIN TRANSACTION;
      SELECT @status=editorial_status, @created_by=created_by, @checked_by=content_checked_by, @auto=auto_check_result
      FROM dbo.knowledge_version WITH (UPDLOCK,HOLDLOCK) WHERE id=@version_id;
      IF @status IS NULL THROW 56130,N'Knowledge version missing',1;
      IF @status<>N'review' THROW 56131,N'Only submitted (review) versions can be classified',1;
      IF @risk_level NOT IN (N'thap',N'cao') THROW 56132,N'Risk level must be thap or cao',1;
      IF @auto IS NULL THROW 56133,N'Run the automatic check before classification',1;
      IF @auto=N'canh_bao' AND @risk_level=N'thap' THROW 56134,N'Automatic check has warnings; low-risk fast track not allowed',1;
      IF NOT EXISTS (SELECT 1 FROM dbo.user_role ur JOIN dbo.[role] r ON r.id=ur.role_id JOIN dbo.app_user u ON u.id=ur.user_id
                     WHERE ur.user_id=@actor_user_id AND u.account_status=N'active' AND r.role_code IN (N'reviewer',N'publisher',N'admin'))
          THROW 56135,N'Reviewer or publisher role required',1;
      IF (@actor_user_id=@created_by OR @actor_user_id=@checked_by)
         AND NOT EXISTS (SELECT 1 FROM dbo.user_role ur JOIN dbo.role r ON r.id=ur.role_id WHERE ur.user_id=@actor_user_id AND r.role_code=N'admin')
          THROW 56136,N'Author/content checker cannot classify own content',1;
      SET @track = CASE WHEN @risk_level=N'thap' THEN N'nhanh' ELSE N'xac_minh' END;
      UPDATE dbo.knowledge_version SET risk_level=@risk_level, review_track=@track, classified_by=@actor_user_id, classified_at=@now
      WHERE id=@version_id;
      INSERT dbo.moderation_event(version_id,actor_id,action,from_status,to_status,reason_note,occurred_at)
      VALUES (@version_id,@actor_user_id,N'classify',@status,@status,LEFT(@risk_level+N'/'+@track+N': '+ISNULL(@note,N''),1000),@now);
      COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH IF @@TRANCOUNT>0 ROLLBACK TRANSACTION; THROW; END CATCH;
END;
GO
-- Buoc 5: hau kiem noi dung dang cong bo.
CREATE OR ALTER PROCEDURE dbo.usp_record_post_review
    @version_id BIGINT, @actor_user_id BIGINT, @outcome NVARCHAR(16), @next_review_at DATE, @note NVARCHAR(1000)
AS
BEGIN
    SET NOCOUNT ON; SET XACT_ABORT ON;
    DECLARE @status NVARCHAR(24), @withdrawn DATETIME2(3), @now DATETIME2(3)=SYSUTCDATETIME();
    BEGIN TRY
      BEGIN TRANSACTION;
      SELECT @status=editorial_status, @withdrawn=withdrawn_at FROM dbo.knowledge_version WITH (UPDLOCK,HOLDLOCK) WHERE id=@version_id;
      IF @status IS NULL THROW 56140,N'Knowledge version missing',1;
      IF @status<>N'published' OR @withdrawn IS NOT NULL THROW 56141,N'Post review only for active published versions',1;
      IF @outcome NOT IN (N'con_phu_hop',N'can_cap_nhat') THROW 56142,N'Outcome must be con_phu_hop or can_cap_nhat (use withdraw procedure to withdraw)',1;
      IF NULLIF(LTRIM(RTRIM(@note)),N'') IS NULL THROW 56143,N'Post review note required',1;
      IF @outcome=N'con_phu_hop' AND (@next_review_at IS NULL OR @next_review_at<=CAST(@now AS DATE))
          THROW 56144,N'Next review date must be in the future',1;
      IF NOT EXISTS (SELECT 1 FROM dbo.user_role ur JOIN dbo.[role] r ON r.id=ur.role_id JOIN dbo.app_user u ON u.id=ur.user_id
                     WHERE ur.user_id=@actor_user_id AND u.account_status=N'active' AND r.role_code IN (N'reviewer',N'publisher',N'admin'))
          THROW 56145,N'Reviewer or publisher role required',1;
      UPDATE dbo.knowledge_version
         SET last_reviewed_by=@actor_user_id, last_reviewed_at=@now,
             next_review_at=CASE WHEN @outcome=N'con_phu_hop' THEN @next_review_at ELSE CAST(@now AS DATE) END
       WHERE id=@version_id;
      IF @outcome=N'con_phu_hop'
          UPDATE dbo.validity_notice SET resolved_by=@actor_user_id, resolved_at=@now, resolution_note=LEFT(@note,1000)
          WHERE knowledge_version_id=@version_id AND resolved_at IS NULL;
      INSERT dbo.moderation_event(version_id,actor_id,action,from_status,to_status,reason_note,occurred_at)
      VALUES (@version_id,@actor_user_id,N'post_review',N'published',N'published',LEFT(@outcome+N': '+@note,1000),@now);
      COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH IF @@TRANCOUNT>0 ROLLBACK TRANSACTION; THROW; END CATCH;
END;
GO

/* ============ 6. VAN BAN PHAP LUAT: CHUYEN TRANG THAI THEO QUY TRINH ============ */
-- submit (bien tap) -> approve/reject (kiem duyet) -> publish (phe duyet cong bo) -> archive.
CREATE OR ALTER PROCEDURE dbo.usp_legal_document_transition
    @legal_document_id BIGINT, @actor_user_id BIGINT, @action NVARCHAR(24), @note NVARCHAR(1000)=NULL
AS
BEGIN
    SET NOCOUNT ON; SET XACT_ABORT ON;
    DECLARE @status NVARCHAR(24), @entered BIGINT, @approved BIGINT, @legacy BIT, @to NVARCHAR(24),
            @need NVARCHAR(100), @now DATETIME2(3)=SYSUTCDATETIME();
    BEGIN TRY
      BEGIN TRANSACTION;
      SELECT @status=editorial_status, @entered=entered_by, @approved=approved_by, @legacy=is_legacy_import
      FROM dbo.legal_document WITH (UPDLOCK,HOLDLOCK) WHERE id=@legal_document_id;
      IF @status IS NULL THROW 56150,N'Legal document missing',1;
      SET @to = CASE
          WHEN @action=N'submit'        AND @status IN (N'draft',N'rejected') THEN N'review'
          WHEN @action=N'content_check' AND @status IN (N'draft',N'review')   THEN @status
          WHEN @action=N'approve'       AND @status=N'review'                THEN N'approved'
          WHEN @action=N'reject'        AND @status=N'review'                THEN N'rejected'
          WHEN @action=N'publish'       AND @status=N'approved'              THEN N'published'
          WHEN @action=N'archive'       AND @status=N'published'             THEN N'archived'
          WHEN @action=N'post_check'    AND @status=N'published'             THEN N'published' END;
      IF @to IS NULL THROW 56151,N'Invalid legal document transition',1;
      SET @need = CASE WHEN @action IN (N'submit',N'content_check') THEN N',author,editor,admin,'
                       WHEN @action IN (N'approve',N'reject') THEN N',reviewer,admin,'
                       ELSE N',publisher,admin,' END;
      IF NOT EXISTS (SELECT 1 FROM dbo.user_role ur JOIN dbo.[role] r ON r.id=ur.role_id JOIN dbo.app_user u ON u.id=ur.user_id
                     WHERE ur.user_id=@actor_user_id AND u.account_status=N'active' AND CHARINDEX(N','+r.role_code+N',',@need)>0)
          THROW 56152,N'Role not permitted for this legal document action',1;
      IF @action IN (N'reject',N'archive') AND NULLIF(LTRIM(RTRIM(@note)),N'') IS NULL THROW 56153,N'Reason required',1;
      IF @action IN (N'approve',N'reject') AND @actor_user_id=@entered THROW 56154,N'Self-approval forbidden',1;
      IF @action=N'publish' AND (@actor_user_id=@entered OR @actor_user_id=@approved)
          THROW 56155,N'Publisher must differ from editor and reviewer',1;
      UPDATE dbo.legal_document SET
          editorial_status=@to,
          entered_by = CASE WHEN @action IN (N'submit',N'content_check') AND entered_by IS NULL THEN @actor_user_id ELSE entered_by END,
          content_checked_at = CASE WHEN @action=N'content_check' THEN @now ELSE content_checked_at END,
          approved_by = CASE WHEN @action=N'approve' THEN @actor_user_id ELSE approved_by END,
          approved_at = CASE WHEN @action=N'approve' THEN @now ELSE approved_at END,
          published_by = CASE WHEN @action=N'publish' THEN @actor_user_id ELSE published_by END,
          published_at = CASE WHEN @action=N'publish' THEN @now ELSE published_at END,
          last_checked_by = CASE WHEN @action IN (N'publish',N'post_check') THEN @actor_user_id ELSE last_checked_by END,
          last_checked_at = CASE WHEN @action IN (N'publish',N'post_check') THEN @now ELSE last_checked_at END,
          next_check_at = CASE WHEN @action IN (N'publish',N'post_check') THEN DATEADD(DAY,180,CAST(@now AS DATE)) ELSE next_check_at END,
          is_legacy_import = CASE WHEN @action=N'post_check' THEN 0 ELSE is_legacy_import END
      WHERE id=@legal_document_id;
      INSERT dbo.legal_document_event(legal_document_id,actor_id,action,from_status,to_status,reason_note,occurred_at)
      VALUES (@legal_document_id,@actor_user_id,@action,@status,@to,@note,@now);
      COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH IF @@TRANCOUNT>0 ROLLBACK TRANSACTION; THROW; END CATCH;
END;
GO

/* ============ 7. TINH LAI HIEU LUC + THONG BAO HET HIEU LUC ============ */
CREATE OR ALTER PROCEDURE dbo.usp_refresh_legal_validity
    @as_of DATE = NULL
AS
BEGIN
    SET NOCOUNT ON; SET XACT_ABORT ON;
    IF @as_of IS NULL SET @as_of = CAST(SYSUTCDATETIME() AS DATE);
    DECLARE @changed TABLE(id BIGINT PRIMARY KEY, old_status NVARCHAR(24), new_status NVARCHAR(24));
    BEGIN TRY
      BEGIN TRANSACTION;
      -- Van ban bi thay the/bai bo toan bo: dong ngay het hieu luc neu chua co.
      UPDATE d SET effective_to = r.first_end
      FROM dbo.legal_document d
      CROSS APPLY (SELECT MIN(rel.effective_on) AS first_end FROM dbo.legal_document_relation rel
                   WHERE rel.to_document_id=d.id AND rel.relation_kind IN (N'thay_the',N'bai_bo')) r
      WHERE r.first_end IS NOT NULL AND d.effective_to IS NULL
        AND (d.effective_from IS NULL OR d.effective_from<r.first_end);

      ;WITH calc AS (
        SELECT d.id, d.validity_status AS old_status,
          CASE
            WHEN (d.effective_to IS NOT NULL AND d.effective_to<=@as_of)
              OR EXISTS (SELECT 1 FROM dbo.legal_document_relation r WHERE r.to_document_id=d.id
                         AND r.relation_kind IN (N'thay_the',N'bai_bo') AND r.effective_on<=@as_of) THEN N'het_hieu_luc'
            WHEN d.effective_from IS NOT NULL AND d.effective_from>@as_of THEN N'chua_hieu_luc'
            WHEN EXISTS (SELECT 1 FROM dbo.legal_document_relation r WHERE r.to_document_id=d.id
                         AND r.relation_kind IN (N'thay_the_mot_phan',N'bai_bo_mot_phan') AND r.effective_on<=@as_of) THEN N'het_hieu_luc_mot_phan'
            WHEN d.effective_from IS NOT NULL THEN N'con_hieu_luc'
            ELSE N'chua_xac_dinh' END AS new_status
        FROM dbo.legal_document d
        WHERE d.validity_status<>N'ngung_hieu_luc'   -- ngung hieu luc: do nguoi quyet dinh, khong tu tinh
      )
      UPDATE d SET validity_status=c.new_status
      OUTPUT inserted.id, deleted.validity_status, inserted.validity_status INTO @changed(id,old_status,new_status)
      FROM dbo.legal_document d JOIN calc c ON c.id=d.id
      WHERE c.new_status<>c.old_status;

      INSERT dbo.validity_notice(legal_document_id,knowledge_version_id,notice_kind,old_status,new_status)
      SELECT c.id, NULL, N'doi_trang_thai', c.old_status, c.new_status FROM @changed c
      WHERE c.old_status<>N'chua_xac_dinh'   -- lan xac dinh dau tien khong phai la "thay doi"
        AND NOT EXISTS (SELECT 1 FROM dbo.validity_notice n WHERE n.legal_document_id=c.id AND n.knowledge_version_id IS NULL
                        AND n.notice_kind=N'doi_trang_thai' AND n.new_status=c.new_status AND n.resolved_at IS NULL);

      ;WITH affected AS (
        SELECT DISTINCT c.id AS legal_document_id, v.id AS version_id, c.new_status
        FROM @changed c
        JOIN (SELECT kbd.knowledge_version_id, kbd.legal_document_id FROM dbo.knowledge_basis_document kbd
              UNION
              SELECT kbp.knowledge_version_id, lp.legal_document_id FROM dbo.knowledge_basis_provision kbp
              JOIN dbo.legal_provision_version lpv ON lpv.id=kbp.provision_version_id
              JOIN dbo.legal_provision lp ON lp.id=lpv.provision_id) b ON b.legal_document_id=c.id
        JOIN dbo.knowledge_version v ON v.id=b.knowledge_version_id
        WHERE c.new_status IN (N'het_hieu_luc',N'het_hieu_luc_mot_phan')
          AND v.editorial_status=N'published' AND v.withdrawn_at IS NULL
      )
      INSERT dbo.validity_notice(legal_document_id,knowledge_version_id,notice_kind,old_status,new_status)
      SELECT a.legal_document_id, a.version_id, N'can_cu_het_hieu_luc', NULL, a.new_status FROM affected a
      WHERE NOT EXISTS (SELECT 1 FROM dbo.validity_notice n WHERE n.legal_document_id=a.legal_document_id
                        AND n.knowledge_version_id=a.version_id AND n.notice_kind=N'can_cu_het_hieu_luc'
                        AND n.new_status=a.new_status AND n.resolved_at IS NULL);

      -- Dua noi dung bi anh huong vao hang doi hau kiem ngay hom nay.
      UPDATE v SET next_review_at=@as_of
      FROM dbo.knowledge_version v
      WHERE EXISTS (SELECT 1 FROM dbo.validity_notice n WHERE n.knowledge_version_id=v.id AND n.resolved_at IS NULL)
        AND (v.next_review_at IS NULL OR v.next_review_at>@as_of);
      COMMIT TRANSACTION;
      SELECT COUNT(*) AS changed_documents FROM @changed;
    END TRY
    BEGIN CATCH IF @@TRANCOUNT>0 ROLLBACK TRANSACTION; THROW; END CATCH;
END;
GO
CREATE OR ALTER TRIGGER dbo.trg_gds_relation_refresh_validity ON dbo.legal_document_relation
AFTER INSERT,UPDATE,DELETE
AS
BEGIN
    SET NOCOUNT ON;
    EXEC dbo.usp_refresh_legal_validity NULL;
END;
GO
-- Hang doi hau kiem den han (noi dung + van ban).
CREATE OR ALTER VIEW dbo.v_post_review_due
AS
SELECT N'knowledge_version' AS target_kind, v.id AS target_id, v.title AS target_title,
       v.next_review_at AS due_on,
       (SELECT COUNT(*) FROM dbo.validity_notice n WHERE n.knowledge_version_id=v.id AND n.resolved_at IS NULL) AS open_notices
FROM dbo.knowledge_version v
WHERE v.editorial_status=N'published' AND v.withdrawn_at IS NULL AND v.next_review_at IS NOT NULL
UNION ALL
SELECT N'legal_document', d.id, d.document_number+N' - '+d.title, d.next_check_at,
       (SELECT COUNT(*) FROM dbo.validity_notice n WHERE n.legal_document_id=d.id AND n.knowledge_version_id IS NULL AND n.resolved_at IS NULL)
FROM dbo.legal_document d
WHERE d.editorial_status=N'published' AND d.next_check_at IS NOT NULL;
GO

/* ============ 8. HOI THOAI: DONG Y, XOA THEO YEU CAU, HET HAN LUU TRU ============ */
IF COL_LENGTH(N'dbo.conversation',N'consent_given_at') IS NULL
    ALTER TABLE dbo.conversation ADD
        consent_given_at DATETIME2(3) NULL,
        consent_version NVARCHAR(16) NULL,
        client_token_hash BINARY(32) NULL;
GO
IF OBJECT_ID(N'dbo.CK_gds_conversation_consent',N'C') IS NULL
    ALTER TABLE dbo.conversation ADD
      CONSTRAINT CK_gds_conversation_consent CHECK (((consent_given_at IS NULL AND consent_version IS NULL) OR (consent_given_at IS NOT NULL AND consent_version IS NOT NULL))),
      CONSTRAINT CK_gds_conversation_retention CHECK (retention_until>started_at AND retention_until<=DATEADD(DAY,730,started_at));
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name=N'IX_gds_conversation_retention' AND object_id=OBJECT_ID(N'dbo.conversation'))
    CREATE INDEX IX_gds_conversation_retention ON dbo.conversation(retention_until);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name=N'IX_gds_conversation_client' AND object_id=OBJECT_ID(N'dbo.conversation'))
    CREATE INDEX IX_gds_conversation_client ON dbo.conversation(client_token_hash) WHERE client_token_hash IS NOT NULL;
GO
-- Cho phep thu tuc xoa hoi thoai (va CHI no) bo qua khoa "cau tra loi cuoi khong duoc sua".
CREATE OR ALTER TRIGGER dbo.trg_gds_final_answer_immutable ON dbo.generated_answer
AFTER UPDATE,DELETE
AS
BEGIN
    SET NOCOUNT ON;
    IF CAST(SESSION_CONTEXT(N'gds_purge') AS INT)=1 AND NOT EXISTS (SELECT 1 FROM inserted) RETURN;
    IF EXISTS(SELECT 1 FROM deleted d LEFT JOIN inserted i ON i.id=d.id
              WHERE d.is_final=1 AND (i.id IS NULL OR i.is_final<>1 OR
                     i.query_id<>d.query_id OR i.conversation_id<>d.conversation_id OR
                     i.assistant_message_id<>d.assistant_message_id OR
                     i.answer_text<>d.answer_text OR i.generation_status<>d.generation_status OR
                     i.model_code<>d.model_code OR i.prompt_sha256<>d.prompt_sha256))
        THROW 54007,N'Final generated answer is immutable',1;
END;
GO
CREATE OR ALTER TRIGGER dbo.trg_gds_final_answer_citations_immutable ON dbo.answer_citation
AFTER INSERT,UPDATE,DELETE
AS
BEGIN
    SET NOCOUNT ON;
    IF CAST(SESSION_CONTEXT(N'gds_purge') AS INT)=1 AND NOT EXISTS (SELECT 1 FROM inserted) RETURN;
    IF EXISTS(SELECT 1 FROM inserted i JOIN dbo.generated_answer a ON a.id=i.answer_id WHERE a.is_final=1)
      OR EXISTS(SELECT 1 FROM deleted d JOIN dbo.generated_answer a ON a.id=d.answer_id WHERE a.is_final=1)
        THROW 54008,N'Citations of a final answer cannot be changed',1;
END;
GO
-- Xoa toan bo du lieu mot hoi thoai. Nguoi dan: dung token cua trinh duyet; quan tri: admin.
CREATE OR ALTER PROCEDURE dbo.usp_delete_conversation
    @conversation_id BIGINT, @client_token_hash BINARY(32)=NULL, @actor_user_id BIGINT=NULL, @reason NVARCHAR(40)=N'nguoi_dung_yeu_cau'
AS
BEGIN
    SET NOCOUNT ON; SET XACT_ABORT ON;
    DECLARE @owner_hash BINARY(32), @exists BIT=0, @now DATETIME2(3)=SYSUTCDATETIME(), @json NVARCHAR(400);
    SELECT @exists=1, @owner_hash=client_token_hash FROM dbo.conversation WHERE id=@conversation_id;
    IF @exists=0 THROW 56160,N'Conversation not found',1;
    IF @reason NOT IN (N'nguoi_dung_yeu_cau',N'het_han_luu_tru',N'quan_tri') THROW 56161,N'Invalid deletion reason',1;
    IF NOT ((@client_token_hash IS NOT NULL AND @owner_hash IS NOT NULL AND @client_token_hash=@owner_hash)
         OR (@reason=N'het_han_luu_tru' AND EXISTS (SELECT 1 FROM dbo.conversation WHERE id=@conversation_id AND retention_until<=@now))
         OR EXISTS (SELECT 1 FROM dbo.user_role ur JOIN dbo.[role] r ON r.id=ur.role_id JOIN dbo.app_user u ON u.id=ur.user_id
                    WHERE ur.user_id=@actor_user_id AND u.account_status=N'active' AND r.role_code=N'admin'))
        THROW 56162,N'Not authorized to delete this conversation',1;
    BEGIN TRY
      BEGIN TRANSACTION;
      EXEC sys.sp_set_session_context @key=N'gds_purge', @value=1;
      DELETE FROM dbo.answer_citation  WHERE conversation_id=@conversation_id;
      DELETE FROM dbo.generated_answer WHERE conversation_id=@conversation_id;
      DELETE FROM dbo.retrieval_result WHERE conversation_id=@conversation_id;
      DELETE FROM dbo.retrieval_run    WHERE conversation_id=@conversation_id;
      DELETE FROM dbo.query_analysis   WHERE conversation_id=@conversation_id;
      DELETE FROM dbo.[message]        WHERE conversation_id=@conversation_id;
      DELETE FROM dbo.conversation     WHERE id=@conversation_id;
      EXEC sys.sp_set_session_context @key=N'gds_purge', @value=NULL;
      -- Nhat ky KHONG chua noi dung tro chuyen.
      SET @json = (SELECT @reason AS reason FOR JSON PATH, WITHOUT_ARRAY_WRAPPER);
      INSERT dbo.audit_log(actor_id,entity_name,entity_id,action,change_json,occurred_at,entry_sha256)
      VALUES (@actor_user_id,N'conversation',@conversation_id,N'conversation_deleted',@json,@now,
              HASHBYTES('SHA2_256',CONVERT(VARBINARY(MAX),CONCAT(@conversation_id,N'|',@json))));
      COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
      EXEC sys.sp_set_session_context @key=N'gds_purge', @value=NULL;
      IF @@TRANCOUNT>0 ROLLBACK TRANSACTION; THROW;
    END CATCH;
END;
GO
-- Chay dinh ky (hang ngay): xoa hoi thoai qua han luu tru.
CREATE OR ALTER PROCEDURE dbo.usp_purge_expired_conversations
    @batch_size INT = 500
AS
BEGIN
    SET NOCOUNT ON;
    DECLARE @id BIGINT, @n INT=0;
    DECLARE c CURSOR LOCAL FAST_FORWARD FOR
        SELECT TOP (@batch_size) id FROM dbo.conversation WHERE retention_until<=SYSUTCDATETIME() ORDER BY retention_until;
    OPEN c; FETCH NEXT FROM c INTO @id;
    WHILE @@FETCH_STATUS=0
    BEGIN
        EXEC dbo.usp_delete_conversation @conversation_id=@id, @reason=N'het_han_luu_tru';
        SET @n+=1;
        FETCH NEXT FROM c INTO @id;
    END;
    CLOSE c; DEALLOCATE c;
    SELECT @n AS purged_conversations;
END;
GO

/* ============ 9. QUYEN ============ */
IF DATABASE_PRINCIPAL_ID(N'gocdansinh_workflow') IS NOT NULL
BEGIN
    GRANT EXECUTE ON OBJECT::dbo.usp_record_content_check       TO [gocdansinh_workflow];
    GRANT EXECUTE ON OBJECT::dbo.usp_run_auto_check             TO [gocdansinh_workflow];
    GRANT EXECUTE ON OBJECT::dbo.usp_classify_knowledge_version TO [gocdansinh_workflow];
    GRANT EXECUTE ON OBJECT::dbo.usp_record_post_review         TO [gocdansinh_workflow];
    GRANT EXECUTE ON OBJECT::dbo.usp_legal_document_transition  TO [gocdansinh_workflow];
    GRANT EXECUTE ON OBJECT::dbo.usp_refresh_legal_validity     TO [gocdansinh_workflow];
    GRANT EXECUTE ON OBJECT::dbo.usp_delete_conversation        TO [gocdansinh_workflow];
    GRANT EXECUTE ON OBJECT::dbo.usp_purge_expired_conversations TO [gocdansinh_workflow];
END;
GO

/* ============ 10. TINH HIEU LUC LAN DAU + GHI SO DANG KY ============ */
EXEC dbo.usp_refresh_legal_validity NULL;
GO
IF NOT EXISTS (SELECT 1 FROM dbo.schema_migration WHERE migration_code=N'M13_QUY_TRINH_5_BUOC')
    INSERT dbo.schema_migration(migration_code,description)
    VALUES (N'M13_QUY_TRINH_5_BUOC', N'Quy trinh 5 buoc, hieu luc van ban, hau kiem, dong y/xoa hoi thoai, rang buoc liet ke, vai tro viewer');
GO
SELECT N'PASS - 13_Quy_Trinh_5_Buoc_Va_Hieu_Luc da ap dung' AS KetQua;
GO
GO

-- ============ HỢP NHẤT CÁC BỔ SUNG QUY TRÌNH 5 BƯỚC (từ 17, 18, 19, 20, 21, 26, 27) ============

-- 1. Quan hệ văn bản chờ công bố (từ 17)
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
GO

-- 2. Thủ tục phê duyệt theo luồng duyệt nhanh / xác minh & bảng đề xuất gỡ công bố (từ 18)
GO

CREATE OR ALTER PROCEDURE dbo.usp_approve_knowledge_version
    @version_id BIGINT,
    @reviewer_user_id BIGINT,
    @reason_note NVARCHAR(1000)=NULL
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;
    DECLARE @item_id BIGINT,@created_by BIGINT,@status NVARCHAR(24),@kind NVARCHAR(20),@domain_code NVARCHAR(24),
            @track NVARCHAR(20),@now DATETIME2(3)=SYSUTCDATETIME(),@lock_result INT,@lock_resource NVARCHAR(255);
    BEGIN TRY
        BEGIN TRANSACTION;
        SELECT @item_id=item_id,@created_by=created_by,@status=editorial_status,@track=review_track
        FROM dbo.knowledge_version WITH (UPDLOCK,HOLDLOCK)
        WHERE id=@version_id;
        IF @item_id IS NULL THROW 52020,'Version does not exist',1;
        SET @lock_resource=CONCAT(N'gocdansinh:item:',CONVERT(NVARCHAR(30),@item_id));
        EXEC @lock_result=sys.sp_getapplock
             @Resource=@lock_resource,
             @LockMode='Exclusive',@LockOwner='Transaction',@LockTimeout=15000;
        IF @lock_result<0 THROW 52021,'Could not acquire item lock',1;
        IF @status<>N'review' THROW 52022,'Only submitted version can be approved',1;
        IF @created_by=@reviewer_user_id
           AND NOT EXISTS (SELECT 1 FROM dbo.user_role ur JOIN dbo.role r ON r.id=ur.role_id WHERE ur.user_id=@reviewer_user_id AND r.role_code=N'admin')
            THROW 52023,'Reviewer must differ from author',1;
        IF ISNULL(@track,N'xac_minh')=N'nhanh'
        BEGIN
            IF NOT EXISTS (
                SELECT 1 FROM dbo.user_role ur
                JOIN dbo.role r ON r.id=ur.role_id
                JOIN dbo.app_user u ON u.id=ur.user_id
                WHERE ur.user_id=@reviewer_user_id AND r.role_code IN (N'publisher',N'admin')
                  AND u.account_status=N'active'
            ) THROW 52024,'Fast track: only the approver (publisher) may approve',1;
        END
        ELSE IF NOT EXISTS (
            SELECT 1 FROM dbo.user_role ur
            JOIN dbo.role r ON r.id=ur.role_id
            JOIN dbo.app_user u ON u.id=ur.user_id
            WHERE ur.user_id=@reviewer_user_id AND r.role_code IN (N'reviewer',N'admin')
              AND u.account_status=N'active'
        ) THROW 52024,'Reviewer authorization missing',1;
        SELECT @kind=i.kind,@domain_code=d.code
        FROM dbo.knowledge_item i JOIN dbo.domain d ON d.id=i.domain_id
        WHERE i.id=@item_id;
        IF (@kind=N'procedure' AND @domain_code<>N'ADMIN') OR
           (@kind=N'benefit' AND @domain_code<>N'LEGAL') OR
           (@kind=N'scam' AND @domain_code<>N'SCAM')
            THROW 52026,N'Incorrect item domain for its kind',1;
        IF NOT EXISTS (SELECT 1 FROM dbo.item_category WHERE item_id=@item_id AND is_primary=1)
           OR NOT EXISTS (SELECT 1 FROM dbo.item_scope WHERE version_id=@version_id)
            THROW 52027,N'Primary category and item scope required before approval',1;
        IF (@kind=N'procedure' AND (
                NOT EXISTS(SELECT 1 FROM dbo.procedure_detail WHERE version_id=@version_id) OR
                NOT EXISTS(SELECT 1 FROM dbo.procedure_step WHERE version_id=@version_id) OR
                NOT EXISTS(SELECT 1 FROM dbo.procedure_office WHERE version_id=@version_id)))
           OR (@kind=N'benefit' AND (
                NOT EXISTS(SELECT 1 FROM dbo.benefit_detail WHERE version_id=@version_id) OR
                NOT EXISTS(SELECT 1 FROM dbo.benefit_condition WHERE version_id=@version_id)))
           OR (@kind=N'scam' AND (
                NOT EXISTS(SELECT 1 FROM dbo.scam_detail WHERE version_id=@version_id) OR
                NOT EXISTS(SELECT 1 FROM dbo.scam_indicator WHERE version_id=@version_id)))
            THROW 52028,N'Incomplete subtype content cannot be approved',1;
        IF (@kind<>N'procedure' AND EXISTS(SELECT 1 FROM dbo.procedure_detail WHERE version_id=@version_id))
           OR (@kind<>N'benefit' AND EXISTS(SELECT 1 FROM dbo.benefit_detail WHERE version_id=@version_id))
           OR (@kind<>N'scam' AND EXISTS(SELECT 1 FROM dbo.scam_detail WHERE version_id=@version_id))
            THROW 52029,N'Wrong subtype cannot be approved',1;
        IF @kind IN (N'procedure',N'benefit') AND
           NOT EXISTS(SELECT 1 FROM dbo.knowledge_basis_document WHERE knowledge_version_id=@version_id) AND
           NOT EXISTS(SELECT 1 FROM dbo.knowledge_basis_provision WHERE knowledge_version_id=@version_id)
            THROW 52030,N'Missing legal basis',1;
        IF NOT EXISTS(SELECT 1 FROM dbo.knowledge_version_source WHERE version_id=@version_id)
            THROW 52031,N'No evidence snapshot',1;
        IF @kind IN(N'procedure',N'benefit') AND NOT EXISTS(
           SELECT 1 FROM dbo.knowledge_version_source ks
           JOIN dbo.source_snapshot ss ON ss.id=ks.snapshot_id
           JOIN dbo.source src ON src.id=ss.source_id
           WHERE ks.version_id=@version_id AND src.trust_tier<=2)
            THROW 52032,N'Legal guidance requires an authoritative source',1;
        IF EXISTS(
           SELECT 1 FROM dbo.knowledge_version_source ks
           OUTER APPLY (SELECT TOP (1) v.decision,v.valid_until FROM dbo.source_verification v
              WHERE v.source_snapshot_id=ks.snapshot_id AND v.verified_at<=@now
              ORDER BY v.verified_at DESC,v.id DESC) last_v
           WHERE ks.version_id=@version_id AND
              (last_v.decision IS NULL OR last_v.decision<>N'accepted' OR
               (last_v.valid_until IS NOT NULL AND last_v.valid_until<=@now)))
            THROW 52033,N'Unverified snapshot in evidence set',1;

        UPDATE dbo.knowledge_version
          SET editorial_status=N'approved',approved_at=@now,approved_by=@reviewer_user_id,published_at=NULL,withdrawn_at=NULL
          WHERE id=@version_id AND editorial_status=N'review';
        IF @@ROWCOUNT<>1 THROW 52025,'Approval state conflict',1;
        INSERT dbo.moderation_event(version_id,actor_id,action,from_status,to_status,reason_note,occurred_at)
        VALUES(@version_id,@reviewer_user_id,N'approve',N'review',N'approved',@reason_note,@now);
        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT>0 ROLLBACK TRANSACTION;
        THROW;
    END CATCH
END
GO

IF OBJECT_ID(N'dbo.withdraw_proposal', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.withdraw_proposal (
        id BIGINT IDENTITY(1,1) NOT NULL CONSTRAINT PK_withdraw_proposal PRIMARY KEY,
        version_id BIGINT NOT NULL CONSTRAINT FK_withdraw_proposal_version REFERENCES dbo.knowledge_version(id),
        proposed_by BIGINT NOT NULL CONSTRAINT FK_withdraw_proposal_by REFERENCES dbo.app_user(id),
        reason_kind NVARCHAR(20) NOT NULL CONSTRAINT CK_withdraw_proposal_kind
            CHECK (reason_kind IN (N'sai_noi_dung',N'het_hieu_luc',N'nguon_hong',N'trung_lap',N'khac')),
        reason_note NVARCHAR(1000) NOT NULL CONSTRAINT CK_withdraw_proposal_note CHECK (LEN(reason_note) >= 15),
        proposal_status NVARCHAR(12) NOT NULL CONSTRAINT DF_withdraw_proposal_status DEFAULT N'pending'
            CONSTRAINT CK_withdraw_proposal_status CHECK (proposal_status IN (N'pending',N'accepted',N'declined')),
        decided_by BIGINT NULL CONSTRAINT FK_withdraw_proposal_decider REFERENCES dbo.app_user(id),
        decision_note NVARCHAR(1000) NULL,
        created_at DATETIME2(3) NOT NULL CONSTRAINT DF_withdraw_proposal_created DEFAULT SYSUTCDATETIME(),
        decided_at DATETIME2(3) NULL,
        CONSTRAINT CK_withdraw_proposal_decided CHECK (
            (proposal_status = N'pending' AND decided_by IS NULL AND decided_at IS NULL)
            OR (proposal_status <> N'pending' AND decided_by IS NOT NULL AND decided_at IS NOT NULL))
    );
    CREATE UNIQUE INDEX UX_withdraw_proposal_pending ON dbo.withdraw_proposal(version_id) WHERE proposal_status = N'pending';
    CREATE INDEX IX_withdraw_proposal_status ON dbo.withdraw_proposal(proposal_status, created_at);
END
GO

IF OBJECT_ID(N'dbo.schema_migration', N'U') IS NOT NULL
   AND NOT EXISTS (SELECT 1 FROM dbo.schema_migration WHERE migration_code = N'M19_LUONG_DUYET_NHANH')
    INSERT dbo.schema_migration(migration_code, description)
    VALUES (N'M19_LUONG_DUYET_NHANH', N'Luong duyet nhanh cho Nguoi phe duyet; Nguoi phe duyet tra lai ban da xac minh; de xuat go cong bo');
GO
GO

-- 3. Cột last_edited_at, publisher_approved_* & chỉ mục 1 phiên bản đang xử lý (từ 20, 21, 27)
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
GO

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

-- 4. Trigger bảo vệ bản approved/published bản mới nhất (cho phép sửa bản đã gỡ & hoàn tác 30s) (từ 19, 21, 26)
DROP TRIGGER IF EXISTS dbo.trg_knowledge_published_immutable;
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
            OR (d.editorial_status = N'approved' AND i.editorial_status NOT IN (N'approved', N'published', N'rejected', N'review'))
            OR i.item_id <> d.item_id OR i.version_no <> d.version_no
            OR i.title <> d.title OR i.summary <> d.summary OR i.body_markdown <> d.body_markdown
            OR i.content_sha256 <> d.content_sha256
            OR ISNULL(CONVERT(NVARCHAR(10), i.effective_from, 23), N'') <> ISNULL(CONVERT(NVARCHAR(10), d.effective_from, 23), N'')
            OR ISNULL(CONVERT(NVARCHAR(10), i.effective_to, 23), N'') <> ISNULL(CONVERT(NVARCHAR(10), d.effective_to, 23), N'')
            OR (i.editorial_status NOT IN (N'rejected', N'review') AND (ISNULL(i.approved_by, -1) <> ISNULL(d.approved_by, -1)
                OR ISNULL(CONVERT(NVARCHAR(30), i.approved_at, 127), N'') <> ISNULL(CONVERT(NVARCHAR(30), d.approved_at, 127), N'')))
            OR (d.published_at IS NOT NULL AND ISNULL(CONVERT(NVARCHAR(30), i.published_at, 127), N'') <> CONVERT(NVARCHAR(30), d.published_at, 127))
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
            OR (d.published_at IS NOT NULL AND ISNULL(CONVERT(NVARCHAR(30), i.published_at, 127), N'') <> CONVERT(NVARCHAR(30), d.published_at, 127))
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
GO

-- 5. Ghi nhận các mốc schema_migration
IF OBJECT_ID('dbo.schema_migration','U') IS NOT NULL
BEGIN
    MERGE dbo.schema_migration AS t
    USING (VALUES
        ('M17_SUA_QUY_TRINH_DUYET', N'Sửa quy trình duyệt: thêm thao tác hoàn tác, quan hệ văn bản chờ công bố'),
        ('M18_LUONG_DUYET_NHANH', N'Luồng duyệt nhanh cho Người phê duyệt; trả lại bản đã xác minh; đề xuất gỡ công bố'),
        ('M19_WITHDRAWN_DIRECT_EDIT', N'Cho phép sửa trực tiếp bản đã gỡ công bố; giữ bản đang công bố bất biến'),
        ('M20_ONE_WORKING_VERSION', N'Mỗi tài liệu chỉ có tối đa 1 phiên bản đang xử lý'),
        ('M21_LAST_EDITED_AND_WITHDRAWN_SUBMIT', N'Thêm last_edited_at và cho phép gửi duyệt lại bản đã gỡ công bố'),
        ('M26_UNDO_APPROVE_TO_REVIEW', N'Cho phép hoàn tác kiểm duyệt trong 30 giây (approved -> review)'),
        ('M27_PUBLISHER_APPROVAL_STEP', N'Tách bước Chờ phê duyệt và Đã phê duyệt trước khi công bố')
    ) AS s(migration_code, description)
    ON t.migration_code = s.migration_code
    WHEN NOT MATCHED THEN INSERT (migration_code, description) VALUES (s.migration_code, s.description);
END
GO
