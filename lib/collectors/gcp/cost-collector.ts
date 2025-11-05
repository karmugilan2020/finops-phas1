/**
 * GCP Cost Collection Module via BigQuery
 * Integrated into main app
 */

import { BigQuery } from '@google-cloud/bigquery';

export interface GCPCredentials {
  projectId: string;
  clientEmail: string;
  privateKey: string;
  billingAccountId?: string;
}

export interface GCPCostData {
  date: Date;
  service: string;
  region: string;
  cost: number;
  currency: string;
}

export async function collectGCPCosts(
  credentials: GCPCredentials,
  startDate: Date,
  endDate: Date
): Promise<GCPCostData[]> {
  try {
    console.log(`📊 Collecting GCP costs from ${startDate.toISOString().split('T')[0]} to ${endDate.toISOString().split('T')[0]}`);

    const bigquery = new BigQuery({
      projectId: credentials.projectId,
      credentials: {
        client_email: credentials.clientEmail,
        private_key: credentials.privateKey,
      },
    });

    // Note: Requires BigQuery billing export to be enabled
    // Dataset format: billing_export_v1_{BILLING_ACCOUNT_ID}
    const billingAccountId = credentials.billingAccountId || 'default';
    const datasetId = `billing_export_v1_${billingAccountId.replace(/-/g, '_')}`;
    const tableId = `gcp_billing_export_v1_${billingAccountId.replace(/-/g, '_')}`;

    const query = `
      SELECT
        DATE(usage_start_time) as date,
        service.description as service,
        IFNULL(location.region, 'global') as region,
        SUM(cost) as total_cost,
        currency
      FROM \`${credentials.projectId}.${datasetId}.${tableId}\`
      WHERE DATE(usage_start_time) BETWEEN @startDate AND @endDate
        AND cost > 0
      GROUP BY date, service, region, currency
      ORDER BY date DESC, total_cost DESC
    `;

    const options = {
      query,
      params: {
        startDate: startDate.toISOString().split('T')[0],
        endDate: endDate.toISOString().split('T')[0],
      },
    };

    const [rows] = await bigquery.query(options);

    const costItems: GCPCostData[] = rows.map((row: any) => ({
      date: new Date(row.date.value),
      service: row.service || 'Unknown',
      region: row.region || 'global',
      cost: parseFloat(row.total_cost) || 0,
      currency: row.currency || 'USD',
    }));

    console.log(`   ✅ Collected ${costItems.length} GCP cost records`);
    return costItems;
  } catch (error: any) {
    console.error('   ❌ GCP cost collection failed:', error.message);
    // If billing export is not enabled, return empty array instead of throwing
    if (error.message?.includes('Not found: Dataset') || error.message?.includes('Not found: Table')) {
      console.warn('   ⚠️  BigQuery billing export not configured. Please enable it in GCP Console.');
      return [];
    }
    throw new Error(`Failed to collect GCP costs: ${error.message}`);
  }
}
