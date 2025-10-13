const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function getCredentialId() {
  try {
    const credential = await prisma.cloudCredential.findFirst({
      where: { provider: 'aws' },
      select: { id: true, name: true, tenantId: true },
    });

    if (credential) {
      console.log(credential.id);
    } else {
      console.error('NO_CREDENTIAL_FOUND');
      process.exit(1);
    }
  } catch (error) {
    console.error('ERROR:', error.message);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

getCredentialId();
