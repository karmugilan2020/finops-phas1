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
    const provider = searchParams.get('provider');
    const resourceType = searchParams.get('resourceType');
    const state = searchParams.get('state');
    const region = searchParams.get('region');
    const limit = parseInt(searchParams.get('limit') || '1000', 10); // Default limit of 1000
    const offset = parseInt(searchParams.get('offset') || '0', 10);

    // Generate cache key
    const cacheKey = `resources:${provider || 'all'}:${resourceType || 'all'}:${state || 'all'}:${region || 'all'}`;

    // Check cache first
    const cached = await CacheService.get(tenantId, cacheKey);
    if (cached) {
      return NextResponse.json(cached);
    }

    // Build query filters
    const whereClause: any = { tenantId };
    if (provider) whereClause.provider = provider;
    if (resourceType) whereClause.resourceType = resourceType;
    if (state) whereClause.state = state;
    if (region) whereClause.region = region;

    // First, get the total count for summary statistics
    const totalCount = await db.cloudResource.count({ where: whereClause });

    // Then query database with pagination
    const resources = await db.cloudResource.findMany({
      where: whereClause,
      include: {
        credential: {
          select: {
            name: true,
            provider: true,
          },
        },
      },
      orderBy: [
        { monthlyCost: 'desc' },
        { name: 'asc' },
      ],
      take: Math.min(limit, 1000), // Max 1000 resources per request
      skip: offset,
    });

    // Calculate summary (convert Prisma Decimal to number)
    const summary = {
      totalResources: resources.length,
      totalMonthlyCost: resources.reduce((sum, r) => sum + (r.monthlyCost ? parseFloat(r.monthlyCost.toString()) : 0), 0),
      byType: resources.reduce((acc, r) => {
        if (!acc[r.resourceType]) {
          acc[r.resourceType] = { count: 0, cost: 0 };
        }
        acc[r.resourceType].count++;
        acc[r.resourceType].cost += r.monthlyCost ? parseFloat(r.monthlyCost.toString()) : 0;
        return acc;
      }, {} as Record<string, { count: number; cost: number }>),
      byState: resources.reduce((acc, r) => {
        if (!acc[r.state]) {
          acc[r.state] = { count: 0, cost: 0 };
        }
        acc[r.state].count++;
        acc[r.state].cost += r.monthlyCost ? parseFloat(r.monthlyCost.toString()) : 0;
        return acc;
      }, {} as Record<string, { count: number; cost: number }>),
      byRegion: resources.reduce((acc, r) => {
        if (!acc[r.region]) {
          acc[r.region] = { count: 0, cost: 0 };
        }
        acc[r.region].count++;
        acc[r.region].cost += r.monthlyCost ? parseFloat(r.monthlyCost.toString()) : 0;
        return acc;
      }, {} as Record<string, { count: number; cost: number }>),
    };

    const result = {
      summary,
      resources: resources.map(r => ({
        id: r.id,
        resourceId: r.resourceId,
        resourceType: r.resourceType,
        name: r.name,
        provider: r.provider,
        region: r.region,
        state: r.state,
        monthlyCost: r.monthlyCost ? parseFloat(r.monthlyCost.toString()) : null,
        optimizationScore: r.optimizationScore,
        tags: r.tags,
        metadata: r.metadata,
        metrics: r.metrics,
        credential: r.credential?.name,
        lastSeen: r.lastSeen,
      })),
      pagination: {
        total: totalCount,
        limit,
        offset,
        hasMore: offset + resources.length < totalCount,
      },
    };

    // Cache for 10 minutes
    await CacheService.set(tenantId, cacheKey, result, 600);

    return NextResponse.json(result);
  } catch (error: any) {
    console.error('Failed to fetch AWS resources:', error);
    return NextResponse.json(
      { error: 'Failed to fetch AWS resources', details: error.message },
      { status: 500 }
    );
  }
}
