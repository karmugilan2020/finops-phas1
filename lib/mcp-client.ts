/**
 * MCP Client Utility for Next.js
 * Provides helper functions to call MCP server tools
 */

// Mock data generator for testing without AWS credentials
export class MockMCPClient {
  async callTool(serverName: string, toolName: string, args?: any) {
    console.log(`[MockMCP] Calling ${serverName}::${toolName}`, args);

    // Return mock data based on tool name
    switch (toolName) {
      case "get_aws_cost_summary":
        return this.getMockCostSummary();

      case "get_aws_cost_forecast":
        return this.getMockCostForecast();

      case "get_aws_cost_trends":
        return this.getMockCostTrends();

      case "get_aws_resources":
        return this.getMockResources();

      case "get_aws_optimization_recommendations":
        return this.getMockRecommendations();

      case "get_aws_cost_by_service":
        return this.getMockCostByService();

      case "get_aws_cost_by_region":
        return this.getMockCostByRegion();

      default:
        throw new Error(`Unknown tool: ${toolName}`);
    }
  }

  private getMockCostSummary() {
    return {
      provider: "aws",
      collectionTimestamp: new Date().toISOString(),
      startDate: "2025-01-01",
      endDate: "2025-01-31",
      totalCost: 47912.45,
      currency: "USD",
      dataPoints: [
        { time: "2025-01-15", service: "EC2", region: "us-east-1", cost: 18240, usageQuantity: 720, currency: "USD" },
        { time: "2025-01-15", service: "EBS", region: "us-east-1", cost: 8920, usageQuantity: 1000, currency: "USD" },
        { time: "2025-01-15", service: "S3", region: "us-east-1", cost: 6540, usageQuantity: 5000, currency: "USD" },
        { time: "2025-01-15", service: "RDS", region: "us-west-2", cost: 7850, usageQuantity: 720, currency: "USD" },
        { time: "2025-01-15", service: "Lambda", region: "us-east-1", cost: 2340, usageQuantity: 1000000, currency: "USD" },
      ],
    };
  }

  private getMockCostForecast() {
    return {
      provider: "aws",
      currentMonthSpend: 47912.45,
      forecastedSpend: 54200,
      forecastConfidence: 85,
      trend: "increasing",
      currency: "USD",
    };
  }

  private getMockCostTrends() {
    return {
      currentPeriodCost: 11230,
      previousPeriodCost: 12340,
      changePercentage: -9.0,
      trend: "decreasing",
    };
  }

  private getMockResources() {
    return {
      compute: [
        {
          resourceId: "i-0123456789abcdef0",
          resourceType: "ec2_instance",
          provider: "aws",
          region: "us-east-1",
          name: "web-server-prod-1",
          state: "running",
          instanceType: "m5.2xlarge",
          launchTime: "2024-12-01T10:00:00Z",
          availabilityZone: "us-east-1a",
          platform: "Linux/UNIX",
          tags: { Environment: "production", Owner: "DevOps", CostCenter: "Engineering" },
          metrics: {
            cpuUtilizationAvg: 12.5,
            cpuUtilizationMax: 35.2,
            networkInBytes: 1024000,
            networkOutBytes: 2048000,
            dataCollectionPeriodDays: 14,
          },
          optimizationScore: 45,
          monthlyEstimatedCost: 280,
        },
        {
          resourceId: "i-0987654321fedcba0",
          resourceType: "ec2_instance",
          provider: "aws",
          region: "us-west-2",
          name: "api-server-prod-2",
          state: "stopped",
          instanceType: "t3.medium",
          launchTime: "2024-11-15T08:00:00Z",
          availabilityZone: "us-west-2b",
          platform: "Linux/UNIX",
          tags: { Environment: "production" },
          optimizationScore: 20,
          monthlyEstimatedCost: 30,
        },
      ],
      storage: [
        {
          resourceId: "vol-0123456789",
          resourceType: "ebs_volume",
          provider: "aws",
          region: "us-east-1",
          volumeType: "gp2",
          sizeGb: 100,
          state: "available",
          createTime: "2024-10-01T00:00:00Z",
          encrypted: false,
          tags: {},
          monthlyEstimatedCost: 10,
        },
      ],
      database: [],
      network: [],
      summary: {
        totalResources: 3,
        totalMonthlyCost: 320,
        resourcesByType: { ec2_instance: 2, ebs_volume: 1 },
        resourcesByRegion: { "us-east-1": 2, "us-west-2": 1 },
      },
    };
  }

