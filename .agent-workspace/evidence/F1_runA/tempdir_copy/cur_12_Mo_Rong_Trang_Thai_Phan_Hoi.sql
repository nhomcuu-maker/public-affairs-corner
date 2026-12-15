/* ============================================================================
   12_Mo_Rong_Trang_Thai_Phan_Hoi.sql — GocDanSinh_Test1b (Q-DB-02)
   Muc dich:
     Dong bo rang buoc CK_assistant_feedback_status tren bang dbo.assistant_feedback
     de ho tro du 8 trang thai tu src/feedback/feedback.logic.ts
     (ALLOWED_ANSWER_STATUSES):
       SAFETY_GUIDANCE, NEEDS_CLARIFICATION, OUT_OF_SCOPE, RETRIEVAL_ONLY,
       AI_GENERATED, PROVIDER_UNAVAILABLE, INSUFFICIENT_EVIDENCE, UNKNOWN.

   Yeu cau an toan:
     - BAT BUOC sao luu CSDL GocDanSinh_Test1b (.bak) truoc khi chay tren moi truong that.
     - Thu tu chay: chay SAU sql/10_Tao_Bang_Phan_Hoi_Tro_Ly.sql va
       sql/11_Schema_Bo_Sung_RSS.sql.
     - Co the chay lai nhieu lan (idempotent), khong tao constraint trung lap.
     - Khong UPDATE, khong DELETE, khong tu dong sua du lieu hien co.
     - Neu phat hien CHECK constraint ket hop (khong thuan answer_status):
       THROW neu ro ten constraint va ROLLBACK toan bo.
   ============================================================================ */

USE [GocDanSinh_Test1b];
GO

SET NOCOUNT ON;
SET XACT_ABORT ON;

IF DB_NAME() <> N'GocDanSinh_Test1b'
BEGIN
  THROW 51000, N'Script chi duoc phep chay tren database GocDanSinh_Test1b.', 1;
END;

IF OBJECT_ID(N'dbo.assistant_feedback', N'U') IS NULL
BEGIN
  SELECT N'SKIP - Bang dbo.assistant_feedback chua ton tai; khong thay doi schema.' AS TestResult;
  RETURN;
END;

