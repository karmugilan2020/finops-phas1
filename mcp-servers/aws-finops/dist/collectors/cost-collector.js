/**
 * AWS Cost Explorer Collector
 * Collects cost and usage data from AWS Cost Explorer API
 */
import { CostExplorerClient, GetCostAndUsageCommand, GetCostForecastCommand, } from "@aws-sdk/client-cost-explorer";
import { format, subDays } from "date-fns";
export class AWSCostCollector {
    client;
    constructor(region = "us-east-1") {
        this.client = new CostExplorerClient({ region });
    }
    /**
     * Collect cost and usage data for a date range
     */
    async collectCostAndUsage(startDate, endDate, granularity = "DAILY", groupBy = ["SERVICE", "REGION"]) {
        const input = {
            TimePeriod: {
                Start: startDate,
                End: endDate,
            },
            Granularity: granularity,
            Metrics: ["UnblendedCost", "UsageQuantity"],
            GroupBy: groupBy.map((dimension) => ({
                Type: "DIMENSION",
                Key: dimension,
            })),
        };
        try {
            const command = new GetCostAndUsageCommand(input);
            const response = await this.client.send(command);
            return this.normalizeCostResponse(response, startDate, endDate);
        }
        catch (error) {
            console.error("Failed to collect cost data:", error);
            throw new Error(`AWS Cost collection failed: ${error}`);
        }
    }
    /**
     * Get cost forecast for the next 30 days
     */
    async getCostForecast() {
        const today = format(new Date(), "yyyy-MM-dd");
        const futureDate = format(subDays(new Date(), -30), "yyyy-MM-dd");
        const monthStart = format(new Date(new Date().getFullYear(), new Date().getMonth(), 1), "yyyy-MM-dd");
        try {
            // Get forecast
            const forecastInput = {
                TimePeriod: {
                    Start: today,
                    End: futureDate,
                },
                Metric: "UNBLENDED_COST",
                Granularity: "MONTHLY",
            };
            const forecastCommand = new GetCostForecastCommand(forecastInput);
            const forecastResponse = await this.client.send(forecastCommand);
            // Get current month spend
            const currentMonthInput = {
                TimePeriod: {
                    Start: monthStart,
                    End: today,
                },
                Granularity: "MONTHLY",
                Metrics: ["UnblendedCost"],
            };
            const currentCommand = new GetCostAndUsageCommand(currentMonthInput);
            const currentResponse = await this.client.send(currentCommand);
            const currentMonthSpend = currentResponse.ResultsByTime?.[0]?.Total?.UnblendedCost?.Amount
                ? parseFloat(currentResponse.ResultsByTime[0].Total.UnblendedCost.Amount)
                : 0;
            const forecastedSpend = forecastResponse.Total?.Amount
                ? parseFloat(forecastResponse.Total.Amount)
                : 0;
            const currency = forecastResponse.Total?.Unit || "USD";
            return {
                provider: "aws",
                currentMonthSpend,
                forecastedSpend,
                forecastConfidence: 85,
                trend: forecastedSpend > currentMonthSpend ? "increasing" : "decreasing",
                currency,
            };
        }
        catch (error) {
            console.error("Failed to get cost forecast:", error);
            throw new Error(`AWS Cost forecast failed: ${error}`);
        }
    }
    /**
     * Get cost by service for the last 30 days
     */
    async getCostByService(days = 30) {
        const endDate = format(new Date(), "yyyy-MM-dd");
        const startDate = format(subDays(new Date(), days), "yyyy-MM-dd");
        return this.collectCostAndUsage(startDate, endDate, "DAILY", ["SERVICE"]);
    }
    /**
     * Get cost by region for the last 30 days
     */
    async getCostByRegion(days = 30) {
        const endDate = format(new Date(), "yyyy-MM-dd");
        const startDate = format(subDays(new Date(), days), "yyyy-MM-dd");
        return this.collectCostAndUsage(startDate, endDate, "DAILY", ["REGION"]);
    }
    /**
     * Get cost trends (last 7 days vs previous 7 days)
     */
    async getCostTrends() {
        const today = format(new Date(), "yyyy-MM-dd");
        const sevenDaysAgo = format(subDays(new Date(), 7), "yyyy-MM-dd");
        const fourteenDaysAgo = format(subDays(new Date(), 14), "yyyy-MM-dd");
        // Current period (last 7 days)
        const currentPeriodData = await this.collectCostAndUsage(sevenDaysAgo, today, "DAILY", []);
        // Previous period (7-14 days ago)
        const previousPeriodData = await this.collectCostAndUsage(fourteenDaysAgo, sevenDaysAgo, "DAILY", []);
        const currentPeriodCost = currentPeriodData.totalCost;
        const previousPeriodCost = previousPeriodData.totalCost;
        const changePercentage = previousPeriodCost > 0
            ? ((currentPeriodCost - previousPeriodCost) / previousPeriodCost) * 100
            : 0;
        let trend = "stable";
        if (Math.abs(changePercentage) < 2) {
            trend = "stable";
        }
        else if (changePercentage > 0) {
            trend = "increasing";
        }
        else {
            trend = "decreasing";
        }
        return {
            currentPeriodCost,
            previousPeriodCost,
            changePercentage,
            trend,
        };
    }
    /**
     * Normalize AWS Cost Explorer response to standard format
     */
    normalizeCostResponse(response, startDate, endDate) {
        const dataPoints = [];
        let totalCost = 0;
        let currency = "USD";
        if (response.ResultsByTime) {
            for (const result of response.ResultsByTime) {
                const time = result.TimePeriod?.Start || "";
                if (result.Groups && result.Groups.length > 0) {
                    for (const group of result.Groups) {
                        const cost = group.Metrics?.UnblendedCost?.Amount
                            ? parseFloat(group.Metrics.UnblendedCost.Amount)
                            : 0;
                        const usageQuantity = group.Metrics?.UsageQuantity?.Amount
                            ? parseFloat(group.Metrics.UsageQuantity.Amount)
                            : 0;
                        totalCost += cost;
                        currency = group.Metrics?.UnblendedCost?.Unit || "USD";
                        // Parse dimensions
                        const keys = group.Keys || [];
                        const service = keys[0] || "Unknown";
                        const region = keys[1] || "global";
                        dataPoints.push({
                            time,
                            service,
                            region,
                            cost,
                            usageQuantity,
                            currency,
                        });
                    }
                }
                else if (result.Total) {
                    // No grouping, just total
                    const cost = result.Total.UnblendedCost?.Amount
                        ? parseFloat(result.Total.UnblendedCost.Amount)
                        : 0;
                    const usageQuantity = result.Total.UsageQuantity?.Amount
                        ? parseFloat(result.Total.UsageQuantity.Amount)
                        : 0;
                    totalCost += cost;
                    currency = result.Total.UnblendedCost?.Unit || "USD";
                    dataPoints.push({
                        time,
                        service: "Total",
                        region: "all",
                        cost,
                        usageQuantity,
                        currency,
                    });
                }
            }
        }
        return {
            provider: "aws",
            collectionTimestamp: new Date().toISOString(),
            startDate,
            endDate,
            totalCost,
            currency,
            dataPoints,
        };
    }
}
//# sourceMappingURL=cost-collector.js.map