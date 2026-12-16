/* Tai khoan GIA cho kiem thu (admin/editor/reviewer/publisher @kiemthu.test).
   CHI chay tren CSDL KIEM THU TAM do tools/db/kiem-thu-sqlserver.ps1 tao ra (GDS_KIEM_THU_TAM).
   File tao du lieu gia (tai khoan @kiemthu.test) va KHONG duoc chay tren CSDL that. */
SET NOCOUNT ON;
IF DB_NAME() NOT LIKE N'GDS[_]KIEM[_]THU%' THROW 50000, N'Chi chay tren CSDL kiem thu tam GDS_KIEM_THU_TAM', 1;
GO
DECLARE @now DATETIME2(3)=SYSUTCDATETIME();
DECLARE @u TABLE(code NVARCHAR(20), role_code NVARCHAR(20));
INSERT @u VALUES(N'admin',N'admin'),(N'editor',N'author'),(N'reviewer',N'reviewer'),(N'publisher',N'publisher');
INSERT dbo.app_user(display_name,email,account_status,created_at)
SELECT N'Test '+code, code+N'@kiemthu.test', N'active', @now FROM @u u
WHERE NOT EXISTS(SELECT 1 FROM dbo.app_user a WHERE a.email=u.code+N'@kiemthu.test');
INSERT dbo.user_role(user_id,role_id,granted_at)
SELECT a.id,r.id,@now FROM @u u JOIN dbo.app_user a ON a.email=u.code+N'@kiemthu.test' JOIN dbo.role r ON r.role_code=u.role_code
WHERE NOT EXISTS(SELECT 1 FROM dbo.user_role x WHERE x.user_id=a.id AND x.role_id=r.id);
INSERT dbo.auth_credential(user_id,password_salt,password_hash,created_at,updated_at)
SELECT a.id,0x00,0x00,@now,@now FROM dbo.app_user a WHERE a.email LIKE N'%@kiemthu.test'
AND NOT EXISTS(SELECT 1 FROM dbo.auth_credential c WHERE c.user_id=a.id);
GO
