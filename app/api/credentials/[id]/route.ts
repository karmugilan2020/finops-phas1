import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getAuthContext } from '@/lib/auth';
import { EncryptionService } from '@/lib/encryption';

// GET - Get a specific credential
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const context = await getAuthContext(request);
    if (!context) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const credential = await db.cloudCredential.findUnique({
      where: { id: params.id },
      select: {
        id: true,
        tenantId: true,
        provider: true,
        name: true,
        regions: true,
        services: true,
        status: true,
        lastValidated: true,
        createdAt: true,
      },
    });

    if (!credential || credential.tenantId !== context.tenantId) {
      return NextResponse.json(
        { error: 'Credential not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({ credential });
  } catch (error: any) {
    console.error('Failed to fetch credential:', error);
    return NextResponse.json(
      { error: 'Failed to fetch credential' },
      { status: 500 }
    );
  }
}

// PUT/PATCH - Update a credential
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const context = await getAuthContext(request);
    if (!context) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { name, regions, services, credentials: newCredentials } = body;

    // Verify credential belongs to tenant
    const existingCredential = await db.cloudCredential.findUnique({
      where: { id: params.id },
    });

    if (!existingCredential || existingCredential.tenantId !== context.tenantId) {
      return NextResponse.json(
        { error: 'Credential not found' },
        { status: 404 }
      );
    }

    // Prepare update data
    const updateData: any = {};
    if (name) updateData.name = name;
    if (regions) updateData.regions = regions;
    if (services) updateData.services = services;

    // Encrypt new credentials if provided
    if (newCredentials) {
      updateData.credentials = EncryptionService.encryptCredentials(newCredentials);
    }

    // Update credential
    const credential = await db.cloudCredential.update({
      where: { id: params.id },
      data: updateData,
      select: {
        id: true,
        provider: true,
        name: true,
        regions: true,
        services: true,
        status: true,
        lastValidated: true,
      },
    });

    return NextResponse.json({ credential });
  } catch (error: any) {
    console.error('Failed to update credential:', error);
    return NextResponse.json(
      { error: 'Failed to update credential' },
      { status: 500 }
    );
  }
}

// DELETE - Delete a credential
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const context = await getAuthContext(request);
    if (!context) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const credentialId = params.id;

    // Verify credential belongs to tenant
    const credential = await db.cloudCredential.findUnique({
      where: { id: credentialId },
    });

    if (!credential || credential.tenantId !== context.tenantId) {
      return NextResponse.json(
        { error: 'Credential not found' },
        { status: 404 }
      );
    }

    // First, get all resource IDs associated with this credential
    const resources = await db.cloudResource.findMany({
      where: { credentialId },
      select: { id: true },
    });
    const resourceIds = resources.map((r) => r.id);

    // Delete all associated data in a transaction
    await db.$transaction([
      // Delete recommendations for these resources
      db.recommendation.deleteMany({
        where: {
          resourceId: {
            in: resourceIds,
          },
        },
      }),
      // Delete the resources
      db.cloudResource.deleteMany({
        where: { credentialId },
      }),
      // Delete cost data
      db.costData.deleteMany({
        where: { credentialId },
      }),
      // Delete collection jobs
      db.mcpCollectionJob.deleteMany({
        where: { credentialId },
      }),
      // Finally delete the credential
      db.cloudCredential.delete({
        where: { id: credentialId },
      }),
    ]);

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Failed to delete credential:', error);
    return NextResponse.json(
      { error: 'Failed to delete credential' },
      { status: 500 }
    );
  }
}
