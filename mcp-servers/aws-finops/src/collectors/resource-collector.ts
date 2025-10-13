/**
 * AWS Resource Inventory Collector
 * Collects resource inventory from AWS services
 */

import {
  EC2Client,
  DescribeInstancesCommand,
  DescribeVolumesCommand,
  DescribeRegionsCommand,
} from "@aws-sdk/client-ec2";
import {
  CloudWatchClient,
  GetMetricStatisticsCommand,
} from "@aws-sdk/client-cloudwatch";
import {
  S3Client,
  ListBucketsCommand,
  GetBucketLocationCommand,
  GetBucketTaggingCommand,
} from "@aws-sdk/client-s3";
import {
  RDSClient,
  DescribeDBInstancesCommand,
} from "@aws-sdk/client-rds";
import { subDays } from "date-fns";
import type {
  EC2Instance,
  EBSVolume,
  S3Bucket,
  RDSInstance,
  ResourceInventory,
  InstanceMetrics,
} from "../types.js";

export class AWSResourceCollector {
  private defaultRegion: string;

  constructor(region: string = "us-east-1") {
    this.defaultRegion = region;
  }

  /**
   * Get all enabled AWS regions
   */
  async getEnabledRegions(): Promise<string[]> {
    const ec2Client = new EC2Client({ region: this.defaultRegion });

    try {
      const command = new DescribeRegionsCommand({ AllRegions: false });
      const response = await ec2Client.send(command);

      return response.Regions?.map((r) => r.RegionName).filter((r): r is string => !!r) || [];
    } catch (error) {
      console.error("Failed to get regions:", error);
      return [this.defaultRegion]; // Fallback to default region
    }
  }

  /**
   * Collect all resources across all regions
   */
  async collectAllResources(): Promise<ResourceInventory> {
    const regions = await this.getEnabledRegions();

    const compute: EC2Instance[] = [];
    const storage: (EBSVolume | S3Bucket)[] = [];
    const database: RDSInstance[] = [];

    // Collect in parallel across regions
    await Promise.all(
      regions.map(async (region) => {
        try {
          const [instances, volumes, rdsInstances] = await Promise.all([
            this.collectEC2Instances(region),
            this.collectEBSVolumes(region),
            this.collectRDSInstances(region),
          ]);

          compute.push(...instances);
          storage.push(...volumes);
          database.push(...rdsInstances);
        } catch (error) {
          console.error(`Failed to collect resources from ${region}:`, error);
        }
      })
    );

    // Collect S3 buckets (global service)
    try {
      const buckets = await this.collectS3Buckets();
      storage.push(...buckets);
    } catch (error) {
      console.error("Failed to collect S3 buckets:", error);
    }

    // Calculate summary
    const summary = this.calculateSummary(compute, storage, database);

    return {
      compute,
      storage,
      database,
      network: [],
      summary,
    };
  }

  /**
   * Collect EC2 instances from a region
   */
  private async collectEC2Instances(region: string): Promise<EC2Instance[]> {
    const ec2Client = new EC2Client({ region });
    const cloudWatchClient = new CloudWatchClient({ region });
    const instances: EC2Instance[] = [];

    try {
      const command = new DescribeInstancesCommand({});
      const response = await ec2Client.send(command);

      if (!response.Reservations) {
        return instances;
      }

      for (const reservation of response.Reservations) {
        if (!reservation.Instances) continue;

        for (const instance of reservation.Instances) {
          const tags: Record<string, string> = {};
          instance.Tags?.forEach((tag) => {
            if (tag.Key && tag.Value) {
              tags[tag.Key] = tag.Value;
            }
          });

          const instanceData: EC2Instance = {
            resourceId: instance.InstanceId || "",
            resourceType: "ec2_instance",
            provider: "aws",
            region,
            name: tags["Name"] || instance.InstanceId || "Unnamed",
            state: instance.State?.Name || "unknown",
            instanceType: instance.InstanceType || "unknown",
            launchTime: instance.LaunchTime?.toISOString() || "",
            vpcId: instance.VpcId,
            subnetId: instance.SubnetId,
            availabilityZone: instance.Placement?.AvailabilityZone || "",
            platform: instance.Platform || "Linux/UNIX",
            tags,
          };

          // Get metrics if instance is running
          if (instance.State?.Name === "running" && instance.InstanceId) {
            try {
              instanceData.metrics = await this.getInstanceMetrics(
                cloudWatchClient,
                instance.InstanceId
              );
              instanceData.optimizationScore = this.calculateOptimizationScore(
                instanceData,
                instanceData.metrics
              );
            } catch (error) {
              console.error(`Failed to get metrics for ${instance.InstanceId}:`, error);
            }
          }

          // Estimate monthly cost (simplified)
          instanceData.monthlyEstimatedCost = this.estimateEC2Cost(
            instance.InstanceType || "",
            region
          );

          instances.push(instanceData);
        }
      }
    } catch (error) {
      console.error(`Failed to collect EC2 instances in ${region}:`, error);
    }

    return instances;
  }

