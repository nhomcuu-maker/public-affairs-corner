USE GocDanSinh;

SELECT
    TABLE_NAME
FROM INFORMATION_SCHEMA.TABLES
WHERE TABLE_TYPE = 'BASE TABLE'
ORDER BY TABLE_NAME;


USE GocDanSinh;
GO

SELECT
    t.name AS [TenBang],
    SUM(p.rows) AS [SoDong]
FROM sys.tables AS t
INNER JOIN sys.partitions AS p
    ON t.object_id = p.object_id
WHERE p.index_id IN (0, 1)
GROUP BY t.name
ORDER BY [SoDong] DESC, [TenBang];


USE GocDanSinh;
GO

SELECT 'knowledge_item' AS [TenBang], COUNT(*) AS [SoDong]
FROM dbo.knowledge_item

UNION ALL

SELECT 'knowledge_version', COUNT(*)
FROM dbo.knowledge_version

UNION ALL

SELECT 'content_document', COUNT(*)
FROM dbo.content_document

UNION ALL

SELECT 'moderation_event', COUNT(*)
FROM dbo.moderation_event;



--3--
USE GocDanSinh;
GO

SELECT * FROM dbo.knowledge_item;
SELECT * FROM dbo.knowledge_version;


--4--

USE GocDanSinh;
GO

SELECT
    COLUMN_NAME,
    DATA_TYPE
FROM INFORMATION_SCHEMA.COLUMNS
WHERE TABLE_NAME = 'knowledge_version'
ORDER BY ORDINAL_POSITION;


--5 Kiểm tra hệ thống đang lấy nguồn từ đâu --


USE GocDanSinh;
GO

SELECT TOP (20) * FROM dbo.source;

SELECT TOP (20) * FROM dbo.legal_document;

SELECT TOP (20) * FROM dbo.source_snapshot;


----


SELECT DB_NAME() AS current_database;

SELECT
    name AS database_name,
    state_desc
FROM sys.databases
WHERE name = N'GocDanSinh';

USE GocDanSinh;

SELECT
    OBJECT_ID(N'dbo.auth_credential', N'U') AS auth_credential_id;

SELECT
    TABLE_SCHEMA,
    TABLE_NAME
FROM INFORMATION_SCHEMA.TABLES
WHERE TABLE_NAME LIKE '%auth%';


----


USE [GocDanSinh];
GO

SELECT DB_NAME() AS CurrentDatabase;

SELECT
    OBJECT_ID(N'dbo.app_user', N'U') AS app_user,
    OBJECT_ID(N'dbo.user_role', N'U') AS user_role,
    OBJECT_ID(N'dbo.knowledge_version', N'U') AS knowledge_version,
    OBJECT_ID(N'dbo.auth_credential', N'U') AS auth_credential,
    OBJECT_ID(N'dbo.auth_session', N'U') AS auth_session;



USE [GocDanSinh];
GO

SELECT
    IIF(OBJECT_ID(N'dbo.auth_credential', N'U') IS NOT NULL,
        'PASS', 'MISSING') AS Credential,
    IIF(OBJECT_ID(N'dbo.auth_session', N'U') IS NOT NULL,
        'PASS', 'MISSING') AS Session;