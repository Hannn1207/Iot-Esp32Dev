'use client';

import React, { useEffect, useState, useRef } from 'react';
import { io } from 'socket.io-client';
import Header from '@/components/Header';
import StatusCard from '@/components/dashboard/StatusCard';
import LiveChart from '@/components/dashboard/LiveChart';
import HistoryChart from '@/components/dashboard/HistoryChart';
import { Thermometer, Volume2, Cpu, HardDrive, Wifi } from 'lucide-react';

interface TelemetryEntry {
  id?: string;
  deviceId: string;
  temperature: number;
  sound: number;
  status: 'Normal' | 'Warning' | 'Danger';
  createdAt: string;
}

interface SystemStatus {
  system: string;
  database: string;
  mqtt: string;
  device: string;
  lastUpdate: string | null;
}

export default function DashboardPage() {
  // Telemetry state
  const [latestData, setLatestData] = useState<TelemetryEntry | null>(null);
  const [liveChartData, setLiveChartData] = useState<Array<{ temperature: number; sound: number; timeLabel: string }>>([]);
  const [historyChartData, setHistoryChartData] = useState([]);
  const [systemStatus, setSystemStatus] = useState<SystemStatus>({
    system: 'Running',
    database: 'Checking...',
    mqtt: 'Checking...',
    device: 'Offline',
    lastUpdate: null,
  });

  // Controls
  const [range, setRange] = useState<'today' | '7d' | '30d'>('today');
  const [isHistoryLoading, setIsHistoryLoading] = useState(false);
  const [isWsConnected, setIsWsConnected] = useState(false);

  // Refs for tracking values
  const lastRecordIdRef = useRef<string | undefined>(undefined);
  const isWsConnectedRef = useRef(false);

  // 1. Fetch initial statistics and aggregated history chart on mount/range changes
  const fetchHistoryChart = async (selectedRange: 'today' | '7d' | '30d') => {
    setIsHistoryLoading(true);
    try {
      const res = await fetch(`/api/monitoring/chart?range=${selectedRange}`);
      if (res.ok) {
        const data = await res.json();
        setHistoryChartData(data);
      }
    } catch (err) {
      console.error('[Dashboard] Failed to fetch history chart:', err);
    } finally {
      setIsHistoryLoading(false);
    }
  };

  useEffect(() => {
    fetchHistoryChart(range);
  }, [range]);

  // Fetch initial telemetry entry & seed live chart
  useEffect(() => {
    async function loadInitialData() {
      try {
        // Fetch last 10 entries to seed live chart
        const historyRes = await fetch('/api/monitoring/history?limit=15');
        if (historyRes.ok) {
          const data = await historyRes.json();
          if (data.records && data.records.length > 0) {
            const formattedPoints = [...data.records].reverse().map((r: TelemetryEntry) => ({
              temperature: r.temperature,
              sound: r.sound,
              timeLabel: new Date(r.createdAt).toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
              }),
            }));
            setLiveChartData(formattedPoints);
            
            // Set current latest reading
            const latest = data.records[0];
            setLatestData(latest);
            lastRecordIdRef.current = latest.id;
          }
        }

        // Fetch current system diagnostics status
        const statusRes = await fetch('/api/system/status');
        if (statusRes.ok) {
          const statusData = await statusRes.json();
          setSystemStatus(statusData);
        }
      } catch (err) {
        console.error('[Dashboard] Error fetching initial telemetry entries:', err);
      }
    }
    loadInitialData();
  }, []);

  // 2. Real-Time Socket.io Connection
  useEffect(() => {
    let socketUrl = process.env.NEXT_PUBLIC_SOCKET_SERVER_URL;
    if (!socketUrl && typeof window !== 'undefined') {
      // Dynamic fallback to the current page's hostname on port 3001
      socketUrl = `${window.location.protocol}//${window.location.hostname}:3001`;
    } else if (!socketUrl) {
      socketUrl = 'http://localhost:3001';
    }

    console.log('[Dashboard Socket.io] Connecting to live update server:', socketUrl);

    const socket = io(socketUrl, {
      reconnectionAttempts: 10,
      reconnectionDelay: 3000,
      transports: ['websocket', 'polling'], // Fallback to polling if WebSockets are blocked
    });

    socket.on('connect', () => {
      console.log('[Dashboard Socket.io] Connected to Socket.io server.');
      setIsWsConnected(true);
      isWsConnectedRef.current = true;
      setSystemStatus((prev) => ({
        ...prev,
        mqtt: 'Connected',
      }));
    });

    socket.on('sensor:update', (payload) => {
      try {
        const { temperature, sound, deviceId, timestamp } = payload;
        if (temperature === undefined || sound === undefined || !deviceId) return;

        const tempVal = parseFloat(temperature);
        const soundVal = parseFloat(sound);

        // Determine alarm level
        let status: 'Normal' | 'Warning' | 'Danger' = 'Normal';
        if (tempVal > 35 || soundVal > 90) status = 'Danger';
        else if (tempVal > 30 || soundVal > 80) status = 'Warning';

        const timeLabel = new Date(timestamp || Date.now()).toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        });

        const newEntry: TelemetryEntry = {
          deviceId,
          temperature: tempVal,
          sound: soundVal,
          status,
          createdAt: timestamp || new Date().toISOString(),
        };

        setLatestData(newEntry);

        // Scroll live chart and limit to last 20 data points
        setLiveChartData((prev) => {
          const updated = [...prev, { temperature: tempVal, sound: soundVal, timeLabel }];
          return updated.length > 20 ? updated.slice(updated.length - 20) : updated;
        });

        // Update system status
        setSystemStatus((prev) => ({
          ...prev,
          device: 'Online',
          mqtt: 'Connected',
          lastUpdate: timestamp || new Date().toISOString(),
        }));
      } catch (err) {
        console.error('[Dashboard Socket.io] Error parsing telemetry payload:', err);
      }
    });

    socket.on('disconnect', () => {
      console.warn('[Dashboard Socket.io] Socket disconnected.');
      setIsWsConnected(false);
      isWsConnectedRef.current = false;
    });

    socket.on('connect_error', (err) => {
      console.warn('[Dashboard Socket.io] Connection error (using REST polling fallback):', err.message);
      setIsWsConnected(false);
      isWsConnectedRef.current = false;
    });

    return () => {
      console.log('[Dashboard Socket.io] Cleaning up socket connection...');
      socket.disconnect();
    };
  }, []);

  // 3. Fallback Polling Loop (checks database and system status API every 3 seconds if WebSocket is offline)
  useEffect(() => {
    const pollInterval = setInterval(async () => {
      // Execute only if direct WebSocket is offline to avoid duplicate work and network chatter
      if (isWsConnectedRef.current) return;

      try {
        // Fetch current system diagnostics status
        const statusRes = await fetch('/api/system/status');
        if (statusRes.ok) {
          const statusData = await statusRes.json();
          setSystemStatus(statusData);
        }

        // Fetch latest telemetry record
        const latestRes = await fetch('/api/monitoring/latest');
        if (latestRes.ok) {
          const record: TelemetryEntry | null = await latestRes.json();
          if (record && record.id !== lastRecordIdRef.current) {
            setLatestData(record);
            lastRecordIdRef.current = record.id;

            const timeLabel = new Date(record.createdAt).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit',
            });

            // Append and shift live scrolling chart
            setLiveChartData((prev) => {
              const updated = [
                ...prev,
                { temperature: record.temperature, sound: record.sound, timeLabel },
              ];
              return updated.length > 20 ? updated.slice(updated.length - 20) : updated;
            });
          }
        }
      } catch (err) {
        console.error('[Dashboard Fallback Polling] Error:', err);
      }
    }, 3000);

    return () => clearInterval(pollInterval);
  }, []);

  // 4. Setup color variant maps based on status levels
  const getDeviceStatusVariant = (status: string) => {
    return status === 'Online' ? 'success' : 'danger';
  };

  const getMqttStatusVariant = (status: string) => {
    return status === 'Connected' || isWsConnected ? 'success' : 'danger';
  };

  const getSystemAlarmVariant = (status: string | undefined) => {
    if (status === 'Danger') return 'danger';
    if (status === 'Warning') return 'warning';
    return 'success';
  };

  return (
    <>
      <Header title="Dashboard Telemetry" />

      {/* Main scrollable body */}
      <main className="flex-1 overflow-y-auto p-4 sm:p-8 space-y-4 sm:space-y-8">
        {/* Status Metrics Cards Grid */}
        <section className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3 sm:gap-6">
          <StatusCard
            title="Suhu Saat Ini"
            value={latestData ? latestData.temperature.toFixed(1) : '--.-'}
            unit="°C"
            icon={<Thermometer size={18} className="text-industrial-blue" />}
            statusText={latestData ? latestData.status : 'Offline'}
            statusVariant={getSystemAlarmVariant(latestData?.status)}
            description="Batas Normal <= 30°C"
          />

          <StatusCard
            title="Kebisingan Saat Ini"
            value={latestData ? latestData.sound.toFixed(0) : '---'}
            unit="dB"
            icon={<Volume2 size={18} className="text-industrial-amber" />}
            statusText={latestData ? latestData.status : 'Offline'}
            statusVariant={getSystemAlarmVariant(latestData?.status)}
            description="Batas Normal <= 80 dB"
          />

          <StatusCard
            title="Status Perangkat"
            value={systemStatus.device}
            icon={<Cpu size={18} className="text-industrial-green" />}
            statusText={systemStatus.device}
            statusVariant={getDeviceStatusVariant(systemStatus.device)}
            description={
              latestData
                ? `Last: ${new Date(latestData.createdAt).toLocaleTimeString()}`
                : 'Belum ada data'
            }
          />

          <StatusCard
            title="MQTT Broker"
            value={isWsConnected || systemStatus.mqtt === 'Connected' ? 'Connected' : 'Offline'}
            icon={<Wifi size={18} className="text-industrial-blue" />}
            statusText={isWsConnected || systemStatus.mqtt === 'Connected' ? 'Active' : 'Error'}
            statusVariant={getMqttStatusVariant(systemStatus.mqtt)}
            description={
              isWsConnected
                ? 'WebSocket Direct Connected'
                : 'REST Fallback Active'
            }
          />

          <StatusCard
            title="Status Database"
            value={systemStatus.database}
            icon={<HardDrive size={18} className="text-industrial-muted" />}
            statusText={systemStatus.database === 'Connected' ? 'Online' : 'Offline'}
            statusVariant={systemStatus.database === 'Connected' ? 'success' : 'danger'}
            description="PostgreSQL Database Server"
          />
        </section>

        {/* Real-time telemetry scroll graphs */}
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-industrial-muted">
              Real-time Live Telemetry Feed
            </h3>
            <span className="text-[10px] text-industrial-muted font-mono flex items-center gap-1.5 px-2 py-0.5 rounded border border-industrial-border bg-industrial-card/40">
              <span className={`h-1.5 w-1.5 rounded-full ${isWsConnected ? 'bg-industrial-green glow-green' : 'bg-industrial-amber animate-pulse'}`} />
              {isWsConnected ? 'WebSocket Live Feed' : 'REST Poll Intermittent'}
            </span>
          </div>
          <LiveChart data={liveChartData} />
        </section>

        {/* Aggregated history timeline trends */}
        <section className="space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-industrial-muted">
            Aggregated Historical Telemetry Trends
          </h3>
          <HistoryChart
            data={historyChartData}
            range={range}
            onRangeChange={setRange}
            isLoading={isHistoryLoading}
          />
        </section>
      </main>
    </>
  );
}
