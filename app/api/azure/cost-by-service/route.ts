import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getAuthContext } from '@/lib/auth';
import { subDays } from 'date-fns';

export async function GET(request: NextRequest) {
  try {
    const context = await getAuthContext(request);
    if (!context) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get query parameters
    const searchParams = request.nextUrl.searchParams;
    const days = parseInt(searchParams.get('days') || '30');

    // Calculate date range
    const endDate = new Date();
    const startDate = subDays(endDate, days);

    // Get cost data grouped by service
    const costData = await db.costData.findMany({
      where: {
        tenantId: context.tenantId,
        provider: 'azure',
        date: {
          gte: startDate,
          lte: endDate,
        },
      },
      select: {
        service: true,
        totalCost: true,
        date: true,
      },
      orderBy: {
        date: 'asc',
      },
    });

    // Group by service and calculate totals
    const serviceMap = new Map<string, { service: string; totalCost: number; trend: number[] }>();

    for (const item of costData) {
      const service = item.service || 'Other';
      const cost = Number(item.totalCost);

      if (!serviceMap.has(service)) {
        serviceMap.set(service, {
          service,
          totalCost: 0,
          trend: [],
        });
      }

      const serviceData = serviceMap.get(service)!;
      serviceData.totalCost += cost;
      serviceData.trend.push(cost);
    }

    // Convert to array and sort by cost
    const result = Array.from(serviceMap.values())
      .sort((a, b) => b.totalCost - a.totalCost)
      .map(item => ({
        service: item.service,
        cost: item.totalCost,
        percentage: 0, // Will calculate after we have total
        trend: item.trend,
      }));

    // Calculate total and percentages
    const totalCost = result.reduce((sum, item) => sum + item.cost, 0);
    result.forEach(item => {
      item.percentage = totalCost > 0 ? (item.cost / totalCost) * 100 : 0;
    });

    return NextResponse.json({
      services: result,
      totalCost,
      period: { startDate, endDate, days },
    });
  } catch (error: any) {
    console.error('Failed to fetch Azure cost by service:', error);
    return NextResponse.json(
      { error: 'Failed to fetch Azure cost by service', details: error.message },
      { status: 500 }
    );
  }
}
