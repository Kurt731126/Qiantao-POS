[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$Host.UI.RawUI.WindowTitle = "千淘 POS 系統"

Write-Host ""
Write-Host "  ========================================" -ForegroundColor Cyan
Write-Host "       千淘 POS 系統 啟動中...           " -ForegroundColor Yellow
Write-Host "  ========================================" -ForegroundColor Cyan
Write-Host ""

# 切換到腳本所在目錄
Set-Location $PSScriptRoot

# 檢查 node_modules 是否存在
if (-not (Test-Path "node_modules")) {
    Write-Host "  [0/2] 正在安裝依賴套件 (npm install)..." -ForegroundColor Magenta
    npm install
    Write-Host ""
}

# 啟動開發伺服器
Write-Host "  [1/2] 正在啟動開發伺服器..." -ForegroundColor Green
$devProcess = Start-Process -FilePath "cmd.exe" -ArgumentList "/c npm run dev" -PassThru -WindowStyle Normal

# 等待伺服器啟動
Write-Host "  [2/2] 等待伺服器啟動後開啟瀏覽器..." -ForegroundColor Green
Start-Sleep -Seconds 4

# 開啟瀏覽器
Start-Process "http://localhost:5173/"

Write-Host ""
Write-Host "  ✅ POS 系統已啟動！" -ForegroundColor Green
Write-Host "     網址：http://localhost:5173/" -ForegroundColor White
Write-Host ""
Write-Host "  若要關閉系統，請關閉開發伺服器的命令列視窗。" -ForegroundColor DarkGray
Write-Host "  ========================================" -ForegroundColor Cyan
Write-Host ""

Start-Sleep -Seconds 5
