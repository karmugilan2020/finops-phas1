const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function fixAndShowResources() {
  try {
    console.log('🔍 Checking current resources in database...\n');

    // Get all resources grouped by tenant and type
    const resources = await prisma.cloudResource.findMany({
      select: {
        id: true,
        tenantId: true,
        resourceType: true,
        resourceId: true,
        name: true,
        region: true,
      },
      orderBy: [
        { tenantId: 'asc' },
        { resourceType: 'asc' },
      ],
    });

    console.log('📊 Current Resources:');
    console.log('ID | Tenant ID | Type | Resource ID | Name | Region');
    console.log('-'.repeat(100));
    resources.forEach(r => {
      const tenantShort = r.tenantId.substring(0, 8);
      console.log(`${r.id.substring(0, 8)} | ${tenantShort} | ${r.resourceType.padEnd(15)} | ${r.resourceId.substring(0, 20).padEnd(20)} | ${r.name.substring(0, 25).padEnd(25)} | ${r.region}`);
    });

    // Get the correct tenant ID (from S3 buckets)
    const s3Bucket = await prisma.cloudResource.findFirst({
      where: { resourceType: 's3_bucket' },
      select: { tenantId: true },
    });

    if (!s3Bucket) {
      console.log('\n❌ No S3 buckets found. Cannot determine correct tenant ID.');
      return;
    }

    const correctTenantId = s3Bucket.tenantId;
    console.log(`\n✅ Your correct tenant ID: ${correctTenantId}\n`);

    // Find resources with wrong tenant ID
    const wrongTenantResources = await prisma.cloudResource.findMany({
      where: {
        tenantId: { not: correctTenantId },
        resourceType: { in: ['ec2_instance', 'ebs_volume'] },
      },
    });

    if (wrongTenantResources.length === 0) {
      console.log('✅ All EC2 and EBS resources already have correct tenant ID!');
    } else {
      console.log(`⚠️  Found ${wrongTenantResources.length} resources with wrong tenant ID:`);
      wrongTenantResources.forEach(r => {
        console.log(`  - ${r.resourceType}: ${r.resourceId} (tenant: ${r.tenantId.substring(0, 8)}...)`);
      });

      console.log(`\n🔧 Fixing tenant IDs...`);

      // Update EC2 and EBS to correct tenant
      const updateResult = await prisma.cloudResource.updateMany({
        where: {
          tenantId: { not: correctTenantId },
          resourceType: { in: ['ec2_instance', 'ebs_volume'] },
        },
        data: {
          tenantId: correctTenantId,
        },
      });

      console.log(`✅ Updated ${updateResult.count} resources to tenant ${correctTenantId}`);
    }

    // Show final summary
    console.log('\n📈 Final Resource Summary by Type:');
    const summary = await prisma.cloudResource.groupBy({
      by: ['tenantId', 'resourceType'],
      where: { tenantId: correctTenantId },
      _count: true,
    });

    summary.forEach(s => {
      console.log(`  ${s.resourceType}: ${s._count} resources`);
    });

    console.log('\n✅ Done! Now refresh your dashboard at http://localhost:3000/clouds/aws');

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

fixAndShowResources();
