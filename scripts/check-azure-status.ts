/**
 * Debug script to check Azure credential and collection status
 */

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function checkAzureStatus() {
  try {
    console.log('🔍 Checking Azure credentials and collection status...\n');

    // 1. Check all credentials
    const credentials = await prisma.cloudCredential.findMany({
      where: {
        provider: 'azure'
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    console.log('📋 Azure Credentials Found:', credentials.length);
    console.log('='.repeat(80));

    for (const cred of credentials) {
      console.log(`\n✅ Credential: ${cred.name}`);
      console.log(`   ID: ${cred.id}`);
      console.log(`   Tenant ID: ${cred.tenantId}`);
      console.log(`   Status: ${cred.status}`);
      console.log(`   Last Validated: ${cred.lastValidated || 'Never'}`);
      console.log(`   Created: ${cred.createdAt}`);
      console.log(`   Regions: ${cred.regions.join(', ')}`);
      console.log(`   Services: ${cred.services.join(', ')}`);

      // Check if credentials are encrypted
      const credsObj = cred.credentials as any;
      console.log(`   Encrypted: ${typeof credsObj === 'string' ? 'Yes' : 'No (Plain JSON)'}`);

      // 2. Check collection jobs for this credential
      const jobs = await prisma.mcpCollectionJob.findMany({
        where: {
          credentialId: cred.id
        },
        orderBy: {
          createdAt: 'desc'
        },
        take: 5
      });

      console.log(`\n   📊 Collection Jobs: ${jobs.length}`);
      console.log('   ' + '-'.repeat(76));

      if (jobs.length === 0) {
        console.log('   ⚠️  No collection jobs found. Click "Collect Data" button!');
      } else {
        for (const job of jobs) {
          console.log(`\n   Job ID: ${job.id}`);
          console.log(`   Status: ${job.status}`);
          console.log(`   Progress: ${job.progress}%`);
          console.log(`   Resources Found: ${job.resourcesFound}`);
          console.log(`   Errors: ${job.errorsCount}`);
          console.log(`   Started: ${job.startedAt}`);
          console.log(`   Completed: ${job.completedAt || 'N/A'}`);

          if (job.errorMessage) {
            console.log(`   ❌ Error: ${job.errorMessage}`);
          }

          if (job.durationSeconds) {
            console.log(`   Duration: ${job.durationSeconds}s`);
          }
        }
      }

      // 3. Check cost data
      const costCount = await prisma.costData.count({
        where: {
          credentialId: cred.id
        }
      });

      console.log(`\n   💰 Cost Data Records: ${costCount}`);

      if (costCount > 0) {
        const latestCost = await prisma.costData.findFirst({
          where: { credentialId: cred.id },
          orderBy: { date: 'desc' }
        });

        if (latestCost) {
          console.log(`   Latest Cost Date: ${latestCost.date}`);
          console.log(`   Service: ${latestCost.service}`);
          console.log(`   Region: ${latestCost.region}`);
          console.log(`   Cost: ${latestCost.currency} ${latestCost.totalCost}`);
        }
      }

      // 4. Check resources
      const resourceCount = await prisma.cloudResource.count({
        where: {
          credentialId: cred.id
        }
      });

      console.log(`\n   🗂️  Cloud Resources: ${resourceCount}`);

      if (resourceCount > 0) {
        const resources = await prisma.cloudResource.findMany({
          where: { credentialId: cred.id },
          take: 5,
          orderBy: { lastSeen: 'desc' }
        });

        console.log(`   Sample Resources:`);
        for (const res of resources) {
          console.log(`   - ${res.resourceType}: ${res.name} (${res.region}) - ${res.state}`);
        }
      }

      console.log('\n' + '='.repeat(80));
    }

    // 5. Overall summary
    console.log('\n📈 SUMMARY');
    console.log('='.repeat(80));

    const totalJobs = await prisma.mcpCollectionJob.count({
      where: { provider: 'azure' }
    });

    const failedJobs = await prisma.mcpCollectionJob.count({
      where: {
        provider: 'azure',
        status: 'failed'
      }
    });

    const runningJobs = await prisma.mcpCollectionJob.count({
      where: {
        provider: 'azure',
        status: 'running'
      }
    });

    const completedJobs = await prisma.mcpCollectionJob.count({
      where: {
        provider: 'azure',
        status: 'completed'
      }
    });

    console.log(`Total Azure Credentials: ${credentials.length}`);
    console.log(`Total Collection Jobs: ${totalJobs}`);
    console.log(`  - Running: ${runningJobs}`);
    console.log(`  - Completed: ${completedJobs}`);
    console.log(`  - Failed: ${failedJobs}`);

    const totalCostData = await prisma.costData.count({
      where: { provider: 'azure' }
    });

    const totalResources = await prisma.cloudResource.count({
      where: { provider: 'azure' }
    });

    console.log(`Total Cost Records: ${totalCostData}`);
    console.log(`Total Resources: ${totalResources}`);

    console.log('\n✅ Status check complete!');

    // 6. Recommendations
    console.log('\n💡 RECOMMENDATIONS');
    console.log('='.repeat(80));

    if (credentials.length === 0) {
      console.log('❌ No Azure credentials found.');
      console.log('   → Add Azure credentials at: http://localhost:3000/settings/credentials');
    } else if (totalJobs === 0) {
      console.log('⚠️  Credentials added but no collection jobs triggered.');
      console.log('   → Go to credentials page and click "Collect Data" button');
    } else if (failedJobs > 0) {
      console.log('❌ Some collection jobs failed.');
      console.log('   → Check error messages above');
      console.log('   → Verify Azure permissions (Cost Management Reader + Reader)');
      console.log('   → Test credentials using: az login --service-principal');
    } else if (runningJobs > 0) {
      console.log('⏳ Collection is currently running.');
      console.log('   → Wait a few minutes and check again');
    } else if (totalCostData === 0 && totalResources === 0) {
      console.log('⚠️  Jobs completed but no data collected.');
      console.log('   → Check if you have resources in your Azure subscription');
      console.log('   → Verify Cost Management has data (24-48h delay for costs)');
    } else {
      console.log('✅ Everything looks good!');
      console.log('   → Check dashboard at: http://localhost:3000/finops/phase1');
    }

  } catch (error) {
    console.error('❌ Error checking Azure status:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkAzureStatus();
