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

    // Parse date parameters
    const searchParams = request.nextUrl.searchParams;
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');

    // Generate cache key
    const cacheKey = `costs:summary:${startDate || 'all'}:${endDate || 'all'}`;

    // Check cache first
    const cached = await CacheService.get(tenantId, cacheKey);
    if (cached) {
      return NextResponse.json(cached);
    }

    // Build query filters
    const whereClause: any = { tenantId };

    if (startDate || endDate) {
      whereClause.date = {};
      if (startDate) {
        whereClause.date.gte = new Date(startDate);
      }
      if (endDate) {
        whereClause.date.lte = new Date(endDate);
      }
    }

    // Query database
    const costData = await db.costData.findMany({
      where: whereClause,
      orderBy: { date: 'desc' },
      include: {
        credential: {
          select: {
            name: true,
            provider: true,
          },
        },
      },
    });

    // Calculate summary (convert Prisma Decimal to number)
    const totalCost = costData.reduce((sum, item) => sum + parseFloat(item.totalCost.toString()), 0);

    const costByService = costData.reduce((acc, item) => {
      if (!acc[item.service]) {
        acc[item.service] = 0;
      }
      acc[item.service] += parseFloat(item.totalCost.toString());
      return acc;
    }, {} as Record<string, number>);

    const costByRegion = costData.reduce((acc, item) => {
      if (!acc[item.region]) {
        acc[item.region] = 0;
      }
      acc[item.region] += parseFloat(item.totalCost.toString());
      return acc;
    }, {} as Record<string, number>);

    const result = {
      totalCost,
      currency: costData[0]?.currency || 'USD',
      period: {
        start: startDate || costData[costData.length - 1]?.date,
        end: endDate || costData[0]?.date,
      },
      costByService,
      costByRegion,
      dataPoints: costData.map(item => ({
        date: item.date,
        service: item.service,
        region: item.region,
        cost: parseFloat(item.totalCost.toString()),
        provider: item.provider,
      })),
    };

    // Cache for 1 hour
    await CacheService.set(tenantId, cacheKey, result, 3600);

    return NextResponse.json(result);
  } catch (error: any) {
    console.error('Failed to fetch AWS costs:', error);
    return NextResponse.json(
      { error: 'Failed to fetch AWS costs', details: error.message },
      { status: 500 }
    );
  }
}
