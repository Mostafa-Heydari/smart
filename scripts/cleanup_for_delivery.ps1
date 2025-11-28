# Safe cleanup for delivery
# Usage: run from project root in PowerShell: `.	ools\cleanup_for_delivery.ps1` or `powershell -ExecutionPolicy Bypass -File .\scripts\cleanup_for_delivery.ps1`
# This script will move non-essential .md files into `archived_docs_removed_for_delivery` directory.
# It is non-destructive: files are moved (not deleted). Please review the whitelist and adjust as needed.

param(
    [switch]$WhatIfMode
)

$root = Get-Location
$dest = Join-Path -Path $root -ChildPath 'archived_docs_removed_for_delivery'
if(-not (Test-Path -LiteralPath $dest)){
    New-Item -Path $dest -ItemType Directory | Out-Null
}

$whitelist = @(
    'README.md',
    'START_QUICK.md',
    'DOCKER_SETUP.md',
    'DEPLOYMENT_LOCAL.md',
    'FINAL_DELIVERY.md',
    'DOCS_INDEX.md',
    'START_HERE.md',
    'API_DOCUMENTATION.md'
)

Write-Host "Scanning for .md files in $root (whitelist kept):" -ForegroundColor Cyan
$all = Get-ChildItem -Path $root -Filter '*.md' -File -Recurse
foreach($f in $all){
    # only consider files at repo root or first-level docs (you can adjust recursion rules)
    $relative = $f.FullName.Substring($root.Path.Length).TrimStart('\')
    if($whitelist -contains $f.Name){
        Write-Host "Keeping: $relative" -ForegroundColor Green
        continue
    }
    # Do not move files that are inside .git, node_modules, backend/node_modules, or scripts folder
    if($relative -match "^\.git\\|^node_modules\\|^backend\\node_modules\\|^scripts\\"){
        Write-Host "Skipping (special folder): $relative" -ForegroundColor Yellow
        continue
    }
    $target = Join-Path -Path $dest -ChildPath $f.Name
    if($WhatIfMode){
        Write-Host "Would move: $relative -> $target"
    } else {
        Move-Item -LiteralPath $f.FullName -Destination $target -Force
        Write-Host "Moved: $relative -> $dest"
    }
}

Write-Host "Cleanup script finished." -ForegroundColor Cyan
