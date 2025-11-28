<#
Create a delivery zip of the project, excluding node_modules, .git and large runtime folders.
Usage:
  powershell -ExecutionPolicy Bypass -File .\scripts\create_delivery_zip.ps1 -OutFile ..\smart-meeting-room-delivery.zip
If you want to include the archived docs, run the cleanup script first.
#>
param(
    [string]$OutFile = '..\smart-meeting-room-delivery.zip'
)

$root = Get-Location
$exclude = @('.git','node_modules','backend\node_modules','dist','build','postgres_data')

Write-Host "Creating zip: $OutFile" -ForegroundColor Cyan
if(Test-Path -LiteralPath $OutFile){
    Write-Host "Removing previous zip: $OutFile" -ForegroundColor Yellow
    Remove-Item -LiteralPath $OutFile -Force
}

$items = Get-ChildItem -Path $root -Force | Where-Object {
    $n = $_.Name
    -not ($exclude -contains $n)
}

# Use System.IO.Compression.ZipFile (available in Windows PowerShell 5.1)
Add-Type -AssemblyName System.IO.Compression.FileSystem

function Add-ToZip($zipPath, $sourcePath, $entryName){
    [System.IO.Compression.ZipFile]::CreateFromDirectory($sourcePath, $zipPath)
}

# Simpler approach — create a temp folder, copy allowed files, zip that folder, then remove temp
$temp = Join-Path $root '._delivery_temp'
if(Test-Path $temp){ Remove-Item -LiteralPath $temp -Recurse -Force }
New-Item -Path $temp -ItemType Directory | Out-Null

foreach($it in $items){
    $dest = Join-Path $temp $it.Name
    if($it.PSIsContainer){
        Copy-Item -LiteralPath $it.FullName -Destination $dest -Recurse -Force
    } else {
        Copy-Item -LiteralPath $it.FullName -Destination $dest -Force
    }
}

[string]$outFull = [System.IO.Path]::GetFullPath((Join-Path $root $OutFile))
[System.IO.Compression.ZipFile]::CreateFromDirectory($temp, $outFull)

# cleanup temp
Remove-Item -LiteralPath $temp -Recurse -Force
Write-Host "Created delivery zip: $outFull" -ForegroundColor Green
