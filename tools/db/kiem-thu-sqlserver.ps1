# Kiem thu bo script SQL Server (sql/01 -> 13, 16, 17, 18) tren CSDL TAM, roi xoa CSDL tam.
# KHONG dung toi CSDL that GocDanSinh. Can sqlcmd + quyen tao CSDL (Windows Authentication).
# Chay:  powershell -ExecutionPolicy Bypass -File tools/db/kiem-thu-sqlserver.ps1 [-Server localhost]
param([string]$Server = 'localhost', [switch]$KeepDatabase)
$ErrorActionPreference = 'Stop'
$Db = 'GDS_KIEM_THU_TAM'
if ($Db -eq 'GocDanSinh') { throw 'Ten CSDL kiem thu khong duoc trung CSDL that' }
$Root = Resolve-Path (Join-Path $PSScriptRoot '..\..')
$Sql = Join-Path $Root 'sql'
$Tmp = Join-Path ([IO.Path]::GetTempPath()) ('gds-kiem-thu-' + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $Tmp | Out-Null

function Invoke-Sql([string]$File, [string]$Database) {
  $sqlArgs = @('-S', $Server, '-E', '-C', '-b', '-I', '-f', '65001', '-i', $File)
  if ($Database) { $sqlArgs += @('-d', $Database) }
  $out = & sqlcmd @sqlArgs 2>&1
  if ($LASTEXITCODE -ne 0) { $out | Select-Object -Last 15 | Write-Host; throw "Loi khi chay $File" }
  return $out
}
function Copy-ForTestDb([string]$Name) {
  $text = [IO.File]::ReadAllText((Join-Path $Sql $Name), [Text.Encoding]::UTF8)
  $text = $text.Replace('[GocDanSinh]', "[$Db]").Replace("N'GocDanSinh'", "N'$Db'")
  $dest = Join-Path $Tmp $Name
  [IO.File]::WriteAllText($dest, $text, (New-Object Text.UTF8Encoding($true)))
  return $dest
}

try {
  & sqlcmd -S $Server -E -C -b -Q "IF DB_ID(N'$Db') IS NOT NULL BEGIN ALTER DATABASE [$Db] SET SINGLE_USER WITH ROLLBACK IMMEDIATE; DROP DATABASE [$Db]; END" | Out-Null
  Write-Host "Tao CSDL tam $Db ..."
  Invoke-Sql (Copy-ForTestDb '01_GocDanSinh_Tao_Bang_Va_Nap_Du_Lieu.sql') $null | Out-Null
  Invoke-Sql (Copy-ForTestDb '03_Thiet_Lap_Dang_Nhap.sql') $null | Out-Null
  Invoke-Sql (Join-Path $Sql 'tests\Kiem_Thu_00_Tai_Khoan_Gia.sql') $Db | Out-Null
  foreach ($f in '07_Nap_Tri_Thuc_MVP_Va_Lien_Ket.sql', '10_Tao_Bang_Phan_Hoi_Tro_Ly.sql', '11_Schema_Bo_Sung_RSS.sql', '12_Mo_Rong_Trang_Thai_Phan_Hoi.sql') {
    Invoke-Sql (Copy-ForTestDb $f) $null | Out-Null
  }
  Write-Host 'Chay 13_Quy_Trinh_5_Buoc_Va_Hieu_Luc.sql (2 lan de kiem tra chay lai an toan) ...'
  Invoke-Sql (Join-Path $Sql '13_Quy_Trinh_5_Buoc_Va_Hieu_Luc.sql') $Db | Out-Null
  Invoke-Sql (Join-Path $Sql '13_Quy_Trinh_5_Buoc_Va_Hieu_Luc.sql') $Db | Out-Null
  Write-Host 'Chay 16_Nhat_Ky_Tai_Khoan_Va_Quan_Tri.sql (2 lan) ...'
  Invoke-Sql (Join-Path $Sql '16_Nhat_Ky_Tai_Khoan_Va_Quan_Tri.sql') $Db | Out-Null
  Invoke-Sql (Join-Path $Sql '16_Nhat_Ky_Tai_Khoan_Va_Quan_Tri.sql') $Db | Out-Null
  Write-Host 'Chay 17_Sua_Quy_Trinh_Duyet.sql (2 lan) ...'
  Invoke-Sql (Join-Path $Sql '17_Sua_Quy_Trinh_Duyet.sql') $Db | Out-Null
  Invoke-Sql (Join-Path $Sql '17_Sua_Quy_Trinh_Duyet.sql') $Db | Out-Null
  Write-Host 'Chay 18_Luong_Duyet_Nhanh_Va_Tra_Lai.sql (2 lan) ...'
  Invoke-Sql (Join-Path $Sql '18_Luong_Duyet_Nhanh_Va_Tra_Lai.sql') $Db | Out-Null
  Invoke-Sql (Join-Path $Sql '18_Luong_Duyet_Nhanh_Va_Tra_Lai.sql') $Db | Out-Null
  $result = & sqlcmd -S $Server -E -C -I -f 65001 -W -d $Db -i (Join-Path $Sql 'tests\Kiem_Thu_13_Quy_Trinh_5_Buoc.sql') 2>&1
  $pass = @($result | Where-Object { $_ -match '^PASS' })
  $fail = @($result | Where-Object { $_ -match '^FAIL|^Msg ' })
  $pass | ForEach-Object { Write-Host $_ }
  $fail | ForEach-Object { Write-Host $_ -ForegroundColor Red }
  if ($fail.Count -gt 0) { Write-Host "KET QUA: $($fail.Count) muc FAIL"; $code = 1 }
  else { Write-Host "KET QUA: TAT CA DAT ($($pass.Count) kich ban)"; $code = 0 }
}
finally {
  if (-not $KeepDatabase) {
    & sqlcmd -S $Server -E -C -b -Q "IF DB_ID(N'$Db') IS NOT NULL BEGIN ALTER DATABASE [$Db] SET SINGLE_USER WITH ROLLBACK IMMEDIATE; DROP DATABASE [$Db]; END" | Out-Null
    Write-Host "Da xoa CSDL tam $Db"
  }
  Remove-Item -Recurse -Force $Tmp
}
exit $code
