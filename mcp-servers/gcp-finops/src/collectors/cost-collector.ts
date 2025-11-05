/**
 * GCP Cost Management Collector
 * Collects billing and cost data from BigQuery billing export
 */

import { BigQuery } from '@google-cloud/bigquery';
import { format, subDays, startOfMonth, endOfMonth, subMonths } from 'date-fns';
import type { GCPCredentials, GCPCostData, GCPCostSummary } from '../types.js';

export class GCPCostCollector {
  private bigquery: BigQuery | null = null;
  private credentials: GCPCredentials | null = null;
  private billingDataset: string = '';
  private billingTable: string = '';

  /**
   * Initialize with GCP credentials
   * @param billingDataset - BigQuery dataset containing billing export (e.g., 'billing_export')
   * @param billingTable - BigQuery table name (e.g., 'gcp_billing_export_v1_XXXXX')
   */
  initialize(
    credentials: GCPCredentials,
    billingDataset: string = 'billing_export',
    billingTable?: string
  ) {
    try {
      const serviceAccount = JSON.parse(credentials.serviceAccountJson);

      this.bigquery = new BigQuery({
        projectId: credentials.projectId,
        credentials: serviceAccount,
      });

      this.credentials = credentials;
      this.billingDataset = billingDataset;

      // If table not provided, use default pattern
      this.billingTable = billingTable || `gcp_billing_export_v1_${credentials.projectId.replace(/-/g, '_')}`;

      console.log('GCP Cost Collector initialized successfully');
    } catch (error) {
      console.error('Failed to initialize GCP Cost Collector:', error);
      throw new Error(`Cost Collector initialization failed: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /**
   * Get cost summary for a date range
   */
  async getCostSummary(startDate: Date, endDate: Date): Promise<GCPCostSummary> {
    if (!this.bigquery || !this.credentials) {
      throw new Error('GCP Cost Collector not initialized');
    }

    try {
      const startDateStr = format(startDate, 'yyyy-MM-dd');
      const endDateStr = format(endDate, 'yyyy-MM-dd');

      // Query billing data from BigQuery
      const query = `
        SELECT
          DATE(usage_start_time) as usage_date,
          service.description as service_name,
          location.location as location,
          project.id as project_id,
          sku.description as sku_description,
          SUM(cost) as total_cost,
          currency as currency
        FROM
          \`${this.credentials.projectId}.${this.billingDataset}.${this.billingTable}\`
        WHERE
          DATE(usage_start_time) >= @start_date
          AND DATE(usage_start_time) <= @end_date
          AND project.id = @project_id
        GROUP BY
          usage_date,
          service_name,
          location,
          project_id,
          sku_description,
          currency
        ORDER BY
          usage_date ASC
      `;

      const options = {
        query: query,
        params: {
          start_date: startDateStr,
          end_date: endDateStr,
          project_id: this.credentials.projectId,
        },
      };

      const [rows] = await this.bigquery.query(options);

      // Process the cost data
      const costItems: GCPCostData[] = [];
      let totalCost = 0;
      const costByService = new Map<string, number>();
      const costByRegion = new Map<string, number>();
      const dailyCosts = new Map<string, number>();

      for (const row of rows) {
        const cost = Number(row.total_cost) || 0;
        const date = row.usage_date ? row.usage_date.value : '';
        const service = row.service_name || 'Unknown';
        const location = row.location || 'global';
        const currency = row.currency || 'USD';

        costItems.push({
          date,
          service,
          location,
          cost,
          currency,
          projectId: row.project_id,
          skuDescription: row.sku_description,
        });

        totalCost += cost;

        // Aggregate by service
        costByService.set(service, (costByService.get(service) || 0) + cost);

        // Aggregate by region
        costByRegion.set(location, (costByRegion.get(location) || 0) + cost);

        // Aggregate by day
        dailyCosts.set(date, (dailyCosts.get(date) || 0) + cost);
      }

      // Calculate percentages and sort
      const costByServiceArray = Array.from(costByService.entries())
        .map(([service, cost]) => ({
          service,
          cost,
          percentage: totalCost > 0 ? (cost / totalCost) * 100 : 0,
        }))
        .sort((a, b) => b.cost - a.cost);

      const costByRegionArray = Array.from(costByRegion.entries())
        .map(([region, cost]) => ({
          region,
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
        startDate: startDateStr,
        endDate: endDateStr,
        daysInPeriod,
        costByService: costByServiceArray,
        costByRegion: costByRegionArray,
        dailyTrends,
      };
    } catch (error: any) {
      console.error('Error fetching GCP cost data:', error);
      throw new Error(`Failed to fetch GCP costs: ${error.message}`);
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
   * Get cost by region for a date range
   */
  async getCostByRegion(
    startDate: Date,
    endDate: Date
  ): Promise<Array<{ region: string; cost: number; percentage: number }>> {
    const summary = await this.getCostSummary(startDate, endDate);
    return summary.costByRegion;
  }
}
