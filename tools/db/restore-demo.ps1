param(
  [Parameter(Mandatory=$false)]
  [string]$BackupFile,
  [string]$Server = 'localhost',
  [string]$TargetDatabase = 'GocDanSinh_Demo',
  [string]$BackupDir = (Join-Path $PSScriptRoot '..\..\backups\demo'),
  [switch]$DryRun
)

$ErrorActionPreference = 'Stop'
if ($TargetDatabase -eq 'GocDanSinh' -or $TargetDatabase -eq 'master') {
  throw "Tu choi khoi phuc vao CSDL '$TargetDatabase'. Chi khoi phuc vao GocDanSinh_Demo."
}

if (-not $BackupFile) {
  $resolvedDir = [System.IO.Path]::GetFullPath($BackupDir)
  $latest = Get-ChildItem -Path $resolvedDir -Filter "${TargetDatabase}_*.bak" -ErrorAction SilentlyContinue |
    Sort-Object LastWriteTime -Descending | Select-Object -First 1
  if (-not $latest) {
    throw "Khong tim thay file .bak trong $resolvedDir."
  }
  $BackupFile = $latest.FullName
}

$BackupFile = [System.IO.Path]::GetFullPath($BackupFile)
$sql = @"
IF DB_ID(N'$TargetDatabase') IS NOT NULL
BEGIN
  ALTER DATABASE [$TargetDatabase] SET SINGLE_USER WITH ROLLBACK IMMEDIATE;
END
RESTORE DATABASE [$TargetDatabase]
FROM DISK = N'$BackupFile'
WITH REPLACE, RECOVERY;
ALTER DATABASE [$TargetDatabase] SET MULTI_USER;
SELECT DB_NAME() AS db_name, COUNT(*) AS domain_count FROM [$TargetDatabase].dbo.domain;
"@

if ($DryRun) {
  Write-Output "[DRY-RUN] BackupFile: $BackupFile"
  Write-Output "[DRY-RUN] TargetDatabase: $TargetDatabase"
  Write-Output $sql
  exit 0
}

if (-not (Test-Path $BackupFile)) {
  throw "Khong tim thay file sao luu: $BackupFile"
}

sqlcmd -S $Server -E -b -Q $sql
if ($LASTEXITCODE -ne 0) {
  throw "Khoi phuc $TargetDatabase that bai (exit $LASTEXITCODE)."
}

Write-Output "KHOI PHUC THU THANH CONG: $TargetDatabase tu $BackupFile"
