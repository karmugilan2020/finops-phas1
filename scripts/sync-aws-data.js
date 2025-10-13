const { PrismaClient } = require('@prisma/client');

async function syncAWSData() {
  const prisma = new PrismaClient();

  try {
    console.log('🔄 Starting AWS data sync (rsync-style)...\n');

    // Get the first AWS credential
    const credential = await prisma.credential.findFirst({
      where: { provider: 'aws' },
      include: { tenant: true },
    });

    if (!credential) {
      console.log('❌ No AWS credentials found. Please add AWS credentials first.');
      console.log('   Go to: http://localhost:3000/settings');
      return;
    }

    console.log(`✅ Found AWS credential: ${credential.name}`);
    console.log(`   Tenant: ${credential.tenant.name} (${credential.tenantId})`);
    console.log(`   Region: ${credential.region}\n`);

    // Show current state
    console.log('📊 Current resources in database:');
    const currentResources = await prisma.cloudResource.groupBy({
      by: ['resourceType'],
      where: {
        tenantId: credential.tenantId,
        provider: 'aws',
      },
      _count: true,
    });

    if (currentResources.length === 0) {
      console.log('   (empty - no resources yet)');
    } else {
      currentResources.forEach(r => {
        console.log(`   ${r.resourceType}: ${r._count} resources`);
      });
    }

    // Trigger data collection by calling the API
    console.log('\n🚀 Triggering AWS data collection...');
    console.log('   This will sync resources from AWS (upsert mode)');
    console.log('   - Existing resources will be updated');
    console.log('   - New resources will be added');
    console.log('   - Deleted resources will remain but be marked as old\n');

    const jwt = require('jsonwebtoken');
    const token = jwt.sign(
      {
        userId: credential.tenant.id,
        tenantId: credential.tenantId,
        email: 'admin@example.com'
      },
      process.env.JWT_SECRET || 'your-secret-key-change-in-production',
      { expiresIn: '1h' }
    );

    const fetch = require('node-fetch');
    const response = await fetch('http://localhost:3000/api/collect-data', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify({
        credentialId: credential.id,
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      console.error('❌ Data collection failed:', error);
      return;
    }

    const result = await response.json();
    console.log('\n✅ Data collection completed!');
    console.log(`   Job ID: ${result.jobId}`);
    console.log(`   Status: ${result.message}`);

    // Wait a bit for collection to complete
    console.log('\n⏳ Waiting for collection to complete (10 seconds)...');
    await new Promise(resolve => setTimeout(resolve, 10000));

    // Show updated state
    console.log('\n📈 Updated resources in database:');
    const updatedResources = await prisma.cloudResource.groupBy({
      by: ['resourceType'],
      where: {
        tenantId: credential.tenantId,
        provider: 'aws',
      },
      _count: true,
    });

    updatedResources.forEach(r => {
      console.log(`   ${r.resourceType}: ${r._count} resources`);
    });

    // Show detailed resources
    console.log('\n📋 Detailed resource list:');
    const resources = await prisma.cloudResource.findMany({
      where: {
        tenantId: credential.tenantId,
        provider: 'aws',
      },
      select: {
        resourceType: true,
        resourceId: true,
        name: true,
        region: true,
        state: true,
      },
      orderBy: [
        { resourceType: 'asc' },
        { name: 'asc' },
      ],
    });

    resources.forEach(r => {
      console.log(`   [${r.resourceType.padEnd(15)}] ${r.name.substring(0, 30).padEnd(30)} | ${r.resourceId.substring(0, 20)} | ${r.region} | ${r.state}`);
    });

    console.log('\n✅ AWS data sync complete!');
    console.log('   Now refresh your dashboard at: http://localhost:3000/clouds/aws\n');

  } catch (error) {
    console.error('❌ Error:', error);
    console.error('   Details:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

syncAWSData();
