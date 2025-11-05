import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getAuthContext } from '@/lib/auth';
import { EncryptionService } from '@/lib/encryption';
import {
  CostExplorerClient,
  GetCostAndUsageCommand,
} from '@aws-sdk/client-cost-explorer';
import {
  EC2Client,
  DescribeInstancesCommand,
  DescribeVolumesCommand,
  DescribeSnapshotsCommand,
  DescribeVpcsCommand,
  DescribeSecurityGroupsCommand,
  DescribeAddressesCommand,
} from '@aws-sdk/client-ec2';
import {
  S3Client,
  ListBucketsCommand,
  GetBucketLocationCommand,
} from '@aws-sdk/client-s3';
import {
  RDSClient,
  DescribeDBInstancesCommand,
} from '@aws-sdk/client-rds';
import { format, subDays } from 'date-fns';

export async function POST(request: NextRequest) {
  try {
    const context = await getAuthContext(request);
    if (!context) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { credentialId } = body;

    if (!credentialId) {
      return NextResponse.json(
        { error: 'Credential ID is required' },
        { status: 400 }
      );
    }

    // Get credential from database
    const credential = await db.cloudCredential.findUnique({
      where: { id: credentialId },
    });

    if (!credential || credential.tenantId !== context.tenantId) {
      return NextResponse.json(
        { error: 'Credential not found' },
        { status: 404 }
      );
    }

    // Decrypt credentials
    const decryptedCreds = EncryptionService.decryptCredentials(
      credential.credentials as any
    );

    // Create MCP job record
    const job = await db.mcpCollectionJob.create({
      data: {
        tenantId: context.tenantId,
        credentialId: credential.id,
        provider: credential.provider,
        jobType: 'full_collection',
        status: 'running',
        progress: 0,
        resourcesFound: 0,
        errorsCount: 0,
        startedAt: new Date(),
        metadata: {
          regions: credential.regions,
          services: credential.services,
        },
      },
    });

    // Start data collection (run in background)
    // For now, we'll do it synchronously but you should use a job queue in production
    collectAWSData(
      credential.id,
      context.tenantId,
      decryptedCreds,
      credential.regions,
      job.id
    ).catch((error) => {
      console.error('Background collection failed:', error);
    });

    return NextResponse.json({
      success: true,
      jobId: job.id,
      message: 'Data collection started',
    });
  } catch (error: any) {
    console.error('Failed to start data collection:', error);
    return NextResponse.json(
      { error: 'Failed to start data collection', details: error.message },
      { status: 500 }
    );
  }
}

// Helper function to calculate monthly cost per resource
function calculateResourceCost(
  resourceType: string,
  region: string,
  costByServiceRegion: Record<string, number>,
  resourceCountByServiceRegion: Record<string, number>
): number {
  // Map resource types to AWS Cost Explorer service names
  const serviceMapping: Record<string, string> = {
    'ec2_instance': 'Amazon Elastic Compute Cloud - Compute',
    'ebs_volume': 'Amazon Elastic Compute Cloud - Compute',
    'ebs_snapshot': 'Amazon Elastic Compute Cloud - Compute',
    's3_bucket': 'Amazon Simple Storage Service',
    'rds_instance': 'Amazon Relational Database Service',
    'vpc': 'Amazon Virtual Private Cloud',
    'security_group': 'Amazon Virtual Private Cloud',
    'elastic_ip': 'Amazon Virtual Private Cloud',
  };

  const service = serviceMapping[resourceType] || resourceType;
  const key = `${service}:${region}`;
  const totalCost = costByServiceRegion[key] || 0;
  const resourceCount = resourceCountByServiceRegion[key] || 1;

  // Distribute cost evenly among resources of the same type in the region
  return totalCost / resourceCount;
}

