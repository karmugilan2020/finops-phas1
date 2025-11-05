import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getAuthContext } from '@/lib/auth';
import { subDays, addDays, format } from 'date-fns';

export async function GET(request: NextRequest) {
  try {
    const context = await getAuthContext(request);
    if (!context) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get query parameters
    const searchParams = request.nextUrl.searchParams;
    const forecastDays = parseInt(searchParams.get('days') || '30');
    const historicalDays = 30; // Use last 30 days for forecasting

    // Calculate date ranges
    const today = new Date();
    const historicalStart = subDays(today, historicalDays);

    // Get historical cost data
    const costData = await db.costData.findMany({
      where: {
        tenantId: context.tenantId,
        provider: 'azure',
        date: {
          gte: historicalStart,
          lte: today,
        },
      },
      select: {
        date: true,
        totalCost: true,
      },
      orderBy: {
        date: 'asc',
      },
    });

    // Group by date and calculate daily totals
    const dailyTotals = new Map<string, number>();
    for (const item of costData) {
      const dateStr = format(item.date, 'yyyy-MM-dd');
      dailyTotals.set(dateStr, (dailyTotals.get(dateStr) || 0) + Number(item.totalCost));
    }

    const historicalData = Array.from(dailyTotals.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, cost]) => ({ date, cost }));

    // Simple linear regression for forecasting
    const costs = historicalData.map(d => d.cost);
    const n = costs.length;

    if (n === 0) {
      return NextResponse.json({
        forecast: [],
        historical: [],
        summary: {
          avgDailyCost: 0,
          forecastedTotal: 0,
          confidence: 'low',
        },
        period: { historicalStart, forecastEnd: today, forecastDays },
      });
    }

    // Calculate average and trend
    const avgCost = costs.reduce((a, b) => a + b, 0) / n;

    // Simple moving average for trend
    const recentAvg = costs.slice(-7).reduce((a, b) => a + b, 0) / Math.min(7, costs.length);
    const dailyGrowth = (recentAvg - avgCost) / historicalDays;

    // Generate forecast
    const forecast = [];
    let forecastTotal = 0;

    for (let i = 1; i <= forecastDays; i++) {
      const forecastDate = addDays(today, i);
      const forecastCost = Math.max(0, avgCost + (dailyGrowth * i));
      forecastTotal += forecastCost;

      forecast.push({
        date: format(forecastDate, 'yyyy-MM-dd'),
        cost: forecastCost,
        confidence: i <= 7 ? 'high' : i <= 14 ? 'medium' : 'low',
      });
    }

    // Calculate confidence based on data consistency
    const variance = costs.reduce((sum, cost) => sum + Math.pow(cost - avgCost, 2), 0) / n;
    const stdDev = Math.sqrt(variance);
    const coefficientOfVariation = avgCost > 0 ? (stdDev / avgCost) : 1;

    let overallConfidence = 'medium';
    if (coefficientOfVariation < 0.2) overallConfidence = 'high';
    else if (coefficientOfVariation > 0.5) overallConfidence = 'low';

    return NextResponse.json({
      forecast,
      historical: historicalData,
      summary: {
        avgDailyCost: avgCost,
        forecastedTotal: forecastTotal,
        confidence: overallConfidence,
        trend: dailyGrowth > 0 ? 'increasing' : dailyGrowth < 0 ? 'decreasing' : 'stable',
        trendRate: dailyGrowth,
      },
      period: {
        historicalStart,
        forecastEnd: addDays(today, forecastDays),
        forecastDays,
      },
    });
  } catch (error: any) {
    console.error('Failed to fetch Azure cost forecast:', error);
    return NextResponse.json(
      { error: 'Failed to fetch Azure cost forecast', details: error.message },
      { status: 500 }
    );
  }
}
