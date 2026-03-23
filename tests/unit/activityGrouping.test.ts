import mongoose from 'mongoose';
import { setupTestDB, clearTestDB, teardownTestDB } from '../setup';
import { AuditLog } from '../../src/models/AuditLog.model';
import { activityFeedService } from '../../src/services/activityFeed.service';

describe('Activity Feed Grouping Logic', () => {
  beforeAll(async () => {
    await setupTestDB();
  });

  afterAll(async () => {
    await teardownTestDB();
  });

  beforeEach(async () => {
    await clearTestDB();
  });

  const branchId = 'branch-1';
  const itemId = new mongoose.Types.ObjectId().toString();

  function createAuditLog(overrides: Partial<{
    userId: string;
    userName: string;
    entityId: string;
    parentEntityId: string;
    timestamp: Date;
    branchId: string;
  }> = {}) {
    return AuditLog.create({
      userId: overrides.userId ?? 'user1',
      userName: overrides.userName ?? 'Alice',
      action: 'UPDATE',
      entityType: 'VARIANT',
      entityId: overrides.entityId ?? new mongoose.Types.ObjectId().toString(),
      entityName: 'Large',
      parentEntityId: overrides.parentEntityId ?? itemId,
      parentEntityName: 'Chicken Burger',
      branchId: overrides.branchId ?? branchId,
      changes: [
        { attribute: 'sellingPrice', oldValue: '10', newValue: '15' },
      ],
      requestId: new mongoose.Types.ObjectId().toString(),
      timestamp: overrides.timestamp ?? new Date(),
    });
  }

  it('groups events within 5-minute window', async () => {
    const now = new Date('2025-01-01T12:00:00Z');
    const twoMinLater = new Date('2025-01-01T12:02:00Z');

    await createAuditLog({ timestamp: now });
    await createAuditLog({ timestamp: twoMinLater });

    const result = await activityFeedService.getFeed({
      branchId,
      page: 1,
      limit: 10,
    });

    // Both events should be in the same group (same user, same item, within 5 min)
    expect(result.data).toHaveLength(1);
    expect(result.data[0].actionCount).toBe(2);
  });

  it('does NOT group events from different users', async () => {
    const now = new Date('2025-01-01T12:00:00Z');
    const oneMinLater = new Date('2025-01-01T12:01:00Z');

    await createAuditLog({ userId: 'user1', userName: 'Alice', timestamp: now });
    await createAuditLog({ userId: 'user2', userName: 'Bob', timestamp: oneMinLater });

    const result = await activityFeedService.getFeed({
      branchId,
      page: 1,
      limit: 10,
    });

    // Different users = different groups
    expect(result.data).toHaveLength(2);
  });

  it('does NOT group events for different items', async () => {
    const now = new Date('2025-01-01T12:00:00Z');
    const otherItemId = new mongoose.Types.ObjectId().toString();

    await createAuditLog({ parentEntityId: itemId, timestamp: now });
    await createAuditLog({ parentEntityId: otherItemId, timestamp: now });

    const result = await activityFeedService.getFeed({
      branchId,
      page: 1,
      limit: 10,
    });

    // Different items = different groups
    expect(result.data).toHaveLength(2);
  });

  it('does NOT group events outside 5-minute window', async () => {
    const time1 = new Date('2025-01-01T12:00:00Z');
    const time2 = new Date('2025-01-01T12:06:00Z'); // 6 minutes later, different bucket

    await createAuditLog({ timestamp: time1 });
    await createAuditLog({ timestamp: time2 });

    const result = await activityFeedService.getFeed({
      branchId,
      page: 1,
      limit: 10,
    });

    // Different 5-minute buckets = different groups
    expect(result.data).toHaveLength(2);
  });

  it('handles edge case: event exactly at 5-minute boundary', async () => {
    // The 5-minute buckets are: 12:00-12:04:59, 12:05-12:09:59, etc.
    const atBucketStart = new Date('2025-01-01T12:00:00Z');
    const atBucketEnd = new Date('2025-01-01T12:04:59Z');
    const nextBucketStart = new Date('2025-01-01T12:05:00Z');

    await createAuditLog({ timestamp: atBucketStart });
    await createAuditLog({ timestamp: atBucketEnd });
    await createAuditLog({ timestamp: nextBucketStart });

    const result = await activityFeedService.getFeed({
      branchId,
      page: 1,
      limit: 10,
    });

    // First two should be in the same bucket, third in a different one
    expect(result.data).toHaveLength(2);

    // Find the group with 2 actions
    const largeGroup = result.data.find((g) => g.actionCount === 2);
    const smallGroup = result.data.find((g) => g.actionCount === 1);
    expect(largeGroup).toBeDefined();
    expect(smallGroup).toBeDefined();
  });
});