// Background function to collect AWS data - Updated to scan all regions including Mumbai
export async function collectAWSData(
  credentialId: string,
  tenantId: string,
  credentials: any,
  regions: string[],
  jobId: string
) {
  try {
    console.log('========================================');
    console.log('Starting AWS data collection...');
    console.log(`Tenant ID: ${tenantId}`);
    console.log(`Credential ID: ${credentialId}`);
    console.log(`Regions: ${regions.join(', ')}`);
    console.log('========================================');

    const awsConfig = {
      credentials: {
        accessKeyId: credentials.accessKeyId,
        secretAccessKey: credentials.secretAccessKey,
      },
      region: credentials.region || regions[0] || 'us-east-1',
    };

    let resourcesFound = 0;
    let errorsCount = 0;
    const collectionErrors: string[] = [];

    // Cost tracking by service and region for resource cost allocation
    const costByServiceRegion: Record<string, number> = {};
    const resourceCountByServiceRegion: Record<string, number> = {};

    // Helper to track resource counts for cost allocation
    const trackResourceCount = (resourceType: string, region: string) => {
      const serviceMapping: Record<string, string> = {
        'ec2_instance': 'Amazon Elastic Compute Cloud - Compute',
        'ebs_volume': 'Amazon Elastic Compute Cloud - Compute',
        'ebs_snapshot': 'Amazon Elastic Compute Cloud - Compute',
        's3_bucket': 'Amazon Simple Storage Service',
        'rds_instance': 'Amazon Relational Database Service',
        'vpc': 'Amazon Virtual Private Cloud',
        'security_group': 'Amazon Virtual Private Cloud',
        'elastic_ip': 'Amazon Virtual Private Cloud',
      };
      const service = serviceMapping[resourceType] || resourceType;
      const key = `${service}:${region}`;
      resourceCountByServiceRegion[key] = (resourceCountByServiceRegion[key] || 0) + 1;
    };

    // 1. Collect Cost Data (last 30 days)
    console.log('\n--- Collecting Cost Data (Last 30 Days) ---');
    try {
      const costExplorer = new CostExplorerClient(awsConfig);

      const endDate = new Date();
      const startDate = subDays(endDate, 30);

      console.log(`  Date Range: ${format(startDate, 'yyyy-MM-dd')} to ${format(endDate, 'yyyy-MM-dd')}`);
      console.log(`  Region: ${awsConfig.region}`);

      const costCommand = new GetCostAndUsageCommand({
        TimePeriod: {
          Start: format(startDate, 'yyyy-MM-dd'),
          End: format(endDate, 'yyyy-MM-dd'),
        },
        Granularity: 'DAILY',
        Metrics: ['UnblendedCost'],
        GroupBy: [
          { Type: 'DIMENSION', Key: 'SERVICE' },
          { Type: 'DIMENSION', Key: 'REGION' },
        ],
      });

      console.log('  Sending Cost Explorer request...');
      const costResponse = await costExplorer.send(costCommand);
      console.log(`  Response received. ResultsByTime count: ${costResponse.ResultsByTime?.length || 0}`);

      // Process and store cost data
      let costDataPointsFound = 0;
      if (costResponse.ResultsByTime) {
        console.log(`  Processing ${costResponse.ResultsByTime.length} time periods...`);

        for (const result of costResponse.ResultsByTime) {
          const date = new Date(result.TimePeriod?.Start || '');
          const groupCount = result.Groups?.length || 0;

          if (result.Groups) {
            for (const group of result.Groups) {
              const service = group.Keys?.[0] || 'Unknown';
              const region = group.Keys?.[1] || 'global';
              const cost = parseFloat(
                group.Metrics?.UnblendedCost?.Amount || '0'
              );

              if (cost > 0) {
                console.log(`    - ${format(date, 'yyyy-MM-dd')} | ${service} | ${region} | $${cost.toFixed(2)}`);

                // Track costs by service and region for resource allocation
                const key = `${service}:${region}`;
                costByServiceRegion[key] = (costByServiceRegion[key] || 0) + cost;

                // Upsert cost data
                await db.costData.upsert({
                  where: {
                    tenantId_credentialId_date_service_region: {
                      tenantId,
                      credentialId,
                      date,
                      service,
                      region,
                    },
                  },
                  update: {
                    totalCost: cost,
                  },
                  create: {
                    tenantId,
                    credentialId,
                    provider: 'aws',
                    date,
                    granularity: 'DAILY',
                    service,
                    region,
                    totalCost: cost,
                    currency: 'USD',
                  },
                });
                costDataPointsFound++;
                resourcesFound++;
              }
            }
          }
        }
      } else {
        console.log('  No cost data returned from Cost Explorer');
      }

      console.log(`✓ Collected ${costDataPointsFound} cost data points`);
    } catch (error: any) {
      console.error('✗ Cost collection error:', error.message);
      console.error('  Error code:', error.code || 'N/A');
      console.error('  Error type:', error.name || 'N/A');
      if (error.code === 'AccessDeniedException') {
        console.error('  → AWS IAM permissions missing: Requires ce:GetCostAndUsage permission');
        console.error('  → Cost Explorer must be enabled in AWS account');
      }
      console.error('  Full error details:', JSON.stringify({
        message: error.message,
        code: error.code,
        name: error.name,
        statusCode: error.$metadata?.httpStatusCode,
      }, null, 2));
      collectionErrors.push(`Cost: ${error.message}`);
      errorsCount++;
    }

    // 2. Collect EC2 Instances
    try {
      console.log('\n--- Collecting EC2 Instances ---');
      console.log(`Scanning regions: ${regions.join(', ')}`);

      for (const region of regions) {
        console.log(`  Checking EC2 in ${region}...`);
        const ec2 = new EC2Client({
          ...awsConfig,
          region,
        });

        const instancesCommand = new DescribeInstancesCommand({});
        const instancesResponse = await ec2.send(instancesCommand);

        const instanceCount = instancesResponse.Reservations?.reduce(
          (sum, r) => sum + (r.Instances?.length || 0), 0
        ) || 0;
        console.log(`  Found ${instanceCount} EC2 instance(s) in ${region}`);

        if (instancesResponse.Reservations) {
          for (const reservation of instancesResponse.Reservations) {
            if (reservation.Instances) {
              for (const instance of reservation.Instances) {
                console.log(`    - ${instance.InstanceId} (${instance.State?.Name})`);

                // Track resource count for cost allocation
                trackResourceCount('ec2_instance', region);

                // Calculate monthly cost
                const monthlyCost = calculateResourceCost(
                  'ec2_instance',
                  region,
                  costByServiceRegion,
                  resourceCountByServiceRegion
                );

                // Upsert resource
                await db.cloudResource.upsert({
                  where: {
                    tenantId_provider_resourceId: {
                      tenantId,
                      provider: 'aws',
                      resourceId: instance.InstanceId || '',
                    },
                  },
                  update: {
                    state: instance.State?.Name || 'unknown',
                    monthlyCost,
                    lastSeen: new Date(),
                  },
                  create: {
                    tenantId,
                    credentialId,
                    provider: 'aws',
                    resourceType: 'ec2_instance',
                    resourceId: instance.InstanceId || '',
                    name: instance.Tags?.find((t) => t.Key === 'Name')?.Value ||
                      instance.InstanceId || '',
                    region,
                    state: instance.State?.Name || 'unknown',
                    monthlyCost,
                    tags: instance.Tags?.reduce((acc: any, tag) => {
                      if (tag.Key && tag.Value) {
                        acc[tag.Key] = tag.Value;
                      }
                      return acc;
                    }, {}) || {},
                    metadata: {
                      instanceType: instance.InstanceType,
                      platform: instance.Platform || 'Linux/UNIX',
                      vpcId: instance.VpcId,
                      subnetId: instance.SubnetId,
                    },
                  },
                });
                resourcesFound++;
              }
            }
          }
        }
      }

      console.log(`✓ Collected ${resourcesFound} EC2 instances total`);
    } catch (error: any) {
      console.error('✗ EC2 collection error:', error.message);
      console.error('  Error details:', error);
      collectionErrors.push(`EC2: ${error.message}`);
      errorsCount++;
    }

    // 3. Collect EBS Volumes
    try {
      console.log('\n--- Collecting EBS Volumes ---');
      console.log(`Scanning regions: ${regions.join(', ')}`);

      for (const region of regions) {
        console.log(`  Checking EBS in ${region}...`);
        const ec2 = new EC2Client({
          ...awsConfig,
          region,
        });

        const volumesCommand = new DescribeVolumesCommand({});
        const volumesResponse = await ec2.send(volumesCommand);

        const volumeCount = volumesResponse.Volumes?.length || 0;
        console.log(`  Found ${volumeCount} EBS volume(s) in ${region}`);

        if (volumesResponse.Volumes) {
          for (const volume of volumesResponse.Volumes) {
            console.log(`    - ${volume.VolumeId} (${volume.State}, ${volume.Size}GB)`);

            trackResourceCount('ebs_volume', region);
            const monthlyCost = calculateResourceCost('ebs_volume', region, costByServiceRegion, resourceCountByServiceRegion);

            await db.cloudResource.upsert({
              where: {
                tenantId_provider_resourceId: {
                  tenantId,
                  provider: 'aws',
                  resourceId: volume.VolumeId || '',
                },
              },
              update: {
                state: volume.State || 'unknown',
                monthlyCost,
                lastSeen: new Date(),
              },
              create: {
                tenantId,
                credentialId,
                provider: 'aws',
                resourceType: 'ebs_volume',
                resourceId: volume.VolumeId || '',
                name: volume.Tags?.find((t) => t.Key === 'Name')?.Value ||
                  volume.VolumeId || '',
                region,
                state: volume.State || 'unknown',
                monthlyCost,
                tags: volume.Tags?.reduce((acc: any, tag) => {
                  if (tag.Key && tag.Value) {
                    acc[tag.Key] = tag.Value;
                  }
                  return acc;
                }, {}) || {},
                metadata: {
                  volumeType: volume.VolumeType,
                  sizeGb: volume.Size,
                  iops: volume.Iops,
                  encrypted: volume.Encrypted,
                },
              },
            });
            resourcesFound++;
          }
        }
      }

      console.log(`✓ Collected EBS volumes`);
    } catch (error: any) {
      console.error('✗ EBS collection error:', error.message);
      console.error('  Error details:', error);
      collectionErrors.push(`EBS: ${error.message}`);
      errorsCount++;
    }

    // 4. Collect EBS Snapshots
    try {
      console.log('\n--- Collecting EBS Snapshots ---');
      console.log(`Scanning regions: ${regions.join(', ')}`);

      for (const region of regions) {
        console.log(`  Checking snapshots in ${region}...`);
        const ec2 = new EC2Client({
          ...awsConfig,
          region,
        });

        const snapshotsCommand = new DescribeSnapshotsCommand({
          OwnerIds: ['self'], // Only get snapshots owned by this account
        });
        const snapshotsResponse = await ec2.send(snapshotsCommand);

        const snapshotCount = snapshotsResponse.Snapshots?.length || 0;
        console.log(`  Found ${snapshotCount} snapshot(s) in ${region}`);

        if (snapshotsResponse.Snapshots) {
          for (const snapshot of snapshotsResponse.Snapshots) {
            console.log(`    - ${snapshot.SnapshotId} (${snapshot.State}, ${snapshot.VolumeSize}GB)`);

            trackResourceCount('ebs_snapshot', region);
            const monthlyCost = calculateResourceCost('ebs_snapshot', region, costByServiceRegion, resourceCountByServiceRegion);

            await db.cloudResource.upsert({
              where: {
                tenantId_provider_resourceId: {
                  tenantId,
                  provider: 'aws',
                  resourceId: snapshot.SnapshotId || '',
                },
              },
              update: {
                state: snapshot.State || 'unknown',
                monthlyCost,
                lastSeen: new Date(),
              },
              create: {
                tenantId,
                credentialId,
                provider: 'aws',
                resourceType: 'ebs_snapshot',
                resourceId: snapshot.SnapshotId || '',
                name: snapshot.Tags?.find((t) => t.Key === 'Name')?.Value ||
                  snapshot.Description ||
                  snapshot.SnapshotId || '',
                region,
                state: snapshot.State || 'unknown',
                monthlyCost,
                tags: snapshot.Tags?.reduce((acc: any, tag) => {
                  if (tag.Key && tag.Value) {
                    acc[tag.Key] = tag.Value;
                  }
                  return acc;
                }, {}) || {},
                metadata: {
                  volumeId: snapshot.VolumeId,
                  volumeSize: snapshot.VolumeSize,
                  description: snapshot.Description,
                  startTime: snapshot.StartTime?.toISOString(),
                  progress: snapshot.Progress,
                  encrypted: snapshot.Encrypted,
                },
              },
            });
            resourcesFound++;
          }
        }
      }

      console.log(`✓ Collected EBS snapshots`);
    } catch (error: any) {
      console.error('✗ EBS snapshot collection error:', error.message);
      console.error('  Error details:', error);
      collectionErrors.push(`Snapshots: ${error.message}`);
      errorsCount++;
    }

    // 5. Collect S3 Buckets
    try {
      console.log('\n--- Collecting S3 Buckets ---');
      const s3 = new S3Client(awsConfig);

      const bucketsCommand = new ListBucketsCommand({});
      const bucketsResponse = await s3.send(bucketsCommand);

      const bucketCount = bucketsResponse.Buckets?.length || 0;
      console.log(`Found ${bucketCount} S3 bucket(s)`);

      if (bucketsResponse.Buckets) {
        for (const bucket of bucketsResponse.Buckets) {
          let bucketRegion = awsConfig.region;

          // Try to get bucket region
          try {
            const locationCommand = new GetBucketLocationCommand({
              Bucket: bucket.Name,
            });
            const locationResponse = await s3.send(locationCommand);
            bucketRegion = locationResponse.LocationConstraint || 'us-east-1';
          } catch (err) {
            console.log(`  Could not get location for bucket ${bucket.Name}`);
          }

          console.log(`  - ${bucket.Name} (${bucketRegion})`);

          trackResourceCount('s3_bucket', bucketRegion);
          const monthlyCost = calculateResourceCost('s3_bucket', bucketRegion, costByServiceRegion, resourceCountByServiceRegion);

          await db.cloudResource.upsert({
            where: {
              tenantId_provider_resourceId: {
                tenantId,
                provider: 'aws',
                resourceId: bucket.Name || '',
              },
            },
            update: {
              monthlyCost,
              lastSeen: new Date(),
            },
            create: {
              tenantId,
              credentialId,
              provider: 'aws',
              resourceType: 's3_bucket',
              resourceId: bucket.Name || '',
              name: bucket.Name || '',
              region: bucketRegion,
              state: 'available',
              monthlyCost,
              tags: {},
              metadata: {
                creationDate: bucket.CreationDate?.toISOString(),
              },
            },
          });
          resourcesFound++;
        }
      }

      console.log(`✓ Collected S3 buckets`);
    } catch (error: any) {
      console.error('✗ S3 collection error:', error.message);
      console.error('  Error details:', error);
      collectionErrors.push(`S3: ${error.message}`);
      errorsCount++;
    }

    // 6. Collect VPCs
    try {
      console.log('\n--- Collecting VPCs ---');
      console.log(`Scanning regions: ${regions.join(', ')}`);

      for (const region of regions) {
        console.log(`  Checking VPCs in ${region}...`);
        const ec2 = new EC2Client({
          ...awsConfig,
          region,
        });

        const vpcsCommand = new DescribeVpcsCommand({});
        const vpcsResponse = await ec2.send(vpcsCommand);

        const vpcCount = vpcsResponse.Vpcs?.length || 0;
        console.log(`  Found ${vpcCount} VPC(s) in ${region}`);

        if (vpcsResponse.Vpcs) {
          for (const vpc of vpcsResponse.Vpcs) {
            console.log(`    - ${vpc.VpcId} (${vpc.State}, ${vpc.CidrBlock})`);

            trackResourceCount('vpc', region);
            const monthlyCost = calculateResourceCost('vpc', region, costByServiceRegion, resourceCountByServiceRegion);

            await db.cloudResource.upsert({
              where: {
                tenantId_provider_resourceId: {
                  tenantId,
                  provider: 'aws',
                  resourceId: vpc.VpcId || '',
                },
              },
              update: {
                state: vpc.State || 'unknown',
                monthlyCost,
                lastSeen: new Date(),
              },
              create: {
                tenantId,
                credentialId,
                provider: 'aws',
                resourceType: 'vpc',
                resourceId: vpc.VpcId || '',
                name: vpc.Tags?.find((t) => t.Key === 'Name')?.Value ||
                  vpc.VpcId || '',
                region,
                state: vpc.State || 'unknown',
                monthlyCost,
                tags: vpc.Tags?.reduce((acc: any, tag) => {
                  if (tag.Key && tag.Value) {
                    acc[tag.Key] = tag.Value;
                  }
                  return acc;
                }, {}) || {},
                metadata: {
                  cidrBlock: vpc.CidrBlock,
                  isDefault: vpc.IsDefault,
                  dhcpOptionsId: vpc.DhcpOptionsId,
                },
              },
            });
            resourcesFound++;
          }
        }
      }

      console.log(`✓ Collected VPCs`);
    } catch (error: any) {
      console.error('✗ VPC collection error:', error.message);
      console.error('  Error details:', error);
      collectionErrors.push(`VPC: ${error.message}`);
      errorsCount++;
    }

    // 7. Collect Security Groups
    try {
      console.log('\n--- Collecting Security Groups ---');
      console.log(`Scanning regions: ${regions.join(', ')}`);

      for (const region of regions) {
        console.log(`  Checking Security Groups in ${region}...`);
        const ec2 = new EC2Client({
          ...awsConfig,
          region,
        });

        const sgCommand = new DescribeSecurityGroupsCommand({});
        const sgResponse = await ec2.send(sgCommand);

        const sgCount = sgResponse.SecurityGroups?.length || 0;
        console.log(`  Found ${sgCount} Security Group(s) in ${region}`);

        if (sgResponse.SecurityGroups) {
          for (const sg of sgResponse.SecurityGroups) {
            console.log(`    - ${sg.GroupId} (${sg.GroupName})`);

            trackResourceCount('security_group', region);
            const monthlyCost = calculateResourceCost('security_group', region, costByServiceRegion, resourceCountByServiceRegion);

            await db.cloudResource.upsert({
              where: {
                tenantId_provider_resourceId: {
                  tenantId,
                  provider: 'aws',
                  resourceId: sg.GroupId || '',
                },
              },
              update: {
                monthlyCost,
                lastSeen: new Date(),
              },
              create: {
                tenantId,
                credentialId,
                provider: 'aws',
                resourceType: 'security_group',
                resourceId: sg.GroupId || '',
                name: sg.GroupName || '',
                region,
                state: 'available',
                monthlyCost,
                tags: sg.Tags?.reduce((acc: any, tag) => {
                  if (tag.Key && tag.Value) {
                    acc[tag.Key] = tag.Value;
                  }
                  return acc;
                }, {}) || {},
                metadata: {
                  description: sg.Description,
                  vpcId: sg.VpcId,
                  ingressRules: sg.IpPermissions?.length || 0,
                  egressRules: sg.IpPermissionsEgress?.length || 0,
                },
              },
            });
            resourcesFound++;
          }
        }
      }

      console.log(`✓ Collected Security Groups`);
    } catch (error: any) {
      console.error('✗ Security Group collection error:', error.message);
      console.error('  Error details:', error);
      collectionErrors.push(`SecurityGroups: ${error.message}`);
      errorsCount++;
    }

    // 8. Collect Elastic IPs
    try {
      console.log('\n--- Collecting Elastic IPs ---');
      console.log(`Scanning regions: ${regions.join(', ')}`);

      for (const region of regions) {
        console.log(`  Checking Elastic IPs in ${region}...`);
        const ec2 = new EC2Client({
          ...awsConfig,
          region,
        });

        const eipCommand = new DescribeAddressesCommand({});
        const eipResponse = await ec2.send(eipCommand);

        const eipCount = eipResponse.Addresses?.length || 0;
        console.log(`  Found ${eipCount} Elastic IP(s) in ${region}`);

        if (eipResponse.Addresses) {
          for (const eip of eipResponse.Addresses) {
            console.log(`    - ${eip.PublicIp} (${eip.AllocationId})`);

            trackResourceCount('elastic_ip', region);
            const monthlyCost = calculateResourceCost('elastic_ip', region, costByServiceRegion, resourceCountByServiceRegion);

            await db.cloudResource.upsert({
              where: {
                tenantId_provider_resourceId: {
                  tenantId,
                  provider: 'aws',
                  resourceId: eip.AllocationId || eip.PublicIp || '',
                },
              },
              update: {
                monthlyCost,
                lastSeen: new Date(),
              },
              create: {
                tenantId,
                credentialId,
                provider: 'aws',
                resourceType: 'elastic_ip',
                resourceId: eip.AllocationId || eip.PublicIp || '',
                name: eip.Tags?.find((t) => t.Key === 'Name')?.Value ||
                  eip.PublicIp || '',
                region,
                state: eip.AssociationId ? 'associated' : 'available',
                monthlyCost,
                tags: eip.Tags?.reduce((acc: any, tag) => {
                  if (tag.Key && tag.Value) {
                    acc[tag.Key] = tag.Value;
                  }
                  return acc;
                }, {}) || {},
                metadata: {
                  publicIp: eip.PublicIp,
                  privateIpAddress: eip.PrivateIpAddress,
                  instanceId: eip.InstanceId,
                  networkInterfaceId: eip.NetworkInterfaceId,
                  domain: eip.Domain,
                },
              },
            });
            resourcesFound++;
          }
        }
      }

      console.log(`✓ Collected Elastic IPs`);
    } catch (error: any) {
      console.error('✗ Elastic IP collection error:', error.message);
      console.error('  Error details:', error);
      collectionErrors.push(`ElasticIP: ${error.message}`);
      errorsCount++;
    }

    // 9. Collect RDS Instances
    try {
      console.log('\n--- Collecting RDS Instances ---');
      console.log(`Scanning regions: ${regions.join(', ')}`);

      for (const region of regions) {
        console.log(`  Checking RDS in ${region}...`);
        const rds = new RDSClient({
          ...awsConfig,
          region,
        });

        const dbCommand = new DescribeDBInstancesCommand({});
        const dbResponse = await rds.send(dbCommand);

        const dbCount = dbResponse.DBInstances?.length || 0;
        console.log(`  Found ${dbCount} RDS instance(s) in ${region}`);

        if (dbResponse.DBInstances) {
          for (const dbInstance of dbResponse.DBInstances) {
            console.log(`    - ${dbInstance.DBInstanceIdentifier} (${dbInstance.DBInstanceStatus})`);

            trackResourceCount('rds_instance', region);
            const monthlyCost = calculateResourceCost('rds_instance', region, costByServiceRegion, resourceCountByServiceRegion);

            await db.cloudResource.upsert({
              where: {
                tenantId_provider_resourceId: {
                  tenantId,
                  provider: 'aws',
                  resourceId: dbInstance.DBInstanceIdentifier || '',
                },
              },
              update: {
                state: dbInstance.DBInstanceStatus || 'unknown',
                monthlyCost,
                lastSeen: new Date(),
              },
              create: {
                tenantId,
                credentialId,
                provider: 'aws',
                resourceType: 'rds_instance',
                resourceId: dbInstance.DBInstanceIdentifier || '',
                name: dbInstance.DBInstanceIdentifier || '',
                region,
                state: dbInstance.DBInstanceStatus || 'unknown',
                monthlyCost,
                tags: dbInstance.TagList?.reduce((acc: any, tag) => {
                  if (tag.Key && tag.Value) {
                    acc[tag.Key] = tag.Value;
                  }
                  return acc;
                }, {}) || {},
                metadata: {
                  engine: dbInstance.Engine,
                  engineVersion: dbInstance.EngineVersion,
                  instanceClass: dbInstance.DBInstanceClass,
                  allocatedStorage: dbInstance.AllocatedStorage,
                  multiAZ: dbInstance.MultiAZ,
                },
              },
            });
            resourcesFound++;
          }
        }
      }

      console.log(`✓ Collected RDS instances`);
    } catch (error: any) {
      console.error('✗ RDS collection error:', error.message);
      console.error('  Error details:', error);
      collectionErrors.push(`RDS: ${error.message}`);
      errorsCount++;
    }

    // Update job status
    await db.mcpCollectionJob.update({
      where: { id: jobId },
      data: {
        status: errorsCount > 0 ? 'completed_with_errors' : 'completed',
        progress: 100,
        resourcesFound,
        errorsCount,
        completedAt: new Date(),
        durationSeconds: Math.floor(
          (Date.now() - new Date(jobId).getTime()) / 1000
        ),
      },
    });

    // Update credential last validated
    await db.cloudCredential.update({
      where: { id: credentialId },
      data: { lastValidated: new Date() },
    });

    console.log('\n========================================');
    console.log(`Data collection completed!`);
    console.log(`Total resources found: ${resourcesFound}`);
    console.log(`Errors: ${errorsCount}`);
    if (collectionErrors.length > 0) {
      console.log('Error summary:');
      collectionErrors.forEach(err => console.log(`  - ${err}`));
    }
    console.log('========================================\n');
  } catch (error: any) {
    console.error('Fatal collection error:', error);

    // Update job as failed
    await db.mcpCollectionJob.update({
      where: { id: jobId },
      data: {
        status: 'failed',
        errorsCount: 1,
        completedAt: new Date(),
      },
    });
  }
}
