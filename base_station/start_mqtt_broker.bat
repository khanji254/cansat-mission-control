@echo off
echo Starting Local MQTT Broker for CanSat Testing
echo ============================================
echo.

REM Check if mosquitto is installed
where mosquitto >nul 2>nul
if %errorlevel% neq 0 (
    echo [ERROR] Mosquitto MQTT broker not found!
    echo.
    echo Please install Mosquitto:
    echo 1. Download from: https://mosquitto.org/download/
    echo 2. Or use Chocolatey: choco install mosquitto
    echo 3. Or use Docker: docker run -it -p 1883:1883 eclipse-mosquitto
    echo.
    pause
    exit /b 1
)

echo [INFO] Starting Mosquitto MQTT broker on all interfaces (0.0.0.0:1883)
echo [INFO] This allows ESP32 to connect from the network
echo [INFO] Press Ctrl+C to stop the broker
echo.

REM Start mosquitto with configuration file
mosquitto -c mosquitto.conf -v
