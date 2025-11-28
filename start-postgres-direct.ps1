# Direct PostgreSQL Start (بدون نیاز به Service)
# این اسکریپت PostgreSQL را مستقیماً راه‌اندازی می‌کند

Write-Host "🔍 جستجو برای PostgreSQL..." -ForegroundColor Cyan

# پیدا کردن مسیر PostgreSQL
$postgresPath = @(
    "C:\Program Files\PostgreSQL\17\bin\postgres.exe",
    "C:\Program Files (x86)\PostgreSQL\17\bin\postgres.exe",
    "C:\PostgreSQL\bin\postgres.exe"
) | Where-Object { Test-Path $_ } | Select-Object -First 1

if (-not $postgresPath) {
    Write-Host "❌ PostgreSQL پیدا نشد!" -ForegroundColor Red
    exit 1
}

Write-Host "✅ PostgreSQL پیدا شد: $postgresPath" -ForegroundColor Green

# پیدا کردن مسیر Data Directory
$dataDir = @(
    "C:\Program Files\PostgreSQL\17\data",
    "C:\Program Files (x86)\PostgreSQL\17\data",
    "C:\PostgreSQL\data"
) | Where-Object { Test-Path $_ } | Select-Object -First 1

if (-not $dataDir) {
    Write-Host "❌ PostgreSQL data directory پیدا نشد!" -ForegroundColor Red
    exit 1
}

Write-Host "✅ Data directory: $dataDir" -ForegroundColor Green

# بررسی PostgreSQL در حال اجرا است یا نه
$existingPostgres = Get-Process postgres -ErrorAction SilentlyContinue
if ($existingPostgres) {
    Write-Host "✅ PostgreSQL قبلاً اجرا می‌شود (PID: $($existingPostgres.Id))" -ForegroundColor Yellow
    Write-Host "پورت 5432 را بررسی می‌کنم..." -ForegroundColor Cyan
    $portCheck = netstat -ano 2>$null | findstr ":5432"
    if ($portCheck) {
        Write-Host "✅ PostgreSQL بر روی پورت 5432 listening است" -ForegroundColor Green
        exit 0
    }
}

# شروع PostgreSQL
Write-Host ""
Write-Host "🚀 در حال شروع PostgreSQL..." -ForegroundColor Blue
Write-Host "Data Directory: $dataDir" -ForegroundColor Gray

try {
    # شروع PostgreSQL بدون window جدید (خاموش و صامت)
    $process = Start-Process -FilePath $postgresPath `
        -ArgumentList "-D", "`"$dataDir`"" `
        -PassThru `
        -NoNewWindow `
        -ErrorAction Stop
    
    Write-Host "✅ PostgreSQL شروع شد (PID: $($process.Id))" -ForegroundColor Green
    
    # منتظر شروع خدمات PostgreSQL
    Write-Host "⏳ منتظر آماده شدن PostgreSQL..." -ForegroundColor Cyan
    Start-Sleep -Seconds 3
    
    # تست اتصال
    Write-Host "🔍 تست اتصال..." -ForegroundColor Cyan
    $env:PGPASSWORD = "postgres"
    
    $output = & psql -U postgres -d postgres -c "SELECT version();" 2>&1
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host "✅ اتصال موفق!" -ForegroundColor Green
        Write-Host ""
        Write-Host "📊 PostgreSQL Version:" -ForegroundColor Cyan
        $output | Select-Object -Last 1
        Write-Host ""
        Write-Host "✅ PostgreSQL آماده است!" -ForegroundColor Green
    } else {
        Write-Host "⚠️ تست اتصال ناموفق" -ForegroundColor Yellow
        Write-Host "Error: $output" -ForegroundColor Gray
    }
    
} catch {
    Write-Host "❌ خطا در شروع PostgreSQL: $_" -ForegroundColor Red
    exit 1
}

Write-Host ""
Write-Host "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━" -ForegroundColor Gray
Write-Host "✅ PostgreSQL اجرا شد و آماده است!" -ForegroundColor Green
Write-Host "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━" -ForegroundColor Gray
