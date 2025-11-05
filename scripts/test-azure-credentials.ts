/**
 * Script to test Azure credentials directly
 */

import { PrismaClient } from '@prisma/client';
import { EncryptionService } from '../lib/encryption';
import { ClientSecretCredential } from '@azure/identity';
import { CostManagementClient } from '@azure/arm-costmanagement';
import { ResourceGraphClient } from '@azure/arm-resourcegraph';

const prisma = new PrismaClient();

async function testAzureCredentials() {
  try {
    console.log('🧪 Testing Azure Credentials...\n');

    // Get the Azure credential
    const credential = await prisma.cloudCredential.findFirst({
      where: { provider: 'azure' },
      orderBy: { createdAt: 'desc' }
    });

    if (!credential) {
      console.log('❌ No Azure credential found in database');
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
    console.log(`   Tenant ID: ${decryptedCreds.tenantId}`);
    console.log(`   Client ID: ${decryptedCreds.clientId}`);
    console.log(`   Client Secret: ${'*'.repeat(20)}`);
    console.log(`   Subscription ID: ${decryptedCreds.subscriptionId}`);

    // Test 1: Authentication
    console.log('\n🔐 Test 1: Testing Authentication...');
    try {
      const azureCredential = new ClientSecretCredential(
        decryptedCreds.tenantId,
        decryptedCreds.clientId,
        decryptedCreds.clientSecret
      );

      // Try to get a token
      const token = await azureCredential.getToken('https://management.azure.com/.default');
      console.log('   ✅ Authentication successful!');
      console.log(`   Token expires: ${new Date(token.expiresOnTimestamp)}`);
    } catch (error: any) {
      console.log('   ❌ Authentication failed!');
      console.log(`   Error: ${error.message}`);
      console.log('\n   Troubleshooting:');
      console.log('   1. Verify Tenant ID is correct');
      console.log('   2. Verify Client ID is correct');
      console.log('   3. Verify Client Secret is correct and not expired');
      console.log('   4. Test with Azure CLI:');
      console.log(`      az login --service-principal -u ${decryptedCreds.clientId} -p <SECRET> --tenant ${decryptedCreds.tenantId}`);
      return;
    }

    // Test 2: Cost Management Access
    console.log('\n💰 Test 2: Testing Cost Management Access...');
    try {
      const azureCredential = new ClientSecretCredential(
        decryptedCreds.tenantId,
        decryptedCreds.clientId,
        decryptedCreds.clientSecret
      );

      const costClient = new CostManagementClient(azureCredential);
      const scope = `/subscriptions/${decryptedCreds.subscriptionId}`;

      const endDate = new Date();
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - 7);

      console.log(`   Querying costs from ${startDate.toISOString().split('T')[0]} to ${endDate.toISOString().split('T')[0]}`);

      const costData = await costClient.query.usage(scope, {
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
        },
      });

      console.log('   ✅ Cost Management API access successful!');
      const costDataAny = costData as any;
      console.log(`   Rows returned: ${costDataAny.properties?.rows?.length || 0}`);

      if (costDataAny.properties?.rows && costDataAny.properties.rows.length > 0) {
        console.log('   Sample cost data:');
        const sampleRows = costDataAny.properties.rows.slice(0, 3);
        for (const row of sampleRows) {
          console.log(`   - Cost: $${row[0]}, Date: ${row[1]}`);
        }
      } else {
        console.log('   ⚠️  No cost data returned (may be normal if no spend in last 7 days)');
      }
    } catch (error: any) {
      console.log('   ❌ Cost Management API access failed!');
      console.log(`   Error: ${error.message}`);
      console.log(`   Error Code: ${error.code || 'N/A'}`);
      console.log('\n   Troubleshooting:');
      console.log('   1. Verify "Cost Management Reader" role is assigned');
      console.log('   2. Assign role at subscription level:');
      console.log(`      az role assignment create --assignee ${decryptedCreds.clientId} --role "Cost Management Reader" --scope /subscriptions/${decryptedCreds.subscriptionId}`);
      console.log('   3. Wait 5-10 minutes for role to propagate');
      console.log('   4. Cost data has 24-48h delay - no data for last 2 days is normal');
    }

    // Test 3: Resource Graph Access
    console.log('\n🔍 Test 3: Testing Resource Graph Access...');
    try {
      const azureCredential = new ClientSecretCredential(
        decryptedCreds.tenantId,
        decryptedCreds.clientId,
        decryptedCreds.clientSecret
      );

      const resourceGraphClient = new ResourceGraphClient(azureCredential);

      const query = `
        Resources
        | where type in (
            "microsoft.compute/virtualmachines",
            "microsoft.compute/disks",
            "microsoft.storage/storageaccounts"
          )
        | project id, name, type, location, resourceGroup
        | limit 10
      `;

      console.log('   Querying Azure resources...');

      const result = await resourceGraphClient.resources({
        query,
        subscriptions: [decryptedCreds.subscriptionId],
      });

      console.log('   ✅ Resource Graph API access successful!');
      const resultData = result.data as any;
      const dataLength = Array.isArray(resultData) ? resultData.length : 0;
      console.log(`   Resources found: ${dataLength}`);

      if (Array.isArray(resultData) && dataLength > 0) {
        console.log('   Sample resources:');
        const sampleResources = resultData.slice(0, 5);
        for (const resource of sampleResources) {
          console.log(`   - ${resource.type}: ${resource.name} (${resource.location})`);
        }
      } else {
        console.log('   ⚠️  No resources found in subscription');
        console.log('   This is normal if:');
        console.log('   - Your Azure subscription is new/empty');
        console.log('   - You have resources but different types than we\'re searching for');
        console.log('   - Resources are in a different subscription');
      }
    } catch (error: any) {
      console.log('   ❌ Resource Graph API access failed!');
      console.log(`   Error: ${error.message}`);
      console.log(`   Error Code: ${error.code || 'N/A'}`);
      console.log('\n   Troubleshooting:');
      console.log('   1. Verify "Reader" role is assigned');
      console.log('   2. Assign role at subscription level:');
      console.log(`      az role assignment create --assignee ${decryptedCreds.clientId} --role "Reader" --scope /subscriptions/${decryptedCreds.subscriptionId}`);
      console.log('   3. Wait 5-10 minutes for role to propagate');
    }

    console.log('\n✅ Testing complete!');
    console.log('\n📊 SUMMARY:');
    console.log('If all tests passed but no data in dashboard:');
    console.log('1. You may have an empty Azure subscription (no VMs, storage, etc.)');
    console.log('2. Cost data has 24-48h delay - check back tomorrow');
    console.log('3. Try creating a test VM to see resources appear');

  } catch (error: any) {
    console.error('❌ Error testing Azure credentials:', error);
    console.error('Stack trace:', error.stack);
  } finally {
    await prisma.$disconnect();
  }
}

testAzureCredentials();
