@echo off
:: Petalio Blossom - allow phone (Wi-Fi / Hotspot) to reach the backend without USB.
:: Double-click this file and press "Yes" on the Windows permission prompt.
net session >nul 2>&1
if %errorlevel% neq 0 (
    powershell -NoProfile -Command "Start-Process -FilePath '%~f0' -Verb RunAs"
    exit /b
)
netsh advfirewall firewall delete rule name="Petalio Blossom Backend 5000" >nul 2>&1
netsh advfirewall firewall delete rule name="Petalio Blossom Web 5173" >nul 2>&1
netsh advfirewall firewall delete rule name="Petalio Blossom Ping" >nul 2>&1
netsh advfirewall firewall add rule name="Petalio Blossom Backend 5000" dir=in action=allow protocol=TCP localport=5000 profile=any
netsh advfirewall firewall add rule name="Petalio Blossom Web 5173" dir=in action=allow protocol=TCP localport=5173 profile=any
netsh advfirewall firewall add rule name="Petalio Blossom Ping" dir=in action=allow protocol=icmpv4:8,any profile=any
echo.
echo Done! Phone can now connect to the backend over Wi-Fi / Hotspot.
pause
