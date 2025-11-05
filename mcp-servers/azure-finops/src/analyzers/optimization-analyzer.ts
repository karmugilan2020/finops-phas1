/**
 * Azure Optimization Analyzer
 * Analyzes Azure resources and generates cost optimization recommendations
 */

import {
  AzureCredentials,
  AzureResource,
  AzureCostData,
  AzureVirtualMachine,
  AzureDisk,
  AzureStorageAccount,
  AzureOptimizationRecommendation,
} from '../types';

interface VMSizeInfo {
  name: string;
  cores: number;
  memoryGB: number;
  monthlyCostWindows: number;
  monthlyCostLinux: number;
}

interface ReservedInstanceSavings {
  vmSize: string;
  term: '1-year' | '3-year';
  paymentOption: 'all-upfront' | 'partial-upfront' | 'no-upfront';
  savingsPercentage: number;
}

export class OptimizationAnalyzer {
  private credentials?: AzureCredentials;
  private vmSizeDatabase: Map<string, VMSizeInfo>;
  private riSavingsDatabase: Map<string, ReservedInstanceSavings[]>;

  constructor() {
    this.vmSizeDatabase = this.initializeVMSizeDatabase();
    this.riSavingsDatabase = this.initializeRISavingsDatabase();
  }

  /**
   * Initialize the analyzer with Azure credentials
   */
  async initialize(credentials: AzureCredentials): Promise<void> {
    this.credentials = credentials;
  }

  /**
   * Get all optimization recommendations
   */
  async getAllRecommendations(
    resources: AzureResource[],
    costData: AzureCostData[]
  ): Promise<AzureOptimizationRecommendation[]> {
    const recommendations: AzureOptimizationRecommendation[] = [];

    // Separate resources by type
    const vms = resources.filter(r => r.type === 'Microsoft.Compute/virtualMachines') as AzureVirtualMachine[];
    const disks = resources.filter(r => r.type === 'Microsoft.Compute/disks') as AzureDisk[];
    const storageAccounts = resources.filter(r => r.type === 'Microsoft.Storage/storageAccounts') as AzureStorageAccount[];

    // Get all types of recommendations
    const rightsizingRecs = await this.getRightsizingRecommendations(vms);
    const idleRecs = await this.getIdleResources(resources);
    const storageRecs = await this.getStorageOptimization(storageAccounts, disks);
    const riRecs = await this.getReservedInstanceRecommendations(vms, costData);
    const anomalyRecs = await this.getCostAnomalies(costData);

    recommendations.push(
      ...rightsizingRecs,
      ...idleRecs,
      ...storageRecs,
      ...riRecs,
      ...anomalyRecs
    );

    // Sort by savings (highest first)
    return recommendations.sort((a, b) => b.savings - a.savings);
  }

  /**
   * Get VM rightsizing recommendations
   */
  async getRightsizingRecommendations(
    vms: AzureVirtualMachine[]
  ): Promise<AzureOptimizationRecommendation[]> {
    const recommendations: AzureOptimizationRecommendation[] = [];

    for (const vm of vms) {
      // Skip stopped VMs
      if (vm.powerState === 'PowerState/deallocated' || vm.powerState === 'PowerState/stopped') {
        continue;
      }

      const currentSize = this.vmSizeDatabase.get(vm.vmSize);
      if (!currentSize) {
        continue;
      }

      // Find smaller VM sizes (rightsizing opportunity)
      const smallerSizes = this.findSmallerVMSizes(vm.vmSize);

      for (const smallerSize of smallerSizes) {
        const sizeInfo = this.vmSizeDatabase.get(smallerSize);
        if (!sizeInfo) continue;

        const currentMonthlyCost = vm.osType === 'Windows'
          ? currentSize.monthlyCostWindows
          : currentSize.monthlyCostLinux;
        const projectedMonthlyCost = vm.osType === 'Windows'
          ? sizeInfo.monthlyCostWindows
          : sizeInfo.monthlyCostLinux;
        const savings = currentMonthlyCost - projectedMonthlyCost;

        if (savings > 0) {
          recommendations.push({
            id: `rightsizing-${vm.id}-${smallerSize}`,
            type: 'rightsizing',
            resourceId: vm.id,
            resourceName: vm.name,
            title: `Rightsize VM ${vm.name}`,
            description: `Downsize VM from ${vm.vmSize} to ${smallerSize}`,
            reason: `VM is running on ${vm.vmSize} (${currentSize.cores} cores, ${currentSize.memoryGB}GB RAM). ` +
              `Consider downsizing to ${smallerSize} (${sizeInfo.cores} cores, ${sizeInfo.memoryGB}GB RAM) ` +
              `if current resource utilization is low.`,
            currentCost: currentMonthlyCost,
            projectedCost: projectedMonthlyCost,
            savings: savings,
            savingsPercentage: (savings / currentMonthlyCost) * 100,
            impact: this.calculateImpact(savings),
            effort: 'medium',
            confidence: 70, // Moderate confidence without actual metrics
            actionSteps: [
              'Review VM CPU and memory utilization metrics for the past 30 days',
              'Ensure average CPU utilization is below 40% and memory utilization is below 50%',
              'Schedule a maintenance window for the VM resize',
              `Change VM size to ${smallerSize} in Azure Portal or via CLI`,
              'Monitor application performance after resize',
              'Rollback if performance degradation is observed'
            ]
          });

          // Only recommend the first (smallest viable) option
          break;
        }
      }
    }

    return recommendations;
  }

