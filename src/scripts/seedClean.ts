import mongoose from 'mongoose';
import { Store } from '../models/Store.model';
import { Branch } from '../models/Branch.model';
import { Item } from '../models/Item.model';
import { Variant } from '../models/Variant.model';
import { AuditLog } from '../models/AuditLog.model';
import { DeadLetterQueue } from '../models/DeadLetterQueue.model';
import { env } from '../config/env';

/**
 * Cleans all data from the database.
 *
 * Usage:
 *   npm run seed:clean
 *   docker compose exec backend npm run seed:clean
 */

async function clean(): Promise<void> {
  console.log('[Seed:Clean] Connecting to MongoDB...');
  await mongoose.connect(env.MONGODB_URI);
  console.log('[Seed:Clean] Connected.');

  console.log('[Seed:Clean] Dropping all collections...');
  await Promise.all([
    Store.deleteMany({}),
    Branch.deleteMany({}),
    Item.deleteMany({}),
    Variant.deleteMany({}),
    AuditLog.deleteMany({}),
    DeadLetterQueue.deleteMany({}),
  ]);

  console.log('[Seed:Clean] All collections cleared.');
  await mongoose.disconnect();
  console.log('[Seed:Clean] Disconnected from MongoDB.');
  process.exit(0);
}

clean().catch((err) => {
  console.error('[Seed:Clean] Error:', err);
  process.exit(1);
});
