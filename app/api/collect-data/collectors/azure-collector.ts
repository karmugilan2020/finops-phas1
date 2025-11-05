/**
 * Azure Data Collection Module
 * Collects cost and resource data from Azure using Azure SDK
 */

import { db } from '@/lib/db';
import { ClientSecretCredential } from '@azure/identity';
import { CostManagementClient } from '@azure/arm-costmanagement';
import { ResourceGraphClient } from '@azure/arm-resourcegraph';
import { ComputeManagementClient } from '@azure/arm-compute';
import { format, subDays } from 'date-fns';

interface AzureCredentials {
  tenantId: string;
  clientId: string;
  clientSecret: string;
  subscriptionId: string;
}

interface CollectionResult {
  success: boolean;
  resourcesFound: number;
}

/**
 * Collect Azure data (costs and resources)
 */
export async function collectAzureData(
  credentialId: string,
  tenantId: string,
  decryptedCredentials: AzureCredentials,
  jobId: string
): Promise<CollectionResult> {
  const startTime = Date.now();
  let resourcesFound = 0;
  let errorsCount = 0;
  const collectionErrors: string[] = [];

  try {
    console.log('========================================');
    console.log('Starting Azure data collection...');
    console.log(`Tenant ID: ${tenantId}`);
    console.log(`Credential ID: ${credentialId}`);
    console.log(`Subscription: ${decryptedCredentials.subscriptionId}`);
    console.log('========================================');

    // Initialize Azure credentials
    const credential = new ClientSecretCredential(
      decryptedCredentials.tenantId,
      decryptedCredentials.clientId,
      decryptedCredentials.clientSecret
    );

    // Initialize Azure SDK clients
    const costManagementClient = new CostManagementClient(credential);
    const resourceGraphClient = new ResourceGraphClient(credential);
    const computeClient = new ComputeManagementClient(
      credential,
      decryptedCredentials.subscriptionId
    );

    // Cost tracking by service and region for resource cost allocation
    const costByServiceRegion: Record<string, number> = {};
    const resourceCountByServiceRegion: Record<string, number> = {};

    // Helper to track resource counts for cost allocation
    const trackResourceCount = (resourceType: string, location: string) => {
      const serviceMapping: Record<string, string> = {
        'virtual_machine': 'Virtual Machines',
        'disk': 'Storage',
        'storage_account': 'Storage',
        'sql_database': 'SQL Database',
      };
      const service = serviceMapping[resourceType] || resourceType;
      const key = `${service}:${location}`;
      resourceCountByServiceRegion[key] = (resourceCountByServiceRegion[key] || 0) + 1;
    };

    // Helper to calculate resource cost
    const calculateResourceCost = (
      resourceType: string,
      location: string
    ): number => {
      const serviceMapping: Record<string, string> = {
        'virtual_machine': 'Virtual Machines',
        'disk': 'Storage',
        'storage_account': 'Storage',
        'sql_database': 'SQL Database',
      };
      const service = serviceMapping[resourceType] || resourceType;
      const key = `${service}:${location}`;
      const totalCost = costByServiceRegion[key] || 0;
      const resourceCount = resourceCountByServiceRegion[key] || 1;
      return totalCost / resourceCount;
    };

    // 1. Collect Cost Data (last 30 days)
    console.log('\n--- Collecting Cost Data (Last 30 Days) ---');
    try {
      const endDate = new Date();
      const startDate = subDays(endDate, 30);
      const scope = `/subscriptions/${decryptedCredentials.subscriptionId}`;

      console.log(`  Date Range: ${format(startDate, 'yyyy-MM-dd')} to ${format(endDate, 'yyyy-MM-dd')}`);
      console.log(`  Scope: ${scope}`);

      const costData = await costManagementClient.query.usage(scope, {
        type: 'ActualCost',
        timeframe: 'Custom',
        timePeriod: {
          from: startDate,
          to: endDate,
        },
        dataset: {
          granularity: 'Daily',
          aggregation: {
            totalCost: {
              name: 'Cost',
              function: 'Sum',
            },
          },
          grouping: [
            {
              type: 'Dimension',
              name: 'ServiceName',
            },
            {
              type: 'Dimension',
              name: 'ResourceLocation',
            },
          ],
        },
      });

      let costDataPointsFound = 0;
      if (costData.properties?.rows) {
        console.log(`  Processing ${costData.properties.rows.length} cost data rows...`);

        for (const row of costData.properties.rows) {
          const cost = Number(row[0]) || 0;
          const dateStr = row[1] as string;
          const service = (row[2] as string) || 'Unknown';
          const location = (row[3] as string) || 'global';
          const currency = (row[4] as string) || 'USD';

          if (cost > 0) {
            const date = new Date(dateStr);
            console.log(`    - ${format(date, 'yyyy-MM-dd')} | ${service} | ${location} | $${cost.toFixed(2)}`);

            // Track costs by service and location for resource allocation
            const key = `${service}:${location}`;
            costByServiceRegion[key] = (costByServiceRegion[key] || 0) + cost;

            // Upsert cost data
            await db.costData.upsert({
              where: {
                tenantId_credentialId_date_service_region: {
                  tenantId,
                  credentialId,
                  date,
                  service,
                  region: location,
                },
              },
              update: {
                totalCost: cost,
              },
              create: {
                tenantId,
                credentialId,
                provider: 'azure',
                date,
                granularity: 'DAILY',
                service,
                region: location,
                totalCost: cost,
                currency,
              },
            });
            costDataPointsFound++;
            resourcesFound++;
          }
        }
      } else {
        console.log('  No cost data returned from Azure Cost Management');
      }

      console.log(`✓ Collected ${costDataPointsFound} cost data points`);
    } catch (error: any) {
      console.error('✗ Cost collection error:', error.message);
      console.error('  Error details:', {
        message: error.message,
        code: error.code,
        name: error.name,
      });
      collectionErrors.push(`Cost: ${error.message}`);
      errorsCount++;
    }

    // 2. Collect Virtual Machines via Resource Graph
    try {
      console.log('\n--- Collecting Virtual Machines ---');

      const vmQuery = `
        Resources
        | where type == "microsoft.compute/virtualmachines"
        | where subscriptionId == "${decryptedCredentials.subscriptionId}"
        | extend powerState = tostring(properties.extended.instanceView.powerState.code)
        | extend vmSize = tostring(properties.hardwareProfile.vmSize)
        | extend osType = tostring(properties.storageProfile.osDisk.osType)
        | project id, name, location, resourceGroup, powerState, vmSize, osType, properties, tags
      `;

      const vmResult = await resourceGraphClient.resources({
        subscriptions: [decryptedCredentials.subscriptionId],
        query: vmQuery,
        options: {
          resultFormat: 'objectArray',
        },
      });

      const vms = (vmResult.data as any[]) || [];
      console.log(`  Found ${vms.length} Virtual Machine(s)`);

      for (const vm of vms) {
        console.log(`    - ${vm.name} (${vm.powerState || 'Unknown'})`);

        trackResourceCount('virtual_machine', vm.location);
        const monthlyCost = calculateResourceCost('virtual_machine', vm.location);

        await db.cloudResource.upsert({
          where: {
            tenantId_provider_resourceId: {
              tenantId,
              provider: 'azure',
              resourceId: vm.id,
            },
          },
          update: {
            state: vm.powerState?.replace('PowerState/', '') || 'unknown',
            monthlyCost,
            lastSeen: new Date(),
          },
          create: {
            tenantId,
            credentialId,
            provider: 'azure',
            resourceType: 'virtual_machine',
            resourceId: vm.id,
            name: vm.name,
            region: vm.location,
            state: vm.powerState?.replace('PowerState/', '') || 'unknown',
            monthlyCost,
            tags: vm.tags || {},
            metadata: {
              resourceGroup: vm.resourceGroup,
              vmSize: vm.vmSize,
              osType: vm.osType,
            },
          },
        });
        resourcesFound++;
      }

      console.log(`✓ Collected ${vms.length} Virtual Machines`);
    } catch (error: any) {
      console.error('✗ VM collection error:', error.message);
      console.error('  Error details:', error);
      collectionErrors.push(`VirtualMachines: ${error.message}`);
      errorsCount++;
    }

    // 3. Collect Managed Disks via Resource Graph
    try {
      console.log('\n--- Collecting Managed Disks ---');

      const diskQuery = `
        Resources
        | where type == "microsoft.compute/disks"
        | where subscriptionId == "${decryptedCredentials.subscriptionId}"
        | extend diskSizeGB = tostring(properties.diskSizeGB)
        | extend diskState = tostring(properties.diskState)
        | project id, name, location, resourceGroup, diskSizeGB, diskState, properties, tags, sku
      `;

      const diskResult = await resourceGraphClient.resources({
        subscriptions: [decryptedCredentials.subscriptionId],
        query: diskQuery,
        options: {
          resultFormat: 'objectArray',
        },
      });

      const disks = (diskResult.data as any[]) || [];
      console.log(`  Found ${disks.length} Managed Disk(s)`);

      for (const disk of disks) {
        console.log(`    - ${disk.name} (${disk.diskState || 'Unknown'}, ${disk.diskSizeGB}GB)`);

        trackResourceCount('disk', disk.location);
        const monthlyCost = calculateResourceCost('disk', disk.location);

        await db.cloudResource.upsert({
          where: {
            tenantId_provider_resourceId: {
              tenantId,
              provider: 'azure',
              resourceId: disk.id,
            },
          },
          update: {
            state: disk.diskState || 'unknown',
            monthlyCost,
            lastSeen: new Date(),
          },
          create: {
            tenantId,
            credentialId,
            provider: 'azure',
            resourceType: 'disk',
            resourceId: disk.id,
            name: disk.name,
            region: disk.location,
            state: disk.diskState || 'unknown',
            monthlyCost,
            tags: disk.tags || {},
            metadata: {
              resourceGroup: disk.resourceGroup,
              diskSizeGB: disk.diskSizeGB,
              sku: disk.sku,
            },
          },
        });
        resourcesFound++;
      }

      console.log(`✓ Collected ${disks.length} Managed Disks`);
    } catch (error: any) {
      console.error('✗ Disk collection error:', error.message);
      console.error('  Error details:', error);
      collectionErrors.push(`Disks: ${error.message}`);
      errorsCount++;
    }

    // 4. Collect Storage Accounts via Resource Graph
    try {
      console.log('\n--- Collecting Storage Accounts ---');

      const storageQuery = `
        Resources
        | where type == "microsoft.storage/storageaccounts"
        | where subscriptionId == "${decryptedCredentials.subscriptionId}"
        | extend kind = tostring(kind)
        | extend accessTier = tostring(properties.accessTier)
        | extend provisioningState = tostring(properties.provisioningState)
        | project id, name, location, resourceGroup, kind, accessTier, provisioningState, properties, tags, sku
      `;

      const storageResult = await resourceGraphClient.resources({
        subscriptions: [decryptedCredentials.subscriptionId],
        query: storageQuery,
        options: {
          resultFormat: 'objectArray',
        },
      });

      const storageAccounts = (storageResult.data as any[]) || [];
      console.log(`  Found ${storageAccounts.length} Storage Account(s)`);

      for (const storage of storageAccounts) {
        console.log(`    - ${storage.name} (${storage.kind}, ${storage.accessTier || 'N/A'})`);

        trackResourceCount('storage_account', storage.location);
        const monthlyCost = calculateResourceCost('storage_account', storage.location);

        await db.cloudResource.upsert({
          where: {
            tenantId_provider_resourceId: {
              tenantId,
              provider: 'azure',
              resourceId: storage.id,
            },
          },
          update: {
            state: storage.provisioningState || 'unknown',
            monthlyCost,
            lastSeen: new Date(),
          },
          create: {
            tenantId,
            credentialId,
            provider: 'azure',
            resourceType: 'storage_account',
            resourceId: storage.id,
            name: storage.name,
            region: storage.location,
            state: storage.provisioningState || 'unknown',
            monthlyCost,
            tags: storage.tags || {},
            metadata: {
              resourceGroup: storage.resourceGroup,
              kind: storage.kind,
              accessTier: storage.accessTier,
              sku: storage.sku,
            },
          },
        });
        resourcesFound++;
      }

      console.log(`✓ Collected ${storageAccounts.length} Storage Accounts`);
    } catch (error: any) {
      console.error('✗ Storage Account collection error:', error.message);
      console.error('  Error details:', error);
      collectionErrors.push(`StorageAccounts: ${error.message}`);
      errorsCount++;
    }

    // 5. Collect SQL Databases via Resource Graph
    try {
      console.log('\n--- Collecting SQL Databases ---');

      const sqlQuery = `
        Resources
        | where type == "microsoft.sql/servers/databases"
        | where subscriptionId == "${decryptedCredentials.subscriptionId}"
        | where name != "master"
        | extend status = tostring(properties.status)
        | extend edition = tostring(properties.currentServiceObjectiveName)
        | extend maxSizeBytes = tostring(properties.maxSizeBytes)
        | project id, name, location, resourceGroup, status, edition, maxSizeBytes, properties, tags, sku
      `;

      const sqlResult = await resourceGraphClient.resources({
        subscriptions: [decryptedCredentials.subscriptionId],
        query: sqlQuery,
        options: {
          resultFormat: 'objectArray',
        },
      });

      const databases = (sqlResult.data as any[]) || [];
      console.log(`  Found ${databases.length} SQL Database(s)`);

      for (const db_item of databases) {
        console.log(`    - ${db_item.name} (${db_item.status || 'Unknown'}, ${db_item.edition || 'N/A'})`);

        trackResourceCount('sql_database', db_item.location);
        const monthlyCost = calculateResourceCost('sql_database', db_item.location);

        await db.cloudResource.upsert({
          where: {
            tenantId_provider_resourceId: {
              tenantId,
              provider: 'azure',
              resourceId: db_item.id,
            },
          },
          update: {
            state: db_item.status || 'unknown',
            monthlyCost,
            lastSeen: new Date(),
          },
          create: {
            tenantId,
            credentialId,
            provider: 'azure',
            resourceType: 'sql_database',
            resourceId: db_item.id,
            name: db_item.name,
            region: db_item.location,
            state: db_item.status || 'unknown',
            monthlyCost,
            tags: db_item.tags || {},
            metadata: {
              resourceGroup: db_item.resourceGroup,
              edition: db_item.edition,
              maxSizeBytes: db_item.maxSizeBytes,
              sku: db_item.sku,
            },
          },
        });
        resourcesFound++;
      }

      console.log(`✓ Collected ${databases.length} SQL Databases`);
    } catch (error: any) {
      console.error('✗ SQL Database collection error:', error.message);
      console.error('  Error details:', error);
      collectionErrors.push(`SqlDatabases: ${error.message}`);
      errorsCount++;
    }

    // Calculate duration
    const durationSeconds = Math.floor((Date.now() - startTime) / 1000);

    // Update job status
    await db.mcpCollectionJob.update({
      where: { id: jobId },
      data: {
        status: errorsCount > 0 ? 'completed_with_errors' : 'completed',
        progress: 100,
        resourcesFound,
        errorsCount,
        completedAt: new Date(),
        durationSeconds,
      },
    });

    // Update credential last validated
    await db.cloudCredential.update({
      where: { id: credentialId },
      data: { lastValidated: new Date() },
    });

    console.log('\n========================================');
    console.log(`Azure data collection completed!`);
    console.log(`Total resources found: ${resourcesFound}`);
    console.log(`Errors: ${errorsCount}`);
    console.log(`Duration: ${durationSeconds}s`);
    if (collectionErrors.length > 0) {
      console.log('Error summary:');
      collectionErrors.forEach(err => console.log(`  - ${err}`));
    }
    console.log('========================================\n');

    return {
      success: true,
      resourcesFound,
    };
  } catch (error: any) {
    console.error('Fatal Azure collection error:', error);

    // Update job as failed
    await db.mcpCollectionJob.update({
      where: { id: jobId },
      data: {
        status: 'failed',
        errorsCount: errorsCount + 1,
        errorMessage: error.message,
        completedAt: new Date(),
      },
    });

    throw error;
  }
}
