@echo off
echo Starting CanSat Base Station
echo ============================
echo.

REM Check if Python is installed
python --version >nul 2>nul
if %errorlevel% neq 0 (
    echo [ERROR] Python not found!
    echo Please install Python 3.x first.
    pause
    exit /b 1
)

REM Check if required packages are installed
echo [INFO] Checking Python dependencies...
python -c "import paho.mqtt.client" 2>nul
if %errorlevel% neq 0 (
    echo [INFO] Installing required packages...
    pip install paho-mqtt
)

echo [INFO] Starting CanSat Base Station...
echo [INFO] Make sure MQTT broker is running first!
echo.

REM Run the base station
python mqtt_subscriber.py

pause
