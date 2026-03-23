import request from 'supertest';
import app from '../../src/app';
import { Item } from '../../src/models/Item.model';
import { Variant } from '../../src/models/Variant.model';
import { AuditLog } from '../../src/models/AuditLog.model';
import mongoose from 'mongoose';
import {
  setupTestDB,
  clearTestDB,
  teardownTestDB,
  seedStoreAndBranch,
  getAuthToken,
} from '../setup';

describe('Bulk Update Integration', () => {
  let branchId: string;
  let itemId: string;
  let token: string;
  let variantIds: string[];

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

    // Create an item
    const item = await Item.create({
      name: 'Chicken Burger',
      brand: 'BurgerKing',
      category: 'Burgers',
      productCode: 'BRG-001',
      branchId: new mongoose.Types.ObjectId(branchId),
    });
    itemId = (item._id as mongoose.Types.ObjectId).toString();

    // Create 3 variants
    const variants = await Variant.insertMany([
      {
        variantName: 'Small',
        sellingPrice: 8.99,
        costPrice: 4.00,
        quantity: 50,
        properties: new Map([['size', 'Small']]),
        itemId: item._id,
      },
      {
        variantName: 'Medium',
        sellingPrice: 10.99,
        costPrice: 5.00,
        quantity: 40,
        properties: new Map([['size', 'Medium']]),
        itemId: item._id,
      },
      {
        variantName: 'Large',
        sellingPrice: 12.99,
        costPrice: 6.00,
        quantity: 30,
        properties: new Map([['size', 'Large']]),
        itemId: item._id,
      },
    ]);
    variantIds = variants.map((v) => (v._id as mongoose.Types.ObjectId).toString());
  });

  it('successfully bulk updates 3 variants', async () => {
    const res = await request(app)
      .put(`/api/items/${itemId}/variants/bulk`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        updates: variantIds.map((id) => ({
          variantId: id,
          sellingPrice: 14.99,
        })),
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.updated).toBe(3);
    expect(res.body.data.failed).toBe(0);

    // Verify all variants were updated
    for (const id of variantIds) {
      const variant = await Variant.findById(id);
      expect(variant!.sellingPrice).toBe(14.99);
    }
  });

  it('creates audit logs for each variant in a bulk update', async () => {
    const res = await request(app)
      .put(`/api/items/${itemId}/variants/bulk`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        updates: variantIds.map((id) => ({
          variantId: id,
          sellingPrice: 14.99,
        })),
      });

    expect(res.status).toBe(200);

    // Check that audit logs were created for each variant
    const requestId = res.body.requestId;
    const auditLogs = await AuditLog.find({ requestId });

    // Each variant should have an audit log entry
    expect(auditLogs.length).toBe(3);
    for (const log of auditLogs) {
      expect(log.action).toBe('UPDATE');
      expect(log.entityType).toBe('VARIANT');
      expect(log.changes.length).toBeGreaterThan(0);

      const priceChange = log.changes.find(
        (c) => c.attribute === 'sellingPrice'
      );
      expect(priceChange).toBeDefined();
      expect(priceChange!.newValue).toBe('14.99');
    }
  });

  it('returns 422 when updates array is empty', async () => {
    const res = await request(app)
      .put(`/api/items/${itemId}/variants/bulk`)
      .set('Authorization', `Bearer ${token}`)
      .send({ updates: [] });

    expect(res.status).toBe(422);
    expect(res.body.success).toBe(false);
  });
});
