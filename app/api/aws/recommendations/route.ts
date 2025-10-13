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
    const status = searchParams.get('status');
    const type = searchParams.get('type');
    const impact = searchParams.get('impact');

    // Generate cache key
    const cacheKey = `recommendations:${status || 'all'}:${type || 'all'}:${impact || 'all'}`;

    // Check cache first
    const cached = await CacheService.get(tenantId, cacheKey);
    if (cached) {
      return NextResponse.json(cached);
    }

    // Build query filters
    const whereClause: any = { tenantId };
    if (status) whereClause.status = status;
    if (type) whereClause.type = type;
    if (impact) whereClause.impact = impact;

    // Query database
    const recommendations = await db.recommendation.findMany({
      where: whereClause,
      include: {
        resource: {
          select: {
            resourceId: true,
            resourceType: true,
            name: true,
            region: true,
          },
        },
      },
      orderBy: [
        { savings: 'desc' },
        { createdAt: 'desc' },
      ],
    });

    // Calculate summary (convert Prisma Decimal to number)
    const summary = {
      totalRecommendations: recommendations.length,
      totalPotentialSavings: recommendations.reduce((sum, r) => sum + parseFloat(r.savings.toString()), 0),
      byType: recommendations.reduce((acc, r) => {
        if (!acc[r.type]) {
          acc[r.type] = { count: 0, savings: 0 };
        }
        acc[r.type].count++;
        acc[r.type].savings += parseFloat(r.savings.toString());
        return acc;
      }, {} as Record<string, { count: number; savings: number }>),
      byImpact: recommendations.reduce((acc, r) => {
        if (!acc[r.impact]) {
          acc[r.impact] = { count: 0, savings: 0 };
        }
        acc[r.impact].count++;
        acc[r.impact].savings += parseFloat(r.savings.toString());
        return acc;
      }, {} as Record<string, { count: number; savings: number }>),
      byStatus: recommendations.reduce((acc, r) => {
        if (!acc[r.status]) {
          acc[r.status] = { count: 0, savings: 0 };
        }
        acc[r.status].count++;
        acc[r.status].savings += parseFloat(r.savings.toString());
        return acc;
      }, {} as Record<string, { count: number; savings: number }>),
    };

    const result = {
      summary,
      recommendations: recommendations.map(r => ({
        id: r.id,
        type: r.type,
        provider: r.provider,
        service: r.service,
        title: r.title,
        description: r.description,
        reason: r.reason,
        currentCost: parseFloat(r.currentCost.toString()),
        projectedCost: parseFloat(r.projectedCost.toString()),
        savings: parseFloat(r.savings.toString()),
        savingsPercentage: parseFloat(r.savingsPercentage.toString()),
        impact: r.impact,
        effort: r.effort,
        confidence: r.confidence,
        status: r.status,
        actionSteps: r.actionSteps,
        resource: r.resource ? {
          id: r.resource.resourceId,
          type: r.resource.resourceType,
          name: r.resource.name,
          region: r.resource.region,
        } : null,
        createdAt: r.createdAt,
      })),
    };

    // Cache for 30 minutes
    await CacheService.set(tenantId, cacheKey, result, 1800);

    return NextResponse.json(result);
  } catch (error: any) {
    console.error('Failed to fetch AWS recommendations:', error);
    return NextResponse.json(
      { error: 'Failed to fetch AWS recommendations', details: error.message },
      { status: 500 }
    );
  }
}
