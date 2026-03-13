@echo off
title MegaDealsTelugu — Deploy
color 0A
echo.
echo ============================================
echo   MegaDealsTelugu — Production Deploy
echo ============================================
cd /d "C:\Users\HP\OneDrive\Desktop\Telegram\megadealstelugu"

echo.
echo [1/3] Cleaning old build...
if exist "out" rmdir /s /q out
echo       Done.

echo.
echo [2/3] Building for production...
call npm run build
if %errorlevel% neq 0 (
  echo.
  echo *** BUILD FAILED. Fix the errors above and try again. ***
  pause
  exit /b 1
)

echo.
echo [3/3] Deploying to Firebase Hosting...
call firebase deploy --only hosting --project=telegram-6d3f0
if %errorlevel% neq 0 (
  echo.
  echo *** DEPLOY FAILED. You may need to run: firebase login ***
  pause
  exit /b 1
)

echo.
echo ============================================
echo   SUCCESS! Live at:
echo   https://megadealstelugu.web.app
echo   https://megadealstelugu.web.app/admin
echo ============================================
echo.
echo REMINDER: If this is your first deploy after
echo the security update, run this to set yourself
echo as admin in Firestore:
echo.
echo   node scripts/set-admin.js
echo.
echo (Edit the script with your UID first!)
echo ============================================
pause
