param(
  [string]$Server = 'localhost',
  [string]$Database = 'GocDanSinh_Demo',
  [string]$BackupDir = (Join-Path $PSScriptRoot '..\..\backups\demo'),
  [int]$KeepDays = 14,
  [switch]$DryRun
)

$ErrorActionPreference = 'Stop'
if ($Database -eq 'GocDanSinh') {
  throw 'Khong dung script nay de ghi de quy trinh sao luu DB chinh GocDanSinh; chi dung cho GocDanSinh_Demo.'
}

$resolvedDir = [System.IO.Path]::GetFullPath($BackupDir)
$stamp = Get-Date -Format 'yyyyMMdd_HHmmss'
$bakFile = Join-Path $resolvedDir "${Database}_${stamp}.bak"

$sql = @"
BACKUP DATABASE [$Database]
TO DISK = N'$bakFile'
WITH COPY_ONLY, CHECKSUM, INIT, NAME = N'$Database Daily Backup $stamp';
"@

if ($DryRun) {
  Write-Output "[DRY-RUN] Backup directory: $resolvedDir"
  Write-Output "[DRY-RUN] Target file: $bakFile"
  Write-Output $sql
  exit 0
}

New-Item -ItemType Directory -Force -Path $resolvedDir | Out-Null
sqlcmd -S $Server -E -b -Q $sql
if ($LASTEXITCODE -ne 0) {
  throw "Sao luu $Database that bai (exit $LASTEXITCODE)."
}

$cutoff = (Get-Date).AddDays(-$KeepDays)
Get-ChildItem -Path $resolvedDir -Filter "${Database}_*.bak" |
  Where-Object { $_.LastWriteTime -lt $cutoff } |
  Remove-Item -Force

Write-Output "SAO LUU THANH CONG: $bakFile"