BEGIN TRY
  BEGIN TRANSACTION;

  DECLARE @constraints TABLE (
    id INT IDENTITY(1,1) PRIMARY KEY,
    constraint_name SYSNAME NOT NULL,
    definition NVARCHAR(MAX) NOT NULL
  );

  INSERT INTO @constraints (constraint_name, definition)
  SELECT cc.name, cc.definition
  FROM sys.check_constraints AS cc
  WHERE cc.parent_object_id = OBJECT_ID(N'dbo.assistant_feedback')
    AND cc.definition LIKE N'%answer_status%';

  -- Buoc 1: Phan loai toan bo constraint truoc khi xoa (quy tac C).
  DECLARE @i INT = 1, @maxId INT = (SELECT ISNULL(MAX(id), 0) FROM @constraints);
  DECLARE @cname SYSNAME, @def NVARCHAR(MAX), @rem NVARCHAR(MAX);
  DECLARE @pos INT, @after INT, @len INT, @ch NCHAR(1), @closed BIT;

  WHILE @i <= @maxId
  BEGIN
    SELECT @cname = constraint_name, @def = definition
    FROM @constraints WHERE id = @i;

    SET @rem = @def;

    -- Loai bo moi ve dang [answer_status]=N'<gia tri>' (hoac [answer_status]='<gia tri>')
    WHILE 1 = 1
    BEGIN
      SET @pos = CHARINDEX(N'[answer_status]', @rem);
      IF @pos = 0 BREAK;

      SET @len = LEN(@rem);
      SET @after = @pos + LEN(N'[answer_status]');

      -- Bo qua khoang trang truoc dau '='
      WHILE @after <= @len AND SUBSTRING(@rem, @after, 1) IN (N' ', CHAR(9), CHAR(10), CHAR(13))
        SET @after += 1;

      IF @after > @len OR SUBSTRING(@rem, @after, 1) <> N'=' BREAK;
      SET @after += 1;

      -- Bo qua khoang trang sau dau '='
      WHILE @after <= @len AND SUBSTRING(@rem, @after, 1) IN (N' ', CHAR(9), CHAR(10), CHAR(13))
        SET @after += 1;

      -- Tuy chon tien to N truoc chuoi
      IF @after <= @len AND UPPER(SUBSTRING(@rem, @after, 1)) = N'N'
         AND @after + 1 <= @len AND SUBSTRING(@rem, @after + 1, 1) = N''''
        SET @after += 1;

      IF @after > @len OR SUBSTRING(@rem, @after, 1) <> N'''' BREAK;
      SET @after += 1;

      SET @closed = 0;
      WHILE @after <= @len
      BEGIN
        SET @ch = SUBSTRING(@rem, @after, 1);
        IF @ch = N''''
        BEGIN
          IF @after + 1 <= @len AND SUBSTRING(@rem, @after + 1, 1) = N''''
            SET @after += 2;
          ELSE
          BEGIN
            SET @after += 1;
            SET @closed = 1;
            BREAK;
          END;
        END
        ELSE
          SET @after += 1;
      END;

      IF @closed = 0 BREAK;

      SET @rem = STUFF(@rem, @pos, @after - @pos, N' ');
    END;

    -- Bo dau ngoac, ky tu khoang trang va tu khoa OR doc lap
    SET @rem = REPLACE(@rem, N'(', N' ');
    SET @rem = REPLACE(@rem, N')', N' ');
    SET @rem = REPLACE(@rem, CHAR(9), N' ');
    SET @rem = REPLACE(@rem, CHAR(10), N' ');
    SET @rem = REPLACE(@rem, CHAR(13), N' ');
    SET @rem = N' ' + @rem + N' ';

    WHILE CHARINDEX(N'  ', @rem) > 0
      SET @rem = REPLACE(@rem, N'  ', N' ');

    WHILE CHARINDEX(N' OR ', UPPER(@rem)) > 0
    BEGIN
      DECLARE @orPos INT = CHARINDEX(N' OR ', UPPER(@rem));
      SET @rem = STUFF(@rem, @orPos, 4, N' ');
      WHILE CHARINDEX(N'  ', @rem) > 0
        SET @rem = REPLACE(@rem, N'  ', N' ');
    END;

    SET @rem = LTRIM(RTRIM(@rem));

    IF LEN(@rem) > 0
    BEGIN
      DECLARE @errMsg NVARCHAR(400) =
        N'Phat hien CHECK constraint ket hop tren dbo.assistant_feedback: ' + @cname +
        N'. Khong tu dong xoa hoac tach dieu kien nghiep vu; da ROLLBACK.';
      THROW 51012, @errMsg, 1;
    END;

    SET @i += 1;
  END;

  -- Buoc 2: Chi khi moi constraint deu thuan, DROP tung constraint bang QUOTENAME.
  DECLARE @sql NVARCHAR(MAX);
  SET @i = 1;
  WHILE @i <= @maxId
  BEGIN
    SELECT @cname = constraint_name FROM @constraints WHERE id = @i;
    SET @sql = N'ALTER TABLE dbo.assistant_feedback DROP CONSTRAINT ' + QUOTENAME(@cname) + N';';
    EXEC sp_executesql @sql;
    SET @i += 1;
  END;

  -- Buoc 3: Tao lai constraint chuan voi du 8 trang thai va WITH CHECK.
  ALTER TABLE dbo.assistant_feedback WITH CHECK
    ADD CONSTRAINT [CK_assistant_feedback_status] CHECK (
      answer_status IN (
        N'SAFETY_GUIDANCE',
        N'NEEDS_CLARIFICATION',
        N'OUT_OF_SCOPE',
        N'RETRIEVAL_ONLY',
        N'AI_GENERATED',
        N'PROVIDER_UNAVAILABLE',
        N'INSUFFICIENT_EVIDENCE',
        N'UNKNOWN'
      )
    );

  -- Buoc 4: Xac nhan chi con dung 1 constraint chuan, dang bat va trusted.
  DECLARE @cnt INT = 0, @invalid INT = 0;
  SELECT
    @cnt = COUNT(*),
    @invalid = ISNULL(SUM(
      CASE
        WHEN cc.name <> N'CK_assistant_feedback_status'
          OR cc.is_disabled <> 0
          OR cc.is_not_trusted <> 0
        THEN 1 ELSE 0
      END
    ), 0)
  FROM sys.check_constraints AS cc
  WHERE cc.parent_object_id = OBJECT_ID(N'dbo.assistant_feedback')
    AND cc.definition LIKE N'%answer_status%';

  IF @cnt <> 1 OR @invalid <> 0
  BEGIN
    THROW 51013, N'Xac minh CK_assistant_feedback_status that bai (so luong, trang thai bat hoac trusted khong dat).', 1;
  END;

  COMMIT TRANSACTION;

  SELECT
    N'PASS - CK_assistant_feedback_status da dong bo 8 trang thai' AS TestResult,
    cc.name AS ConstraintName,
    cc.is_disabled AS IsDisabled,
    cc.is_not_trusted AS IsNotTrusted
  FROM sys.check_constraints AS cc
  WHERE cc.parent_object_id = OBJECT_ID(N'dbo.assistant_feedback')
    AND cc.name = N'CK_assistant_feedback_status';
END TRY
BEGIN CATCH
  IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
  THROW;
END CATCH;
GO
