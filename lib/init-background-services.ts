/**
 * Initialize background services
 * Called once when the app starts
 */

import { backgroundCollector } from './background-collector';

export function initBackgroundServices() {
  console.log('\n🚀 Initializing Background Services...\n');

  try {
    // Start background data collector
    backgroundCollector.start();

    console.log('✅ All background services initialized\n');
  } catch (error: any) {
    console.error('❌ Failed to initialize background services:', error.message);
  }
}

// Auto-initialize when this module is imported
if (typeof window === 'undefined') {
  // Only run on server side
  initBackgroundServices();
}
