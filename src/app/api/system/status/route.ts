import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import net from 'net';

export const dynamic = 'force-dynamic';

// Validates whether the MQTT TCP port is open and accepting socket connections
function checkMqttBroker(host: string, port: number): Promise<boolean> {
  return new Promise((resolve) => {
    const socket = new net.Socket();
    socket.setTimeout(1500); // 1.5 seconds timeout

    socket.on('connect', () => {
      socket.destroy();
      resolve(true);
    });

    socket.on('timeout', () => {
      socket.destroy();
      resolve(false);
    });

    socket.on('error', () => {
      socket.destroy();
      resolve(false);
    });

    socket.connect(port, host);
  });
}

export async function GET() {
  try {
    // 1. Verify Database connectivity
    let dbStatus = 'Disconnected';
    try {
      await prisma.$queryRaw`SELECT 1`;
      dbStatus = 'Connected';
    } catch (err) {
      console.error('[System Status API] Database ping failed:', err);
    }

    // 2. Parse and verify MQTT Broker TCP connection status
    const brokerUrl = process.env.MQTT_TCP_BROKER_URL || 'mqtt://localhost:1883';
    let host = 'localhost';
    let port = 1883;
    
    try {
      const parsedUrl = new URL(brokerUrl.replace('mqtt://', 'http://'));
      host = parsedUrl.hostname || 'localhost';
      port = parsedUrl.port ? parseInt(parsedUrl.port, 10) : 1883;
    } catch {
      const match = brokerUrl.match(/mqtt:\/\/([^:]+)(?::(\d+))?/);
      if (match) {
        host = match[1];
        port = match[2] ? parseInt(match[2], 10) : 1883;
      }
    }

    const isBrokerReachable = await checkMqttBroker(host, port);
    const mqttStatus = isBrokerReachable ? 'Connected' : 'Disconnected';

    // 3. Determine if ESP32 device is online (data received in last 30s)
    const offlineThreshold = new Date(Date.now() - 30 * 1000);
    const latestRecord = await prisma.monitoring.findFirst({
      orderBy: { createdAt: 'desc' },
    });

    let deviceStatus = 'Offline';
    if (latestRecord && new Date(latestRecord.createdAt) >= offlineThreshold) {
      deviceStatus = 'Online';
    }

    return NextResponse.json({
      system: 'Running',
      database: dbStatus,
      mqtt: mqttStatus,
      device: deviceStatus,
      lastUpdate: latestRecord ? latestRecord.createdAt : null,
    });
  } catch (error) {
    console.error('[System Status API] Error:', error instanceof Error ? error.message : error);
    return NextResponse.json(
      { error: 'Failed to retrieve system status diagnostics.' },
      { status: 500 }
    );
  }
}
