const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function checkRealData() {
  try {
    console.log('📊 Checking real data in database...\n');

    // Check GCP resources
    const gcpResources = await prisma.cloudResource.findMany({
      where: { provider: 'gcp' },
      orderBy: { lastSeen: 'desc' }
    });

    console.log(`✅ GCP Resources: ${gcpResources.length}`);
    if (gcpResources.length > 0) {
      console.log('   Details:');
      gcpResources.forEach(r => {
        console.log(`   - ${r.resourceType}: ${r.name} in ${r.region}`);
        console.log(`     ID: ${r.resourceId}`);
        console.log(`     State: ${r.state}`);
      });
    }

    // Check Azure resources
    const azureResources = await prisma.cloudResource.findMany({
      where: { provider: 'azure' }
    });
    console.log(`\n✅ Azure Resources: ${azureResources.length}`);

    // Check AWS resources
    const awsResources = await prisma.cloudResource.findMany({
      where: { provider: 'aws' }
    });
    console.log(`✅ AWS Resources: ${awsResources.length}`);

    // Check costs
    const gcpCosts = await prisma.costData.count({ where: { provider: 'gcp' }});
    const azureCosts = await prisma.costData.count({ where: { provider: 'azure' }});
    const awsCosts = await prisma.costData.count({ where: { provider: 'aws' }});

    console.log(`\n💰 Cost Data:`);
    console.log(`   GCP: ${gcpCosts} records`);
    console.log(`   Azure: ${azureCosts} records`);
    console.log(`   AWS: ${awsCosts} records`);

    console.log(`\n📈 Total Resources: ${gcpResources.length + azureResources.length + awsResources.length}`);

  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

checkRealData();
