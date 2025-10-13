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
    const cacheKey = `trends:${days}days`;

    // Check cache first
    const cached = await CacheService.get(tenantId, cacheKey);
    if (cached) {
      return NextResponse.json(cached);
    }

    // Get current period data
    const currentPeriodStart = new Date();
    currentPeriodStart.setDate(currentPeriodStart.getDate() - days);

    const currentPeriodData = await db.costData.findMany({
      where: {
        tenantId,
        date: {
          gte: currentPeriodStart,
        },
      },
    });

    // Get previous period data for comparison
    const previousPeriodStart = new Date(currentPeriodStart);
    previousPeriodStart.setDate(previousPeriodStart.getDate() - days);

    const previousPeriodData = await db.costData.findMany({
      where: {
        tenantId,
        date: {
          gte: previousPeriodStart,
          lt: currentPeriodStart,
        },
      },
    });

    // Calculate totals (convert Prisma Decimal to number)
    const currentTotal = currentPeriodData.reduce((sum, item) => sum + parseFloat(item.totalCost.toString()), 0);
    const previousTotal = previousPeriodData.reduce((sum, item) => sum + parseFloat(item.totalCost.toString()), 0);

    // Calculate change
    const change = currentTotal - previousTotal;
    const changePercentage = previousTotal > 0 ? (change / previousTotal) * 100 : 0;

    // Calculate trends by service
    const currentByService = currentPeriodData.reduce((acc, item) => {
      if (!acc[item.service]) acc[item.service] = 0;
      acc[item.service] += parseFloat(item.totalCost.toString());
      return acc;
    }, {} as Record<string, number>);

    const previousByService = previousPeriodData.reduce((acc, item) => {
      if (!acc[item.service]) acc[item.service] = 0;
      acc[item.service] += parseFloat(item.totalCost.toString());
      return acc;
    }, {} as Record<string, number>);

    const servicesTrends = Object.keys({ ...currentByService, ...previousByService }).map(service => {
      const current = currentByService[service] || 0;
      const previous = previousByService[service] || 0;
      const serviceChange = current - previous;
      const serviceChangePercentage = previous > 0 ? (serviceChange / previous) * 100 : 0;

      return {
        service,
        currentCost: current,
        previousCost: previous,
        change: serviceChange,
        changePercentage: serviceChangePercentage,
      };
    });

    // Calculate trends by region
    const currentByRegion = currentPeriodData.reduce((acc, item) => {
      if (!acc[item.region]) acc[item.region] = 0;
      acc[item.region] += parseFloat(item.totalCost.toString());
      return acc;
    }, {} as Record<string, number>);

    const previousByRegion = previousPeriodData.reduce((acc, item) => {
      if (!acc[item.region]) acc[item.region] = 0;
      acc[item.region] += parseFloat(item.totalCost.toString());
      return acc;
    }, {} as Record<string, number>);

    const regionTrends = Object.keys({ ...currentByRegion, ...previousByRegion }).map(region => {
      const current = currentByRegion[region] || 0;
      const previous = previousByRegion[region] || 0;
      const regionChange = current - previous;
      const regionChangePercentage = previous > 0 ? (regionChange / previous) * 100 : 0;

      return {
        region,
        currentCost: current,
        previousCost: previous,
        change: regionChange,
        changePercentage: regionChangePercentage,
      };
    });

    const result = {
      period: {
        current: {
          start: currentPeriodStart.toISOString().split('T')[0],
          end: new Date().toISOString().split('T')[0],
        },
        previous: {
          start: previousPeriodStart.toISOString().split('T')[0],
          end: currentPeriodStart.toISOString().split('T')[0],
        },
      },
      overall: {
        currentTotal,
        previousTotal,
        change,
        changePercentage,
        trend: change > 0 ? 'increasing' : change < 0 ? 'decreasing' : 'stable',
      },
      byService: servicesTrends.sort((a, b) => Math.abs(b.change) - Math.abs(a.change)),
      byRegion: regionTrends.sort((a, b) => Math.abs(b.change) - Math.abs(a.change)),
      currency: 'USD',
    };

    // Cache for 2 hours
    await CacheService.set(tenantId, cacheKey, result, 7200);

    return NextResponse.json(result);
  } catch (error: any) {
    console.error('Failed to fetch AWS trends:', error);
    return NextResponse.json(
      { error: 'Failed to fetch AWS trends', details: error.message },
      { status: 500 }
    );
  }
}
