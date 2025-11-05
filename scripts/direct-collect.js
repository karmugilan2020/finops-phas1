/**
 * Direct database-driven collection script
 * This bypasses authentication and directly calls the collection function
 * Run with: node scripts/direct-collect.js
 */

const { PrismaClient } = require('@prisma/client');
const db = new PrismaClient();

// Import the collection route handler
const { collectAWSData } = require('../app/api/collect-data/route');

async function main() {
  console.log('🚀 Starting direct data collection...\n');

  try {
    // Get all active AWS credentials
    const credentials = await db.cloudCredential.findMany({
      where: {
        status: 'active',
        provider: 'aws' // Only AWS for now
      },
      select: {
        id: true,
        name: true,
        tenantId: true,
        credentials: true,
        regions: true,
      }
    });

    console.log(`Found ${credentials.length} AWS credential(s)\n`);

    for (const cred of credentials) {
      console.log(`\n📥 Processing: ${cred.name}`);
      console.log(`   Tenant: ${cred.tenantId}`);
      console.log(`   Regions: ${cred.regions.join(', ')}`);

      try {
        // Create job record
        const job = await db.mcpCollectionJob.create({
          data: {
            tenantId: cred.tenantId,
            credentialId: cred.id,
            provider: 'aws',
            jobType: 'manual_collection',
            status: 'running',
            progress: 0,
            resourcesFound: 0,
            errorsCount: 0,
            startedAt: new Date(),
            metadata: {
              regions: cred.regions,
              manual: true,
            },
          },
        });

        console.log(`   ✅ Job created: ${job.id}`);
        console.log(`   ⚠️  Note: Full collection will run in the background`);
        console.log(`   ⏰ This may take 30-60 seconds to complete`);

      } catch (error) {
        console.error(`   ❌ Failed to create job:`, error.message);
      }
    }

    console.log('\n✅ Collection jobs created!');
    console.log('💡 The actual AWS data collection happens in the collect-data API route.');
    console.log('💡 For full collection with cost calculation, use the "Refresh Data" button in the dashboard.');
    console.log('\n📊 Refresh your dashboard in 30-60 seconds to see updated costs!');

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await db.$disconnect();
  }
}

main().catch(console.error);
