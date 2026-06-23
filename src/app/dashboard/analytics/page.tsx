import React from 'react';
import prisma from '@/lib/prisma';
import AnalyticsClient from '@/components/dashboard/AnalyticsClient';

export const dynamic = 'force-dynamic';

interface DailyQueryRow {
  day: string;
  avg_temp: number;
  min_temp: number;
  max_temp: number;
  avg_sound: number;
  max_sound: number;
  alarm_count: number;
}

export default async function AnalyticsPage() {
  // Initialize default statistics
  let aggregates = {
    avgTemp: 0,
    avgSound: 0,
    maxTemp: 0,
    minTemp: 0,
    maxSound: 0,
    alarmCount: 0,
  };

  let dailyData: Array<{
    dateLabel: string;
    avgTemp: number;
    minTemp: number;
    maxTemp: number;
    avgSound: number;
    maxSound: number;
    alarmCount: number;
  }> = [];

  try {
    // 1. Fetch total database logs
    const totalCount = await prisma.monitoring.count();
    
    if (totalCount > 0) {
      // 2. Fetch general database-agnostic aggregates
      const dbAggregates = await prisma.monitoring.aggregate({
        _avg: { temperature: true, sound: true },
        _max: { temperature: true, sound: true },
        _min: { temperature: true, sound: true },
      });

      const dbAlarmsCount = await prisma.monitoring.count({
        where: {
          status: { in: ['Warning', 'Danger'] },
        },
      });

      aggregates = {
        avgTemp: dbAggregates._avg.temperature || 0,
        avgSound: dbAggregates._avg.sound || 0,
        maxTemp: dbAggregates._max.temperature || 0,
        minTemp: dbAggregates._min.temperature || 0,
        maxSound: dbAggregates._max.sound || 0,
        alarmCount: dbAlarmsCount,
      };

      // 3. Retrieve daily data using PostgreSQL date truncation
      try {
        const rows = await prisma.$queryRaw<DailyQueryRow[]>`
          SELECT 
            to_char(date_trunc('day', "createdAt"), 'YYYY-MM-DD') as day,
            ROUND(AVG(temperature)::numeric, 1)::float as avg_temp,
            ROUND(MIN(temperature)::numeric, 1)::float as min_temp,
            ROUND(MAX(temperature)::numeric, 1)::float as max_temp,
            ROUND(AVG(sound)::numeric, 1)::float as avg_sound,
            ROUND(MAX(sound)::numeric, 1)::float as max_sound,
            COUNT(CASE WHEN status != 'Normal' THEN 1 END)::int as alarm_count
          FROM "Monitoring"
          WHERE "createdAt" >= NOW() - INTERVAL '30 days'
          GROUP BY date_trunc('day', "createdAt")
          ORDER BY date_trunc('day', "createdAt") DESC;
        `;

        dailyData = rows.map((row) => {
          const d = new Date(row.day);
          const formattedLabel = `${d.getDate()} ${d.toLocaleString('default', { month: 'short' })}`;

          return {
            dateLabel: formattedLabel,
            avgTemp: row.avg_temp !== null ? row.avg_temp : 0,
            minTemp: row.min_temp !== null ? row.min_temp : 0,
            maxTemp: row.max_temp !== null ? row.max_temp : 0,
            avgSound: row.avg_sound !== null ? row.avg_sound : 0,
            maxSound: row.max_sound !== null ? row.max_sound : 0,
            alarmCount: row.alarm_count !== null ? row.alarm_count : 0,
          };
        });
      } catch (dbError) {
        console.warn('[Analytics Server] raw SQL query failed, falling back to TypeScript:', dbError);

        // Fallback: Fetch raw logs and group in memory
        const timeLimit = new Date();
        timeLimit.setDate(timeLimit.getDate() - 30);
        
        const rawRecords = await prisma.monitoring.findMany({
          where: { createdAt: { gte: timeLimit } },
          orderBy: { createdAt: 'desc' },
        });

        const groups: Record<string, {
          tempSum: number;
          tempMin: number;
          tempMax: number;
          soundSum: number;
          soundMax: number;
          alarmCount: number;
          count: number;
        }> = {};

        rawRecords.forEach((rec) => {
          const d = new Date(rec.createdAt);
          const dayKey = d.toISOString().split('T')[0];

          if (!groups[dayKey]) {
            groups[dayKey] = {
              tempSum: 0,
              tempMin: rec.temperature,
              tempMax: rec.temperature,
              soundSum: 0,
              soundMax: rec.sound,
              alarmCount: 0,
              count: 0,
            };
          }

          const g = groups[dayKey];
          g.tempSum += rec.temperature;
          g.tempMin = Math.min(g.tempMin, rec.temperature);
          g.tempMax = Math.max(g.tempMax, rec.temperature);
          g.soundSum += rec.sound;
          g.soundMax = Math.max(g.soundMax, rec.sound);
          if (rec.status !== 'Normal') g.alarmCount += 1;
          g.count += 1;
        });

        dailyData = Object.entries(groups).map(([dayKey, g]) => {
          const d = new Date(dayKey);
          const formattedLabel = `${d.getDate()} ${d.toLocaleString('default', { month: 'short' })}`;

          return {
            dateLabel: formattedLabel,
            avgTemp: Math.round((g.tempSum / g.count) * 10) / 10,
            minTemp: g.tempMin,
            maxTemp: g.tempMax,
            avgSound: Math.round(g.soundSum / g.count),
            maxSound: g.soundMax,
            alarmCount: g.alarmCount,
          };
        });
      }
    }
  } catch (error) {
    console.error('[Analytics Server] General fetch error:', error);
  }

  return <AnalyticsClient aggregates={aggregates} dailyData={dailyData} />;
}
