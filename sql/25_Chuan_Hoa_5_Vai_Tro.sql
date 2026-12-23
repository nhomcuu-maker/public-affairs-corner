-- ============================================================================
-- GocDanSinh - SQL Server
-- Tep 25: Chuan hoa he thong phan quyen tu 6 vai tro -> 5 vai tro:
--   user, editor (gop author + editor), reviewer, publisher, admin.
-- An toan, chay lai nhieu lan duoc (idempotent).
-- ============================================================================

SET NOCOUNT ON;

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
