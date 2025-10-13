const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function checkUserTenant() {
  try {
    console.log('🔍 Checking User and Credential Tenant Alignment...\n');

    // Get all users
    const users = await prisma.user.findMany({
      select: {
        id: true,
        email: true,
        name: true,
        tenantId: true,
      },
    });

    console.log('📊 Users:');
    users.forEach((user, index) => {
      console.log(`${index + 1}. ${user.email} (${user.name})`);
      console.log(`   User ID: ${user.id}`);
      console.log(`   Tenant ID: ${user.tenantId}\n`);
    });

    // Get all credentials
    const credentials = await prisma.cloudCredential.findMany({
      select: {
        id: true,
        name: true,
        provider: true,
        tenantId: true,
      },
    });

    console.log('\n📊 Cloud Credentials:');
    credentials.forEach((cred, index) => {
      console.log(`${index + 1}. ${cred.name} (${cred.provider})`);
      console.log(`   Credential ID: ${cred.id}`);
      console.log(`   Tenant ID: ${cred.tenantId}\n`);
    });

    // Check for mismatches
    console.log('\n🔎 Tenant Alignment Check:');
    let hasYozyFINOPSCredential = false;
    let yozyFinopsTenantId = null;

    credentials.forEach((cred) => {
      if (cred.name === 'Yozy-FINOPS') {
        hasYozyFINOPSCredential = true;
        yozyFinopsTenantId = cred.tenantId;

        const matchingUsers = users.filter(u => u.tenantId === cred.tenantId);

        if (matchingUsers.length > 0) {
          console.log(`✅ "${cred.name}" credential has matching users:`);
          matchingUsers.forEach(u => console.log(`   - ${u.email}`));
        } else {
          console.log(`⚠️  "${cred.name}" credential has NO matching users!`);
          console.log(`   Credential Tenant: ${cred.tenantId}`);
        }
      }
    });

    if (hasYozyFINOPSCredential && yozyFinopsTenantId) {
      console.log('\n💡 To collect data from Yozy-FINOPS credential:');
      console.log(`   1. Log in with a user that has tenant ID: ${yozyFinopsTenantId}`);
      console.log(`   2. Or update the credential's tenant ID to match your logged-in user`);

      // Get matching users
      const matchingUsers = users.filter(u => u.tenantId === yozyFinopsTenantId);
      if (matchingUsers.length > 0) {
        console.log(`\n   Available users for this tenant:`);
        matchingUsers.forEach(u => {
          console.log(`   - Email: ${u.email}`);
          console.log(`     (Use this email to log in)`);
        });
      }
    }

  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

checkUserTenant();
