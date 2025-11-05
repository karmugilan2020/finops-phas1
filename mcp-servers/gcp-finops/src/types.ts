/**
 * GCP FinOps Type Definitions
 */

export interface GCPCredentials {
  projectId: string;
  serviceAccountJson: string; // JSON string of service account key
}

export interface GCPCostData {
  date: string;
  service: string;
  location: string;
  cost: number;
  currency: string;
  projectId?: string;
  skuDescription?: string;
}

export interface GCPResource {
  name: string;
  displayName?: string;
  assetType: string;
  location: string;
  projectId: string;
  labels?: Record<string, string>;
  createTime?: string;
  updateTime?: string;
  state?: string;
  properties?: Record<string, any>;
}

export interface GCPComputeInstance extends GCPResource {
  machineType: string;
  status: string;
  zone: string;
  cpuPlatform?: string;
  networkInterfaces?: Array<{
    network: string;
    networkIP: string;
    accessConfigs?: Array<{
      natIP?: string;
      type: string;
    }>;
  }>;
  disks?: Array<{
    source: string;
    type: string;
    mode: string;
    boot: boolean;
    diskSizeGb?: number;
  }>;
  scheduling?: {
    preemptible: boolean;
    onHostMaintenance: string;
    automaticRestart: boolean;
  };
}

export interface GCPDisk extends GCPResource {
  sizeGb: number;
  type: string;
  status: string;
  zone: string;
  users?: string[]; // Instance URLs using this disk
  sourceSnapshot?: string;
  lastAttachTimestamp?: string;
  lastDetachTimestamp?: string;
}

export interface GCPStorageBucket extends GCPResource {
  storageClass: string;
  location: string;
  locationType: string; // REGION, MULTI_REGION, DUAL_REGION
  versioning?: {
    enabled: boolean;
  };
  lifecycle?: {
    rule: Array<{
      action: { type: string };
      condition: Record<string, any>;
    }>;
  };
  iamConfiguration?: {
    uniformBucketLevelAccess?: {
      enabled: boolean;
    };
  };
}

export interface GCPSqlInstance extends GCPResource {
  databaseVersion: string;
  region: string;
  tier: string;
  state: string;
  ipAddresses?: Array<{
    type: string;
    ipAddress: string;
  }>;
  settings?: {
    tier: string;
    dataDiskSizeGb?: number;
    dataDiskType?: string;
    availabilityType?: string;
    backupConfiguration?: {
      enabled: boolean;
      startTime?: string;
    };
  };
}

export interface GCPOptimizationRecommendation {
  id: string;
  type: 'rightsizing' | 'idle-resources' | 'storage-optimization' | 'committed-use-discounts' | 'cost-anomaly';
  resourceName?: string;
  resourceType?: string;
  title: string;
  description: string;
  reason: string;
  currentCost: number;
  projectedCost: number;
  savings: number;
  savingsPercentage: number;
  impact: 'high' | 'medium' | 'low';
  effort: 'high' | 'medium' | 'low';
  confidence: number; // 0-100
  actionSteps: string[];
}

export interface GCPCostSummary {
  totalCost: number;
  currency: string;
  startDate: string;
  endDate: string;
  daysInPeriod: number;
  costByService: Array<{
    service: string;
    cost: number;
    percentage: number;
  }>;
  costByRegion: Array<{
    region: string;
    cost: number;
    percentage: number;
  }>;
  dailyTrends: Array<{
    date: string;
    cost: number;
  }>;
  forecastedMonthEndCost?: number;
  previousPeriodCost?: number;
  costTrend?: 'increasing' | 'decreasing' | 'stable';
  trendPercentage?: number;
}

export interface GCPResourceInventory {
  totalResources: number;
  resourcesByType: Record<string, number>;
  resourcesByLocation: Record<string, number>;
  resourcesByState: Record<string, number>;
  resources: GCPResource[];
}
