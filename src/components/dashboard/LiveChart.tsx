'use client';

import React, { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/Card';

interface LiveChartPoint {
  id?: string;
  temperature: number;
  sound: number;
  timeLabel: string;
}

interface LiveChartProps {
  data: LiveChartPoint[];
}

export default function LiveChart({ data }: LiveChartProps) {
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  if (!isMounted) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="h-[320px] bg-industrial-card/40 animate-pulse rounded-xl border border-industrial-border" />
        <div className="h-[320px] bg-industrial-card/40 animate-pulse rounded-xl border border-industrial-border" />
      </div>
    );
  }

  // Format tooltip content
  const customTooltip = ({
    active,
    payload,
  }: {
    active?: boolean;
    payload?: readonly { name?: string | number; value?: unknown; color?: string; payload?: LiveChartPoint }[];
  }) => {
    if (active && payload && payload.length) {
      const timeLabel = payload[0]?.payload?.timeLabel;
      return (
        <div className="bg-industrial-card border border-industrial-border p-3 rounded-lg shadow-xl text-xs space-y-1">
          <p className="text-industrial-muted font-semibold">{String(timeLabel ?? '')}</p>
          {payload.map((p) => (
            <p key={p.name} style={{ color: p.color }} className="font-bold">
              {p.name === 'temperature' ? 'Suhu: ' : 'Kebisingan: '}
              {String(p.value ?? '')} {p.name === 'temperature' ? '°C' : 'dB'}
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Temperature Live Line Chart */}
      <Card className="border-industrial-border/80 bg-industrial-card/45">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-bold uppercase text-industrial-text tracking-wider flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-industrial-blue glow-blue" />
            Live Temperature Feed
          </CardTitle>
          <CardDescription>Real-time server room temperature fluctuations (°C).</CardDescription>
        </CardHeader>
        <CardContent className="h-[260px] pt-4">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="tempGlow" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e2530" vertical={false} />
              <XAxis
                dataKey="timeLabel"
                stroke="#6b7280"
                fontSize={10}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                stroke="#6b7280"
                fontSize={10}
                tickLine={false}
                axisLine={false}
                domain={['auto', 'auto']}
              />
              <Tooltip content={customTooltip} />
              <Line
                name="temperature"
                type="monotone"
                dataKey="temperature"
                stroke="#3b82f6"
                strokeWidth={2.5}
                dot={{ r: 2, stroke: '#3b82f6', strokeWidth: 1, fill: '#090b0e' }}
                activeDot={{ r: 5, stroke: '#3b82f6', strokeWidth: 2, fill: '#fff' }}
                isAnimationActive={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Noise Live Line Chart */}
      <Card className="border-industrial-border/80 bg-industrial-card/45">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-bold uppercase text-industrial-text tracking-wider flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-industrial-amber glow-amber" />
            Live Noise Feed
          </CardTitle>
          <CardDescription>Real-time server room sound level readings (dB).</CardDescription>
        </CardHeader>
        <CardContent className="h-[260px] pt-4">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e2530" vertical={false} />
              <XAxis
                dataKey="timeLabel"
                stroke="#6b7280"
                fontSize={10}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                stroke="#6b7280"
                fontSize={10}
                tickLine={false}
                axisLine={false}
                domain={['auto', 'auto']}
              />
              <Tooltip content={customTooltip} />
              <Line
                name="sound"
                type="monotone"
                dataKey="sound"
                stroke="#f59e0b"
                strokeWidth={2.5}
                dot={{ r: 2, stroke: '#f59e0b', strokeWidth: 1, fill: '#090b0e' }}
                activeDot={{ r: 5, stroke: '#f59e0b', strokeWidth: 2, fill: '#fff' }}
                isAnimationActive={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
}
