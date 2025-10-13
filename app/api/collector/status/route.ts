import { NextRequest, NextResponse } from 'next/server';
import { backgroundCollector } from '@/lib/background-collector';
import { getTenantIdFromRequest } from '@/lib/auth';

export async function GET(request: NextRequest) {
  try {
    // Only admins can view collector status
    const tenantId = await getTenantIdFromRequest(request);
    if (!tenantId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const status = backgroundCollector.getStatus();

    return NextResponse.json({
      status: 'ok',
      collector: status,
      message: status.active
        ? `Auto-collecting every ${status.intervalSeconds} seconds`
        : 'Collector is stopped',
    });
  } catch (error: any) {
    console.error('Failed to get collector status:', error);
    return NextResponse.json(
      { error: 'Failed to get status', details: error.message },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    // Only admins can control collector
    const tenantId = await getTenantIdFromRequest(request);
    if (!tenantId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { action, intervalSeconds } = body;

    switch (action) {
      case 'start':
        backgroundCollector.start();
        return NextResponse.json({
          success: true,
          message: 'Background collector started',
        });

      case 'stop':
        backgroundCollector.stop();
        return NextResponse.json({
          success: true,
          message: 'Background collector stopped',
        });

      case 'setInterval':
        if (!intervalSeconds || intervalSeconds < 60) {
          return NextResponse.json(
            { error: 'Interval must be at least 60 seconds' },
            { status: 400 }
          );
        }
        backgroundCollector.setInterval(intervalSeconds * 1000);
        return NextResponse.json({
          success: true,
          message: `Interval set to ${intervalSeconds} seconds`,
        });

      default:
        return NextResponse.json(
          { error: 'Invalid action. Use: start, stop, or setInterval' },
          { status: 400 }
        );
    }
  } catch (error: any) {
    console.error('Failed to control collector:', error);
    return NextResponse.json(
      { error: 'Failed to control collector', details: error.message },
      { status: 500 }
    );
  }
}
