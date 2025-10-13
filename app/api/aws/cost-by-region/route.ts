import { NextResponse } from 'next/server';
import { mcpClient } from '@/lib/mcp-client';

export async function GET() {
  try {
    const data = await mcpClient.callTool('aws-finops', 'get_aws_cost_by_region', { days: 30 });
    return NextResponse.json(data);
  } catch (error: any) {
    console.error('Failed to fetch AWS cost by region:', error);
    return NextResponse.json(
      { error: 'Failed to fetch AWS cost by region', details: error.message },
      { status: 500 }
    );
  }
}
