/**
 * Azure Data Collector - Main Integration Module
 * Collects costs and resources from Azure and stores in database
 */

import { db } from '@/lib/db';
import { collectAzureCosts, type AzureCredentials } from './cost-collector';
import { collectAzureResources } from './resource-collector';
import { subDays } from 'date-fns';

export async function collectAzureData(
  credentialId: string,
  tenantId: string,
  credentials: AzureCredentials,
  jobId: string
): Promise<{ success: boolean; resourcesFound: number; errorsCount: number }> {
  const startTime = Date.now();
  let resourcesFound = 0;
  let errorsCount = 0;

  try {
    console.log(`\n🔵 Starting Azure data collection for tenant ${tenantId}`);

    // Update job status to running
    await db.mcpCollectionJob.update({
      where: { id: jobId },
      data: {
        status: 'running',
        progress: 10,
      },
    });

    // Step 1: Collect Cost Data (last 30 days)
    try {
      const endDate = new Date();
      const startDate = subDays(endDate, 30);

      const costs = await collectAzureCosts(credentials, startDate, endDate);

      // Upsert cost data to database
      for (const cost of costs) {
        await db.costData.upsert({
          where: {
            tenantId_credentialId_date_service_region: {
              tenantId,
              credentialId,
              date: cost.date,
              service: cost.service,
              region: cost.location,
            },
          },
          create: {
            tenantId,
            credentialId,
            provider: 'azure',
            date: cost.date,
            service: cost.service,
            region: cost.location,
            totalCost: cost.cost,
            currency: cost.currency,
            granularity: 'DAILY',
          },
          update: {
            totalCost: cost.cost,
            currency: cost.currency,
          },
        });
      }

      console.log(`   ✅ Saved ${costs.length} cost records to database`);
    } catch (error: any) {
      console.error('   ❌ Cost collection failed:', error.message);
      errorsCount++;
    }

    // Update progress
    await db.mcpCollectionJob.update({
      where: { id: jobId },
      data: { progress: 50 },
    });

    // Step 2: Collect Resource Data
    try {
      const resources = await collectAzureResources(credentials);

      // Map Azure resource types to standard types
      const resourceTypeMap: Record<string, string> = {
        'microsoft.compute/virtualmachines': 'azure_vm',
        'microsoft.compute/disks': 'azure_disk',
        'microsoft.storage/storageaccounts': 'azure_storage_account',
        'microsoft.sql/servers/databases': 'azure_sql_database',
        'microsoft.network/virtualnetworks': 'azure_vnet',
        'microsoft.network/publicipaddresses': 'azure_public_ip',
        'microsoft.network/loadbalancers': 'azure_load_balancer',
      };

      // Upsert resources to database
      for (const resource of resources) {
        await db.cloudResource.upsert({
          where: {
            tenantId_provider_resourceId: {
              tenantId,
              provider: 'azure',
              resourceId: resource.id,
            },
          },
          create: {
            tenantId,
            credentialId,
            provider: 'azure',
            resourceType: resourceTypeMap[resource.type.toLowerCase()] || 'azure_resource',
            resourceId: resource.id,
            name: resource.name,
            region: resource.location,
            state: resource.state || 'unknown',
            tags: resource.tags || {},
            metadata: {
              resourceGroup: resource.resourceGroup,
              type: resource.type,
              sku: resource.sku,
              properties: resource.properties,
            },
          },
          update: {
            name: resource.name,
            state: resource.state || 'unknown',
            tags: resource.tags || {},
            metadata: {
              resourceGroup: resource.resourceGroup,
              type: resource.type,
              sku: resource.sku,
              properties: resource.properties,
            },
            lastSeen: new Date(),
          },
        });

        resourcesFound++;
      }

      console.log(`   ✅ Saved ${resources.length} resources to database`);
    } catch (error: any) {
      console.error('   ❌ Resource collection failed:', error.message);
      errorsCount++;
    }

    // Calculate duration
    const durationSeconds = Math.floor((Date.now() - startTime) / 1000);

    // Update job as completed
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

    // Update credential last validated timestamp
    await db.cloudCredential.update({
      where: { id: credentialId },
      data: { lastValidated: new Date() },
    });

    console.log(`\n   ✅ Azure data collection completed in ${durationSeconds}s`);
    console.log(`      Resources: ${resourcesFound}, Errors: ${errorsCount}`);

    return { success: true, resourcesFound, errorsCount };
  } catch (error: any) {
    console.error(`\n   ❌ Azure data collection failed:`, error.message);

    // Update job as failed
    await db.mcpCollectionJob.update({
      where: { id: jobId },
      data: {
        status: 'failed',
        errorMessage: error.message,
        completedAt: new Date(),
        durationSeconds: Math.floor((Date.now() - startTime) / 1000),
      },
    });

    return { success: false, resourcesFound, errorsCount: errorsCount + 1 };
  }
}

// Re-export types
export type { AzureCredentials };
