@echo off
chcp 65001 >nul
cd /d "%~dp0.."

set "CF_BIN=cloudflared"
where cloudflared >nul 2>&1
if errorlevel 1 (
  if exist "C:\Program Files (x86)\cloudflared\cloudflared.exe" (
    set "CF_BIN=C:\Program Files (x86)\cloudflared\cloudflared.exe"
  ) else if exist "C:\Program Files\cloudflared\cloudflared.exe" (
    set "CF_BIN=C:\Program Files\cloudflared\cloudflared.exe"
  ) else (
    echo Khong tim thay cloudflared. Hay cai dat bang: winget install Cloudflare.cloudflared
    pause
    exit /b 1
  )
)

echo [1/2] Kiem tra Backend Goc Dan Sinh tai http://127.0.0.1:3001 ...
powershell -NoProfile -Command "try { $r = Invoke-WebRequest -Uri 'http://127.0.0.1:3001/api/health' -UseBasicParsing -TimeoutSec 2; if ($r.StatusCode -eq 200) { exit 0 } else { exit 1 } } catch { exit 1 }"
if errorlevel 1 (
  echo Backend chua chay. Dang khoi dong Backend Goc Dan Sinh...
  if not exist "dist\main.js" (
    call npm run build
  )
  start "GocDanSinh Backend" cmd /k "cd /d "%~dp0.." && node dist\main.js"
  echo Dang cho Backend ket noi SQL Server (5 giay)...
  timeout /t 5 /nobreak >nul
) else (
  echo Backend dang chay san.
)

echo.
echo [2/2] Dang tao link online tam thoi (HTTPS) bang Cloudflare Tunnel...
echo ============================================================================
echo  LUU Y:
echo   - Copy duong link dang https://xxxx.trycloudflare.com hien ra ben duoi.
echo   - Link nay chay Y HET local (co du SQL Server, Dang nhap, Admin, Tro ly AI).
echo   - GIU NGUYEN cua so nay trong luc demo. Dong cua so = tat link ngay lap tuc.
echo ============================================================================
echo.
"%CF_BIN%" tunnel --url http://127.0.0.1:3001
pause