  /**
   * Find idle and unused resources
   */
  async getIdleResources(
    resources: AzureResource[]
  ): Promise<AzureOptimizationRecommendation[]> {
    const recommendations: AzureOptimizationRecommendation[] = [];

    for (const resource of resources) {
      // Check for stopped VMs
      if (resource.type === 'Microsoft.Compute/virtualMachines') {
        const vm = resource as AzureVirtualMachine;
        if (vm.powerState === 'PowerState/deallocated' || vm.powerState === 'PowerState/stopped') {
          const vmSize = this.vmSizeDatabase.get(vm.vmSize);
          const monthlyCost = vmSize
            ? (vm.osType === 'Windows' ? vmSize.monthlyCostWindows : vmSize.monthlyCostLinux)
            : 100; // Default estimate

          recommendations.push({
            id: `idle-vm-${vm.id}`,
            type: 'unused',
            resourceId: vm.id,
            resourceName: vm.name,
            title: `Delete or resize stopped VM: ${vm.name}`,
            description: `VM has been in stopped state`,
            reason: `VM ${vm.name} is in ${vm.powerState} state. Stopped VMs still incur storage costs ` +
              `for attached disks. Consider deleting if no longer needed or deallocating properly.`,
            currentCost: monthlyCost * 0.3, // Assume 30% cost for stopped VM (storage)
            projectedCost: 0,
            savings: monthlyCost * 0.3,
            savingsPercentage: 100,
            impact: this.calculateImpact(monthlyCost * 0.3),
            effort: 'low',
            confidence: 90,
            actionSteps: [
              'Verify if VM is still needed for future use',
              'Backup VM configuration and data if needed',
              'Take a snapshot or create an image if you might need to recreate it',
              'Delete the VM to eliminate all costs',
              'Consider deleting associated resources (NICs, Public IPs, disks) if not needed'
            ]
          });
        }
      }

      // Check for unattached disks
      if (resource.type === 'Microsoft.Compute/disks') {
        const disk = resource as AzureDisk;
        if (disk.diskState === 'Unattached' && !disk.managedBy) {
          const diskCost = this.estimateDiskCost(disk);

          recommendations.push({
            id: `unattached-disk-${disk.id}`,
            type: 'unused',
            resourceId: disk.id,
            resourceName: disk.name,
            title: `Delete unattached disk: ${disk.name}`,
            description: `Disk is not attached to any VM`,
            reason: `Disk ${disk.name} (${disk.diskSizeGB}GB) is in unattached state and incurring storage costs. ` +
              `If not needed for backup or future use, consider deleting it.`,
            currentCost: diskCost,
            projectedCost: 0,
            savings: diskCost,
            savingsPercentage: 100,
            impact: this.calculateImpact(diskCost),
            effort: 'low',
            confidence: 85,
            actionSteps: [
              'Verify disk is not being used as a backup or for disaster recovery',
              'Check with resource owner if disk contains important data',
              'Create a snapshot of the disk if you might need the data later',
              'Delete the unattached disk',
              'Verify deletion in Azure Portal'
            ]
          });
        }
      }

      // Check for unused Public IPs
      if (resource.type === 'Microsoft.Network/publicIPAddresses') {
        const hasIpConfig = resource.properties?.ipConfiguration;
        if (!hasIpConfig) {
          const publicIpCost = 3.65; // ~$0.005/hour

          recommendations.push({
            id: `unused-ip-${resource.id}`,
            type: 'unused',
            resourceId: resource.id,
            resourceName: resource.name,
            title: `Delete unused Public IP: ${resource.name}`,
            description: `Public IP is not associated with any resource`,
            reason: `Public IP ${resource.name} is not associated with any network interface or load balancer. ` +
              `Unused public IPs incur hourly charges.`,
            currentCost: publicIpCost,
            projectedCost: 0,
            savings: publicIpCost,
            savingsPercentage: 100,
            impact: 'low',
            effort: 'low',
            confidence: 95,
            actionSteps: [
              'Verify the Public IP is not reserved for future use',
              'Check if IP address needs to be documented (DNS records, firewall rules)',
              'Update any documentation referencing this IP address',
              'Delete the unused Public IP',
              'Update firewall rules if necessary'
            ]
          });
        }
      }
    }

    return recommendations;
  }

