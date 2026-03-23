import request from 'supertest';
import app from '../../src/app';
import { Item } from '../../src/models/Item.model';
import { Variant } from '../../src/models/Variant.model';
import mongoose from 'mongoose';
import {
  setupTestDB,
  clearTestDB,
  teardownTestDB,
  seedStoreAndBranch,
  getAuthToken,
} from '../setup';

describe('Activity Feed Integration', () => {
  let branchId: string;
  let token: string;

  beforeAll(async () => {
    await setupTestDB();
    token = getAuthToken('admin1');
  });

  afterAll(async () => {
    await teardownTestDB();
  });

  beforeEach(async () => {
    await clearTestDB();
    const seeded = await seedStoreAndBranch();
    branchId = seeded.branchId;
  });

  /**
   * Helper: create an item and variant, then update the variant to generate audit logs.
   */
  async function createItemWithActivity() {
    // Create item
    const createItemRes = await request(app)
      .post(`/api/branches/${branchId}/items`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'Chicken Burger',
        brand: 'BurgerKing',
        category: 'Burgers',
        productCode: 'BRG-001',
      });

    const itemId = createItemRes.body.data.id;

    // Create variant
    const createVariantRes = await request(app)
      .post(`/api/items/${itemId}/variants`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        variantName: 'Large',
        sellingPrice: 12.99,
        costPrice: 6.50,
        quantity: 100,
        properties: { size: 'Large' },
      });

    const variantId = createVariantRes.body.data.id;

    // Update variant (generates update audit)
    await request(app)
      .put(`/api/items/${itemId}/variants/${variantId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ sellingPrice: 14.99 });

    return { itemId, variantId };
  }

  it('returns grouped activities', async () => {
    await createItemWithActivity();

    const res = await request(app)
      .get('/api/activity-feed')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);

    const feedData = res.body.data.data;
    expect(feedData).toBeDefined();
    expect(Array.isArray(feedData)).toBe(true);
    expect(feedData.length).toBeGreaterThan(0);

    // Each group should have expected fields
    const group = feedData[0];
    expect(group).toHaveProperty('groupId');
    expect(group).toHaveProperty('userId');
    expect(group).toHaveProperty('userName');
    expect(group).toHaveProperty('itemId');
    expect(group).toHaveProperty('summary');
    expect(group).toHaveProperty('actions');
    expect(group).toHaveProperty('actionCount');
    expect(group).toHaveProperty('timeWindow');
    expect(group.timeWindow).toHaveProperty('start');
    expect(group.timeWindow).toHaveProperty('end');
  });

  it('supports pagination', async () => {
    // Create multiple items to generate separate activity groups
    for (let i = 0; i < 3; i++) {
      const itemRes = await request(app)
        .post(`/api/branches/${branchId}/items`)
        .set('Authorization', `Bearer ${token}`)
        .send({
          name: `Item ${i}`,
          brand: 'TestBrand',
          category: 'TestCategory',
          productCode: `TST-${i}`,
        });

      // Each item gets a variant update so there are distinct feed entries
      const itemId = itemRes.body.data.id;
      const varRes = await request(app)
        .post(`/api/items/${itemId}/variants`)
        .set('Authorization', `Bearer ${token}`)
        .send({
          variantName: 'Regular',
          sellingPrice: 9.99,
        });

      await request(app)
        .put(`/api/items/${itemId}/variants/${varRes.body.data.id}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ sellingPrice: 11.99 });
    }

    const res = await request(app)
      .get('/api/activity-feed?page=1&limit=2')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    const pagination = res.body.data.pagination;
    expect(pagination).toBeDefined();
    expect(pagination.page).toBe(1);
    expect(pagination.limit).toBe(2);
  });

  it('filters by branchId', async () => {
    await createItemWithActivity();

    // Feed for current branch
    const res = await request(app)
      .get(`/api/activity-feed?branchId=${branchId}`)
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    const feedData = res.body.data.data;
    expect(feedData.length).toBeGreaterThan(0);

    for (const group of feedData) {
      expect(group.branchId).toBe(branchId);
    }

    // Feed for non-existent branch
    const emptyRes = await request(app)
      .get('/api/activity-feed?branchId=nonexistent')
      .set('Authorization', `Bearer ${token}`);

    expect(emptyRes.status).toBe(200);
    expect(emptyRes.body.data.data).toHaveLength(0);
  });

  it('filters by userId', async () => {
    await createItemWithActivity();

    const res = await request(app)
      .get('/api/activity-feed/user/admin1')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    const feedData = res.body.data.data;
    expect(feedData.length).toBeGreaterThan(0);

    for (const group of feedData) {
      expect(group.userId).toBe('admin1');
    }
  });

  it('returns correct summary strings', async () => {
    await createItemWithActivity();

    const res = await request(app)
      .get('/api/activity-feed')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    const feedData = res.body.data.data;

    for (const group of feedData) {
      expect(typeof group.summary).toBe('string');
      expect(group.summary.length).toBeGreaterThan(0);
      // Summary should contain the user name
      expect(group.summary).toContain('Charlie Admin');
    }
  });
});
