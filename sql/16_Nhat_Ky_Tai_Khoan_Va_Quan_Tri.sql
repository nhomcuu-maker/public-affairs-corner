/* ============================================================================
   16_Nhat_Ky_Tai_Khoan_Va_Quan_Tri.sql  -  GocDanSinh (SQL Server 2022)
   BAN DONG BO POSTGRES: db/postgres/17_nhat_ky_tai_khoan_va_quan_tri.sql
   ----------------------------------------------------------------------------
   Lap 21/12/2026 theo thiet ke trang quan tri:
     1. Bang dbo.account_admin_log: ghi doi vai tro, khoa/mo, thu hoi phien.
     2. Tai khoan Quan tri cao nhat gocdansinh@gmail.com chi giu vai tro admin.
   CACH CHAY: sau 01, 03. CHAY LAI AN TOAN (idempotent).
   Khong tu USE ten DB de tranh chay nham DB that.
   ============================================================================ */
SET NOCOUNT ON;
SET XACT_ABORT ON;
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