  /**
   * Get storage optimization recommendations
   */
  async getStorageOptimization(
    storageAccounts: AzureStorageAccount[],
    disks: AzureDisk[]
  ): Promise<AzureOptimizationRecommendation[]> {
    const recommendations: AzureOptimizationRecommendation[] = [];

    // Storage account tier optimization
    for (const storage of storageAccounts) {
      if (storage.accessTier === 'Hot') {
        const currentCost = 18.40; // ~$0.025/GB for hot
        const coolCost = 10.24; // ~$0.014/GB for cool
        const savings = currentCost - coolCost;

        recommendations.push({
          id: `storage-tier-${storage.id}`,
          type: 'storage-optimization',
          resourceId: storage.id,
          resourceName: storage.name,
          title: `Optimize storage tier for ${storage.name}`,
          description: `Consider changing from Hot to Cool tier`,
          reason: `Storage account ${storage.name} is using Hot access tier. If data is accessed infrequently ` +
            `(less than once per month), Cool tier can reduce storage costs by up to 50%.`,
          currentCost: currentCost,
          projectedCost: coolCost,
          savings: savings,
          savingsPercentage: (savings / currentCost) * 100,
          impact: 'medium',
          effort: 'low',
          confidence: 65,
          actionSteps: [
            'Analyze blob access patterns for the past 90 days',
            'Identify blobs accessed less than once per month',
            'Calculate total data retrieval costs (Cool tier has higher retrieval costs)',
            'Change access tier from Hot to Cool for infrequently accessed data',
            'Set up lifecycle management policies to automatically move data between tiers',
            'Monitor access patterns and costs after the change'
          ]
        });
      }
    }

    // Disk SKU optimization (Premium to Standard)
    for (const disk of disks) {
      const storageType = disk.sku?.name;
      if (storageType?.includes('Premium')) {
        const currentCost = this.estimateDiskCost(disk);
        const standardDisk = { ...disk, sku: { name: 'StandardSSD_LRS' } };
        const projectedCost = this.estimateDiskCost(standardDisk as AzureDisk);
        const savings = currentCost - projectedCost;

        if (savings > 0) {
          recommendations.push({
            id: `disk-sku-${disk.id}`,
            type: 'storage-optimization',
            resourceId: disk.id,
            resourceName: disk.name,
            title: `Optimize disk SKU for ${disk.name}`,
            description: `Downgrade from ${storageType} to Standard SSD`,
            reason: `Disk ${disk.name} (${disk.diskSizeGB}GB) is using ${storageType}. ` +
              `If high IOPS performance is not required, Standard SSD can provide adequate performance ` +
              `at lower cost.`,
            currentCost: currentCost,
            projectedCost: projectedCost,
            savings: savings,
            savingsPercentage: (savings / currentCost) * 100,
            impact: this.calculateImpact(savings),
            effort: 'medium',
            confidence: 60,
            actionSteps: [
              'Review disk IOPS and throughput metrics for the past 30 days',
              'Verify workload does not require Premium SSD performance',
              'Plan maintenance window if disk is attached to a running VM',
              'Create snapshot of disk before changing SKU',
              'Change disk SKU to Standard SSD',
              'Monitor application performance after change',
              'Rollback if performance issues occur'
            ]
          });
        }
      }
    }

    return recommendations;
  }

