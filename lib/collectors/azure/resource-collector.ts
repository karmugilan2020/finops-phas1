/**
 * Azure Resource Collection Module
 * Integrated into main app
 */

import { ResourceGraphClient } from '@azure/arm-resourcegraph';
import { ClientSecretCredential } from '@azure/identity';
import type { AzureCredentials } from './cost-collector';

export interface AzureResource {
  id: string;
  name: string;
  type: string;
  location: string;
  resourceGroup: string;
  state?: string;
  properties?: any;
  tags?: Record<string, string>;
  sku?: any;
}

export async function collectAzureResources(
  credentials: AzureCredentials
): Promise<AzureResource[]> {
  const credential = new ClientSecretCredential(
    credentials.tenantId,
    credentials.clientId,
    credentials.clientSecret
  );

  const client = new ResourceGraphClient(credential);

  try {
    console.log('🔍 Discovering Azure resources...');

    const query = `
      Resources
      | where type in (
          "microsoft.compute/virtualmachines",
          "microsoft.compute/disks",
          "microsoft.storage/storageaccounts",
          "microsoft.sql/servers/databases",
          "microsoft.network/virtualnetworks",
          "microsoft.network/publicipaddresses",
          "microsoft.network/loadbalancers"
        )
      | project id, name, type, location, resourceGroup, properties, tags, sku
    `;

    const result = await client.resources({
      query,
      subscriptions: [credentials.subscriptionId],
    });

    const resources: AzureResource[] = [];

    if (result.data) {
      for (const resource of result.data as any[]) {
        resources.push({
          id: resource.id || '',
          name: resource.name || '',
          type: resource.type || '',
          location: resource.location || '',
          resourceGroup: resource.resourceGroup || '',
          state: resource.properties?.provisioningState || resource.properties?.powerState || '',
          properties: resource.properties || {},
          tags: resource.tags || {},
          sku: resource.sku || null,
        });
      }
    }

    console.log(`   ✅ Discovered ${resources.length} Azure resources`);
    return resources;
  } catch (error: any) {
    console.error('   ❌ Azure resource discovery failed:', error.message);
    throw new Error(`Failed to collect Azure resources: ${error.message}`);
  }
}
