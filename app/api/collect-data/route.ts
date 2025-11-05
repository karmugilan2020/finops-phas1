import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getAuthContext } from '@/lib/auth';
import { EncryptionService } from '@/lib/encryption';

// Import cloud provider collectors
import { collectAzureData, type AzureCredentials } from '@/lib/collectors/azure';
import { collectGCPData, type GCPCredentials } from '@/lib/collectors/gcp';

export async function POST(request: NextRequest) {
  try {
    const context = await getAuthContext(request);
    if (!context) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { credentialId } = body;

    if (!credentialId) {
      return NextResponse.json(
        { error: 'Credential ID is required' },
        { status: 400 }
      );
    }

    // Get credential from database
    const credential = await db.cloudCredential.findUnique({
      where: { id: credentialId },
    });

    if (!credential || credential.tenantId !== context.tenantId) {
      return NextResponse.json(
        { error: 'Credential not found' },
        { status: 404 }
      );
    }

    // Decrypt credentials
    const decryptedCreds = EncryptionService.decryptCredentials(
      credential.credentials as any
    );

    // Create MCP job record
    const job = await db.mcpCollectionJob.create({
      data: {
        tenantId: context.tenantId,
        credentialId: credential.id,
        provider: credential.provider,
        jobType: 'full_collection',
        status: 'pending',
        progress: 0,
        resourcesFound: 0,
        errorsCount: 0,
        startedAt: new Date(),
        metadata: {
          regions: credential.regions,
          services: credential.services,
        },
      },
    });

    // Start data collection based on provider (run in background)
    switch (credential.provider.toLowerCase()) {
      case 'aws':
        // Import AWS collector dynamically to avoid loading all SDK
        import('@/lib/collectors/aws').then(({ collectAWSData }) => {
          collectAWSData(
            credential.id,
            context.tenantId,
            decryptedCreds,
            credential.regions,
            job.id
          ).catch((error) => {
            console.error('❌ AWS collection failed:', error);
          });
        });
        break;

      case 'azure':
        collectAzureData(
          credential.id,
          context.tenantId,
          decryptedCreds as AzureCredentials,
          job.id
        ).catch((error) => {
          console.error('❌ Azure collection failed:', error);
        });
        break;

      case 'gcp':
        collectGCPData(
          credential.id,
          context.tenantId,
          decryptedCreds as GCPCredentials,
          job.id
        ).catch((error) => {
          console.error('❌ GCP collection failed:', error);
        });
        break;

      default:
        return NextResponse.json(
          { error: `Unsupported provider: ${credential.provider}` },
          { status: 400 }
        );
    }

    return NextResponse.json({
      success: true,
      jobId: job.id,
      provider: credential.provider,
      message: `${credential.provider.toUpperCase()} data collection started`,
    });
  } catch (error: any) {
    console.error('Failed to start data collection:', error);
    return NextResponse.json(
      { error: 'Failed to start data collection', details: error.message },
      { status: 500 }
    );
  }
}
