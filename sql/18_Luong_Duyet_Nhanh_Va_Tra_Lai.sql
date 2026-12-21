/* ============================================================================
   18_Luong_Duyet_Nhanh_Va_Tra_Lai.sql  -  GocDanSinh (SQL Server 2022)
   BAN DONG BO POSTGRES: db/postgres/19_luong_duyet_nhanh_va_tra_lai_21122026.sql
   ----------------------------------------------------------------------------
   Cho CSDL khop quy trinh 5 buoc cua giang vien huong dan (ban chot 20/12/2026):
     1. Luong duyet nhanh: tai lieu rui ro thap (review_track = 'nhanh') di thang toi
        Nguoi phe duyet (publisher); Kiem duyet vien KHONG phe duyet loai nay.
        Rui ro cao / chua phan loai: chi Kiem duyet vien (reviewer) phe duyet.
     2. Nguoi phe duyet tra lai ban da duoc Kiem duyet vien xac minh:
        cho phep approved -> rejected (noi dung van khong sua duoc).
     3. Bang dbo.withdraw_proposal: Bien tap vien, Kiem duyet vien de xuat go cong bo;
        Nguoi phe duyet go hoac khong go. De xuat khong tu an bai.
   CACH CHAY: sau 01, 13, 16, 17. CHAY LAI AN TOAN (idempotent). Khong xoa du lieu.
   Khong tu USE ten DB de tranh chay nham DB that.
   ============================================================================ */
SET NOCOUNT ON;
SET XACT_ABORT ON;
GO

IF OBJECT_ID(N'dbo.knowledge_version', N'U') IS NULL OR COL_LENGTH(N'dbo.knowledge_version', N'review_track') IS NULL
    THROW 56820, N'Chua chay sql/01 va sql/13. Dung lai.', 1;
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
        IF @created_by=@reviewer_user_id THROW 52023,'Reviewer must differ from author',1;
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
          SET editorial_status=N'approved',approved_at=@now,approved_by=@reviewer_user_id
          WHERE id=@version_id AND editorial_status=N'review';
        IF @@ROWCOUNT<>1 THROW 52025,'Approval state conflict',1;
        INSERT dbo.moderation_event(version_id,actor_id,action,from_status,to_status,reason_note,occurred_at)
        VALUES(@version_id,@reviewer_user_id,N'approve',N'review',N'approved',@reason_note,@now);
        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT>0 ROLLBACK TRANSACTION;
        THROW;
    END CATCH;
END;
GO

CREATE OR ALTER TRIGGER dbo.trg_gds_knowledge_published_immutable ON dbo.knowledge_version
AFTER UPDATE,DELETE
AS
BEGIN
    SET NOCOUNT ON;
    IF EXISTS(SELECT 1 FROM deleted d LEFT JOIN inserted i ON i.id=d.id
       WHERE d.editorial_status IN (N'approved',N'published') AND (
          i.id IS NULL OR (d.editorial_status=N'published' AND i.editorial_status<>N'published') OR
          (d.editorial_status=N'approved' AND i.editorial_status NOT IN (N'approved',N'published',N'rejected')) OR
          i.item_id<>d.item_id OR i.version_no<>d.version_no OR
          i.title<>d.title OR i.summary<>d.summary OR i.body_markdown<>d.body_markdown OR
          i.content_sha256<>d.content_sha256 OR
          ISNULL(i.effective_from,CONVERT(date,'00010101'))<>ISNULL(d.effective_from,CONVERT(date,'00010101')) OR
          ISNULL(i.effective_to,CONVERT(date,'00010101'))<>ISNULL(d.effective_to,CONVERT(date,'00010101')) OR
          (i.editorial_status<>N'rejected' AND (i.approved_by<>d.approved_by OR i.approved_at<>d.approved_at)) OR
          i.published_at<>d.published_at OR i.created_by<>d.created_by OR
          i.created_at<>d.created_at OR
          ISNULL(i.supersedes_version_id,-1)<>ISNULL(d.supersedes_version_id,-1)))
        THROW 53005,N'Approved or published knowledge content is immutable',1;
END;
GO

-- 3. De xuat go cong bo (buoc 5): Bien tap vien, Kiem duyet vien de xuat; Nguoi phe duyet quyet dinh.
IF OBJECT_ID(N'dbo.CK_gds_moderation_action', N'C') IS NOT NULL
    ALTER TABLE dbo.moderation_event DROP CONSTRAINT CK_gds_moderation_action;
GO
ALTER TABLE dbo.moderation_event WITH CHECK ADD CONSTRAINT CK_gds_moderation_action
    CHECK (action IN (N'create',N'edit',N'revise',N'submit',N'evidence_attach',N'evidence_check',
                      N'content_check',N'auto_check',N'classify',N'approve',N'reject',
                      N'publish',N'publish_note',N'withdraw',N'undo_withdraw',N'post_review',N'archive',
                      N'update_link',N'dismiss_issue',N'propose_withdraw',N'decline_withdraw'));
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

PRINT N'18_Luong_Duyet_Nhanh_Va_Tra_Lai: xong.';
GO
