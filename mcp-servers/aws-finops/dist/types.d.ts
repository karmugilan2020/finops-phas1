/**
 * AWS FinOps MCP Server Types
 */
export interface AWSCredentials {
    accessKeyId?: string;
    secretAccessKey?: string;
    sessionToken?: string;
    roleArn?: string;
    region?: string;
}
export interface CostDataPoint {
    time: string;
    service: string;
    region: string;
    cost: number;
    usageQuantity: number;
    currency: string;
    tags?: Record<string, string>;
}
export interface CostData {
    provider: "aws";
    collectionTimestamp: string;
    startDate: string;
    endDate: string;
    totalCost: number;
    currency: string;
    dataPoints: CostDataPoint[];
}
export interface EC2Instance {
    resourceId: string;
    resourceType: "ec2_instance";
    provider: "aws";
    region: string;
    name: string;
    state: string;
    instanceType: string;
    launchTime: string;
    vpcId?: string;
    subnetId?: string;
    availabilityZone: string;
    platform: string;
    tags: Record<string, string>;
    metrics?: InstanceMetrics;
    optimizationScore?: number;
    monthlyEstimatedCost?: number;
}
export interface InstanceMetrics {
    cpuUtilizationAvg: number;
    cpuUtilizationMax: number;
    networkInBytes: number;
    networkOutBytes: number;
    dataCollectionPeriodDays: number;
}
export interface EBSVolume {
    resourceId: string;
    resourceType: "ebs_volume";
    provider: "aws";
    region: string;
    name?: string;
    volumeType: string;
    sizeGb: number;
    iops?: number;
    throughput?: number;
    state: string;
    attachedTo?: string;
    createTime: string;
    encrypted: boolean;
    tags: Record<string, string>;
    monthlyEstimatedCost?: number;
}
export interface S3Bucket {
    resourceId: string;
    resourceType: "s3_bucket";
    provider: "aws";
    region: string;
    name: string;
    creationDate: string;
    sizeBytes?: number;
    objectCount?: number;
    storageClass?: string;
    versioning?: boolean;
    encryption?: boolean;
    tags: Record<string, string>;
    monthlyEstimatedCost?: number;
}
export interface RDSInstance {
    resourceId: string;
    resourceType: "rds_instance";
    provider: "aws";
    region: string;
    name: string;
    engine: string;
    engineVersion: string;
    instanceClass: string;
    allocatedStorageGb: number;
    storageType: string;
    multiAZ: boolean;
    state: string;
    createTime: string;
    tags: Record<string, string>;
    monthlyEstimatedCost?: number;
}
export interface Recommendation {
    id: string;
    type: "rightsizing" | "unused" | "storage-optimization" | "reserved-instance" | "savings-plan";
    resourceId: string;
    resourceName?: string;
    provider: "aws";
    region: string;
    service: string;
    title: string;
    description: string;
    currentCost: number;
    projectedCost: number;
    savings: number;
    savingsPercentage: number;
    impact: "high" | "medium" | "low";
    effort: "high" | "medium" | "low";
    confidence: number;
    reason: string;
    actionSteps?: string[];
    estimatedImplementationTime?: string;
}
export interface ResourceInventory {
    compute: EC2Instance[];
    storage: (EBSVolume | S3Bucket)[];
    database: RDSInstance[];
    network: any[];
    summary: {
        totalResources: number;
        totalMonthlyCost: number;
        resourcesByType: Record<string, number>;
        resourcesByRegion: Record<string, number>;
    };
}
export interface VulnerabilityFinding {
    id: string;
    severity: "critical" | "high" | "medium" | "low";
    resourceId: string;
    resourceType: string;
    provider: "aws";
    region: string;
    title: string;
    description: string;
    remediation: string;
    detected: string;
}
export interface BudgetForecast {
    provider: "aws";
    currentMonthSpend: number;
    forecastedSpend: number;
    forecastConfidence: number;
    budgetLimit?: number;
    budgetUsagePercentage?: number;
    trend: "increasing" | "decreasing" | "stable";
    currency: string;
}
//# sourceMappingURL=types.d.ts.map