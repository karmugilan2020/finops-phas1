/**
 * Check all cloud credentials (AWS, Azure, GCP)
 */

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function checkAllCredentials() {
  try {
    console.log('🔍 Checking all cloud credentials...\n');

    const allCreds = await prisma.cloudCredential.findMany({
      orderBy: { createdAt: 'desc' }
    });

    console.log(`Total credentials: ${allCreds.length}\n`);
    console.log('='.repeat(80));

    for (const cred of allCreds) {
      console.log(`\n${cred.provider.toUpperCase()} - ${cred.name}`);
      console.log(`ID: ${cred.id}`);
      console.log(`Status: ${cred.status}`);
      console.log(`Created: ${cred.createdAt}`);
      console.log(`Tenant: ${cred.tenantId}`);

      // Check if credentials are properly formatted
      try {
        const credsObj = cred.credentials as any;
        if (typeof credsObj === 'string') {
          console.log(`Encrypted: Yes (${credsObj.length} chars)`);
        } else if (typeof credsObj === 'object') {
          console.log(`Format: JSON object`);
          console.log(`Keys: ${Object.keys(credsObj).join(', ')}`);

          // Check for potential parsing issues
          if (cred.provider === 'gcp') {
            if (credsObj.serviceAccountKey) {
              console.log(`⚠️  WARNING: Found serviceAccountKey field - might need parsing`);
              try {
                const parsed = JSON.parse(credsObj.serviceAccountKey);
                console.log(`   Service account parsed OK: ${parsed.project_id}`);
              } catch (e: any) {
                console.log(`   ❌ ERROR parsing serviceAccountKey: ${e.message}`);
              }
            }
            if (credsObj.clientEmail) {
              console.log(`✅ clientEmail found: ${credsObj.clientEmail}`);
            }
            if (credsObj.privateKey) {
              console.log(`✅ privateKey found: ${credsObj.privateKey.substring(0, 50)}...`);
            }
          }
        }
      } catch (error: any) {
        console.log(`❌ Error checking credential format: ${error.message}`);
      }

      // Check collection jobs
      const jobCount = await prisma.mcpCollectionJob.count({
        where: { credentialId: cred.id }
      });
      console.log(`Collection jobs: ${jobCount}`);

      if (jobCount > 0) {
        const latestJob = await prisma.mcpCollectionJob.findFirst({
          where: { credentialId: cred.id },
          orderBy: { createdAt: 'desc' }
        });

        if (latestJob) {
          console.log(`Latest job: ${latestJob.status} (${latestJob.progress}%)`);
          if (latestJob.errorMessage) {
            console.log(`Error: ${latestJob.errorMessage}`);
          }
        }
      }

      console.log('-'.repeat(80));
    }

    console.log('\n✅ Check complete');

  } catch (error: any) {
    console.error('❌ Error:', error.message);
    console.error('Stack:', error.stack);
  } finally {
    await prisma.$disconnect();
  }
}

checkAllCredentials();
