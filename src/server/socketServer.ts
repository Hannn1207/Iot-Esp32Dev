import fs from 'fs';
import path from 'path';
import { createServer } from 'http';
import { Server } from 'socket.io';
import mqtt from 'mqtt';

// 1. Load environment variables manually for standalone compatibility
try {
  const envPath = path.resolve(process.cwd(), '.env');
  if (fs.existsSync(envPath)) {
    const envConfig = fs.readFileSync(envPath, 'utf-8');
    for (const line of envConfig.split('\n')) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const index = trimmed.indexOf('=');
      if (index > 0) {
        const key = trimmed.substring(0, index).trim();
        let value = trimmed.substring(index + 1).trim();
        if (value.startsWith('"') && value.endsWith('"')) {
          value = value.substring(1, value.length - 1);
        } else if (value.startsWith("'") && value.endsWith("'")) {
          value = value.substring(1, value.length - 1);
        }
        process.env[key] = value;
      }
    }
  }
} catch (err) {
  console.error('[Socket Server] Failed to load .env file manually:', err);
}

const socketPort = 3001;
const brokerUrl = process.env.MQTT_TCP_BROKER_URL || 'mqtt://localhost:1884';
const topic = process.env.MQTT_TOPIC || 'monitoring/data';

console.log('==================================================');
console.log('            SOCKET.IO REAL-TIME BRIDGE            ');
console.log('==================================================');
console.log(`Target Socket.io Port: ${socketPort}`);
console.log(`Target MQTT Broker:    ${brokerUrl}`);
console.log(`Target MQTT Topic:     ${topic}`);

// Create HTTP server for Socket.io
const httpServer = createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/plain' });
  res.end('Socket.io bridge server is running.\n');
});

const io = new Server(httpServer, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
});

let lastMqttMessageTime = 0;
let dummyIntervalId: NodeJS.Timeout | null = null;

// Generate dummy telemetry points to ensure chart is always real-time
function startDummyDataLoop() {
  if (dummyIntervalId) return;
  console.log('[Socket Server] Starting simulated data fallback (MQTT inactive/offline)...');
  
  let temp = 27.5;
  let noise = 62;

  dummyIntervalId = setInterval(() => {
    // Only send dummy data if we haven't seen MQTT data in the last 8 seconds
    const elapsed = Date.now() - lastMqttMessageTime;
    if (lastMqttMessageTime > 0 && elapsed < 8000) {
      return;
    }

    temp = Math.max(22, Math.min(42, temp + (Math.random() - 0.5) * 1.2));
    noise = Math.max(45, Math.min(95, Math.round(noise + (Math.random() - 0.5) * 10)));

    const payload = {
      deviceId: 'ESP32-SIMULATED',
      temperature: parseFloat(temp.toFixed(1)),
      sound: noise,
      timestamp: new Date().toISOString(),
      isSimulated: true,
    };

    io.emit('sensor:update', payload);
  }, 3000);
}

function stopDummyDataLoop() {
  if (dummyIntervalId) {
    console.log('[Socket Server] Stopping simulated data fallback, switching to MQTT source.');
    clearInterval(dummyIntervalId);
    dummyIntervalId = null;
  }
}

// 2. Connect to MQTT Broker
const mqttClient = mqtt.connect(brokerUrl, {
  clientId: 'socket_bridge_' + Math.random().toString(16).substring(2, 10),
  reconnectPeriod: 5000,
});

mqttClient.on('connect', () => {
  console.log('[Socket Server] Connected to MQTT broker successfully.');
  mqttClient.subscribe(topic, (err) => {
    if (err) console.error('[Socket Server] Sub error:', err);
    else console.log(`[Socket Server] Subscribed to topic: ${topic}`);
  });
});

mqttClient.on('message', (receivedTopic, message) => {
  if (receivedTopic !== topic) return;

  try {
    const rawPayload = message.toString();
    const payload = JSON.parse(rawPayload);

    lastMqttMessageTime = Date.now();
    stopDummyDataLoop();

    // Broadcast message to all connected clients
    io.emit('sensor:update', {
      ...payload,
      isSimulated: false,
    });
  } catch (err) {
    console.error('[Socket Server] Error parsing payload:', err);
  }
});

mqttClient.on('error', (err) => {
  console.error('[Socket Server] MQTT Connection Error:', err.message);
  startDummyDataLoop();
});

mqttClient.on('offline', () => {
  console.warn('[Socket Server] MQTT Broker went offline.');
  startDummyDataLoop();
});

// Start checking / emitting dummy data immediately
startDummyDataLoop();

io.on('connection', (socket) => {
  console.log(`🔌 Client connected: ${socket.id} (total connections: ${io.engine.clientsCount})`);
  
  socket.on('disconnect', () => {
    console.log(`🔌 Client disconnected: ${socket.id}`);
  });
});

httpServer.on('error', (err: any) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`\n❌ [Socket Server] Port ${socketPort} is already in use by another process!`);
    console.error(`   Please make sure to close any existing node or server processes using port ${socketPort} and try again.`);
  } else {
    console.error('❌ [Socket Server] HTTP Server error occurred:', err);
  }
});

httpServer.listen(socketPort, () => {
  console.log(`🚀 Socket.io Server listening on http://localhost:${socketPort}`);
});
