@echo off
echo 🚀 Starting CanSat Mission Control Dashboard
echo ==========================================

REM Check if Node.js is installed
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Node.js is not installed. Please install Node.js first.
    pause
    exit /b 1
)

REM Check if npm is installed
npm --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ npm is not installed. Please install npm first.
    pause
    exit /b 1
)

echo 📦 Installing bridge dependencies...
if not exist "node_modules" (
    npm install
)

echo 📦 Installing React app dependencies...
cd cansat-dashboard
if not exist "node_modules" (
    npm install
)
cd ..

echo 🌉 Starting MQTT-WebSocket bridge...
start "MQTT Bridge" cmd /k "npm start"

REM Wait a bit for the bridge to start
timeout /t 3 >nul

echo 🎯 Starting React dashboard...
cd cansat-dashboard
start "React Dashboard" cmd /k "npm run dev"

echo.
echo ✅ CanSat Mission Control is now running!
echo 📡 MQTT Bridge: ws://localhost:9001
echo 🌐 Dashboard: http://localhost:3000
echo.
echo Press any key to exit...
pause >nul
echo.
echo 🔧 To stop services:
echo    - Close the terminal windows
echo    - Or press Ctrl+C in each window
echo.
echo 📝 Make sure your ESP32 CanSat is running and connected!
echo.
pause
