-- ============================================================================
-- 15_Quan_Tri_Tai_Khoan_Va_5_Vai_Tro.sql - GocDanSinh (SQL Server)
-- Nhật ký thao tác tài khoản & phân quyền (account_admin_log),
-- Quản trị cao nhất chỉ giữ vai trò admin, và chuẩn hóa 5 vai trò (author -> editor).
-- Idempotent: an toàn khi chạy lại nhiều lần.
-- ============================================================================
SET NOCOUNT ON;
GO

-- --- 1. Bảng nhật ký tài khoản & gỡ vai trò thừa của Quản trị cao nhất (từ 16) ---
GO

IF OBJECT_ID(N'dbo.app_user', N'U') IS NULL OR OBJECT_ID(N'dbo.user_role', N'U') IS NULL
    THROW 56800, N'Chua du schema co ban (app_user, user_role). Dung lai.', 1;
GO

IF OBJECT_ID(N'dbo.account_admin_log', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.account_admin_log (
        id BIGINT IDENTITY(1,1) NOT NULL CONSTRAINT PK_account_admin_log PRIMARY KEY,
        action NVARCHAR(30) NOT NULL CONSTRAINT CK_account_admin_log_action
            CHECK (action IN (N'roles', N'status', N'revoke_sessions')),
        target_user_id BIGINT NOT NULL CONSTRAINT FK_account_admin_log_target REFERENCES dbo.app_user(id),
        actor_id BIGINT NOT NULL CONSTRAINT FK_account_admin_log_actor REFERENCES dbo.app_user(id),
        before_value NVARCHAR(400) NULL,
        after_value NVARCHAR(400) NULL,
        reason_note NVARCHAR(500) NULL,
        occurred_at DATETIME2(0) NOT NULL CONSTRAINT DF_account_admin_log_time DEFAULT SYSUTCDATETIME()
    );
    CREATE INDEX IX_account_admin_log_time ON dbo.account_admin_log(occurred_at DESC);
END
GO

-- Quan tri cao nhat chi giu vai tro admin (chi go khi tai khoan da co admin).
DELETE ur
FROM dbo.user_role ur
JOIN dbo.app_user u ON u.id = ur.user_id
JOIN dbo.[role] r ON r.id = ur.role_id
WHERE LOWER(u.email) = LOWER(N'gocdansinh@gmail.com')
  AND r.role_code IN (N'author', N'editor', N'reviewer', N'publisher')
  AND EXISTS (
      SELECT 1 FROM dbo.user_role ur2 JOIN dbo.[role] r2 ON r2.id = ur2.role_id AND r2.role_code = N'admin'
      WHERE ur2.user_id = u.id
  );
GO

PRINT N'16_Nhat_Ky_Tai_Khoan_Va_Quan_Tri: xong.';
GO
GO

-- --- 2. Chuẩn hóa 5 vai trò (user, editor, reviewer, publisher, admin) (từ 25) ---
IF NOT EXISTS (SELECT 1 FROM dbo.role WHERE role_code = 'user')
  INSERT INTO dbo.role(role_code, role_name) VALUES ('user', N'Người dân');
IF NOT EXISTS (SELECT 1 FROM dbo.role WHERE role_code = 'editor')
  INSERT INTO dbo.role(role_code, role_name) VALUES ('editor', N'Biên tập viên');
IF NOT EXISTS (SELECT 1 FROM dbo.role WHERE role_code = 'reviewer')
  INSERT INTO dbo.role(role_code, role_name) VALUES ('reviewer', N'Người kiểm duyệt');
IF NOT EXISTS (SELECT 1 FROM dbo.role WHERE role_code = 'publisher')
  INSERT INTO dbo.role(role_code, role_name) VALUES ('publisher', N'Người phê duyệt');
IF NOT EXISTS (SELECT 1 FROM dbo.role WHERE role_code = 'admin')
  INSERT INTO dbo.role(role_code, role_name) VALUES ('admin', N'Quản trị viên');

UPDATE dbo.role SET role_name = N'Người dân' WHERE role_code = 'user';
UPDATE dbo.role SET role_name = N'Biên tập viên' WHERE role_code = 'editor';
UPDATE dbo.role SET role_name = N'Người kiểm duyệt' WHERE role_code = 'reviewer';
UPDATE dbo.role SET role_name = N'Người phê duyệt' WHERE role_code = 'publisher';
UPDATE dbo.role SET role_name = N'Quản trị viên' WHERE role_code = 'admin';
UPDATE dbo.role SET role_name = N'Tác giả (đã gộp vào Biên tập viên)' WHERE role_code = 'author';

DECLARE @authorId BIGINT = (SELECT id FROM dbo.role WHERE role_code = 'author');
DECLARE @editorId BIGINT = (SELECT id FROM dbo.role WHERE role_code = 'editor');

IF @authorId IS NOT NULL AND @editorId IS NOT NULL
BEGIN
  INSERT INTO dbo.user_role(user_id, role_id, granted_at)
  SELECT ur.user_id, @editorId, COALESCE(ur.granted_at, SYSUTCDATETIME())
  FROM dbo.user_role ur
  WHERE ur.role_id = @authorId
    AND NOT EXISTS (
      SELECT 1 FROM dbo.user_role ur2
      WHERE ur2.user_id = ur.user_id AND ur2.role_id = @editorId
    );

  DELETE FROM dbo.user_role WHERE role_id = @authorId;
END;

IF OBJECT_ID('dbo.schema_migration', 'U') IS NOT NULL
   AND NOT EXISTS (SELECT 1 FROM dbo.schema_migration WHERE migration_code = 'M25_FIVE_ROLES')
BEGIN
  INSERT INTO dbo.schema_migration(migration_code, description)
  VALUES ('M25_FIVE_ROLES', N'Standardize role system from 6 roles to 5 roles by merging author into editor');
END;
GO
GO

GO
-- Noi cac cot chu cho du du lieu that (PostgreSQL dung TEXT, khong gioi han). Chay lai an toan.
IF COL_LENGTH(N'dbo.knowledge_item', N'canonical_title') BETWEEN 1 AND 1999
    ALTER TABLE dbo.knowledge_item ALTER COLUMN canonical_title NVARCHAR(1000) NOT NULL;
IF COL_LENGTH(N'dbo.knowledge_version', N'title') BETWEEN 1 AND 1999
    ALTER TABLE dbo.knowledge_version ALTER COLUMN title NVARCHAR(1000) NOT NULL;
IF COL_LENGTH(N'dbo.source', N'title') BETWEEN 1 AND 1999
    ALTER TABLE dbo.[source] ALTER COLUMN title NVARCHAR(1000) NOT NULL;
IF COL_LENGTH(N'dbo.procedure_requirement', N'condition_note') BETWEEN 1 AND 7999
    ALTER TABLE dbo.procedure_requirement ALTER COLUMN condition_note NVARCHAR(4000) NULL;
GO

-- Gop y cong khai cua nguoi dan (tuong duong public_feedback trong db/postgres/01). Chay lai an toan.
IF OBJECT_ID(N'dbo.public_feedback', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.public_feedback (
        id BIGINT IDENTITY(1,1) NOT NULL CONSTRAINT PK_public_feedback PRIMARY KEY,
        tracking_code NVARCHAR(32) NOT NULL CONSTRAINT UQ_public_feedback_code UNIQUE,
        kind NVARCHAR(32) NOT NULL,
        subject NVARCHAR(200) NOT NULL,
        message NVARCHAR(MAX) NOT NULL,
        email NVARCHAR(200) NULL,
        related_code NVARCHAR(100) NULL,
        status NVARCHAR(32) NOT NULL CONSTRAINT DF_public_feedback_status DEFAULT N'received',
        admin_reply NVARCHAR(MAX) NULL,
        reviewed_by BIGINT NULL,
        created_at DATETIME2(3) NOT NULL CONSTRAINT DF_public_feedback_created DEFAULT SYSUTCDATETIME(),
        updated_at DATETIME2(3) NOT NULL CONSTRAINT DF_public_feedback_updated DEFAULT SYSUTCDATETIME()
    );
    CREATE INDEX IX_public_feedback_status_created ON dbo.public_feedback(status, created_at DESC);
END
GO
