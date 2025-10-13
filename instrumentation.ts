/**
 * Next.js Instrumentation
 * Runs once when the server starts
 */

export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    // Import and initialize background services
    const { initBackgroundServices } = await import('./lib/init-background-services');
    initBackgroundServices();
  }
}
