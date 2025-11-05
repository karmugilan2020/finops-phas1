import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getAuthContext } from '@/lib/auth';
import { EncryptionService } from '@/lib/encryption';

// GET - List all credentials for current tenant
export async function GET(request: NextRequest) {
  try {
    const context = await getAuthContext(request);
    if (!context) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const credentials = await db.cloudCredential.findMany({
      where: { tenantId: context.tenantId },
      select: {
        id: true,
        provider: true,
        name: true,
        regions: true,
        services: true,
        status: true,
        lastValidated: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ credentials });
  } catch (error: any) {
    console.error('Failed to fetch credentials:', error);
    return NextResponse.json(
      { error: 'Failed to fetch credentials' },
      { status: 500 }
    );
  }
}

// POST - Add new credential
export async function POST(request: NextRequest) {
  try {
    const context = await getAuthContext(request);
    if (!context) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { provider, name, credentials, regions, services } = body;

    // Validate input
    if (!provider || !name || !credentials) {
      return NextResponse.json(
        { error: 'Provider, name, and credentials are required' },
        { status: 400 }
      );
    }

    // Encrypt credentials before storing
    const encryptedCredentials = EncryptionService.encryptCredentials(credentials);

    // Create credential in database
    const credential = await db.cloudCredential.create({
      data: {
        tenantId: context.tenantId,
        provider,
        name,
        credentials: encryptedCredentials,
        regions: regions || [],
        services: services || [],
        status: 'active',
      },
    });

    // Trigger initial data collection asynchronously (don't wait for it)
    // This will populate the dashboard with initial data
    fetch(`${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/api/collect-data`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Cookie': request.headers.get('cookie') || '',
      },
      body: JSON.stringify({ credentialId: credential.id }),
    })
      .then(() => console.log(`🚀 Initiated data collection for credential: ${credential.name}`))
      .catch((err) => console.error(`Failed to trigger data collection: ${err.message}`));

    return NextResponse.json({
      credential: {
        id: credential.id,
        provider: credential.provider,
        name: credential.name,
        regions: credential.regions,
        services: credential.services,
        status: credential.status,
      },
      message: 'Credential added successfully. Initial data collection has been started.',
    });
  } catch (error: any) {
    console.error('Failed to create credential:', error);
    return NextResponse.json(
      { error: 'Failed to create credential' },
      { status: 500 }
    );
  }
}
