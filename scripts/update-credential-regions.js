const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function updateCredentialRegions() {
  try {
    console.log('🔧 Updating Yozy-FINOPS credential to include Mumbai region...\n');

    // Find Yozy-FINOPS credential
    const credential = await prisma.cloudCredential.findFirst({
      where: { name: 'Yozy-FINOPS' },
    });

    if (!credential) {
      console.log('❌ Yozy-FINOPS credential not found');
      return;
    }

    console.log('📊 Current Configuration:');
    console.log(`   Name: ${credential.name}`);
    console.log(`   Current Regions: ${credential.regions.join(', ')}`);

    // Update regions to include Mumbai (ap-south-1) and other important regions
    const newRegions = [
      'ap-south-1',    // Mumbai - PRIMARY
      'us-east-1',     // N. Virginia
      'us-east-2',     // Ohio
      'us-west-2',     // Oregon
      'eu-west-1',     // Ireland
      'ap-southeast-1', // Singapore
      'ap-northeast-1', // Tokyo
    ];

    await prisma.cloudCredential.update({
      where: { id: credential.id },
      data: { regions: newRegions },
    });

    console.log('\n✅ Regions updated successfully!');
    console.log(`   New Regions: ${newRegions.join(', ')}`);
    console.log('\n💡 Mumbai (ap-south-1) is now the first region to be scanned');
    console.log('\n📝 Next Steps:');
    console.log('   1. Log in to http://localhost:3000/login');
    console.log('      Email: karmugilan.k@yozytech.com');
    console.log('      Password: password123');
    console.log('   2. Go to Settings: http://localhost:3000/settings');
    console.log('   3. Click "Collect Data" next to "Yozy-FINOPS"');
    console.log('   4. Collection will now scan Mumbai region first!');
    console.log('   5. View your dashboard: http://localhost:3000/clouds/aws\n');

  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

updateCredentialRegions();
