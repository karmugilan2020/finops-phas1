/**
 * Azure FinOps Type Definitions
 */

export interface AzureCredentials {
  tenantId: string;
  clientId: string;
  clientSecret: string;
  subscriptionId: string;
}

export interface AzureCostData {
  date: string;
  service: string;
  location: string;
  cost: number;
  currency: string;
}

export interface AzureResource {
  id: string;
  name: string;
  type: string;
  location: string;
  resourceGroup: string;
  subscriptionId: string;
  state?: string;
  properties?: Record<string, any>;
  tags?: Record<string, string>;
  sku?: {
    name: string;
    tier?: string;
  };
  createdTime?: string;
  changedTime?: string;
}

export interface AzureVirtualMachine extends AzureResource {
  vmSize: string;
  osType: 'Windows' | 'Linux';
  powerState: string;
  privateIpAddress?: string;
  publicIpAddress?: string;
  storageProfile?: {
    osDisk: {
      osType: string;
      diskSizeGB: number;
      managedDisk?: {
        storageAccountType: string;
      };
    };
    dataDisks?: Array<{
      diskSizeGB: number;
      managedDisk?: {
        storageAccountType: string;
      };
    }>;
  };
}

export interface AzureDisk extends AzureResource {
  diskSizeGB: number;
  diskState: string;
  diskIOPSReadWrite?: number;
  diskMBpsReadWrite?: number;
  encryption?: {
    type: string;
  };
  managedBy?: string; // VM resource ID if attached
}

export interface AzureStorageAccount extends AzureResource {
  kind: string;
  accessTier?: string;
  primaryLocation: string;
  secondaryLocation?: string;
  provisioningState: string;
  encryption?: {
    services: {
      blob?: { enabled: boolean };
      file?: { enabled: boolean };
    };
  };
}

export interface AzureSqlDatabase extends AzureResource {
  databaseId: string;
  edition: string;
  serviceLevelObjective: string;
  maxSizeBytes: number;
  status: string;
}

export interface AzureOptimizationRecommendation {
  id: string;
  type: 'rightsizing' | 'unused' | 'storage-optimization' | 'reserved-instances' | 'cost-anomaly';
  resourceId?: string;
  resourceName?: string;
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

export interface AzureCostSummary {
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
  costByLocation: Array<{
    location: string;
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

export interface AzureResourceInventory {
  totalResources: number;
  resourcesByType: Record<string, number>;
  resourcesByLocation: Record<string, number>;
  resourcesByState: Record<string, number>;
  resources: AzureResource[];
}

export interface AzureMetrics {
  resourceId: string;
  timespan: string;
  interval: string;
  metrics: Array<{
    name: string;
    unit: string;
    timeseries: Array<{
      data: Array<{
        timestamp: string;
        average?: number;
        minimum?: number;
        maximum?: number;
        total?: number;
      }>;
    }>;
  }>;
}
