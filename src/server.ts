import app from './app';
import { env } from './config/env';
import { connectDatabase, setupGracefulShutdown } from './config/database';
import { initializeEventSystem } from './events';

async function main(): Promise<void> {
  try {
    // Connect to MongoDB with retry logic
    await connectDatabase();

    // Initialize event bus and register handlers
    initializeEventSystem();

    // Setup graceful shutdown handlers
    setupGracefulShutdown();

    // Start Express server
    app.listen(env.PORT, () => {
      console.log(`[Server] Running on port ${env.PORT} in ${env.NODE_ENV} mode`);
      console.log(`[Server] Audit mode: ${env.AUDIT_MODE}`);
      console.log(`[Server] Health check: http://localhost:${env.PORT}/api/health`);
    });
  } catch (error) {
    console.error('[Server] Failed to start:', error);
    process.exit(1);
  }
}

main();
