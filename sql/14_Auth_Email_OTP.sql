SET NOCOUNT ON;
IF DB_NAME() = N'master'
BEGIN
    THROW 50000, N'Khong chay script nay tren master.', 1;
END
GO

IF OBJECT_ID(N'dbo.auth_email_otp', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.auth_email_otp (
        id           BIGINT IDENTITY(1,1) NOT NULL CONSTRAINT PK_auth_email_otp PRIMARY KEY,
        email        NVARCHAR(254) NOT NULL,
        purpose      NVARCHAR(20) NOT NULL,
        code_hash    VARBINARY(32) NOT NULL,
        expires_at   DATETIME2(3) NOT NULL,
        attempts     INT NOT NULL CONSTRAINT DF_auth_email_otp_attempts DEFAULT (0),
        consumed_at  DATETIME2(3) NULL,
        created_at   DATETIME2(3) NOT NULL CONSTRAINT DF_auth_email_otp_created DEFAULT (SYSUTCDATETIME()),
        CONSTRAINT CK_auth_email_otp_purpose CHECK (purpose IN (N'register', N'reset_password')),
        CONSTRAINT CK_auth_email_otp_attempts CHECK (attempts >= 0)
    );
END
GO

IF NOT EXISTS (
    SELECT 1 FROM sys.indexes
    WHERE name = N'IX_auth_email_otp_lookup' AND object_id = OBJECT_ID(N'dbo.auth_email_otp')
)
BEGIN
    CREATE INDEX IX_auth_email_otp_lookup
        ON dbo.auth_email_otp (email, purpose, created_at DESC);
END
GO
