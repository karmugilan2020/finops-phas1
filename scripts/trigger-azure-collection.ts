/**
 * Script to trigger Azure data collection manually
 */

import { PrismaClient } from '@prisma/client';
import { EncryptionService } from '../lib/encryption';
import { collectAzureData } from '../lib/collectors/azure';

const prisma = new PrismaClient();

async function triggerAzureCollection() {
  try {
    console.log('🚀 Triggering Azure data collection...\n');

    // Get the Azure credential
    const credential = await prisma.cloudCredential.findFirst({
      where: { provider: 'azure' },
      orderBy: { createdAt: 'desc' }
    });

    if (!credential) {
      console.log('❌ No Azure credential found');
      return;
    }

    console.log(`✅ Found credential: ${credential.name}`);
    console.log(`   ID: ${credential.id}`);
    console.log(`   Tenant ID: ${credential.tenantId}`);

    // Decrypt credentials
    const decryptedCreds = EncryptionService.decryptCredentials(
      credential.credentials as any
    ) as any;

    console.log('\n📋 Creating collection job...');

    // Create collection job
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
          triggeredBy: 'manual_script'
        },
      },
    });

    console.log(`✅ Collection job created: ${job.id}`);
    console.log('\n🔄 Starting data collection...\n');

    // Run collection
    const result = await collectAzureData(
      credential.id,
      credential.tenantId,
      decryptedCreds,
      job.id
    );

    console.log('\n' + '='.repeat(80));
    console.log('📊 COLLECTION RESULTS');
    console.log('='.repeat(80));
    console.log(`Success: ${result.success}`);
    console.log(`Resources Found: ${result.resourcesFound}`);
    console.log(`Errors: ${result.errorsCount}`);

    // Check what was collected
    const costCount = await prisma.costData.count({
      where: { credentialId: credential.id }
    });

    const resourceCount = await prisma.cloudResource.count({
      where: { credentialId: credential.id }
    });

    console.log(`\n💰 Cost Data Records: ${costCount}`);
    console.log(`🗂️  Cloud Resources: ${resourceCount}`);

    if (costCount === 0 && resourceCount === 0) {
      console.log('\n⚠️  No data collected. This could mean:');
      console.log('   1. Your Azure subscription is empty (no VMs, storage, etc.)');
      console.log('   2. Cost data has 24-48h delay');
      console.log('   3. You need to create some test resources');
      console.log('\n💡 TIP: Create a test VM in Azure Portal to see it appear!');
    } else {
      console.log('\n✅ Data collection successful!');
      console.log('   View dashboard: http://localhost:3000/finops/phase1');
    }

    // Show latest job status
    const updatedJob = await prisma.mcpCollectionJob.findUnique({
      where: { id: job.id }
    });

    if (updatedJob) {
      console.log('\n📈 Job Status:');
      console.log(`   Status: ${updatedJob.status}`);
      console.log(`   Progress: ${updatedJob.progress}%`);
      console.log(`   Duration: ${updatedJob.durationSeconds}s`);
      if (updatedJob.errorMessage) {
        console.log(`   Error: ${updatedJob.errorMessage}`);
      }
    }

  } catch (error: any) {
    console.error('❌ Error triggering collection:', error);
    console.error('Stack trace:', error.stack);
  } finally {
    await prisma.$disconnect();
  }
}

triggerAzureCollection();
