import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getAuthContext } from '@/lib/auth';

export async function GET(request: NextRequest) {
  try {
    const context = await getAuthContext(request);
    if (!context) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get recommendations for Azure resources
    const recommendations = await db.recommendation.findMany({
      where: {
        tenantId: context.tenantId,
        provider: 'azure',
        status: {
          in: ['open', 'accepted'],
        },
      },
      include: {
        resource: {
          select: {
            id: true,
            name: true,
            resourceType: true,
            region: true,
          },
        },
      },
      orderBy: [
        { savings: 'desc' },
        { createdAt: 'desc' },
      ],
    });

    // Calculate summary statistics
    const totalSavings = recommendations.reduce(
      (sum, rec) => sum + Number(rec.savings || 0),
      0
    );

    const byType = recommendations.reduce((acc, rec) => {
      const type = rec.type || 'other';
      if (!acc[type]) {
        acc[type] = { count: 0, savings: 0 };
      }
      acc[type].count++;
      acc[type].savings += Number(rec.savings || 0);
      return acc;
    }, {} as Record<string, { count: number; savings: number }>);

    return NextResponse.json({
      recommendations,
      summary: {
        total: recommendations.length,
        totalSavings,
        byType,
      },
    });
  } catch (error: any) {
    console.error('Failed to fetch Azure recommendations:', error);
    return NextResponse.json(
      { error: 'Failed to fetch Azure recommendations', details: error.message },
      { status: 500 }
    );
  }
}
