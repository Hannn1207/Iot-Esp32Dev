const mqtt = require('mqtt');

const client = mqtt.connect('ws://localhost:9002', {
  clientId: 'test_' + Math.random().toString(16).substring(2, 8),
});

client.on('connect', () => {
  console.log('Connected to WS!');
  client.end();
});

client.on('error', (err) => {
  console.error('WS Error:', err.message);
  client.end();
});

const clientTcp = mqtt.connect('mqtt://localhost:1884', {
  clientId: 'test_tcp_' + Math.random().toString(16).substring(2, 8),
});

clientTcp.on('connect', () => {
  console.log('Connected to TCP!');
  clientTcp.end();
});

clientTcp.on('error', (err) => {
  console.error('TCP Error:', err.message);
  clientTcp.end();
});
