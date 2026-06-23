import fs from 'fs';
import path from 'path';
import mqtt from 'mqtt';
import { PrismaClient } from '@prisma/client';

// 1. Load environment variables manually for standalone Node execution compatibility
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
  console.error('[MQTT Worker] Failed to load .env file manually:', err);
}

// 2. Initialize database client
const prisma = new PrismaClient();

const brokerUrl = process.env.MQTT_TCP_BROKER_URL || 'mqtt://localhost:1884';
const topic = process.env.MQTT_TOPIC || 'monitoring/data';

console.log(`[MQTT Worker] Initializing service daemon...`);
console.log(`[MQTT Worker] Target Broker URL: ${brokerUrl}`);
console.log(`[MQTT Worker] Target Topic: ${topic}`);

// 3. Connect to MQTT Broker
const client = mqtt.connect(brokerUrl, {
  clientId: 'node_worker_' + Math.random().toString(16).substring(2, 10),
  reconnectPeriod: 5000, // Wait 5s before reconnecting after disconnect
  connectTimeout: 30 * 1000,
});

// 4. Alarm Level Logic
function getAlarmStatus(temperature: number, sound: number): 'Normal' | 'Warning' | 'Danger' {
  // Danger conditions
  if (temperature > 35 || sound > 90) {
    return 'Danger';
  }
  // Warning conditions
  if (temperature > 30 || sound > 80) {
    return 'Warning';
  }
  // Normal conditions
  return 'Normal';
}

client.on('connect', () => {
  console.log('[MQTT Worker] Connected to MQTT broker successfully.');
  
  client.subscribe(topic, (err) => {
    if (err) {
      console.error(`[MQTT Worker] Failed to subscribe to topic "${topic}":`, err);
    } else {
      console.log(`[MQTT Worker] Subscribed to topic: "${topic}"`);
    }
  });
});

client.on('message', async (receivedTopic, message) => {
  if (receivedTopic !== topic) return;

  try {
    const rawPayload = message.toString();
    console.log(`[MQTT Worker] Received message on [${receivedTopic}]: ${rawPayload}`);

    const payload = JSON.parse(rawPayload);
    const { temperature, sound, deviceId, timestamp } = payload;

    if (temperature === undefined || sound === undefined || !deviceId) {
      console.warn('[MQTT Worker] Payload discarded: Missing required fields (temperature, sound, or deviceId)');
      return;
    }

    const tempVal = parseFloat(temperature);
    const soundVal = parseFloat(sound);
    
    if (isNaN(tempVal) || isNaN(soundVal)) {
      console.warn('[MQTT Worker] Payload discarded: Temperature or Sound is not a valid number');
      return;
    }

    const status = getAlarmStatus(tempVal, soundVal);

    // Save logs to database
    const savedRecord = await prisma.monitoring.create({
      data: {
        deviceId,
        temperature: tempVal,
        sound: soundVal,
        status,
        createdAt: timestamp ? new Date(timestamp) : new Date(),
      },
    });

    console.log(`[MQTT Worker] Log recorded (ID: ${savedRecord.id}, Status: ${status})`);
  } catch (error) {
    console.error('[MQTT Worker] Failed to process payload:', error instanceof Error ? error.message : error);
  }
});

client.on('error', (err) => {
  console.error('[MQTT Worker] Broker connection error occurred:', err);
});

client.on('offline', () => {
  console.warn('[MQTT Worker] MQTT Broker is offline.');
});

client.on('reconnect', () => {
  console.log('[MQTT Worker] Reconnecting to MQTT Broker...');
});

// Handle graceful termination
process.on('SIGTERM', async () => {
  console.log('[MQTT Worker] Termination signal received (SIGTERM). Closing connections...');
  client.end();
  await prisma.$disconnect();
  process.exit(0);
});

process.on('SIGINT', async () => {
  console.log('[MQTT Worker] Interruption signal received (SIGINT). Closing connections...');
  client.end();
  await prisma.$disconnect();
  process.exit(0);
});
