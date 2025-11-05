/**
 * Simple script to trigger Azure collection via API
 * Run this after fixing permissions
 */

const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function collectAzureNow() {
  try {
    console.log('🚀 Starting Azure data collection...\n');

    // Get Azure credential
    const credential = await prisma.cloudCredential.findFirst({
      where: { provider: 'azure' },
      orderBy: { createdAt: 'desc' }
    });

    if (!credential) {
      console.log('❌ No Azure credential found');
      process.exit(1);
    }

    console.log(`✅ Found credential: ${credential.name}`);
    console.log(`   ID: ${credential.id}`);
    console.log(`   Tenant: ${credential.tenantId}\n`);

    // Import and run the collection directly
    const { EncryptionService } = require('../lib/encryption');
    const { collectAzureData } = require('../lib/collectors/azure');

    // Decrypt credentials
    const decryptedCreds = EncryptionService.decryptCredentials(credential.credentials);

    console.log('📋 Creating collection job...');

    // Create new collection job
    const job = await prisma.mcpCollectionJob.create({
      data: {
        tenantId: credential.tenantId,
        credentialId: credential.id,
        provider: 'azure',
        jobType: 'full_collection',
        status: 'pending',
        progress: 0,
        resourcesFound: 0,
        errorsCount: 0,
        startedAt: new Date(),
        metadata: {
          regions: credential.regions,
          services: credential.services,
          triggeredBy: 'manual_collection_script'
        },
      },
    });

    console.log(`✅ Job created: ${job.id}\n`);
    console.log('🔄 Collecting Azure data (this may take 2-3 minutes)...\n');

    // Run the collection
    const result = await collectAzureData(
      credential.id,
      credential.tenantId,
      decryptedCreds,
      job.id
    );

    console.log('\n' + '='.repeat(80));
    console.log('📊 COLLECTION COMPLETED');
    console.log('='.repeat(80));
    console.log(`Success: ${result.success ? '✅' : '❌'}`);
    console.log(`Resources Found: ${result.resourcesFound}`);
    console.log(`Errors: ${result.errorsCount}`);

    // Get final job status
    const finalJob = await prisma.mcpCollectionJob.findUnique({
      where: { id: job.id }
    });

    console.log(`\n📈 Final Job Status:`);
    console.log(`   Status: ${finalJob.status}`);
    console.log(`   Progress: ${finalJob.progress}%`);
    console.log(`   Duration: ${finalJob.durationSeconds}s`);

    if (finalJob.errorMessage) {
      console.log(`   ⚠️  Error: ${finalJob.errorMessage}`);
    }

    // Check what was collected
    const costCount = await prisma.costData.count({
      where: {
        provider: 'azure',
        credentialId: credential.id
      }
    });

    const resourceCount = await prisma.cloudResource.count({
      where: {
        provider: 'azure',
        credentialId: credential.id
      }
    });

    console.log(`\n💰 Cost Data Records: ${costCount}`);
    console.log(`🗂️  Cloud Resources: ${resourceCount}`);

    if (costCount > 0) {
      console.log('\n📊 Sample Cost Data:');
      const costs = await prisma.costData.findMany({
        where: {
          provider: 'azure',
          credentialId: credential.id
        },
        take: 5,
        orderBy: { date: 'desc' }
      });

      for (const cost of costs) {
        console.log(`   - ${cost.date.toISOString().split('T')[0]}: ${cost.service} in ${cost.region} = $${cost.totalCost}`);
      }
    }

    if (resourceCount > 0) {
      console.log('\n🗂️  Sample Resources:');
      const resources = await prisma.cloudResource.findMany({
        where: {
          provider: 'azure',
          credentialId: credential.id
        },
        take: 5,
        orderBy: { lastSeen: 'desc' }
      });

      for (const res of resources) {
        console.log(`   - ${res.resourceType}: ${res.name} (${res.region}) - ${res.state}`);
      }
    }

    if (costCount === 0 && resourceCount === 0) {
      console.log('\n⚠️  NO DATA COLLECTED');
      console.log('\nThis is normal if:');
      console.log('   1. ✅ Your Azure subscription is empty (no VMs, storage, etc.)');
      console.log('   2. ✅ Cost data has 24-48 hour delay');
      console.log('   3. ✅ You just created the subscription');
      console.log('\n💡 NEXT STEPS:');
      console.log('   - Create a test VM in Azure Portal');
      console.log('   - Or create a Storage Account');
      console.log('   - Then run this script again');
      console.log('   - Resources will appear in dashboard immediately');
      console.log('   - Cost data will appear after 24-48 hours');
    } else {
      console.log('\n✅ SUCCESS! Data has been collected.');
      console.log('\n🌐 View your dashboard:');
      console.log('   http://localhost:3000/finops/phase1');
      console.log('\n📊 The "No Azure Data Available" message should now be gone!');
    }

    console.log('\n' + '='.repeat(80));

  } catch (error) {
    console.error('\n❌ ERROR:', error.message);
    console.error('\nStack trace:', error.stack);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

collectAzureNow();