  /**
   * Collect EBS volumes from a region
   */
  private async collectEBSVolumes(region: string): Promise<EBSVolume[]> {
    const ec2Client = new EC2Client({ region });
    const volumes: EBSVolume[] = [];

    try {
      const command = new DescribeVolumesCommand({});
      const response = await ec2Client.send(command);

      if (!response.Volumes) {
        return volumes;
      }

      for (const volume of response.Volumes) {
        const tags: Record<string, string> = {};
        volume.Tags?.forEach((tag) => {
          if (tag.Key && tag.Value) {
            tags[tag.Key] = tag.Value;
          }
        });

        const volumeData: EBSVolume = {
          resourceId: volume.VolumeId || "",
          resourceType: "ebs_volume",
          provider: "aws",
          region,
          name: tags["Name"],
          volumeType: volume.VolumeType || "gp2",
          sizeGb: volume.Size || 0,
          iops: volume.Iops,
          throughput: volume.Throughput,
          state: volume.State || "unknown",
          attachedTo: volume.Attachments?.[0]?.InstanceId,
          createTime: volume.CreateTime?.toISOString() || "",
          encrypted: volume.Encrypted || false,
          tags,
          monthlyEstimatedCost: this.estimateEBSCost(
            volume.VolumeType || "gp2",
            volume.Size || 0,
            region
          ),
        };

        volumes.push(volumeData);
      }
    } catch (error) {
      console.error(`Failed to collect EBS volumes in ${region}:`, error);
    }

    return volumes;
  }

  /**
   * Collect S3 buckets (global service)
   */
  private async collectS3Buckets(): Promise<S3Bucket[]> {
    const s3Client = new S3Client({ region: this.defaultRegion });
    const buckets: S3Bucket[] = [];

    try {
      const listCommand = new ListBucketsCommand({});
      const response = await s3Client.send(listCommand);

      if (!response.Buckets) {
        return buckets;
      }

      for (const bucket of response.Buckets) {
        if (!bucket.Name) continue;

        try {
          // Get bucket location
          const locationCommand = new GetBucketLocationCommand({
            Bucket: bucket.Name,
          });
          const locationResponse = await s3Client.send(locationCommand);
          const region = locationResponse.LocationConstraint || "us-east-1";

          // Get bucket tags
          let tags: Record<string, string> = {};
          try {
            const tagsCommand = new GetBucketTaggingCommand({
              Bucket: bucket.Name,
            });
            const tagsResponse = await s3Client.send(tagsCommand);
            tagsResponse.TagSet?.forEach((tag) => {
              if (tag.Key && tag.Value) {
                tags[tag.Key] = tag.Value;
              }
            });
          } catch {
            // Bucket may not have tags
          }

          const bucketData: S3Bucket = {
            resourceId: bucket.Name,
            resourceType: "s3_bucket",
            provider: "aws",
            region,
            name: bucket.Name,
            creationDate: bucket.CreationDate?.toISOString() || "",
            tags,
          };

          buckets.push(bucketData);
        } catch (error) {
          console.error(`Failed to get details for bucket ${bucket.Name}:`, error);
        }
      }
    } catch (error) {
      console.error("Failed to collect S3 buckets:", error);
    }

    return buckets;
  }

  /**
   * Collect RDS instances from a region
   */
  private async collectRDSInstances(region: string): Promise<RDSInstance[]> {
    const rdsClient = new RDSClient({ region });
    const instances: RDSInstance[] = [];

    try {
      const command = new DescribeDBInstancesCommand({});
      const response = await rdsClient.send(command);

      if (!response.DBInstances) {
        return instances;
      }

      for (const dbInstance of response.DBInstances) {
        const tags: Record<string, string> = {};
        dbInstance.TagList?.forEach((tag) => {
          if (tag.Key && tag.Value) {
            tags[tag.Key] = tag.Value;
          }
        });

        const rdsData: RDSInstance = {
          resourceId: dbInstance.DBInstanceIdentifier || "",
          resourceType: "rds_instance",
          provider: "aws",
          region,
          name: dbInstance.DBInstanceIdentifier || "Unnamed",
          engine: dbInstance.Engine || "unknown",
          engineVersion: dbInstance.EngineVersion || "",
          instanceClass: dbInstance.DBInstanceClass || "",
          allocatedStorageGb: dbInstance.AllocatedStorage || 0,
          storageType: dbInstance.StorageType || "gp2",
          multiAZ: dbInstance.MultiAZ || false,
          state: dbInstance.DBInstanceStatus || "unknown",
          createTime: dbInstance.InstanceCreateTime?.toISOString() || "",
          tags,
          monthlyEstimatedCost: this.estimateRDSCost(
            dbInstance.DBInstanceClass || "",
            region
          ),
        };

        instances.push(rdsData);
      }
    } catch (error) {
      console.error(`Failed to collect RDS instances in ${region}:`, error);
    }

    return instances;
  }

