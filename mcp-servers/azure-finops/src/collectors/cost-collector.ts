/**
 * Azure Cost Management Collector
 * Collects billing and cost data from Azure Cost Management API
 */

import { CostManagementClient } from '@azure/arm-costmanagement';
import { ClientSecretCredential } from '@azure/identity';
import { format, subDays, startOfMonth, endOfMonth, subMonths } from 'date-fns';
import type { AzureCredentials, AzureCostData, AzureCostSummary } from '../types.js';

export class AzureCostCollector {
  private client: CostManagementClient | null = null;
  private credentials: AzureCredentials | null = null;

  /**
   * Initialize with Azure credentials
   */
  initialize(credentials: AzureCredentials) {
    const credential = new ClientSecretCredential(
      credentials.tenantId,
      credentials.clientId,
      credentials.clientSecret
    );

    this.client = new CostManagementClient(credential);
    this.credentials = credentials;
  }

  /**
   * Get cost summary for a date range
   */
  async getCostSummary(startDate: Date, endDate: Date): Promise<AzureCostSummary> {
    if (!this.client || !this.credentials) {
      throw new Error('Azure Cost Collector not initialized');
    }

    const scope = `/subscriptions/${this.credentials.subscriptionId}`;

    try {
      // Query cost data grouped by service and location
      const costData = await this.client.query.usage(scope, {
        type: 'ActualCost',
        timeframe: 'Custom',
        timePeriod: {
          from: startDate,
          to: endDate,
        },
        dataset: {
          granularity: 'Daily',
          aggregation: {
            totalCost: {
              name: 'Cost',
              function: 'Sum',
            },
          },
          grouping: [
            {
              type: 'Dimension',
              name: 'ServiceName',
            },
            {
              type: 'Dimension',
              name: 'ResourceLocation',
            },
          ],
        },
      });

      // Process the cost data
      const costItems: AzureCostData[] = [];
      let totalCost = 0;
      const costByService = new Map<string, number>();
      const costByLocation = new Map<string, number>();
      const dailyCosts = new Map<string, number>();

      if (costData.properties?.rows) {
        for (const row of costData.properties.rows) {
          const cost = Number(row[0]) || 0;
          const date = row[1] as string;
          const service = row[2] as string || 'Unknown';
          const location = row[3] as string || 'global';
          const currency = row[4] as string || 'USD';

          costItems.push({
            date,
            service,
            location,
            cost,
            currency,
          });

          totalCost += cost;

          // Aggregate by service
          costByService.set(service, (costByService.get(service) || 0) + cost);

          // Aggregate by location
          costByLocation.set(location, (costByLocation.get(location) || 0) + cost);

          // Aggregate by day
          const dateKey = date.split('T')[0];
          dailyCosts.set(dateKey, (dailyCosts.get(dateKey) || 0) + cost);
        }
      }

      // Calculate percentages and sort
      const costByServiceArray = Array.from(costByService.entries())
        .map(([service, cost]) => ({
          service,
          cost,
          percentage: totalCost > 0 ? (cost / totalCost) * 100 : 0,
        }))
        .sort((a, b) => b.cost - a.cost);

      const costByLocationArray = Array.from(costByLocation.entries())
        .map(([location, cost]) => ({
          location,
          cost,
          percentage: totalCost > 0 ? (cost / totalCost) * 100 : 0,
        }))
        .sort((a, b) => b.cost - a.cost);

      const dailyTrends = Array.from(dailyCosts.entries())
        .map(([date, cost]) => ({ date, cost }))
        .sort((a, b) => a.date.localeCompare(b.date));

      const daysInPeriod = Math.ceil(
        (endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)
      );

      return {
        totalCost,
        currency: 'USD',
        startDate: format(startDate, 'yyyy-MM-dd'),
        endDate: format(endDate, 'yyyy-MM-dd'),
        daysInPeriod,
        costByService: costByServiceArray,
        costByLocation: costByLocationArray,
        dailyTrends,
      };
    } catch (error: any) {
      console.error('Error fetching Azure cost data:', error);
      throw new Error(`Failed to fetch Azure costs: ${error.message}`);
    }
  }

  /**
   * Get cost forecast for the month
   */
  async getCostForecast(): Promise<{
    currentMonthCost: number;
    forecastedMonthEndCost: number;
    daysElapsed: number;
    daysRemaining: number;
  }> {
    const now = new Date();
    const monthStart = startOfMonth(now);
    const monthEnd = endOfMonth(now);

    const summary = await this.getCostSummary(monthStart, now);

    const daysElapsed = Math.ceil((now.getTime() - monthStart.getTime()) / (1000 * 60 * 60 * 24));
    const daysInMonth = Math.ceil(
      (monthEnd.getTime() - monthStart.getTime()) / (1000 * 60 * 60 * 24)
    );
    const daysRemaining = daysInMonth - daysElapsed;

    const dailyAverage = summary.totalCost / daysElapsed;
    const forecastedMonthEndCost = dailyAverage * daysInMonth;

    return {
      currentMonthCost: summary.totalCost,
      forecastedMonthEndCost,
      daysElapsed,
      daysRemaining,
    };
  }

  /**
   * Get cost trends (week-over-week comparison)
   */
  async getCostTrends(): Promise<{
    thisWeek: number;
    lastWeek: number;
    change: number;
    changePercentage: number;
    trend: 'increasing' | 'decreasing' | 'stable';
  }> {
    const now = new Date();
    const lastWeekStart = subDays(now, 14);
    const lastWeekEnd = subDays(now, 7);
    const thisWeekStart = subDays(now, 7);

    const lastWeekSummary = await this.getCostSummary(lastWeekStart, lastWeekEnd);
    const thisWeekSummary = await this.getCostSummary(thisWeekStart, now);

    const change = thisWeekSummary.totalCost - lastWeekSummary.totalCost;
    const changePercentage =
      lastWeekSummary.totalCost > 0 ? (change / lastWeekSummary.totalCost) * 100 : 0;

    let trend: 'increasing' | 'decreasing' | 'stable' = 'stable';
    if (Math.abs(changePercentage) < 5) {
      trend = 'stable';
    } else if (changePercentage > 0) {
      trend = 'increasing';
    } else {
      trend = 'decreasing';
    }

    return {
      thisWeek: thisWeekSummary.totalCost,
      lastWeek: lastWeekSummary.totalCost,
      change,
      changePercentage,
      trend,
    };
  }

  /**
   * Get cost by service for a date range
   */
  async getCostByService(
    startDate: Date,
    endDate: Date
  ): Promise<Array<{ service: string; cost: number; percentage: number }>> {
    const summary = await this.getCostSummary(startDate, endDate);
    return summary.costByService;
  }

  /**
   * Get cost by location for a date range
   */
  async getCostByLocation(
    startDate: Date,
    endDate: Date
  ): Promise<Array<{ location: string; cost: number; percentage: number }>> {
    const summary = await this.getCostSummary(startDate, endDate);
    return summary.costByLocation;
  }
}
