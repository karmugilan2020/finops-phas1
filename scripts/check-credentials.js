const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function checkCredentials() {
  try {
    const credentials = await prisma.cloudCredential.findMany({
      select: {
        id: true,
        name: true,
        provider: true,
        regions: true,
        tenantId: true,
        credentials: true,
        status: true,
        createdAt: true,
      },
    });

    console.log('📊 Cloud Credentials in Database:\n');

    if (credentials.length === 0) {
      console.log('❌ No credentials found. Please add AWS credentials first.');
      console.log('   Go to: http://localhost:3000/settings\n');
      return;
    }

    credentials.forEach((cred, index) => {
      console.log(`${index + 1}. ${cred.name}`);
      console.log(`   ID: ${cred.id}`);
      console.log(`   Provider: ${cred.provider}`);
      console.log(`   Regions: ${cred.regions.join(', ') || 'none'}`);
      console.log(`   Tenant: ${cred.tenantId}`);
      console.log(`   Status: ${cred.status}`);
      console.log(`   Credentials stored: ${cred.credentials ? 'Yes' : 'No'}`);
      console.log(`   Created: ${cred.createdAt}`);
      console.log('');
    });

  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

checkCredentials();
