const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function checkCollectedResources() {
  try {
    const resources = await prisma.cloudResource.findMany({
      select: {
        id: true,
        resourceType: true,
        name: true,
        region: true,
        state: true,
      },
    });

    console.log(`\n📊 Total Resources in Database: ${resources.length}\n`);

    if (resources.length === 0) {
      console.log('❌ No resources found. Collection may have failed or not been triggered yet.\n');
      return;
    }

    // Breakdown by type
    const byType = {};
    resources.forEach(r => {
      byType[r.resourceType] = (byType[r.resourceType] || 0) + 1;
    });

    console.log('📋 Breakdown by Resource Type:');
    Object.entries(byType).forEach(([type, count]) => {
      console.log(`   ${type}: ${count}`);
    });

    // Breakdown by region
    const byRegion = {};
    resources.forEach(r => {
      byRegion[r.region] = (byRegion[r.region] || 0) + 1;
    });

    console.log('\n🌍 Breakdown by Region:');
    Object.entries(byRegion).forEach(([region, count]) => {
      console.log(`   ${region}: ${count}`);
    });

    // Show sample resources
    console.log('\n📝 Sample Resources:');
    resources.slice(0, 10).forEach((r, index) => {
      console.log(`   ${index + 1}. [${r.resourceType}] ${r.name} (${r.region})`);
    });

    console.log('');

  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

checkCollectedResources();
