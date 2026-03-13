@echo off
echo ========================================
echo   Fixing Favicon for MegaDealsTelugu
echo ========================================

cd /d "C:\Users\HP\OneDrive\Desktop\Telegram\megadealstelugu"

echo Step 1: Installing sharp for favicon...
npm install sharp 2>nul

echo Step 2: Creating proper favicon from logo...
node -e "
const sharp = require('sharp');
const fs = require('fs');

// We'll use the PNG as favicon directly via HTML link tag approach
fs.copyFileSync('public/logo.png', 'public/favicon.png');
console.log('Logo copied as favicon.png');
"

echo Step 3: Building project...
npm run build

echo Step 4: Copying favicon to out folder...
copy /Y "public\favicon.ico" "out\favicon.ico"
copy /Y "public\logo.png" "out\logo.png"
copy /Y "public\logo-192.png" "out\logo-192.png"

echo Step 5: Deploying to Firebase...
firebase deploy --only hosting

echo ========================================
echo   DONE! Check your website now!
echo ========================================
pause
