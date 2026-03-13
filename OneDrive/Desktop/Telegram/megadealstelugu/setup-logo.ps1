# setup-logo.ps1
# Run this script to copy your logo into the project
# Right-click -> Run with PowerShell  OR  run: .\setup-logo.ps1

$publicDir = "$PSScriptRoot\public"
$logoDestination = "$publicDir\logo.png"
$faviconDestination = "$publicDir\favicon.ico"
$logo192Destination = "$publicDir\logo-192.png"

# Create public dir if it doesn't exist
if (!(Test-Path $publicDir)) {
    New-Item -ItemType Directory -Path $publicDir | Out-Null
    Write-Host "Created public/ folder" -ForegroundColor Green
}

Write-Host ""
Write-Host "=== MegaDealsTelugu Logo Setup ===" -ForegroundColor Cyan
Write-Host ""

# Look for the logo in common locations
$searchPaths = @(
    "$env:USERPROFILE\Downloads\*.png",
    "$env:USERPROFILE\Desktop\*.png",
    "$env:USERPROFILE\Pictures\*.png",
    "$PSScriptRoot\*.png"
)

Write-Host "Looking for your logo file..." -ForegroundColor Yellow

# Open file picker dialog
Add-Type -AssemblyName System.Windows.Forms
$dialog = New-Object System.Windows.Forms.OpenFileDialog
$dialog.Title = "Select your MegaDealsTelugu Logo (PNG file)"
$dialog.Filter = "Image files (*.png;*.jpg;*.jpeg)|*.png;*.jpg;*.jpeg"
$dialog.InitialDirectory = "$env:USERPROFILE\Downloads"

Write-Host ""
Write-Host "A file picker will open. Select your logo PNG file." -ForegroundColor Cyan
Write-Host ""

$result = $dialog.ShowDialog()

if ($result -eq "OK") {
    $selectedFile = $dialog.FileName
    Write-Host "Selected: $selectedFile" -ForegroundColor Green
    
    # Copy as logo.png
    Copy-Item -Path $selectedFile -Destination $logoDestination -Force
    Write-Host "Copied -> public\logo.png" -ForegroundColor Green
    
    # Also copy as favicon (will be small but works)
    Copy-Item -Path $selectedFile -Destination $logo192Destination -Force
    Write-Host "Copied -> public\logo-192.png" -ForegroundColor Green
    
    # Create a simple favicon.ico copy  
    Copy-Item -Path $selectedFile -Destination "$publicDir\favicon-temp.png" -Force
    Write-Host "Copied -> public\favicon-temp.png" -ForegroundColor Green

    Write-Host ""
    Write-Host "SUCCESS! Logo files are ready in public/ folder" -ForegroundColor Green
    Write-Host ""
    Write-Host "Now run these commands:" -ForegroundColor Cyan
    Write-Host "  npm run build" -ForegroundColor White
    Write-Host "  npm run deploy" -ForegroundColor White
    Write-Host ""
} else {
    Write-Host ""
    Write-Host "No file selected. Please manually copy your logo to:" -ForegroundColor Yellow
    Write-Host "  $logoDestination" -ForegroundColor White
    Write-Host ""
    # Open the public folder
    Start-Process explorer.exe $publicDir
    Write-Host "Opened public/ folder in Explorer for you!" -ForegroundColor Green
}

Write-Host "Press any key to exit..."
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
