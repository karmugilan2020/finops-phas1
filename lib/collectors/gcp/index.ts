/**
 * GCP Data Collector - Main Integration Module
 * Collects costs and resources from GCP and stores in database
 */

import { db } from '@/lib/db';
import { collectGCPCosts, type GCPCredentials } from './cost-collector';
import { collectGCPResources } from './resource-collector';
import { subDays } from 'date-fns';

export async function collectGCPData(
  credentialId: string,
  tenantId: string,
  credentials: GCPCredentials,
  jobId: string
): Promise<{ success: boolean; resourcesFound: number; errorsCount: number }> {
  const startTime = Date.now();
  let resourcesFound = 0;
  let errorsCount = 0;

  try {
    console.log(`\n🔴 Starting GCP data collection for tenant ${tenantId}`);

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

      const costs = await collectGCPCosts(credentials, startDate, endDate);

      // Upsert cost data to database
      for (const cost of costs) {
        await db.costData.upsert({
          where: {
            tenantId_credentialId_date_service_region: {
              tenantId,
              credentialId,
              date: cost.date,
              service: cost.service,
              region: cost.region,
            },
          },
          create: {
            tenantId,
            credentialId,
            provider: 'gcp',
            date: cost.date,
            service: cost.service,
            region: cost.region,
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
      const resources = await collectGCPResources(credentials);

      // Map GCP resource types to standard types
      const resourceTypeMap: Record<string, string> = {
        'compute.googleapis.com/instance': 'gcp_compute_instance',
        'compute.googleapis.com/disk': 'gcp_disk',
        'storage.googleapis.com/bucket': 'gcp_storage_bucket',
        'sqladmin.googleapis.com/instance': 'gcp_sql_instance',
        'compute.googleapis.com/network': 'gcp_vpc',
        'compute.googleapis.com/address': 'gcp_static_ip',
        'compute.googleapis.com/forwardingrule': 'gcp_load_balancer',
        'container.googleapis.com/cluster': 'gcp_gke_cluster',
      };

      // Upsert resources to database
      for (const resource of resources) {
        await db.cloudResource.upsert({
          where: {
            tenantId_provider_resourceId: {
              tenantId,
              provider: 'gcp',
              resourceId: resource.id,
            },
          },
          create: {
            tenantId,
            credentialId,
            provider: 'gcp',
            resourceType: resourceTypeMap[resource.type.toLowerCase()] || 'gcp_resource',
            resourceId: resource.id,
            name: resource.name,
            region: resource.location,
            state: resource.state || 'unknown',
            tags: resource.labels || {},
            metadata: {
              project: resource.project,
              type: resource.type,
              properties: resource.properties,
            },
          },
          update: {
            name: resource.name,
            state: resource.state || 'unknown',
            tags: resource.labels || {},
            metadata: {
              project: resource.project,
              type: resource.type,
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

    console.log(`\n   ✅ GCP data collection completed in ${durationSeconds}s`);
    console.log(`      Resources: ${resourcesFound}, Errors: ${errorsCount}`);

    return { success: true, resourcesFound, errorsCount };
  } catch (error: any) {
    console.error(`\n   ❌ GCP data collection failed:`, error.message);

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
export type { GCPCredentials };