  /**
   * Get Reserved Instance recommendations
   */
  async getReservedInstanceRecommendations(
    vms: AzureVirtualMachine[],
    costData: AzureCostData[]
  ): Promise<AzureOptimizationRecommendation[]> {
    const recommendations: AzureOptimizationRecommendation[] = [];

    // Group running VMs by size
    const vmsBySize = new Map<string, AzureVirtualMachine[]>();
    for (const vm of vms) {
      if (vm.powerState === 'PowerState/running') {
        const existing = vmsBySize.get(vm.vmSize) || [];
        existing.push(vm);
        vmsBySize.set(vm.vmSize, existing);
      }
    }

    // Analyze each VM size group
    for (const [vmSize, vmList] of vmsBySize.entries()) {
      // Recommend RI for consistently running VMs (at least 1 VM)
      if (vmList.length > 0) {
        const riSavings = this.riSavingsDatabase.get(vmSize);
        if (!riSavings || riSavings.length === 0) continue;

        const vmSizeInfo = this.vmSizeDatabase.get(vmSize);
        if (!vmSizeInfo) continue;

        // Calculate costs for 1-year and 3-year RIs
        for (const ri of riSavings) {
          const currentAnnualCost = vmSizeInfo.monthlyCostLinux * 12 * vmList.length;
          const riAnnualCost = currentAnnualCost * (1 - ri.savingsPercentage / 100);
          const savings = currentAnnualCost - riAnnualCost;

          recommendations.push({
            id: `ri-${vmSize}-${ri.term}`,
            type: 'reserved-instances',
            resourceId: undefined,
            resourceName: `${vmSize} instances (${vmList.length} VMs)`,
            title: `Purchase ${ri.term} Reserved Instance for ${vmSize}`,
            description: `Save ${ri.savingsPercentage.toFixed(0)}% with ${ri.term} commitment`,
            reason: `You have ${vmList.length} ${vmSize} VM(s) running continuously. ` +
              `Purchasing a ${ri.term} Reserved Instance with ${ri.paymentOption} payment can save ` +
              `${ri.savingsPercentage.toFixed(0)}% compared to pay-as-you-go pricing. ` +
              `VMs: ${vmList.map(v => v.name).join(', ')}`,
            currentCost: currentAnnualCost,
            projectedCost: riAnnualCost,
            savings: savings,
            savingsPercentage: ri.savingsPercentage,
            impact: this.calculateImpact(savings),
            effort: 'low',
            confidence: vmList.length >= 3 ? 85 : 70,
            actionSteps: [
              'Verify VMs will run for the entire reservation term',
              'Ensure workload stability and no planned architecture changes',
              `Review ${ri.term} Reserved Instance pricing in Azure Portal`,
              'Consider instance size flexibility option for VM family',
              `Purchase ${ri.term} RI with ${ri.paymentOption} payment option`,
              'Apply reservation to appropriate subscription/resource group',
              'Monitor reservation utilization monthly'
            ]
          });
        }
      }
    }

    return recommendations;
  }

