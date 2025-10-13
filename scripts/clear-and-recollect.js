const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function clearAndRecollect() {
  try {
    console.log('🧹 Clearing old cloud resources data...\n');

    // Get count before deletion
    const beforeCount = await prisma.cloudResource.count();
    console.log(`📊 Found ${beforeCount} existing resources`);

    // Delete all cloud resources
    const deleted = await prisma.cloudResource.deleteMany({});
    console.log(`✅ Deleted ${deleted.count} resources\n`);

    // Delete old recommendations (they reference cloud resources)
    const deletedRecs = await prisma.recommendation.deleteMany({});
    console.log(`✅ Deleted ${deletedRecs.count} recommendations\n`);

    // Check credentials are configured correctly
    const credentials = await prisma.cloudCredential.findMany({
      select: {
        id: true,
        name: true,
        provider: true,
        regions: true,
        status: true,
      },
    });

    console.log('📋 Current Credentials Configuration:\n');
    credentials.forEach((cred, index) => {
      console.log(`${index + 1}. ${cred.name} (${cred.provider})`);
      console.log(`   Status: ${cred.status}`);
      console.log(`   Regions: ${cred.regions.join(', ')}`);
      console.log('');
    });

    console.log('✅ Database cleared successfully!\n');
    console.log('📝 Next Steps:');
    console.log('   1. Go to http://localhost:3000/login');
    console.log('      Email: karmugilan.k@yozytech.com');
    console.log('      Password: password123');
    console.log('   2. Navigate to Settings: http://localhost:3000/settings');
    console.log('   3. Click "Collect Data" next to your credential');
    console.log('   4. Wait for collection to complete (will scan all configured regions)');
    console.log('   5. View dashboard: http://localhost:3000/clouds/aws');
    console.log('\n💡 Collection will now fetch LIVE data from AWS in all configured regions!\n');

  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

clearAndRecollect();
