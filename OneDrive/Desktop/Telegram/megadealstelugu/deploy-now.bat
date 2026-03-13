@echo off
title Deploying...
cd /d "C:\Users\HP\OneDrive\Desktop\Telegram\megadealstelugu"
firebase deploy --only hosting --project=telegram-6d3f0
echo.
echo ✅ DONE! Visit: https://megadealstelugu.web.app
pause
