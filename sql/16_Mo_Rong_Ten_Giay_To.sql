/* ============================================================================
   16_Mo_Rong_Ten_Giay_To.sql  -  GocDanSinh (SQL Server 2022)
   ----------------------------------------------------------------------------
   Muc dich: Mo rong cot [name] cua dbo.[document_type] tu NVARCHAR(220) len
   NVARCHAR(MAX) de khong gioi han do dai ten giay to can chuan bi khi nhap
   thu tuc hanh chinh. (Tren PostgreSQL/Supabase cot nay da la TEXT.)
   CHAY LAI AN TOAN (idempotent).
   ============================================================================ */
SET NOCOUNT ON;
SET XACT_ABORT ON;
GO

IF OBJECT_ID(N'dbo.document_type', N'U') IS NOT NULL
   AND EXISTS (
       SELECT 1
       FROM sys.columns c
       JOIN sys.types t ON t.user_type_id = c.user_type_id
       WHERE c.object_id = OBJECT_ID(N'dbo.document_type')
         AND c.name = N'name'
         AND c.max_length <> -1
   )
BEGIN
    ALTER TABLE dbo.[document_type] ALTER COLUMN [name] NVARCHAR(MAX) NOT NULL;
END
GO
