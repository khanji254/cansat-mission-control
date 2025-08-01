const mqtt = require('mqtt');
const WebSocket = require('ws');
const http = require('http');

// Configuration
const MQTT_BROKER = 'mqtt://192.168.100.251:1883';
const WEBSOCKET_PORT = 9001;

console.log('🚀 Starting CanSat MQTT-WebSocket Bridge');
console.log('====================================');

// Create HTTP server
const server = http.createServer();

// Create WebSocket server
const wss = new WebSocket.Server({ 
  server,
  path: '/',
  perMessageDeflate: false
});

// MQTT Client
let mqttClient;
let isConnectedToMQTT = false;

// WebSocket clients
const clients = new Set();

// Connect to MQTT broker
function connectToMQTT() {
  console.log(`📡 Connecting to MQTT broker: ${MQTT_BROKER}`);
  
  mqttClient = mqtt.connect(MQTT_BROKER, {
    keepalive: 60,
    clean: true,
    reconnectPeriod: 5000,
    clientId: `bridge_${Math.random().toString(16).substr(2, 8)}`
  });

  mqttClient.on('connect', () => {
    console.log('✅ Connected to MQTT broker');
    isConnectedToMQTT = true;
    
    // Subscribe to CanSat telemetry
    mqttClient.subscribe('CANSAT_001/telemetry', (err) => {
      if (err) {
        console.error('❌ MQTT subscription error:', err);
      } else {
        console.log('📬 Subscribed to CANSAT_001/telemetry');
      }
    });
  });

  mqttClient.on('message', (topic, message) => {
    console.log(`📩 MQTT message received on ${topic}:`, message.toString().substring(0, 100) + '...');
    
    // Broadcast to all WebSocket clients
    const messageStr = message.toString();
    clients.forEach(client => {
      if (client.readyState === WebSocket.OPEN) {
        try {
          client.send(messageStr);
        } catch (error) {
          console.error('❌ Error sending to WebSocket client:', error);
        }
      }
    });
  });

  mqttClient.on('error', (error) => {
    console.error('❌ MQTT connection error:', error);
    isConnectedToMQTT = false;
  });

  mqttClient.on('offline', () => {
    console.log('⚠️  MQTT client offline');
    isConnectedToMQTT = false;
  });

  mqttClient.on('reconnect', () => {
    console.log('🔄 MQTT client reconnecting...');
  });
}

// WebSocket server handlers
wss.on('connection', (ws, req) => {
  console.log(`🔌 New WebSocket client connected from ${req.socket.remoteAddress}`);
  clients.add(ws);
  
  // Send connection status
  ws.send(JSON.stringify({
    type: 'status',
    mqttConnected: isConnectedToMQTT,
    message: 'Connected to CanSat bridge'
  }));

  ws.on('message', (message) => {
    try {
      const data = JSON.parse(message);
      console.log('📨 WebSocket message received:', data);
      
      // Handle different message types
      if (data.type === 'subscribe' && data.topic) {
        mqttClient?.subscribe(data.topic, (err) => {
          if (err) {
            console.error(`❌ Failed to subscribe to ${data.topic}:`, err);
          } else {
            console.log(`📬 Subscribed to ${data.topic}`);
          }
        });
      }
    } catch (error) {
      console.error('❌ Error parsing WebSocket message:', error);
    }
  });

  ws.on('close', () => {
    console.log('🔌 WebSocket client disconnected');
    clients.delete(ws);
  });

  ws.on('error', (error) => {
    console.error('❌ WebSocket error:', error);
    clients.delete(ws);
  });
});

wss.on('error', (error) => {
  console.error('❌ WebSocket server error:', error);
});

// Start the server
server.listen(WEBSOCKET_PORT, '0.0.0.0', () => {
  console.log(`🌐 WebSocket server listening on port ${WEBSOCKET_PORT}`);
  console.log(`📡 Bridge URL: ws://localhost:${WEBSOCKET_PORT}`);
  console.log('🎯 Ready to bridge MQTT telemetry to WebSocket clients');
  
  // Connect to MQTT after server is ready
  connectToMQTT();
});

// Handle graceful shutdown
process.on('SIGINT', () => {
  console.log('\n🛑 Shutting down bridge...');
  
  // Close all WebSocket connections
  clients.forEach(client => {
    client.close();
  });
  
  // Close MQTT connection
  if (mqttClient) {
    mqttClient.end();
  }
  
  // Close WebSocket server
  wss.close(() => {
    server.close(() => {
      console.log('✅ Bridge shut down gracefully');
      process.exit(0);
    });
  });
});

// Demo data generator for testing (when MQTT is not available)
let demoInterval;

function startDemoData() {
  if (clients.size > 0 && !isConnectedToMQTT) {
    console.log('🎭 Starting demo data (MQTT not connected)');
    
    demoInterval = setInterval(() => {
      const demoTelemetry = {
        i: 'CANSAT_001',
        t: Date.now(),
        td: (20 + Math.random() * 10).toFixed(1),
        h: Math.floor(40 + Math.random() * 40),
        tb: (20 + Math.random() * 10).toFixed(1),
        tm: (18 + Math.random() * 8).toFixed(1),
        p: Math.floor(850 + Math.random() * 20),
        a: Math.floor(1400 + Math.random() * 50),
        ax: (Math.random() * 0.2 - 0.1).toFixed(2),
        ay: (Math.random() * 0.2 - 0.1).toFixed(2),
        az: (0.9 + Math.random() * 0.2).toFixed(2),
        gx: Math.floor(Math.random() * 10 - 5),
        gy: Math.floor(Math.random() * 10 - 5),
        gz: Math.floor(Math.random() * 10 - 5),
        r: Math.floor(-60 + Math.random() * 20),
        m: 251
      };
      
      const message = JSON.stringify(demoTelemetry);
      clients.forEach(client => {
        if (client.readyState === WebSocket.OPEN) {
          client.send(message);
        }
      });
    }, 3000);
  }
}

function stopDemoData() {
  if (demoInterval) {
    clearInterval(demoInterval);
    demoInterval = null;
    console.log('🛑 Demo data stopped');
  }
}

// Monitor client connections for demo data
setInterval(() => {
  if (clients.size > 0 && !demoInterval) {
    console.log(`🎭 Starting demo data for ${clients.size} clients`);
    startDemoData();
  } else if (clients.size === 0 && demoInterval) {
    stopDemoData();
  }
}, 2000);

// Start demo data immediately for testing
setTimeout(() => {
  if (!demoInterval) {
    console.log('🎭 Starting demo data for testing');
    startDemoData();
  }
}, 3000);