  /**
   * Detect cost anomalies
   */
  async getCostAnomalies(
    costData: AzureCostData[]
  ): Promise<AzureOptimizationRecommendation[]> {
    const recommendations: AzureOptimizationRecommendation[] = [];

    if (costData.length < 7) {
      return recommendations; // Need at least a week of data
    }

    // Sort by date
    const sortedData = [...costData].sort((a, b) =>
      new Date(a.date).getTime() - new Date(b.date).getTime()
    );

    // Calculate daily totals
    const dailyTotals = new Map<string, number>();
    for (const cost of sortedData) {
      const current = dailyTotals.get(cost.date) || 0;
      dailyTotals.set(cost.date, current + cost.cost);
    }

    const dailyCosts = Array.from(dailyTotals.values());
    const dates = Array.from(dailyTotals.keys());

    // Calculate baseline (average of all but last day)
    const baseline = dailyCosts.slice(0, -1).reduce((a, b) => a + b, 0) / (dailyCosts.length - 1);
    const stdDev = this.calculateStdDev(dailyCosts.slice(0, -1), baseline);

    // Check each day for anomalies (costs > 2 standard deviations above baseline)
    for (let i = 0; i < dailyCosts.length; i++) {
      const cost = dailyCosts[i];
      const date = dates[i];
      const deviation = cost - baseline;
      const zScore = deviation / stdDev;

      if (zScore > 2) {
        const increase = deviation;
        const increasePercent = (deviation / baseline) * 100;

        // Find which services caused the spike
        const dayCosts = sortedData.filter(c => c.date === date);
        const topServices = dayCosts
          .sort((a, b) => b.cost - a.cost)
          .slice(0, 3)
          .map(c => `${c.service} ($${c.cost.toFixed(2)})`)
          .join(', ');

        recommendations.push({
          id: `anomaly-${date}`,
          type: 'cost-anomaly',
          resourceId: undefined,
          resourceName: undefined,
          title: `Cost spike detected on ${date}`,
          description: `Costs increased by ${increasePercent.toFixed(0)}% above baseline`,
          reason: `Daily costs on ${date} ($${cost.toFixed(2)}) were ${increasePercent.toFixed(0)}% higher ` +
            `than the baseline average ($${baseline.toFixed(2)}). This represents an unusual spending pattern. ` +
            `Top services: ${topServices}`,
          currentCost: cost,
          projectedCost: baseline,
          savings: increase,
          savingsPercentage: increasePercent,
          impact: this.calculateImpact(increase * 30), // Extrapolate to monthly impact
          effort: 'high',
          confidence: 80,
          actionSteps: [
            'Review Azure Cost Management for detailed spending breakdown',
            'Identify which resources/services caused the spike',
            'Check for any unexpected resource deployments or scaling events',
            'Verify no unauthorized resource usage',
            'Set up Azure Cost Management alerts for unusual spending patterns',
            'Review and adjust resource auto-scaling policies if applicable',
            'Consider implementing spending limits or budgets'
          ]
        });
      }
    }

    // Detect sustained cost increases (trend over last 7 days)
    if (dailyCosts.length >= 14) {
      const recentAvg = dailyCosts.slice(-7).reduce((a, b) => a + b, 0) / 7;
      const previousAvg = dailyCosts.slice(-14, -7).reduce((a, b) => a + b, 0) / 7;
      const increase = recentAvg - previousAvg;
      const increasePercent = (increase / previousAvg) * 100;

      if (increasePercent > 20) {
        recommendations.push({
          id: `trend-increase`,
          type: 'cost-anomaly',
          resourceId: undefined,
          resourceName: undefined,
          title: `Sustained cost increase detected`,
          description: `Costs increased by ${increasePercent.toFixed(0)}% over past week`,
          reason: `Average daily costs increased from $${previousAvg.toFixed(2)} to $${recentAvg.toFixed(2)} ` +
            `over the past week (${increasePercent.toFixed(0)}% increase). This sustained increase suggests ` +
            `a change in resource usage patterns or new resource deployments.`,
          currentCost: recentAvg * 30,
          projectedCost: previousAvg * 30,
          savings: increase * 30,
          savingsPercentage: increasePercent,
          impact: this.calculateImpact(increase * 30),
          effort: 'high',
          confidence: 75,
          actionSteps: [
            'Review recent changes to Azure resources and deployments',
            'Check for new resources or services that were recently added',
            'Analyze cost trends by service and resource group',
            'Verify resource scaling configurations',
            'Review application logs for increased usage patterns',
            'Set up budgets and alerts to track spending',
            'Optimize or remove unnecessary resources contributing to the increase'
          ]
        });
      }
    }

    return recommendations;
  }

  // Helper methods

