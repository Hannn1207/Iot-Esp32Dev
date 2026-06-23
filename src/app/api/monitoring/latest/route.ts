import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const latestRecord = await prisma.monitoring.findFirst({
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json(latestRecord || null);
  } catch (error) {
    console.error('[API Latest] Error:', error instanceof Error ? error.message : error);
    return NextResponse.json(
      { error: 'Failed to fetch latest monitoring entry.' },
      { status: 500 }
    );
  }
}
