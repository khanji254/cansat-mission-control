#!/bin/bash

echo "🚀 Starting CanSat Mission Control Dashboard"
echo "=========================================="

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js first."
    exit 1
fi

# Check if npm is installed
if ! command -v npm &> /dev/null; then
    echo "❌ npm is not installed. Please install npm first."
    exit 1
fi

echo "📦 Installing bridge dependencies..."
if [ ! -d "node_modules" ]; then
    npm install
fi

echo "📦 Installing React app dependencies..."
cd cansat-dashboard
if [ ! -d "node_modules" ]; then
    npm install
fi
cd ..

echo "🌉 Starting MQTT-WebSocket bridge..."
# Start the bridge in background
npm start &
BRIDGE_PID=$!

# Wait a bit for the bridge to start
sleep 3

echo "🎯 Starting React dashboard..."
cd cansat-dashboard
npm run dev &
REACT_PID=$!

echo ""
echo "✅ CanSat Mission Control is now running!"
echo "📡 MQTT Bridge: ws://localhost:9001"
echo "🌐 Dashboard: http://localhost:3000"
echo ""
echo "Press Ctrl+C to stop all services"

# Function to cleanup on exit
cleanup() {
    echo ""
    echo "🛑 Stopping services..."
    kill $BRIDGE_PID 2>/dev/null
    kill $REACT_PID 2>/dev/null
    echo "✅ All services stopped"
    exit 0
}

# Set trap to catch Ctrl+C
trap cleanup SIGINT

# Wait for processes
wait
