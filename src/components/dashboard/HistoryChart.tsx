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
  Legend,
} from 'recharts';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';

interface HistoryChartPoint {
  label: string;
  temperature: number;
  sound: number;
}

interface HistoryChartProps {
  data: HistoryChartPoint[];
  range: 'today' | '7d' | '30d';
  onRangeChange: (range: 'today' | '7d' | '30d') => void;
  isLoading?: boolean;
}

export default function HistoryChart({
  data,
  range,
  onRangeChange,
  isLoading = false,
}: HistoryChartProps) {
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  if (!isMounted) {
    return <div className="h-[400px] bg-industrial-card/45 animate-pulse rounded-xl border border-industrial-border" />;
  }

  const customTooltip = ({
    active,
    payload,
    label,
  }: {
    active?: boolean;
    payload?: readonly { name?: string | number; value?: unknown; color?: string }[];
    label?: string | number;
  }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-industrial-card border border-industrial-border p-3 rounded-lg shadow-xl text-xs space-y-1">
          <p className="text-industrial-text font-bold mb-1">{label}</p>
          {payload.map((p) => (
            <p key={p.name} style={{ color: p.color }} className="font-semibold">
              {p.name === 'temperature' ? 'Suhu Rata-rata: ' : 'Kebisingan Rata-rata: '}
              {String(p.value ?? '')} {p.name === 'temperature' ? '°C' : 'dB'}
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <Card className="border-industrial-border/80 bg-industrial-card/45">
      <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-industrial-border">
        <div>
          <CardTitle className="text-sm font-bold uppercase text-industrial-text tracking-wider flex items-center gap-2">
            Historical Trends
          </CardTitle>
          <CardDescription>
            Overlay chart analyzing temperature and ambient sound levels.
          </CardDescription>
        </div>

        {/* Range Selector Filter */}
        <div className="flex gap-2">
          <Button
            variant={range === 'today' ? 'primary' : 'secondary'}
            size="sm"
            onClick={() => onRangeChange('today')}
            disabled={isLoading}
            className="text-xs px-3 font-semibold cursor-pointer"
          >
            Hari Ini
          </Button>
          <Button
            variant={range === '7d' ? 'primary' : 'secondary'}
            size="sm"
            onClick={() => onRangeChange('7d')}
            disabled={isLoading}
            className="text-xs px-3 font-semibold cursor-pointer"
          >
            7 Hari
          </Button>
          <Button
            variant={range === '30d' ? 'primary' : 'secondary'}
            size="sm"
            onClick={() => onRangeChange('30d')}
            disabled={isLoading}
            className="text-xs px-3 font-semibold cursor-pointer"
          >
            30 Hari
          </Button>
        </div>
      </CardHeader>
      
      <CardContent className="h-[340px] pt-6 relative">
        {isLoading && (
          <div className="absolute inset-0 bg-industrial-bg/25 backdrop-blur-[1px] flex items-center justify-center z-10">
            <span className="text-xs font-semibold text-industrial-muted uppercase animate-pulse">
              Loading historical data...
            </span>
          </div>
        )}
        
        {data.length === 0 ? (
          <div className="h-full flex items-center justify-center text-xs text-industrial-muted uppercase">
            No telemetry records found for this period.
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 10, right: -5, left: -5, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e2530" vertical={false} />
              <XAxis
                dataKey="label"
                stroke="#6b7280"
                fontSize={10}
                tickLine={false}
                axisLine={false}
              />
              {/* Left Y-axis (Temperature) */}
              <YAxis
                yAxisId="left"
                stroke="#3b82f6"
                fontSize={10}
                tickLine={false}
                axisLine={false}
                domain={['auto', 'auto']}
              />
              {/* Right Y-axis (Sound/Noise) */}
              <YAxis
                yAxisId="right"
                orientation="right"
                stroke="#f59e0b"
                fontSize={10}
                tickLine={false}
                axisLine={false}
                domain={['auto', 'auto']}
              />
              <Tooltip content={customTooltip} />
              <Legend
                verticalAlign="bottom"
                height={36}
                iconType="circle"
                iconSize={8}
                wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }}
                formatter={(value) => (
                  <span className="text-industrial-muted font-medium uppercase tracking-wider">
                    {value === 'temperature' ? 'Temperature (°C)' : 'Noise Level (dB)'}
                  </span>
                )}
              />
              <Line
                yAxisId="left"
                name="temperature"
                type="monotone"
                dataKey="temperature"
                stroke="#3b82f6"
                strokeWidth={2}
                dot={{ r: 1 }}
                activeDot={{ r: 4 }}
              />
              <Line
                yAxisId="right"
                name="sound"
                type="monotone"
                dataKey="sound"
                stroke="#f59e0b"
                strokeWidth={2}
                dot={{ r: 1 }}
                activeDot={{ r: 4 }}
              />
            </LineChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  );
}
