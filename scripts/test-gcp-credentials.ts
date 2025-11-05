/**
 * Script to test GCP credentials directly
 */

import { PrismaClient } from '@prisma/client';
import { EncryptionService } from '../lib/encryption';
import { BigQuery } from '@google-cloud/bigquery';
import { AssetServiceClient } from '@google-cloud/asset';

const prisma = new PrismaClient();

async function testGCPCredentials() {
  try {
    console.log('🧪 Testing GCP Credentials...\n');

    // Get the GCP credential
    const credential = await prisma.cloudCredential.findFirst({
      where: { provider: 'gcp' },
      orderBy: { createdAt: 'desc' }
    });

    if (!credential) {
      console.log('❌ No GCP credential found in database');
      return;
    }

    console.log(`✅ Found credential: ${credential.name}`);
    console.log(`   Credential ID: ${credential.id}`);
    console.log(`   Tenant ID: ${credential.tenantId}`);

    // Decrypt credentials
    const decryptedCreds = EncryptionService.decryptCredentials(
      credential.credentials as any
    ) as any;

    console.log('\n📋 Decrypted Credential Details:');
    console.log(`   Project ID: ${decryptedCreds.projectId}`);
    console.log(`   Client Email: ${decryptedCreds.clientEmail}`);
    console.log(`   Private Key: ${'*'.repeat(50)}...`);
    if (decryptedCreds.billingAccountId) {
      console.log(`   Billing Account ID: ${decryptedCreds.billingAccountId}`);
    }

    // Test 1: Authentication & Cloud Asset API
    console.log('\n🔐 Test 1: Testing Authentication & Cloud Asset API...');
    try {
      const assetClient = new AssetServiceClient({
        projectId: decryptedCreds.projectId,
        credentials: {
          client_email: decryptedCreds.clientEmail,
          private_key: decryptedCreds.privateKey,
        },
      });

      const parent = `projects/${decryptedCreds.projectId}`;

      console.log(`   Querying assets in project: ${decryptedCreds.projectId}`);

      const [assets] = await assetClient.searchAllResources({
        scope: parent,
        assetTypes: [
          'compute.googleapis.com/Instance',
          'compute.googleapis.com/Disk',
          'storage.googleapis.com/Bucket',
        ],
        pageSize: 10,
      });

      console.log('   ✅ Cloud Asset API access successful!');
      const assetArray = Array.isArray(assets) ? assets : [];
      console.log(`   Resources found: ${assetArray.length}`);

      if (assetArray.length > 0) {
        console.log('   Sample resources:');
        for (const asset of assetArray.slice(0, 3)) {
          const assetAny = asset as any;
          console.log(`   - ${assetAny.assetType}: ${assetAny.displayName || assetAny.name}`);
        }
      } else {
        console.log('   ⚠️  No resources found in project');
        console.log('   This is normal if:');
        console.log('   - Your GCP project is new/empty');
        console.log('   - You have resources but different types');
      }
    } catch (error: any) {
      console.log('   ❌ Cloud Asset API access failed!');
      console.log(`   Error: ${error.message}`);
      console.log(`   Error Code: ${error.code || 'N/A'}`);
      console.log('\n   Troubleshooting:');
      console.log('   1. Verify "Cloud Asset Viewer" role is assigned');
      console.log('   2. Enable Cloud Asset API:');
      console.log('      gcloud services enable cloudasset.googleapis.com');
      console.log('   3. Assign role to service account:');
      console.log(`      gcloud projects add-iam-policy-binding ${decryptedCreds.projectId} \\`);
      console.log(`        --member="serviceAccount:${decryptedCreds.clientEmail}" \\`);
      console.log('        --role="roles/cloudasset.viewer"');
      console.log('   4. Wait 5 minutes for permissions to propagate');
    }

    // Test 2: BigQuery Access (for billing data)
    console.log('\n💰 Test 2: Testing BigQuery Access...');
    try {
      const bigquery = new BigQuery({
        projectId: decryptedCreds.projectId,
        credentials: {
          client_email: decryptedCreds.clientEmail,
          private_key: decryptedCreds.privateKey,
        },
      });

      console.log('   Checking for billing export dataset...');

      // Try to list datasets
      const [datasets] = await bigquery.getDatasets();
      console.log(`   ✅ BigQuery API access successful!`);
      console.log(`   Datasets found: ${datasets.length}`);

      if (datasets.length > 0) {
        console.log('   Available datasets:');
        for (const dataset of datasets.slice(0, 5)) {
          console.log(`   - ${dataset.id}`);
        }

        // Check for billing export dataset
        const billingDataset = datasets.find(d =>
          d.id?.includes('billing_export') || d.id?.includes('billing')
        );

        if (billingDataset) {
          console.log(`\n   ✅ Found billing dataset: ${billingDataset.id}`);
          console.log('   Cost data collection should work!');
        } else {
          console.log('\n   ⚠️  No billing export dataset found');
          console.log('   Cost data will be empty until you enable BigQuery billing export');
          console.log('\n   To enable:');
          console.log('   1. Go to GCP Console → Billing → Billing export');
          console.log('   2. Enable "BigQuery export"');
          console.log('   3. Select project and create dataset');
          console.log('   4. Wait 24-48 hours for data to populate');
        }
      }
    } catch (error: any) {
      console.log('   ❌ BigQuery API access failed!');
      console.log(`   Error: ${error.message}`);
      console.log(`   Error Code: ${error.code || 'N/A'}`);
      console.log('\n   Troubleshooting:');
      console.log('   1. Verify "BigQuery User" role is assigned');
      console.log('   2. Enable BigQuery API:');
      console.log('      gcloud services enable bigquery.googleapis.com');
      console.log('   3. Assign role to service account:');
      console.log(`      gcloud projects add-iam-policy-binding ${decryptedCreds.projectId} \\`);
      console.log(`        --member="serviceAccount:${decryptedCreds.clientEmail}" \\`);
      console.log('        --role="roles/bigquery.user"');
    }

    console.log('\n✅ Testing complete!');
    console.log('\n📊 SUMMARY:');
    console.log('If all tests passed but no data in dashboard:');
    console.log('1. You may have an empty GCP project (no VMs, storage, etc.)');
    console.log('2. Cost data requires BigQuery billing export (optional)');
    console.log('3. Try creating a test VM to see resources appear');

  } catch (error: any) {
    console.error('❌ Error testing GCP credentials:', error);
    console.error('Stack trace:', error.stack);
  } finally {
    await prisma.$disconnect();
  }
}

testGCPCredentials();
