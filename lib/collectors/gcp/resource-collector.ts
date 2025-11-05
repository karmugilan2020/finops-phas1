/**
 * GCP Resource Collection Module via Cloud Asset API
 * Integrated into main app
 */

import { AssetServiceClient } from '@google-cloud/asset';
import type { GCPCredentials } from './cost-collector';

export interface GCPResource {
  id: string;
  name: string;
  type: string;
  location: string;
  project: string;
  state?: string;
  properties?: any;
  labels?: Record<string, string>;
}

export async function collectGCPResources(
  credentials: GCPCredentials
): Promise<GCPResource[]> {
  try {
    console.log('🔍 Discovering GCP resources...');

    const client = new AssetServiceClient({
      projectId: credentials.projectId,
      credentials: {
        client_email: credentials.clientEmail,
        private_key: credentials.privateKey,
      },
    });

    const parent = `projects/${credentials.projectId}`;

    const [assets] = await client.searchAllResources({
      scope: parent,
      assetTypes: [
        'compute.googleapis.com/Instance',
        'compute.googleapis.com/Disk',
        'storage.googleapis.com/Bucket',
        'sqladmin.googleapis.com/Instance',
        'compute.googleapis.com/Network',
        'compute.googleapis.com/Address',
        'compute.googleapis.com/ForwardingRule',
        'container.googleapis.com/Cluster',
      ],
    });

    const resources: GCPResource[] = assets.map((asset: any) => ({
      id: asset.name || '',
      name: asset.displayName || asset.name?.split('/').pop() || '',
      type: asset.assetType || '',
      location: extractRegion(asset.location || ''),
      project: asset.project || credentials.projectId,
      state: asset.state || '',
      properties: {},
      labels: asset.labels || {},
    }));

    console.log(`   ✅ Discovered ${resources.length} GCP resources`);
    return resources;
  } catch (error: any) {
    console.error('   ❌ GCP resource discovery failed:', error.message);
    throw new Error(`Failed to collect GCP resources: ${error.message}`);
  }
}

function extractRegion(location: string): string {
  // location format: "//compute.googleapis.com/projects/PROJECT/zones/us-central1-a"
  const match = location.match(/\/([\w-]+)-[a-z]$/);
  if (match) {
    return match[1]; // "us-central1"
  }
  return location || 'global';
}
