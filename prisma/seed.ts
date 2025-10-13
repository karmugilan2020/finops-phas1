/**
 * Database Seed Script
 * Populates database with sample data for development and testing
 */

import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seed...');

  // Create sample tenant
  const tenant = await prisma.tenant.upsert({
    where: { slug: 'acme-corp' },
    update: {},
    create: {
      name: 'Acme Corporation',
      slug: 'acme-corp',
      domain: 'acme.com',
      status: 'active',
      plan: 'professional',
      settings: {
        timezone: 'America/New_York',
        currency: 'USD',
        notifications: true,
      },
      features: {
        multiCloud: true,
        aiRecommendations: true,
        customReports: true,
      },
    },
  });

  console.log('✅ Created tenant:', tenant.name);

  // Create sample users
  const passwordHash = await bcrypt.hash('password123', 10);

  const adminUser = await prisma.user.upsert({
    where: { email: 'admin@acme.com' },
    update: {},
    create: {
      tenantId: tenant.id,
      email: 'admin@acme.com',
      passwordHash,
      name: 'Admin User',
      role: 'admin',
      emailVerified: true,
      preferences: {
        theme: 'light',
        dashboardLayout: 'grid',
      },
    },
  });

  const cfoUser = await prisma.user.upsert({
    where: { email: 'cfo@acme.com' },
    update: {},
    create: {
      tenantId: tenant.id,
      email: 'cfo@acme.com',
      passwordHash,
      name: 'CFO User',
      role: 'cfo',
      emailVerified: true,
    },
  });

  const devopsUser = await prisma.user.upsert({
    where: { email: 'devops@acme.com' },
    update: {},
    create: {
      tenantId: tenant.id,
      email: 'devops@acme.com',
      passwordHash,
      name: 'DevOps User',
      role: 'devops',
      emailVerified: true,
    },
  });

  console.log('✅ Created users:', adminUser.email, cfoUser.email, devopsUser.email);

  // Create sample cloud credentials (encrypted)
  const awsCredential = await prisma.cloudCredential.upsert({
    where: { id: '00000000-0000-0000-0000-000000000001' },
    update: {},
    create: {
      id: '00000000-0000-0000-0000-000000000001',
      tenantId: tenant.id,
      provider: 'aws',
      name: 'Production AWS Account',
      credentials: {
        // In production, this should be encrypted
        accessKeyId: 'AKIAIOSFODNN7EXAMPLE',
        secretAccessKey: 'wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY',
        region: 'us-east-1',
      },
      regions: ['us-east-1', 'us-west-2', 'eu-west-1'],
      services: ['ec2', 'ebs', 's3', 'rds', 'lambda'],
      status: 'active',
    },
  });

  const azureCredential = await prisma.cloudCredential.upsert({
    where: { id: '00000000-0000-0000-0000-000000000002' },
    update: {},
    create: {
      id: '00000000-0000-0000-0000-000000000002',
      tenantId: tenant.id,
      provider: 'azure',
      name: 'Production Azure Subscription',
      credentials: {
        tenantId: 'tenant-id-example',
        clientId: 'client-id-example',
        clientSecret: 'client-secret-example',
        subscriptionId: 'subscription-id-example',
      },
      regions: ['eastus', 'westus2', 'northeurope'],
      services: ['virtualmachines', 'disks', 'storageaccounts'],
      status: 'active',
    },
  });

  console.log('✅ Created cloud credentials:', awsCredential.provider, azureCredential.provider);

  // Create sample cost data (last 7 days)
  const today = new Date();
  const costDataPromises = [];

  for (let i = 0; i < 7; i++) {
    const date = new Date(today);
    date.setDate(date.getDate() - i);

    // AWS costs
    costDataPromises.push(
      prisma.costData.upsert({
        where: {
          tenantId_credentialId_date_service_region: {
            tenantId: tenant.id,
            credentialId: awsCredential.id,
            date,
            service: 'EC2',
            region: 'us-east-1',
          },
        },
        update: {},
        create: {
          tenantId: tenant.id,
          credentialId: awsCredential.id,
          provider: 'aws',
          date,
          granularity: 'DAILY',
          service: 'EC2',
          region: 'us-east-1',
          totalCost: Math.random() * 500 + 100,
          currency: 'USD',
        },
      })
    );

    costDataPromises.push(
      prisma.costData.upsert({
        where: {
          tenantId_credentialId_date_service_region: {
            tenantId: tenant.id,
            credentialId: awsCredential.id,
            date,
            service: 'S3',
            region: 'us-east-1',
          },
        },
        update: {},
        create: {
          tenantId: tenant.id,
          credentialId: awsCredential.id,
          provider: 'aws',
          date,
          granularity: 'DAILY',
          service: 'S3',
          region: 'us-east-1',
          totalCost: Math.random() * 100 + 20,
          currency: 'USD',
        },
      })
    );
  }

  await Promise.all(costDataPromises);
  console.log('✅ Created cost data for last 7 days');

  // Create sample cloud resources
  const ec2Instance = await prisma.cloudResource.upsert({
    where: {
      tenantId_provider_resourceId: {
        tenantId: tenant.id,
        provider: 'aws',
        resourceId: 'i-0123456789abcdef0',
      },
    },
    update: {},
    create: {
      tenantId: tenant.id,
      credentialId: awsCredential.id,
      provider: 'aws',
      resourceType: 'ec2_instance',
      resourceId: 'i-0123456789abcdef0',
      name: 'web-server-prod-1',
      region: 'us-east-1',
      state: 'running',
      monthlyCost: 280,
      optimizationScore: 45,
      tags: {
        Environment: 'production',
        Owner: 'devops',
        CostCenter: 'engineering',
      },
      metadata: {
        instanceType: 'm5.2xlarge',
        platform: 'Linux/UNIX',
      },
      metrics: {
        cpuUtilizationAvg: 12.5,
        cpuUtilizationMax: 35.2,
      },
    },
  });

  const ebsVolume = await prisma.cloudResource.upsert({
    where: {
      tenantId_provider_resourceId: {
        tenantId: tenant.id,
        provider: 'aws',
        resourceId: 'vol-0123456789',
      },
    },
    update: {},
    create: {
      tenantId: tenant.id,
      credentialId: awsCredential.id,
      provider: 'aws',
      resourceType: 'ebs_volume',
      resourceId: 'vol-0123456789',
      name: 'unattached-volume-1',
      region: 'us-east-1',
      state: 'available',
      monthlyCost: 10,
      optimizationScore: 0,
      metadata: {
        volumeType: 'gp2',
        sizeGb: 100,
      },
    },
  });

  console.log('✅ Created cloud resources:', ec2Instance.resourceType, ebsVolume.resourceType);

  // Create sample recommendations
  const recommendation1 = await prisma.recommendation.create({
    data: {
      tenantId: tenant.id,
      resourceId: ec2Instance.id,
      type: 'rightsizing',
      provider: 'aws',
      service: 'EC2',
      title: 'Rightsize Under-utilized EC2 Instance',
      description:
        'Instance running at 12.5% average CPU. Downsize from m5.2xlarge to m5.large',
      reason: 'Average CPU utilization is 12.5% over the last 14 days',
      currentCost: 280,
      projectedCost: 140,
      savings: 140,
      savingsPercentage: 50,
      impact: 'high',
      effort: 'low',
      confidence: 95,
      status: 'open',
      actionSteps: [
        'Review application performance requirements',
        'Create AMI snapshot',
        'Launch new m5.large instance',
        'Test application',
        'Terminate old instance',
      ],
    },
  });

  const recommendation2 = await prisma.recommendation.create({
    data: {
      tenantId: tenant.id,
      resourceId: ebsVolume.id,
      type: 'unused',
      provider: 'aws',
      service: 'EBS',
      title: 'Delete Unattached EBS Volume',
      description: '100GB gp2 volume unattached for 90 days',
      reason: 'Volume has been unattached for 90 days',
      currentCost: 10,
      projectedCost: 0,
      savings: 10,
      savingsPercentage: 100,
      impact: 'low',
      effort: 'low',
      confidence: 99,
      status: 'open',
      actionSteps: ['Create final snapshot', 'Verify not needed', 'Delete volume'],
    },
  });

  console.log('✅ Created recommendations:', recommendation1.type, recommendation2.type);

  // Create sample MCP job
  const mcpJob = await prisma.mcpCollectionJob.create({
    data: {
      tenantId: tenant.id,
      credentialId: awsCredential.id,
      provider: 'aws',
      jobType: 'cost_collection',
      status: 'completed',
      progress: 100,
      resourcesFound: 15,
      errorsCount: 0,
      startedAt: new Date(Date.now() - 3600000), // 1 hour ago
      completedAt: new Date(),
      durationSeconds: 45,
      metadata: {
        regions: ['us-east-1', 'us-west-2'],
        services: ['ec2', 'ebs', 's3'],
      },
    },
  });

  console.log('✅ Created MCP collection job:', mcpJob.jobType);

  console.log('\n🎉 Database seeding completed successfully!');
  console.log('\nSample credentials:');
  console.log('  Email: admin@acme.com');
  console.log('  Password: password123');
  console.log('\nTenant: Acme Corporation (acme-corp)');
  console.log(`\nView database: npm run db:studio`);
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error('❌ Seed error:', e);
    await prisma.$disconnect();
    process.exit(1);
  });
