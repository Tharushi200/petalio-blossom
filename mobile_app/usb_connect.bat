@echo off
title Petalio Blossom - USB Port Forwarding
echo ========================================================
echo  🌸 Petalio Blossom - Android USB Reverse Port
echo  Forwarding Port 5001 from Phone to Laptop over USB...
echo ========================================================
"C:\Android\platform-tools\adb.exe" reverse tcp:5001 tcp:5001
echo.
echo If your phone is connected with USB Debugging enabled,
echo port 5001 is now accessible directly at http://127.0.0.1:5001 !
echo.
pause

