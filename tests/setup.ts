import mongoose from 'mongoose';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import jwt from 'jsonwebtoken';
import { Store } from '../src/models/Store.model';
import { Branch } from '../src/models/Branch.model';
import { env } from '../src/config/env';
import { MOCK_USERS } from '../src/middlewares/auth';

let mongoServer: MongoMemoryReplSet;

/**
 * Start in-memory MongoDB replica set and connect Mongoose.
 * We use a replica set because the app uses transactions (for bulk updates, rollbacks).
 */
export async function setupTestDB(): Promise<void> {
  mongoServer = await MongoMemoryReplSet.create({
    replSet: { count: 1, storageEngine: 'wiredTiger' },
  });
  const uri = mongoServer.getUri();
  await mongoose.connect(uri);
}

/**
 * Drop all collections between tests for isolation.
 */
export async function clearTestDB(): Promise<void> {
  const collections = mongoose.connection.collections;
  for (const key in collections) {
    await collections[key].deleteMany({});
  }
}

/**
 * Disconnect and stop the in-memory MongoDB.
 */
export async function teardownTestDB(): Promise<void> {
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
  }
}

/**
 * Seed a store and branch for tests. Returns their IDs.
 */
export async function seedStoreAndBranch(): Promise<{
  storeId: string;
  branchId: string;
}> {
  const store = await Store.create({ name: 'Test Store' });
  const branch = await Branch.create({
    name: 'Test Branch',
    storeId: store._id,
    address: '123 Test St',
  });
  return {
    storeId: (store._id as mongoose.Types.ObjectId).toString(),
    branchId: (branch._id as mongoose.Types.ObjectId).toString(),
  };
}

/**
 * Get a JWT auth token for a mock user (defaults to admin1).
 */
export function getAuthToken(userId: string = 'admin1'): string {
  const user = MOCK_USERS[userId];
  if (!user) {
    throw new Error(`Unknown mock user: ${userId}`);
  }
  return jwt.sign(
    {
      id: user.id,
      name: user.name,
      role: user.role,
      storeId: user.storeId,
      branchId: user.branchId,
    },
    env.JWT_SECRET,
    { expiresIn: '1h' }
  );
}
