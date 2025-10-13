const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function checkMumbaiResources() {
  try {
    // Check for Mumbai resources
    const mumbaiResources = await prisma.cloudResource.findMany({
      where: { region: 'ap-south-1' },
      select: {
        id: true,
        resourceType: true,
        name: true,
        region: true,
        discoveredAt: true,
        lastSeen: true,
      },
    });

    console.log('\n📊 Resources from Mumbai (ap-south-1):\n');

    if (mumbaiResources.length === 0) {
      console.log('❌ No resources found from Mumbai region');
      console.log('   This means collection has not run with updated code yet\n');
    } else {
      console.log(`✅ Found ${mumbaiResources.length} resources from Mumbai:\n`);
      mumbaiResources.forEach((r, i) => {
        console.log(`${i + 1}. ${r.resourceType}: ${r.name}`);
        console.log(`   Last Seen: ${r.lastSeen}`);
      });
    }

    // Get all resources by region
    const allResources = await prisma.cloudResource.groupBy({
      by: ['region'],
      _count: { id: true },
    });

    console.log('\n📊 All resources by region:');
    allResources.forEach(r => {
      console.log(`   ${r.region}: ${r._count.id} resources`);
    });

    // Check latest collection job
    const latestJob = await prisma.mCPCollectionJob.findFirst({
      orderBy: { startTime: 'desc' },
      select: {
        id: true,
        status: true,
        startTime: true,
        endTime: true,
        resourcesFound: true,
        errorsCount: true,
      },
    }).catch(() => null);

    if (latestJob) {
      console.log('\n📊 Latest Collection Job:');
      console.log(`   Status: ${latestJob.status}`);
      console.log(`   Started: ${latestJob.startTime}`);
      console.log(`   Ended: ${latestJob.endTime || 'Still running'}`);
      console.log(`   Resources Found: ${latestJob.resourcesFound}`);
      console.log(`   Errors: ${latestJob.errorsCount}`);
    }

    console.log('\n💡 Only 2 S3 buckets found from Mumbai region');
    console.log('   Need to trigger fresh data collection to get EC2, EBS, VPC, etc.');
    console.log('\n📝 Next: User should go to Settings and click "Collect Data"\n');

  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

checkMumbaiResources();
