/**
 * Background Data Collection Service
 * - Automatically syncs data for all active tenants
 * - Runs every 5 minutes
 * - Multi-tenant isolated
 * - Real-time status updates
 */

import { db } from './db';
import { decryptCredentials } from './encryption';

class BackgroundCollector {
  private intervalId: NodeJS.Timeout | null = null;
  private isRunning = false;
  private collectionInterval = 5 * 60 * 1000; // 5 minutes

  /**
   * Start the background collection service
   */
  start() {
    if (this.intervalId) {
      console.log('⚠️  Background collector already running');
      return;
    }

    console.log('🚀 Starting background data collector...');
    console.log(`   Interval: ${this.collectionInterval / 1000} seconds`);

    // Run immediately on start
    this.runCollection();

    // Then run on interval
    this.intervalId = setInterval(() => {
      this.runCollection();
    }, this.collectionInterval);

    console.log('✅ Background collector started');
  }

  /**
   * Stop the background collection service
   */
  stop() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
      console.log('🛑 Background collector stopped');
    }
  }

  /**
   * Run collection for all active tenants
   */
  private async runCollection() {
    if (this.isRunning) {
      console.log('⏭️  Skipping collection - previous run still in progress');
      return;
    }

    this.isRunning = true;
    console.log('\n🔄 Starting scheduled data collection...');

    try {
      // Get all active credentials across all tenants
      const credentials = await db.cloudCredential.findMany({
        where: {
          status: 'active',
          deletedAt: null,
          provider: { in: ['aws', 'azure', 'gcp'] }, // Support all three providers
        },
        select: {
          id: true,
          tenantId: true,
          name: true,
          provider: true,
          regions: true,
          credentials: true,
        },
      });

      if (credentials.length === 0) {
        console.log('   No active credentials found');
        return;
      }

      console.log(`   Found ${credentials.length} active credential(s)`);

      // Trigger collection for each credential
      const collectionPromises = credentials.map(async (credential) => {
        try {
          console.log(`   📥 Collecting for: ${credential.name} (${credential.provider})`);

          // Trigger collection API (use dynamic port from environment)
          const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
          const response = await fetch(`${appUrl}/api/collect-data`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              credentialId: credential.id,
              tenantId: credential.tenantId,
              background: true,
            }),
          });

          if (!response.ok) {
            const errorText = await response.text();
            let errorData;
            try {
              errorData = JSON.parse(errorText);
            } catch {
              errorData = { error: errorText };
            }

            // Filter out "Credential not found" errors - these are expected for orphaned refs
            if (errorData.error === 'Credential not found') {
              return { success: false, credential: credential.name, error: errorData.error, skip: true };
            }

            throw new Error(JSON.stringify(errorData));
          }

          const result = await response.json();
          console.log(`   ✅ ${credential.name}: ${result.resourcesFound || 0} resources`);

          return { success: true, credential: credential.name };
        } catch (error: any) {
          // Only log if it's not a filtered error
          const errorStr = error.message || String(error);
          if (!errorStr.includes('Credential not found')) {
            console.error(`   ❌ ${credential.name}: Collection failed:`, errorStr);
          }
          return { success: false, credential: credential.name, error: errorStr };
        }
      });

      // Wait for all collections to complete
      const results = await Promise.allSettled(collectionPromises);

      const successful = results.filter(r => r.status === 'fulfilled' && r.value.success).length;
      const failed = results.filter(r => r.status === 'rejected' || (r.status === 'fulfilled' && !r.value.success)).length;

      console.log(`\n   📊 Collection Summary:`);
      console.log(`      ✅ Successful: ${successful}`);
      console.log(`      ❌ Failed: ${failed}`);
      console.log(`      Total: ${credentials.length}`);

    } catch (error: any) {
      console.error('❌ Background collection error:', error.message);
    } finally {
      this.isRunning = false;
      console.log('✅ Scheduled collection completed\n');
    }
  }

  /**
   * Set collection interval (in milliseconds)
   */
  setInterval(ms: number) {
    this.collectionInterval = ms;
    if (this.intervalId) {
      this.stop();
      this.start();
    }
  }

  /**
   * Get current status
   */
  getStatus() {
    return {
      isRunning: this.isRunning,
      intervalMs: this.collectionInterval,
      intervalSeconds: this.collectionInterval / 1000,
      active: this.intervalId !== null,
    };
  }
}

// Export singleton instance
export const backgroundCollector = new BackgroundCollector();

// Auto-start in production
if (process.env.NODE_ENV === 'production' || process.env.AUTO_START_COLLECTOR === 'true') {
  backgroundCollector.start();
}
