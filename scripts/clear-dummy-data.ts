#!/usr/bin/env ts-node
/**
 * Clear Azure and GCP dummy data from the database
 *
 * This script removes:
 * - Azure and GCP cloud credentials
 * - Associated cost data
 * - Associated cloud resources
 * - Associated recommendations
 * - Associated MCP collection jobs
 *
 * Usage: npx ts-node scripts/clear-dummy-data.ts
 */

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function clearDummyData() {
  console.log('🧹 Starting cleanup of Azure and GCP dummy data...\n');

  try {
    // Get all Azure and GCP credentials
    const dummyCredentials = await prisma.cloudCredential.findMany({
      where: {
        provider: {
          in: ['azure', 'gcp']
        }
      },
      select: {
        id: true,
        name: true,
        provider: true,
        tenantId: true,
      }
    });

    if (dummyCredentials.length === 0) {
      console.log('✅ No Azure or GCP credentials found. Database is already clean!');
      return;
    }

    console.log(`Found ${dummyCredentials.length} Azure/GCP credentials to remove:`);
    dummyCredentials.forEach(cred => {
      console.log(`  - ${cred.name} (${cred.provider})`);
    });
    console.log('');

    const credentialIds = dummyCredentials.map(c => c.id);

    // Delete related data (cascade will handle most, but explicit for visibility)
    console.log('🗑️  Deleting MCP collection jobs...');
    const deletedJobs = await prisma.mcpCollectionJob.deleteMany({
      where: { credentialId: { in: credentialIds } }
    });
    console.log(`   Deleted ${deletedJobs.count} jobs`);

    console.log('🗑️  Deleting cost data...');
    const deletedCosts = await prisma.costData.deleteMany({
      where: { credentialId: { in: credentialIds } }
    });
    console.log(`   Deleted ${deletedCosts.count} cost records`);

    console.log('🗑️  Deleting recommendations...');
    const deletedRecommendations = await prisma.recommendation.deleteMany({
      where: {
        resource: {
          credentialId: { in: credentialIds }
        }
      }
    });
    console.log(`   Deleted ${deletedRecommendations.count} recommendations`);

    console.log('🗑️  Deleting cloud resources...');
    const deletedResources = await prisma.cloudResource.deleteMany({
      where: { credentialId: { in: credentialIds } }
    });
    console.log(`   Deleted ${deletedResources.count} resources`);

    console.log('🗑️  Deleting credentials...');
    const deletedCredentials = await prisma.cloudCredential.deleteMany({
      where: { id: { in: credentialIds } }
    });
    console.log(`   Deleted ${deletedCredentials.count} credentials`);

    console.log('');
    console.log('✅ Cleanup completed successfully!');
    console.log('');
    console.log('Summary:');
    console.log(`  - Credentials deleted: ${deletedCredentials.count}`);
    console.log(`  - Cost records deleted: ${deletedCosts.count}`);
    console.log(`  - Resources deleted: ${deletedResources.count}`);
    console.log(`  - Recommendations deleted: ${deletedRecommendations.count}`);
    console.log(`  - MCP jobs deleted: ${deletedJobs.count}`);

  } catch (error) {
    console.error('❌ Error during cleanup:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

// Run the cleanup
clearDummyData()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
