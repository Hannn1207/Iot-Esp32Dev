import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export const dynamic = 'force-dynamic';

interface ChartPoint {
  label: string;
  temperature: number;
  sound: number;
}

interface QueryRow {
  label: string;
  temperature: number | null;
  sound: number | null;
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const range = searchParams.get('range') || 'today'; // options: 'today', '7d', '30d'

    let data: ChartPoint[] = [];

    try {
      if (range === 'today') {
        const rows = await prisma.$queryRaw<QueryRow[]>`
          SELECT 
            to_char(date_trunc('hour', "createdAt"), 'HH24:00') as label,
            ROUND(AVG(temperature)::numeric, 1)::float as temperature,
            ROUND(AVG(sound)::numeric, 1)::float as sound
          FROM "Monitoring"
          WHERE "createdAt" >= NOW() - INTERVAL '24 hours'
          GROUP BY date_trunc('hour', "createdAt")
          ORDER BY date_trunc('hour', "createdAt") ASC;
        `;
        data = rows.map(r => ({
          label: r.label || 'N/A',
          temperature: r.temperature !== null ? r.temperature : 0,
          sound: r.sound !== null ? r.sound : 0
        }));
      } else if (range === '7d') {
        const rows = await prisma.$queryRaw<QueryRow[]>`
          SELECT 
            to_char(date_trunc('hour', "createdAt"), 'DD Mon HH24:00') as label,
            ROUND(AVG(temperature)::numeric, 1)::float as temperature,
            ROUND(AVG(sound)::numeric, 1)::float as sound
          FROM "Monitoring"
          WHERE "createdAt" >= NOW() - INTERVAL '7 days'
          GROUP BY date_trunc('hour', "createdAt")
          ORDER BY date_trunc('hour', "createdAt") ASC;
        `;
        data = rows.map(r => ({
          label: r.label || 'N/A',
          temperature: r.temperature !== null ? r.temperature : 0,
          sound: r.sound !== null ? r.sound : 0
        }));
      } else if (range === '30d') {
        const rows = await prisma.$queryRaw<QueryRow[]>`
          SELECT 
            to_char(date_trunc('day', "createdAt"), 'DD Mon') as label,
            ROUND(AVG(temperature)::numeric, 1)::float as temperature,
            ROUND(AVG(sound)::numeric, 1)::float as sound
          FROM "Monitoring"
          WHERE "createdAt" >= NOW() - INTERVAL '30 days'
          GROUP BY date_trunc('day', "createdAt")
          ORDER BY date_trunc('day', "createdAt") ASC;
        `;
        data = rows.map(r => ({
          label: r.label || 'N/A',
          temperature: r.temperature !== null ? r.temperature : 0,
          sound: r.sound !== null ? r.sound : 0
        }));
      }

    } catch (dbError) {
      console.warn('[API Chart] raw query failed, falling back to TypeScript grouping:', dbError);
      
      // Fallback: Fetch raw records from Prisma and group in memory
      const timeLimit = new Date();
      if (range === 'today') {
        timeLimit.setHours(timeLimit.getHours() - 24);
      } else if (range === '7d') {
        timeLimit.setDate(timeLimit.getDate() - 7);
      } else {
        timeLimit.setDate(timeLimit.getDate() - 30);
      }

      const rawRecords = await prisma.monitoring.findMany({
        where: { createdAt: { gte: timeLimit } },
        orderBy: { createdAt: 'asc' },
      });

      const groups: Record<string, { tempSum: number; soundSum: number; count: number }> = {};
      
      rawRecords.forEach((rec) => {
        let label = '';
        const d = new Date(rec.createdAt);
        if (range === 'today') {
          label = `${String(d.getHours()).padStart(2, '0')}:00`;
        } else if (range === '7d') {
          label = `${d.getDate()} ${d.toLocaleString('default', { month: 'short' })} ${String(d.getHours()).padStart(2, '0')}:00`;
        } else {
          label = `${d.getDate()} ${d.toLocaleString('default', { month: 'short' })}`;
        }

        if (!groups[label]) {
          groups[label] = { tempSum: 0, soundSum: 0, count: 0 };
        }
        groups[label].tempSum += rec.temperature;
        groups[label].soundSum += rec.sound;
        groups[label].count += 1;
      });

      data = Object.entries(groups).map(([label, val]) => ({
        label,
        temperature: Math.round((val.tempSum / val.count) * 10) / 10,
        sound: Math.round((val.soundSum / val.count) * 10) / 10,
      }));
    }

    return NextResponse.json(data);
  } catch (error) {
    console.error('[API Chart] global error:', error instanceof Error ? error.message : error);
    return NextResponse.json(
      { error: 'Failed to fetch chart data' },
      { status: 500 }
    );
  }
}