  private getMockRecommendations() {
    return [
      {
        id: "rec-001",
        type: "rightsizing",
        resourceId: "i-0123456789abcdef0",
        resourceName: "web-server-prod-1",
        provider: "aws",
        region: "us-east-1",
        service: "EC2",
        title: "Rightsize Under-utilized EC2 Instance",
        description: "Instance running at 12.5% average CPU. Downsize from m5.2xlarge to m5.large",
        currentCost: 280,
        projectedCost: 140,
        savings: 140,
        savingsPercentage: 50,
        impact: "high",
        effort: "low",
        confidence: 95,
        reason: "Average CPU utilization is 12.5% over the last 14 days, indicating the instance is significantly over-provisioned.",
        actionSteps: [
          "1. Review application performance requirements",
          "2. Create AMI snapshot of current instance",
          "3. Launch new m5.large instance from snapshot",
          "4. Test application performance",
          "5. Terminate old instance after validation",
        ],
        estimatedImplementationTime: "30 minutes",
      },
      {
        id: "rec-002",
        type: "unused",
        resourceId: "i-0987654321fedcba0",
        resourceName: "api-server-prod-2",
        provider: "aws",
        region: "us-west-2",
        service: "EC2",
        title: "Terminate Stopped EC2 Instance",
        description: "Instance has been stopped for 45 days. Consider terminating if no longer needed.",
        currentCost: 30,
        projectedCost: 0,
        savings: 30,
        savingsPercentage: 100,
        impact: "medium",
        effort: "low",
        confidence: 90,
        reason: "Instance stopped for 45 days suggests it's no longer in use.",
        actionSteps: [
          "1. Verify instance is no longer needed",
          "2. Create final snapshot/AMI if required",
          "3. Document any attached EBS volumes to preserve",
          "4. Terminate the instance",
        ],
        estimatedImplementationTime: "15 minutes",
      },
      {
        id: "rec-003",
        type: "unused",
        resourceId: "vol-0123456789",
        resourceName: "vol-0123456789",
        provider: "aws",
        region: "us-east-1",
        service: "EBS",
        title: "Delete Unattached EBS Volume",
        description: "100GB gp2 volume unattached for 90 days",
        currentCost: 10,
        projectedCost: 0,
        savings: 10,
        savingsPercentage: 100,
        impact: "low",
        effort: "low",
        confidence: 99,
        reason: "Volume has been unattached for 90 days with no snapshots created.",
        actionSteps: [
          "1. Create final snapshot if data needs to be preserved",
          "2. Verify volume is not needed for disaster recovery",
          "3. Delete the volume",
        ],
        estimatedImplementationTime: "5 minutes",
      },
    ];
  }

  private getMockCostByService() {
    return {
      provider: "aws",
      collectionTimestamp: new Date().toISOString(),
      startDate: "2025-01-01",
      endDate: "2025-01-31",
      totalCost: 47912.45,
      currency: "USD",
      dataPoints: [
        { time: "2025-01-15", service: "EC2", region: "all", cost: 18240, usageQuantity: 0, currency: "USD" },
        { time: "2025-01-15", service: "EBS", region: "all", cost: 8920, usageQuantity: 0, currency: "USD" },
        { time: "2025-01-15", service: "S3", region: "all", cost: 6540, usageQuantity: 0, currency: "USD" },
        { time: "2025-01-15", service: "RDS", region: "all", cost: 7850, usageQuantity: 0, currency: "USD" },
        { time: "2025-01-15", service: "Lambda", region: "all", cost: 2340, usageQuantity: 0, currency: "USD" },
        { time: "2025-01-15", service: "VPC", region: "all", cost: 4120, usageQuantity: 0, currency: "USD" },
      ],
    };
  }

  private getMockCostByRegion() {
    return {
      provider: "aws",
      collectionTimestamp: new Date().toISOString(),
      startDate: "2025-01-01",
      endDate: "2025-01-31",
      totalCost: 47912.45,
      currency: "USD",
      dataPoints: [
        { time: "2025-01-15", service: "Total", region: "us-east-1", cost: 26000, usageQuantity: 0, currency: "USD" },
        { time: "2025-01-15", service: "Total", region: "us-west-2", cost: 12000, usageQuantity: 0, currency: "USD" },
        { time: "2025-01-15", service: "Total", region: "eu-west-1", cost: 7650, usageQuantity: 0, currency: "USD" },
        { time: "2025-01-15", service: "Total", region: "ap-southeast-1", cost: 4320, usageQuantity: 0, currency: "USD" },
      ],
    };
  }
}

// Singleton instance
export const mcpClient = new MockMCPClient();
