-- Góc Dân Sinh: xóa vĩnh viễn bài đã nằm trong Thùng rác đủ 7 ngày (02/01/2027).
-- Bản SQL Server của db/postgres/09_xoa_vinh_vien.sql. Chạy trên CSDL GocDanSinh, chạy lại nhiều lần được.
SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
GO
CREATE OR ALTER PROCEDURE dbo.usp_purge_trashed_item @item_id BIGINT
AS
BEGIN
  SET NOCOUNT ON;
  SET XACT_ABORT ON;
  DECLARE @code NVARCHAR(200), @title NVARCHAR(2000), @n INT, @off NVARCHAR(MAX) = N'', @on NVARCHAR(MAX) = N'',
          @del NVARCHAR(MAX) = N'', @json NVARCHAR(MAX);

  BEGIN TRANSACTION;
  SELECT @code = business_code FROM dbo.knowledge_item WITH (UPDLOCK)
   WHERE id = @item_id AND deleted_at <= DATEADD(DAY, -7, SYSUTCDATETIME());
  CREATE TABLE #v (id BIGINT PRIMARY KEY);
  INSERT INTO #v SELECT id FROM dbo.knowledge_version WHERE item_id = @item_id;

  IF @code IS NULL OR NOT EXISTS (SELECT 1 FROM dbo.moderation_event m JOIN #v v ON v.id = m.version_id
       WHERE m.action = 'archive' AND m.reason_note LIKE N'Xóa bài (Thùng rác)%')
  BEGIN
    COMMIT;
    SELECT CAST(0 AS BIT) AS ok;
    RETURN;
  END

  SELECT @n = COUNT(*) FROM #v;
  SELECT TOP (1) @title = title FROM dbo.knowledge_version WHERE item_id = @item_id ORDER BY id DESC;

  -- Tắt tạm các trigger chặn xóa trên đúng những bảng dưới đây; lỗi giữa chừng thì cả giao dịch hoàn tác.
  SELECT @off = @off + N'DISABLE TRIGGER dbo.' + QUOTENAME(t.name) + N' ON dbo.' + QUOTENAME(o.name) + N';',
         @on = @on + N'ENABLE TRIGGER dbo.' + QUOTENAME(t.name) + N' ON dbo.' + QUOTENAME(o.name) + N';'
    FROM sys.triggers t JOIN sys.tables o ON o.object_id = t.parent_id
   WHERE t.is_disabled = 0 AND o.name IN (N'moderation_event', N'knowledge_version', N'item_scope', N'knowledge_version_source',
     N'procedure_detail', N'procedure_step', N'procedure_requirement', N'procedure_fee', N'procedure_office',
     N'benefit_detail', N'benefit_condition', N'scam_detail', N'scam_indicator', N'knowledge_version_chunk',
     N'knowledge_basis_document', N'knowledge_basis_provision')
     AND EXISTS (SELECT 1 FROM sys.trigger_events e WHERE e.object_id = t.object_id AND e.type_desc IN ('DELETE', 'UPDATE'));
  EXEC sys.sp_executesql @off;

  -- Bảng con trước, bảng cha sau; bảng nào CSDL không có thì bỏ qua.
  SELECT @del = @del + N'DELETE FROM dbo.' + x.t + N' WHERE ' + x.c + N' IN (SELECT id FROM #v);'
    FROM (VALUES (1,'procedure_step','version_id'), (2,'procedure_requirement','version_id'), (3,'procedure_fee','version_id'),
      (4,'procedure_office','version_id'), (5,'procedure_detail','version_id'), (6,'benefit_condition','version_id'),
      (7,'benefit_detail','version_id'), (8,'scam_indicator','version_id'), (9,'scam_detail','version_id'),
      (10,'knowledge_version_chunk','version_id'), (11,'knowledge_version_source','version_id'),
      (12,'knowledge_basis_document','knowledge_version_id'), (13,'knowledge_basis_provision','knowledge_version_id'),
      (14,'item_scope','version_id'), (15,'content_report','version_id'), (16,'moderation_event','version_id'),
      (17,'knowledge_version_media','version_id'), (18,'pending_document_relation','version_id'),
      (19,'withdraw_proposal','version_id'), (20,'validity_notice','knowledge_version_id'),
      (21,'form_template_file','version_id'), (22,'review_checklist_progress','version_id')) AS x(o, t, c)
   WHERE OBJECT_ID(N'dbo.' + x.t, N'U') IS NOT NULL
   ORDER BY x.o;
  EXEC sys.sp_executesql @del;

  IF OBJECT_ID(N'dbo.knowledge_item_link', N'U') IS NOT NULL
    EXEC sys.sp_executesql N'DELETE FROM dbo.knowledge_item_link WHERE from_item_id = @i OR to_item_id = @i;', N'@i BIGINT', @i = @item_id;
  IF OBJECT_ID(N'dbo.knowledge_source_candidate', N'U') IS NOT NULL
    EXEC sys.sp_executesql N'DELETE FROM dbo.knowledge_source_candidate WHERE item_id = @i;', N'@i BIGINT', @i = @item_id;
  IF OBJECT_ID(N'dbo.site_feedback', N'U') IS NOT NULL
    EXEC sys.sp_executesql N'UPDATE dbo.site_feedback SET related_item_id = NULL WHERE related_item_id = @i;', N'@i BIGINT', @i = @item_id;

  DELETE FROM dbo.knowledge_version WHERE item_id = @item_id;
  DELETE FROM dbo.item_category WHERE item_id = @item_id;
  DELETE FROM dbo.knowledge_item WHERE id = @item_id;
  EXEC sys.sp_executesql @on;

  SET @json = (SELECT @code AS businessCode, @title AS title, @n AS versions FOR JSON PATH, WITHOUT_ARRAY_WRAPPER);
  INSERT INTO dbo.audit_log (actor_id, entity_name, entity_id, action, change_json, occurred_at, entry_sha256)
  VALUES (NULL, N'knowledge_item', @item_id, N'purge', @json, SYSUTCDATETIME(), HASHBYTES('SHA2_256', @json));
  COMMIT;
  SELECT CAST(1 AS BIT) AS ok;
END;
GO
