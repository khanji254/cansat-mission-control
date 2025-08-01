@echo off
echo Configuring Windows Firewall for CanSat MQTT
echo ============================================
echo.

echo [INFO] Adding firewall rule to allow MQTT connections on port 1883...

REM Add inbound rule for MQTT
netsh advfirewall firewall add rule name="MQTT CanSat Inbound" dir=in action=allow protocol=TCP localport=1883 profile=any

REM Add outbound rule for MQTT
netsh advfirewall firewall add rule name="MQTT CanSat Outbound" dir=out action=allow protocol=TCP localport=1883 profile=any

echo.
echo [SUCCESS] Firewall rules added successfully!
echo [INFO] MQTT port 1883 is now accessible from the network
echo.

pause