  private initializeVMSizeDatabase(): Map<string, VMSizeInfo> {
    const database = new Map<string, VMSizeInfo>();

    // D-series (General Purpose)
    database.set('Standard_D2s_v3', {
      name: 'Standard_D2s_v3',
      cores: 2,
      memoryGB: 8,
      monthlyCostWindows: 96.36,
      monthlyCostLinux: 70.08
    });
    database.set('Standard_D4s_v3', {
      name: 'Standard_D4s_v3',
      cores: 4,
      memoryGB: 16,
      monthlyCostWindows: 192.72,
      monthlyCostLinux: 140.16
    });
    database.set('Standard_D8s_v3', {
      name: 'Standard_D8s_v3',
      cores: 8,
      memoryGB: 32,
      monthlyCostWindows: 385.44,
      monthlyCostLinux: 280.32
    });
    database.set('Standard_D16s_v3', {
      name: 'Standard_D16s_v3',
      cores: 16,
      memoryGB: 64,
      monthlyCostWindows: 770.88,
      monthlyCostLinux: 560.64
    });

    // B-series (Burstable)
    database.set('Standard_B1s', {
      name: 'Standard_B1s',
      cores: 1,
      memoryGB: 1,
      monthlyCostWindows: 15.33,
      monthlyCostLinux: 7.59
    });
    database.set('Standard_B2s', {
      name: 'Standard_B2s',
      cores: 2,
      memoryGB: 4,
      monthlyCostWindows: 48.18,
      monthlyCostLinux: 30.66
    });

    // E-series (Memory Optimized)
    database.set('Standard_E2s_v3', {
      name: 'Standard_E2s_v3',
      cores: 2,
      memoryGB: 16,
      monthlyCostWindows: 122.64,
      monthlyCostLinux: 87.60
    });
    database.set('Standard_E4s_v3', {
      name: 'Standard_E4s_v3',
      cores: 4,
      memoryGB: 32,
      monthlyCostWindows: 245.28,
      monthlyCostLinux: 175.20
    });

    // F-series (Compute Optimized)
    database.set('Standard_F2s_v2', {
      name: 'Standard_F2s_v2',
      cores: 2,
      memoryGB: 4,
      monthlyCostWindows: 85.32,
      monthlyCostLinux: 60.22
    });
    database.set('Standard_F4s_v2', {
      name: 'Standard_F4s_v2',
      cores: 4,
      memoryGB: 8,
      monthlyCostWindows: 170.64,
      monthlyCostLinux: 120.44
    });

    return database;
  }

  private initializeRISavingsDatabase(): Map<string, ReservedInstanceSavings[]> {
    const database = new Map<string, ReservedInstanceSavings[]>();

    // Typical RI savings for different VM sizes
    const vmSizes = [
      'Standard_D2s_v3', 'Standard_D4s_v3', 'Standard_D8s_v3', 'Standard_D16s_v3',
      'Standard_B1s', 'Standard_B2s',
      'Standard_E2s_v3', 'Standard_E4s_v3',
      'Standard_F2s_v2', 'Standard_F4s_v2'
    ];

    for (const vmSize of vmSizes) {
      database.set(vmSize, [
        {
          vmSize,
          term: '1-year',
          paymentOption: 'all-upfront',
          savingsPercentage: 40
        },
        {
          vmSize,
          term: '3-year',
          paymentOption: 'all-upfront',
          savingsPercentage: 62
        }
      ]);
    }

    return database;
  }

  private findSmallerVMSizes(currentSize: string): string[] {
    const sizes = Array.from(this.vmSizeDatabase.keys());
    const currentInfo = this.vmSizeDatabase.get(currentSize);
    if (!currentInfo) return [];

    return sizes
      .filter(size => {
        const info = this.vmSizeDatabase.get(size);
        return info && info.cores < currentInfo.cores;
      })
      .sort((a, b) => {
        const infoA = this.vmSizeDatabase.get(a)!;
        const infoB = this.vmSizeDatabase.get(b)!;
        return infoB.cores - infoA.cores; // Largest to smallest
      });
  }

  private estimateDiskCost(disk: AzureDisk): number {
    const storageType = disk.sku?.name || 'StandardSSD_LRS';
    const sizeGB = disk.diskSizeGB;

    // Approximate monthly costs per GB
    const costPerGB: Record<string, number> = {
      'Premium_LRS': 0.135,
      'Premium_ZRS': 0.169,
      'StandardSSD_LRS': 0.075,
      'StandardSSD_ZRS': 0.094,
      'Standard_LRS': 0.040,
      'UltraSSD_LRS': 0.120
    };

    const rate = costPerGB[storageType] || 0.075;
    return sizeGB * rate;
  }

  private calculateImpact(savings: number): 'high' | 'medium' | 'low' {
    if (savings >= 100) return 'high';
    if (savings >= 30) return 'medium';
    return 'low';
  }

  private calculateStdDev(values: number[], mean: number): number {
    const squareDiffs = values.map(value => Math.pow(value - mean, 2));
    const avgSquareDiff = squareDiffs.reduce((a, b) => a + b, 0) / values.length;
    return Math.sqrt(avgSquareDiff);
  }
}