  /**
   * Get CloudWatch metrics for an EC2 instance
   */
  private async getInstanceMetrics(
    client: CloudWatchClient,
    instanceId: string,
    days: number = 14
  ): Promise<InstanceMetrics> {
    const endTime = new Date();
    const startTime = subDays(endTime, days);

    try {
      const cpuCommand = new GetMetricStatisticsCommand({
        Namespace: "AWS/EC2",
        MetricName: "CPUUtilization",
        Dimensions: [{ Name: "InstanceId", Value: instanceId }],
        StartTime: startTime,
        EndTime: endTime,
        Period: 86400, // Daily
        Statistics: ["Average", "Maximum"],
      });

      const cpuResponse = await client.send(cpuCommand);

      const cpuAvg = this.calculateAverage(cpuResponse.Datapoints || [], "Average");
      const cpuMax = this.calculateAverage(cpuResponse.Datapoints || [], "Maximum");

      return {
        cpuUtilizationAvg: cpuAvg,
        cpuUtilizationMax: cpuMax,
        networkInBytes: 0,
        networkOutBytes: 0,
        dataCollectionPeriodDays: days,
      };
    } catch (error) {
      console.error(`Failed to get metrics for ${instanceId}:`, error);
      return {
        cpuUtilizationAvg: 0,
        cpuUtilizationMax: 0,
        networkInBytes: 0,
        networkOutBytes: 0,
        dataCollectionPeriodDays: days,
      };
    }
  }

  /**
   * Calculate optimization score (0-100)
   */
  private calculateOptimizationScore(
    instance: EC2Instance,
    metrics: InstanceMetrics
  ): number {
    let score = 100;

    // Penalize low CPU utilization
    if (metrics.cpuUtilizationAvg < 10) score -= 40;
    else if (metrics.cpuUtilizationAvg < 20) score -= 30;
    else if (metrics.cpuUtilizationAvg < 30) score -= 20;
    else if (metrics.cpuUtilizationAvg < 40) score -= 10;

    // Penalize stopped instances
    if (instance.state === "stopped") score -= 50;

    // Reward proper tagging
    const requiredTags = ["Environment", "Owner", "CostCenter"];
    const missingTags = requiredTags.filter((tag) => !instance.tags[tag]);
    score -= missingTags.length * 5;

    return Math.max(0, Math.min(100, score));
  }

  /**
   * Helper: Calculate average from CloudWatch datapoints
   */
  private calculateAverage(datapoints: any[], statistic: string): number {
    if (!datapoints || datapoints.length === 0) return 0;

    const values = datapoints
      .map((dp) => dp[statistic])
      .filter((v): v is number => typeof v === "number");

    if (values.length === 0) return 0;

    return values.reduce((a, b) => a + b, 0) / values.length;
  }

  /**
   * Estimate monthly EC2 cost (simplified pricing)
   */
  private estimateEC2Cost(instanceType: string, region: string): number {
    // Simplified pricing - in production, use AWS Pricing API
    const pricingMap: Record<string, number> = {
      "t2.micro": 8.5,
      "t2.small": 17,
      "t2.medium": 34,
      "t3.micro": 7.5,
      "t3.small": 15,
      "t3.medium": 30,
      "m5.large": 70,
      "m5.xlarge": 140,
      "m5.2xlarge": 280,
    };

    return pricingMap[instanceType] || 50; // Default estimate
  }

  /**
   * Estimate monthly EBS cost
   */
  private estimateEBSCost(volumeType: string, sizeGb: number, region: string): number {
    const pricePerGB: Record<string, number> = {
      gp2: 0.1,
      gp3: 0.08,
      io1: 0.125,
      io2: 0.125,
      st1: 0.045,
      sc1: 0.015,
    };

    const price = pricePerGB[volumeType] || 0.1;
    return sizeGb * price;
  }

  /**
   * Estimate monthly RDS cost
   */
  private estimateRDSCost(instanceClass: string, region: string): number {
    // Simplified pricing
    const pricingMap: Record<string, number> = {
      "db.t3.micro": 15,
      "db.t3.small": 30,
      "db.t3.medium": 60,
      "db.m5.large": 120,
      "db.m5.xlarge": 240,
    };

    return pricingMap[instanceClass] || 100; // Default estimate
  }

  /**
   * Calculate resource summary
   */
  private calculateSummary(
    compute: EC2Instance[],
    storage: (EBSVolume | S3Bucket)[],
    database: RDSInstance[]
  ) {
    const totalResources = compute.length + storage.length + database.length;

    const totalMonthlyCost =
      compute.reduce((sum, r) => sum + (r.monthlyEstimatedCost || 0), 0) +
      storage.reduce((sum, r) => sum + (r.monthlyEstimatedCost || 0), 0) +
      database.reduce((sum, r) => sum + (r.monthlyEstimatedCost || 0), 0);

    const resourcesByType: Record<string, number> = {
      ec2_instance: compute.length,
      ebs_volume: storage.filter((r) => r.resourceType === "ebs_volume").length,
      s3_bucket: storage.filter((r) => r.resourceType === "s3_bucket").length,
      rds_instance: database.length,
    };

    const resourcesByRegion: Record<string, number> = {};
    [...compute, ...storage, ...database].forEach((resource) => {
      resourcesByRegion[resource.region] = (resourcesByRegion[resource.region] || 0) + 1;
    });

    return {
      totalResources,
      totalMonthlyCost,
      resourcesByType,
      resourcesByRegion,
    };
  }
}
