/**
 * Azure Cost Collection Module
 * Integrated into main app - no standalone MCP server needed
 */

import { CostManagementClient } from '@azure/arm-costmanagement';
import { ClientSecretCredential } from '@azure/identity';
import { format, subDays } from 'date-fns';

export interface AzureCredentials {
  tenantId: string;
  clientId: string;
  clientSecret: string;
  subscriptionId: string;
}

export interface AzureCostData {
  date: Date;
  service: string;
  location: string;
  cost: number;
  currency: string;
}

export async function collectAzureCosts(
  credentials: AzureCredentials,
  startDate: Date,
  endDate: Date
): Promise<AzureCostData[]> {
  const credential = new ClientSecretCredential(
    credentials.tenantId,
    credentials.clientId,
    credentials.clientSecret
  );

  const client = new CostManagementClient(credential);
  const scope = `/subscriptions/${credentials.subscriptionId}`;

  try {
    console.log(`📊 Collecting Azure costs from ${format(startDate, 'yyyy-MM-dd')} to ${format(endDate, 'yyyy-MM-dd')}`);

    const costData = await client.query.usage(scope, {
      type: 'ActualCost',
      timeframe: 'Custom',
      timePeriod: {
        from: startDate,
        to: endDate,
      },
      dataset: {
        granularity: 'Daily',
        aggregation: {
          totalCost: {
            name: 'Cost',
            function: 'Sum',
          },
        },
        grouping: [
          {
            type: 'Dimension',
            name: 'ServiceName',
          },
          {
            type: 'Dimension',
            name: 'ResourceLocation',
          },
        ],
      },
    });

    const costItems: AzureCostData[] = [];

    if (costData.properties?.rows) {
      for (const row of costData.properties.rows) {
        const cost = Number(row[0]) || 0;
        const dateStr = row[1] as string;
        const service = row[2] as string || 'Unknown';
        const location = row[3] as string || 'global';
        const currency = row[4] as string || 'USD';

        costItems.push({
          date: new Date(dateStr),
          service,
          location,
          cost,
          currency,
        });
      }
    }

    console.log(`   ✅ Collected ${costItems.length} Azure cost records`);
    return costItems;
  } catch (error: any) {
    console.error('   ❌ Azure cost collection failed:', error.message);
    throw new Error(`Failed to collect Azure costs: ${error.message}`);
  }
}
