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

    // Get cost data grouped by region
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
        region: true,
        totalCost: true,
        date: true,
      },
      orderBy: {
        date: 'asc',
      },
    });

    // Group by region and calculate totals
    const regionMap = new Map<string, { region: string; totalCost: number; trend: number[] }>();

    for (const item of costData) {
      const region = item.region || 'global';
      const cost = Number(item.totalCost);

      if (!regionMap.has(region)) {
        regionMap.set(region, {
          region,
          totalCost: 0,
          trend: [],
        });
      }

      const regionData = regionMap.get(region)!;
      regionData.totalCost += cost;
      regionData.trend.push(cost);
    }

    // Convert to array and sort by cost
    const result = Array.from(regionMap.values())
      .sort((a, b) => b.totalCost - a.totalCost)
      .map(item => ({
        region: item.region,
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
      regions: result,
      totalCost,
      period: { startDate, endDate, days },
    });
  } catch (error: any) {
    console.error('Failed to fetch Azure cost by region:', error);
    return NextResponse.json(
      { error: 'Failed to fetch Azure cost by region', details: error.message },
      { status: 500 }
    );
  }
}
