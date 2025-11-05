import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getAuthContext } from '@/lib/auth';
import { subDays, format } from 'date-fns';

export async function GET(request: NextRequest) {
  try {
    const context = await getAuthContext(request);
    if (!context) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const searchParams = request.nextUrl.searchParams;
    const days = parseInt(searchParams.get('days') || '30');

    const endDate = new Date();
    const startDate = subDays(endDate, days);

    const costData = await db.costData.findMany({
      where: {
        tenantId: context.tenantId,
        provider: 'gcp',
        date: {
          gte: startDate,
          lte: endDate,
        },
      },
      select: {
        date: true,
        totalCost: true,
        service: true,
      },
      orderBy: {
        date: 'asc',
      },
    });

    const dailyTotals = new Map<string, number>();
    const serviceBreakdown = new Map<string, Map<string, number>>();

    for (const item of costData) {
      const dateStr = format(item.date, 'yyyy-MM-dd');
      const cost = Number(item.totalCost);
      const service = item.service || 'Other';

      dailyTotals.set(dateStr, (dailyTotals.get(dateStr) || 0) + cost);

      if (!serviceBreakdown.has(dateStr)) {
        serviceBreakdown.set(dateStr, new Map());
      }
      const dayServices = serviceBreakdown.get(dateStr)!;
      dayServices.set(service, (dayServices.get(service) || 0) + cost);
    }

    const trend = Array.from(dailyTotals.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, cost]) => ({ date, cost }));

    const servicesTrend = Array.from(serviceBreakdown.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, services]) => ({
        date,
        services: Object.fromEntries(services),
      }));

    const costs = trend.map(t => t.cost);
    const avgCost = costs.length > 0 ? costs.reduce((a, b) => a + b, 0) / costs.length : 0;
    const maxCost = costs.length > 0 ? Math.max(...costs) : 0;
    const minCost = costs.length > 0 ? Math.min(...costs) : 0;

    const recentAvg = costs.slice(-7).reduce((a, b) => a + b, 0) / Math.min(7, costs.length);
    const olderAvg = costs.slice(0, 7).reduce((a, b) => a + b, 0) / Math.min(7, costs.length);
    const trendDirection = recentAvg > olderAvg ? 'increasing' : recentAvg < olderAvg ? 'decreasing' : 'stable';
    const trendPercentage = olderAvg > 0 ? ((recentAvg - olderAvg) / olderAvg) * 100 : 0;

    return NextResponse.json({
      trend,
      servicesTrend,
      statistics: {
        avgCost,
        maxCost,
        minCost,
        totalCost: costs.reduce((a, b) => a + b, 0),
        trendDirection,
        trendPercentage,
      },
      period: { startDate, endDate, days },
    });
  } catch (error: any) {
    console.error('Failed to fetch GCP cost trends:', error);
    return NextResponse.json(
      { error: 'Failed to fetch GCP cost trends', details: error.message },
      { status: 500 }
    );
  }
}
