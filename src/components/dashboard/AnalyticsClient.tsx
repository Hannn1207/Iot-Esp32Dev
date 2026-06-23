'use client';

import React, { useEffect, useState } from 'react';
import Header from '@/components/Header';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/Card';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table';
import { Thermometer, Volume2, AlertTriangle, TrendingUp, ArrowDown, ArrowUp } from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';

interface AnalyticsAggregates {
  avgTemp: number;
  avgSound: number;
  maxTemp: number;
  minTemp: number;
  maxSound: number;
  alarmCount: number;
}

interface DailySummary {
  dateLabel: string;
  avgTemp: number;
  minTemp: number;
  maxTemp: number;
  avgSound: number;
  maxSound: number;
  alarmCount: number;
}

interface AnalyticsClientProps {
  aggregates: AnalyticsAggregates;
  dailyData: DailySummary[];
}

export default function AnalyticsClient({ aggregates, dailyData }: AnalyticsClientProps) {
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Format tooltip content for area charts
  const rangeTooltip = ({
    active,
    payload,
    label,
  }: {
    active?: boolean;
    payload?: readonly { value?: unknown }[];
    label?: string | number;
  }) => {
    if (active && payload && payload.length) {
      const max = Number(payload[0]?.value) || 0;
      const avg = Number(payload[1]?.value) || 0;
      const min = Number(payload[2]?.value) || 0;
      return (
        <div className="bg-industrial-card border border-industrial-border p-3 rounded-lg shadow-xl text-xs space-y-1">
          <p className="text-industrial-text font-bold mb-1">{label}</p>
          <p className="text-industrial-blue">Max: {max.toFixed(1)} °C</p>
          <p className="text-industrial-text">Avg: {avg.toFixed(1)} °C</p>
          <p className="text-industrial-muted">Min: {min.toFixed(1)} °C</p>
        </div>
      );
    }
    return null;
  };

  return (
    <>
      <Header title="System Analytics & Audits" />

      {/* Main content scroll wrapper */}
      <main className="flex-1 overflow-y-auto p-4 sm:p-8 space-y-4 sm:space-y-8">
        
        {/* Aggregates Dashboard Cards Grid */}
        <section className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3 sm:gap-6">
          
          <Card className="border-industrial-border/80 bg-industrial-card/45">
            <CardContent className="p-5 flex flex-col justify-between min-h-[120px]">
              <span className="text-[10px] font-bold text-industrial-muted uppercase tracking-wider">Rata-rata Suhu</span>
              <div className="flex items-baseline gap-1.5 my-2">
                <span className="text-3xl font-extrabold text-industrial-text">{aggregates.avgTemp.toFixed(1)}</span>
                <span className="text-sm font-semibold text-industrial-muted">°C</span>
              </div>
              <div className="text-[10px] text-industrial-blue font-semibold uppercase flex items-center gap-1">
                <TrendingUp size={12} />
                30 Day Average
              </div>
            </CardContent>
          </Card>

          <Card className="border-industrial-border/80 bg-industrial-card/45">
            <CardContent className="p-5 flex flex-col justify-between min-h-[120px]">
              <span className="text-[10px] font-bold text-industrial-muted uppercase tracking-wider">Rata-rata Kebisingan</span>
              <div className="flex items-baseline gap-1.5 my-2">
                <span className="text-3xl font-extrabold text-industrial-text">{aggregates.avgSound.toFixed(0)}</span>
                <span className="text-sm font-semibold text-industrial-muted">dB</span>
              </div>
              <div className="text-[10px] text-industrial-amber font-semibold uppercase flex items-center gap-1">
                <Volume2 size={12} />
                Ambient sound levels
              </div>
            </CardContent>
          </Card>

          <Card className="border-industrial-border/80 bg-industrial-card/45">
            <CardContent className="p-5 flex flex-col justify-between min-h-[120px]">
              <span className="text-[10px] font-bold text-industrial-muted uppercase tracking-wider">Suhu Tertinggi</span>
              <div className="flex items-baseline gap-1.5 my-2">
                <span className="text-3xl font-extrabold text-industrial-red">{aggregates.maxTemp.toFixed(1)}</span>
                <span className="text-sm font-semibold text-industrial-muted">°C</span>
              </div>
              <div className="text-[10px] text-industrial-red font-semibold uppercase flex items-center gap-1">
                <ArrowUp size={12} />
                Peak Temperature
              </div>
            </CardContent>
          </Card>

          <Card className="border-industrial-border/80 bg-industrial-card/45">
            <CardContent className="p-5 flex flex-col justify-between min-h-[120px]">
              <span className="text-[10px] font-bold text-industrial-muted uppercase tracking-wider">Suhu Terendah</span>
              <div className="flex items-baseline gap-1.5 my-2">
                <span className="text-3xl font-extrabold text-industrial-blue">{aggregates.minTemp.toFixed(1)}</span>
                <span className="text-sm font-semibold text-industrial-muted">°C</span>
              </div>
              <div className="text-[10px] text-industrial-blue font-semibold uppercase flex items-center gap-1">
                <ArrowDown size={12} />
                Lowest Temperature
              </div>
            </CardContent>
          </Card>

          <Card className="border-industrial-border/80 bg-industrial-card/45">
            <CardContent className="p-5 flex flex-col justify-between min-h-[120px]">
              <span className="text-[10px] font-bold text-industrial-muted uppercase tracking-wider">Kebisingan Tertinggi</span>
              <div className="flex items-baseline gap-1.5 my-2">
                <span className="text-3xl font-extrabold text-industrial-amber">{aggregates.maxSound.toFixed(0)}</span>
                <span className="text-sm font-semibold text-industrial-muted">dB</span>
              </div>
              <div className="text-[10px] text-industrial-amber font-semibold uppercase flex items-center gap-1">
                <ArrowUp size={12} />
                Peak noise level
              </div>
            </CardContent>
          </Card>

          <Card className="border-industrial-border/80 bg-industrial-card/45">
            <CardContent className="p-5 flex flex-col justify-between min-h-[120px]">
              <span className="text-[10px] font-bold text-industrial-muted uppercase tracking-wider">Total Alarm</span>
              <div className="flex items-baseline gap-1.5 my-2">
                <span className="text-3xl font-extrabold text-industrial-red animate-pulse">{aggregates.alarmCount}</span>
                <span className="text-sm font-semibold text-industrial-muted">Fired</span>
              </div>
              <div className="text-[10px] text-industrial-red font-semibold uppercase flex items-center gap-1">
                <AlertTriangle size={12} />
                Warnings / Danger levels
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Analytics Charts Grid */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
          {/* Temperature Range Analysis Area Chart */}
          <Card className="border-industrial-border/80 bg-industrial-card/45">
            <CardHeader>
              <CardTitle className="text-sm font-bold uppercase text-industrial-text tracking-wider flex items-center gap-2">
                <Thermometer size={16} className="text-industrial-blue" />
                Temperature Spread (30 Days)
              </CardTitle>
              <CardDescription>Daily min, max, and average temperature ranges.</CardDescription>
            </CardHeader>
            <CardContent className="h-[300px] pt-4">
              {!isMounted ? (
                <div className="h-full w-full bg-industrial-card/40 animate-pulse rounded" />
              ) : dailyData.length === 0 ? (
                <div className="h-full flex items-center justify-center text-xs text-industrial-muted">No historical data available.</div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={[...dailyData].reverse()} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e2530" vertical={false} />
                    <XAxis dataKey="dateLabel" stroke="#6b7280" fontSize={10} tickLine={false} axisLine={false} />
                    <YAxis stroke="#6b7280" fontSize={10} tickLine={false} axisLine={false} />
                    <Tooltip content={rangeTooltip} />
                    <Area type="monotone" dataKey="maxTemp" stroke="#ef4444" fill="#ef4444" fillOpacity={0.05} name="maxTemp" />
                    <Area type="monotone" dataKey="avgTemp" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.1} name="avgTemp" />
                    <Area type="monotone" dataKey="minTemp" stroke="#10b981" fill="#10b981" fillOpacity={0.02} name="minTemp" />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>

          {/* Alarm counts per day Bar Chart */}
          <Card className="border-industrial-border/80 bg-industrial-card/45">
            <CardHeader>
              <CardTitle className="text-sm font-bold uppercase text-industrial-text tracking-wider flex items-center gap-2">
                <AlertTriangle size={16} className="text-industrial-red" />
                Daily Incident Reports (30 Days)
              </CardTitle>
              <CardDescription>Number of sensor threshold violations recorded per day.</CardDescription>
            </CardHeader>
            <CardContent className="h-[300px] pt-4">
              {!isMounted ? (
                <div className="h-full w-full bg-industrial-card/40 animate-pulse rounded" />
              ) : dailyData.length === 0 ? (
                <div className="h-full flex items-center justify-center text-xs text-industrial-muted">No incident records found.</div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={[...dailyData].reverse()} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e2530" vertical={false} />
                    <XAxis dataKey="dateLabel" stroke="#6b7280" fontSize={10} tickLine={false} axisLine={false} />
                    <YAxis stroke="#6b7280" fontSize={10} tickLine={false} axisLine={false} allowDecimals={false} />
                    <Tooltip contentStyle={{ backgroundColor: '#11151d', borderColor: '#1e2530', color: '#fff', fontSize: '12px' }} />
                    <Bar dataKey="alarmCount" name="Alarm Incidents" fill="#ef4444" radius={[4, 4, 0, 0]} maxBarSize={30} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        </section>

        {/* Daily summary stats breakdown table */}
        <section className="space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-industrial-muted">30-Day Daily Telemetry Summaries</h3>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Tanggal</TableHead>
                <TableHead>Suhu Rata-rata</TableHead>
                <TableHead>Rentang Suhu (Min - Max)</TableHead>
                <TableHead>Kebisingan Rata-rata</TableHead>
                <TableHead>Kebisingan Maksimum</TableHead>
                <TableHead>Jumlah Insiden Alarm</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {dailyData.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center text-industrial-muted py-6">
                    No analytics summaries available yet.
                  </TableCell>
                </TableRow>
              ) : (
                dailyData.map((day) => (
                  <TableRow key={day.dateLabel}>
                    <TableCell className="font-semibold text-industrial-text">{day.dateLabel}</TableCell>
                    <TableCell className="font-mono">{day.avgTemp.toFixed(1)} °C</TableCell>
                    <TableCell className="font-mono text-xs text-industrial-muted">
                      {day.minTemp.toFixed(1)} °C - {day.maxTemp.toFixed(1)} °C
                    </TableCell>
                    <TableCell className="font-mono">{day.avgSound.toFixed(0)} dB</TableCell>
                    <TableCell className="font-mono">{day.maxSound.toFixed(0)} dB</TableCell>
                    <TableCell>
                      <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold ${day.alarmCount > 0 ? 'bg-industrial-red-dim text-industrial-red border border-industrial-red/20' : 'bg-industrial-green-dim text-industrial-green border border-industrial-green/20'}`}>
                        {day.alarmCount} Insiden
                      </span>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </section>
      </main>
    </>
  );
}
