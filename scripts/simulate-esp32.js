const mqtt = require('mqtt');

// Broker configuration - fallback to localhost if not specified
const brokerUrl = process.env.MQTT_TCP_BROKER_URL || 'mqtt://localhost:1884';
const topic = process.env.MQTT_TOPIC || 'monitoring/data';

console.log('==================================================');
console.log('      ESP32 SERVER ROOM MONITOR SIMULATOR         ');
console.log('==================================================');
console.log(`Connecting to MQTT Broker: ${brokerUrl}`);
console.log(`Publishing topic:          ${topic}`);

const client = mqtt.connect(brokerUrl, {
  clientId: 'ESP32-Simulator-01',
  reconnectPeriod: 3000,
});

let intervalId = null;

client.on('connect', () => {
  console.log('Connected to MQTT Broker successfully!');
  console.log('Starting data transmission loop (every 5 seconds)...');

  // Initial values
  let currentTemp = 28.0;
  let currentSound = 65;

  intervalId = setInterval(() => {
    // Generate organic-looking sensor drift
    const tempChange = (Math.random() - 0.5) * 1.5; // Drift temperature
    currentTemp = Math.max(22.0, Math.min(42.0, currentTemp + tempChange));

    // Sound levels fluctuate more rapidly
    // Periodically simulate quiet state, normal work, or heavy fan cooling noise
    const noiseState = Math.random();
    if (noiseState < 0.1) {
      // Quiet server room
      currentSound = Math.max(45, Math.min(60, currentSound + (Math.random() - 0.5) * 8));
    } else if (noiseState < 0.9) {
      // Standard operation
      currentSound = Math.max(60, Math.min(80, currentSound + (Math.random() - 0.5) * 12));
    } else {
      // High noise peak (heavy ventilation/alert)
      currentSound = Math.max(80, Math.min(98, currentSound + (Math.random() - 0.5) * 15));
    }

    const payload = {
      temperature: parseFloat(currentTemp.toFixed(1)),
      sound: Math.round(currentSound),
      deviceId: 'ESP32-01',
      timestamp: new Date().toISOString(),
    };

    const payloadStr = JSON.stringify(payload);
    console.log(`[ESP32] Sending payload: ${payloadStr}`);
    
    client.publish(topic, payloadStr, { qos: 0 }, (err) => {
      if (err) {
        console.error('[ESP32] Error publishing message:', err);
      }
    });
  }, 5000);
});

client.on('error', (err) => {
  console.error('[ESP32] Connection error:', err);
});

client.on('offline', () => {
  console.warn('[ESP32] Client went offline from MQTT Broker.');
});

// Clean termination
process.on('SIGINT', () => {
  console.log('\nStopping simulation...');
  if (intervalId) clearInterval(intervalId);
  client.end();
  process.exit(0);
});
