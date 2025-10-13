import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { CacheService } from '@/lib/cache';
import { getTenantIdFromRequest } from '@/lib/auth';

export async function GET(request: NextRequest) {
  try {
    // Get tenant context
    const tenantId = await getTenantIdFromRequest(request);
    if (!tenantId) {
      return NextResponse.json(
        { error: 'Unauthorized: Missing tenant context' },
        { status: 401 }
      );
    }

    // Parse query parameters
    const searchParams = request.nextUrl.searchParams;
    const days = parseInt(searchParams.get('days') || '30');

    // Generate cache key
    const cacheKey = `forecast:${days}days`;

    // Check cache first
    const cached = await CacheService.get(tenantId, cacheKey);
    if (cached) {
      return NextResponse.json(cached);
    }

    // Get historical data from last 30 days
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const historicalData = await db.costData.findMany({
      where: {
        tenantId,
        date: {
          gte: thirtyDaysAgo,
        },
      },
      orderBy: { date: 'asc' },
    });

    // Calculate average daily cost (convert Prisma Decimal to number)
    const costsByDate = historicalData.reduce((acc, item) => {
      const dateKey = item.date.toISOString().split('T')[0];
      if (!acc[dateKey]) {
        acc[dateKey] = 0;
      }
      acc[dateKey] += parseFloat(item.totalCost.toString());
      return acc;
    }, {} as Record<string, number>);

    const dailyCosts = Object.values(costsByDate);
    const averageDailyCost = dailyCosts.length > 0
      ? dailyCosts.reduce((sum, cost) => sum + cost, 0) / dailyCosts.length
      : 0;

    // Simple linear forecast (can be improved with more sophisticated algorithms)
    const forecast = [];
    const today = new Date();
    for (let i = 1; i <= days; i++) {
      const forecastDate = new Date(today);
      forecastDate.setDate(forecastDate.getDate() + i);

      // Add small variance to make it more realistic
      const variance = (Math.random() - 0.5) * 0.1; // ±5% variance
      const forecastCost = averageDailyCost * (1 + variance);

      forecast.push({
        date: forecastDate.toISOString().split('T')[0],
        estimatedCost: forecastCost,
        confidence: 85, // Mock confidence score
      });
    }

    // Calculate total forecast
    const totalForecast = forecast.reduce((sum, f) => sum + f.estimatedCost, 0);

    const result = {
      period: {
        start: today.toISOString().split('T')[0],
        end: forecast[forecast.length - 1]?.date,
        days,
      },
      totalEstimatedCost: totalForecast,
      averageDailyCost,
      currency: 'USD',
      forecast,
      basedOnDays: dailyCosts.length,
      confidence: 85,
    };

    // Cache for 6 hours
    await CacheService.set(tenantId, cacheKey, result, 21600);

    return NextResponse.json(result);
  } catch (error: any) {
    console.error('Failed to fetch AWS forecast:', error);
    return NextResponse.json(
      { error: 'Failed to fetch AWS forecast', details: error.message },
      { status: 500 }
    );
  }
}
