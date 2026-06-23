import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { Prisma } from '@prisma/client';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const search = searchParams.get('search') || '';
    const page = parseInt(searchParams.get('page') || '1', 10);
    const limit = parseInt(searchParams.get('limit') || '10', 10);
    const startDateStr = searchParams.get('startDate');
    const endDateStr = searchParams.get('endDate');
    const isExport = searchParams.get('export') === 'true';

    const where: Prisma.MonitoringWhereInput = {};

    // Apply text search on deviceId and status
    if (search) {
      where.OR = [
        { deviceId: { contains: search, mode: 'insensitive' } },
        { status: { contains: search, mode: 'insensitive' } },
      ];
    }

    // Apply date range filters
    if (startDateStr || endDateStr) {
      const dateFilter: Prisma.DateTimeFilter = {};
      if (startDateStr) {
        dateFilter.gte = new Date(startDateStr);
      }
      if (endDateStr) {
        const endDate = new Date(endDateStr);
        // Extend to end of day
        endDate.setHours(23, 59, 59, 999);
        dateFilter.lte = endDate;
      }
      where.createdAt = dateFilter;
    }

    // If exporting, bypass pagination skip/take
    if (isExport) {
      const records = await prisma.monitoring.findMany({
        where,
        orderBy: { createdAt: 'desc' },
      });
      return NextResponse.json({ records, total: records.length });
    }

    // Regular paginated query
    const skip = (page - 1) * limit;

    const [total, records] = await prisma.$transaction([
      prisma.monitoring.count({ where }),
      prisma.monitoring.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
    ]);

    const totalPages = Math.ceil(total / limit);

    return NextResponse.json({
      records,
      pagination: {
        total,
        page,
        limit,
        totalPages,
      },
    });
  } catch (error) {
    console.error('[API History] Error:', error instanceof Error ? error.message : error);
    return NextResponse.json(
      { error: 'Failed to fetch monitoring history.' },
      { status: 500 }
    );
  }
}
