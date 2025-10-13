/**
 * AWS Resource Inventory Collector
 * Collects resource inventory from AWS services
 */
import type { ResourceInventory } from "../types.js";
export declare class AWSResourceCollector {
    private defaultRegion;
    constructor(region?: string);
    /**
     * Get all enabled AWS regions
     */
    getEnabledRegions(): Promise<string[]>;
    /**
     * Collect all resources across all regions
     */
    collectAllResources(): Promise<ResourceInventory>;
    /**
     * Collect EC2 instances from a region
     */
    private collectEC2Instances;
    /**
     * Collect EBS volumes from a region
     */
    private collectEBSVolumes;
    /**
     * Collect S3 buckets (global service)
     */
    private collectS3Buckets;
    /**
     * Collect RDS instances from a region
     */
    private collectRDSInstances;
    /**
     * Get CloudWatch metrics for an EC2 instance
     */
    private getInstanceMetrics;
    /**
     * Calculate optimization score (0-100)
     */
    private calculateOptimizationScore;
    /**
     * Helper: Calculate average from CloudWatch datapoints
     */
    private calculateAverage;
    /**
     * Estimate monthly EC2 cost (simplified pricing)
     */
    private estimateEC2Cost;
    /**
     * Estimate monthly EBS cost
     */
    private estimateEBSCost;
    /**
     * Estimate monthly RDS cost
     */
    private estimateRDSCost;
    /**
     * Calculate resource summary
     */
    private calculateSummary;
}
//# sourceMappingURL=resource-collector.d.ts.map