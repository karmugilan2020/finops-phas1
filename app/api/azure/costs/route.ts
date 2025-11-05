import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { CacheService } from '@/lib/cache';
import { getTenantIdFromRequest } from '@/lib/auth';
import { getExchangeRate, formatCurrency, calculateBillingPeriod } from '@/lib/currency';

/**
 * FinOps-Grade Azure Cost API with Multi-Currency Support
 *
 * This API provides accurate monthly billing data matching Azure Cost Management
 * Key Features:
 * - Multiple billing periods (current month, last month, last 3/6/12 months, YTD)
 * - Multi-currency support (USD, INR)
 * - Real-time exchange rate conversion
 * - Month-over-month comparison
 * - Cost breakdown by service and location (Azure-specific)
 * - Daily cost trends
 * - Export-ready data format
 */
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
    const view = searchParams.get('view') || 'current_month';
    const currency = searchParams.get('currency') || 'USD'; // 'USD', 'INR', or 'BOTH'
    let startDate = searchParams.get('startDate');
    let endDate = searchParams.get('endDate');

    // Calculate date ranges based on view
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    if (!startDate && !endDate && view !== 'custom') {
      // Use predefined periods
      if (['current_month', 'last_month', 'last_3_months', 'last_6_months', 'last_12_months', 'year_to_date'].includes(view)) {
        const period = calculateBillingPeriod(view as any);
        startDate = period.startDate;
        endDate = period.endDate;
      } else if (view === 'last_30_days') {
        // Legacy support for last_30_days
        const thirtyDaysAgo = new Date(today);
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
        startDate = thirtyDaysAgo.toISOString().split('T')[0];
        endDate = today.toISOString().split('T')[0];
      }
    }

    // Default to current month if no dates provided
    if (!startDate || !endDate) {
      startDate = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
      endDate = today.toISOString().split('T')[0];
    }

    // Get exchange rate for currency conversion
    const exchangeRateData = await getExchangeRate();

    // Generate cache key (include currency in cache key)
    const cacheKey = `azure:costs:summary:${view}:${currency}:${startDate}:${endDate}`;

    // Check cache first (5 minute TTL for cost data)
    const cached = await CacheService.get(tenantId, cacheKey);
    if (cached) {
      console.log('💾 Returning cached Azure cost data');
      return NextResponse.json(cached);
    }

    // Build query filters for Azure provider
    const whereClause: any = {
      tenantId,
      provider: 'azure' // Filter for Azure costs only
    };

    if (startDate || endDate) {
      whereClause.date = {};
      if (startDate) {
        whereClause.date.gte = new Date(startDate);
      }
      if (endDate) {
        // Include the end date by adding 1 day and using less than
        const endDatePlusOne = new Date(endDate);
        endDatePlusOne.setDate(endDatePlusOne.getDate() + 1);
        whereClause.date.lt = endDatePlusOne;
      }
    }

    console.log('🔍 Fetching Azure cost data:', {
      view,
      startDate,
      endDate,
      tenantId,
      provider: 'azure',
    });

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

    console.log(`📊 Found ${costData.length} Azure cost records`);

    // Calculate accurate summary
    // Key: Sum costs per service/location/date combination (no double counting)
    const totalCost = costData.reduce((sum, item) => sum + parseFloat(item.totalCost.toString()), 0);

    // Group by service (sum across all dates and locations)
    const costByService = costData.reduce((acc, item) => {
      if (!acc[item.service]) {
        acc[item.service] = 0;
      }
      acc[item.service] += parseFloat(item.totalCost.toString());
      return acc;
    }, {} as Record<string, number>);

    // Group by location (Azure uses location instead of region)
    const costByLocation = costData.reduce((acc, item) => {
      const location = item.region || 'Unknown';
      if (!acc[location]) {
        acc[location] = 0;
      }
      acc[location] += parseFloat(item.totalCost.toString());
      return acc;
    }, {} as Record<string, number>);

    // Daily cost trends (sum all services/locations per day)
    const costByDate = costData.reduce((acc, item) => {
      const dateKey = item.date.toISOString().split('T')[0];
      if (!acc[dateKey]) {
        acc[dateKey] = 0;
      }
      acc[dateKey] += parseFloat(item.totalCost.toString());
      return acc;
    }, {} as Record<string, number>);

    // Calculate month-over-month comparison if current month
    let previousMonthCost = 0;
    let costTrend = 'stable';
    let trendPercentage = 0;

    if (view === 'current_month') {
      // Get previous month data
      const previousMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const previousMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0);

      const previousMonthData = await db.costData.findMany({
        where: {
          tenantId,
          provider: 'azure',
          date: {
            gte: previousMonthStart,
            lte: previousMonthEnd,
          },
        },
      });

      previousMonthCost = previousMonthData.reduce(
        (sum, item) => sum + parseFloat(item.totalCost.toString()),
        0
      );

      // Calculate trend
      if (previousMonthCost > 0) {
        trendPercentage = ((totalCost - previousMonthCost) / previousMonthCost) * 100;
        if (trendPercentage > 5) {
          costTrend = 'increasing';
        } else if (trendPercentage < -5) {
          costTrend = 'decreasing';
        }
      }
    }

    // Calculate daily average
    const daysInPeriod = Object.keys(costByDate).length;
    const dailyAverage = daysInPeriod > 0 ? totalCost / daysInPeriod : 0;

    // Forecast month-end cost (for current month only)
    let forecastedMonthEndCost = totalCost;
    if (view === 'current_month') {
      const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
      const currentDay = now.getDate();
      if (currentDay > 0 && dailyAverage > 0) {
        forecastedMonthEndCost = dailyAverage * daysInMonth;
      }
    }

    // Helper function to convert costs based on currency preference
    const convertCost = (amountUSD: number) => {
      if (currency === 'INR') {
        return Math.round(amountUSD * exchangeRateData.rate * 100) / 100;
      }
      return Math.round(amountUSD * 100) / 100;
    };

    const formatCostObject = (amountUSD: number) => {
      const usd = Math.round(amountUSD * 100) / 100;
      const inr = Math.round(amountUSD * exchangeRateData.rate * 100) / 100;

      if (currency === 'BOTH') {
        return {
          usd,
          inr,
          display: `$${usd.toLocaleString()} / ₹${inr.toLocaleString()}`,
        };
      } else if (currency === 'INR') {
        return {
          value: inr,
          display: `₹${inr.toLocaleString()}`,
          currency: 'INR',
        };
      } else {
        return {
          value: usd,
          display: `$${usd.toLocaleString()}`,
          currency: 'USD',
        };
      }
    };

    const result = {
      view,
      period: {
        start: startDate || costData[costData.length - 1]?.date.toISOString().split('T')[0],
        end: endDate || costData[0]?.date.toISOString().split('T')[0],
        daysInPeriod,
      },
      currency: {
        selected: currency,
        exchangeRate: exchangeRateData.rate,
        lastUpdated: exchangeRateData.lastUpdated,
        source: exchangeRateData.source,
      },
      summary: currency === 'BOTH' ? {
        totalCost: {
          usd: Math.round(totalCost * 100) / 100,
          inr: Math.round(totalCost * exchangeRateData.rate * 100) / 100,
        },
        dailyAverage: {
          usd: Math.round(dailyAverage * 100) / 100,
          inr: Math.round(dailyAverage * exchangeRateData.rate * 100) / 100,
        },
        forecastedMonthEndCost: {
          usd: Math.round(forecastedMonthEndCost * 100) / 100,
          inr: Math.round(forecastedMonthEndCost * exchangeRateData.rate * 100) / 100,
        },
        previousMonthCost: {
          usd: Math.round(previousMonthCost * 100) / 100,
          inr: Math.round(previousMonthCost * exchangeRateData.rate * 100) / 100,
        },
        costTrend,
        trendPercentage: Math.round(trendPercentage * 100) / 100,
      } : {
        totalCost: convertCost(totalCost),
        dailyAverage: convertCost(dailyAverage),
        forecastedMonthEndCost: convertCost(forecastedMonthEndCost),
        previousMonthCost: convertCost(previousMonthCost),
        costTrend,
        trendPercentage: Math.round(trendPercentage * 100) / 100,
        currency: currency === 'INR' ? 'INR' : 'USD',
      },
      costByService: Object.entries(costByService)
        .map(([service, cost]) => ({
          service,
          cost: convertCost(cost),
          costUSD: Math.round(cost * 100) / 100,
          costINR: Math.round(cost * exchangeRateData.rate * 100) / 100,
          percentage: totalCost > 0 ? Math.round((cost / totalCost) * 10000) / 100 : 0,
        }))
        .sort((a, b) => b.costUSD - a.costUSD),
      costByLocation: Object.entries(costByLocation)
        .map(([location, cost]) => ({
          location,
          cost: convertCost(cost),
          costUSD: Math.round(cost * 100) / 100,
          costINR: Math.round(cost * exchangeRateData.rate * 100) / 100,
          percentage: totalCost > 0 ? Math.round((cost / totalCost) * 10000) / 100 : 0,
        }))
        .sort((a, b) => b.costUSD - a.costUSD),
      dailyTrends: Object.entries(costByDate)
        .map(([date, cost]) => ({
          date,
          cost: convertCost(cost),
          costUSD: Math.round(cost * 100) / 100,
          costINR: Math.round(cost * exchangeRateData.rate * 100) / 100,
        }))
        .sort((a, b) => a.date.localeCompare(b.date)),
      dataPoints: costData.map((item) => {
        const costUSD = Math.round(parseFloat(item.totalCost.toString()) * 100) / 100;
        return {
          date: item.date.toISOString().split('T')[0],
          service: item.service,
          location: item.region, // Azure uses location terminology
          cost: currency === 'INR' ? Math.round(costUSD * exchangeRateData.rate * 100) / 100 : costUSD,
          costUSD,
          costINR: Math.round(costUSD * exchangeRateData.rate * 100) / 100,
          provider: item.provider,
          credentialName: item.credential.name,
        };
      }),
      metadata: {
        recordCount: costData.length,
        provider: 'azure',
        queriedAt: new Date().toISOString(),
      },
    };

    console.log('✅ Azure cost summary calculated:', {
      totalCost: result.summary.totalCost,
      dailyAverage: result.summary.dailyAverage,
      forecastedMonthEndCost: result.summary.forecastedMonthEndCost,
      servicesCount: result.costByService.length,
      locationsCount: result.costByLocation.length,
    });

    // Cache for 5 minutes (costs update frequently)
    await CacheService.set(tenantId, cacheKey, result, 300);

    return NextResponse.json(result);
  } catch (error: any) {
    console.error('❌ Failed to fetch Azure costs:', error);
    return NextResponse.json(
      { error: 'Failed to fetch Azure costs', details: error.message },
      { status: 500 }
    );
  }
}
