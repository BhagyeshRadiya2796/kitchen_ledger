import mongoose from 'mongoose';
import { env } from './env';

const MAX_RETRIES = 5;
const RETRY_DELAY_MS = 3000;

export async function connectDatabase(): Promise<void> {
  let retries = 0;

  while (retries < MAX_RETRIES) {
    try {
      await mongoose.connect(env.MONGODB_URI);
      console.log(`[Database] Connected to MongoDB at ${env.MONGODB_URI}`);
      return;
    } catch (error) {
      retries++;
      console.error(
        `[Database] Connection attempt ${retries}/${MAX_RETRIES} failed:`,
        error instanceof Error ? error.message : error
      );

      if (retries >= MAX_RETRIES) {
        console.error('[Database] Max retries reached. Exiting.');
        process.exit(1);
      }

      console.log(`[Database] Retrying in ${RETRY_DELAY_MS / 1000}s...`);
      await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
    }
  }
}

export function setupGracefulShutdown(): void {
  const shutdown = async (signal: string): Promise<void> => {
    console.log(`\n[Database] Received ${signal}. Closing MongoDB connection...`);
    try {
      await mongoose.connection.close();
      console.log('[Database] MongoDB connection closed gracefully.');
      process.exit(0);
    } catch (error) {
      console.error('[Database] Error closing MongoDB connection:', error);
      process.exit(1);
    }
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}
