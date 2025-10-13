/**
 * AWS Cost Explorer Collector
 * Collects cost and usage data from AWS Cost Explorer API
 */
import type { CostData, BudgetForecast } from "../types.js";
export declare class AWSCostCollector {
    private client;
    constructor(region?: string);
    /**
     * Collect cost and usage data for a date range
     */
    collectCostAndUsage(startDate: string, endDate: string, granularity?: "DAILY" | "MONTHLY" | "HOURLY", groupBy?: string[]): Promise<CostData>;
    /**
     * Get cost forecast for the next 30 days
     */
    getCostForecast(): Promise<BudgetForecast>;
    /**
     * Get cost by service for the last 30 days
     */
    getCostByService(days?: number): Promise<CostData>;
    /**
     * Get cost by region for the last 30 days
     */
    getCostByRegion(days?: number): Promise<CostData>;
    /**
     * Get cost trends (last 7 days vs previous 7 days)
     */
    getCostTrends(): Promise<{
        currentPeriodCost: number;
        previousPeriodCost: number;
        changePercentage: number;
        trend: "increasing" | "decreasing" | "stable";
    }>;
    /**
     * Normalize AWS Cost Explorer response to standard format
     */
    private normalizeCostResponse;
}
//# sourceMappingURL=cost-collector.d.ts.map