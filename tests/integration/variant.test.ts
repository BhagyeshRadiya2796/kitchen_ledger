import request from 'supertest';
import app from '../../src/app';
import { Item } from '../../src/models/Item.model';
import mongoose from 'mongoose';
import {
  setupTestDB,
  clearTestDB,
  teardownTestDB,
  seedStoreAndBranch,
  getAuthToken,
} from '../setup';

describe('Variant CRUD Integration', () => {
  let branchId: string;
  let itemId: string;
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

    // Create an item for variant tests
    const item = await Item.create({
      name: 'Chicken Burger',
      brand: 'BurgerKing',
      category: 'Burgers',
      productCode: 'BRG-001',
      branchId: new mongoose.Types.ObjectId(branchId),
    });
    itemId = (item._id as mongoose.Types.ObjectId).toString();
  });

  describe('CRUD lifecycle', () => {
    it('should create, read, update, and delete a variant', async () => {
      // CREATE
      const createRes = await request(app)
        .post(`/api/items/${itemId}/variants`)
        .set('Authorization', `Bearer ${token}`)
        .send({
          variantName: 'Large',
          sellingPrice: 12.99,
          costPrice: 6.50,
          quantity: 100,
          properties: { size: 'Large', spiceLevel: 'Medium' },
        });

      expect(createRes.status).toBe(201);
      expect(createRes.body.success).toBe(true);
      expect(createRes.body.data.variantName).toBe('Large');
      expect(createRes.body.data.sellingPrice).toBe(12.99);
      const variantId = createRes.body.data.id;

      // READ single
      const getRes = await request(app)
        .get(`/api/items/${itemId}/variants/${variantId}`)
        .set('Authorization', `Bearer ${token}`);

      expect(getRes.status).toBe(200);
      expect(getRes.body.data.variantName).toBe('Large');

      // LIST
      const listRes = await request(app)
        .get(`/api/items/${itemId}/variants`)
        .set('Authorization', `Bearer ${token}`);

      expect(listRes.status).toBe(200);
      expect(listRes.body.data).toHaveLength(1);

      // UPDATE
      const updateRes = await request(app)
        .put(`/api/items/${itemId}/variants/${variantId}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ sellingPrice: 14.99 });

      expect(updateRes.status).toBe(200);
      expect(updateRes.body.data.sellingPrice).toBe(14.99);

      // DELETE
      const deleteRes = await request(app)
        .delete(`/api/items/${itemId}/variants/${variantId}`)
        .set('Authorization', `Bearer ${token}`);

      expect(deleteRes.status).toBe(204);

      // Verify deleted
      const getAfterDelete = await request(app)
        .get(`/api/items/${itemId}/variants/${variantId}`)
        .set('Authorization', `Bearer ${token}`);

      expect(getAfterDelete.status).toBe(404);
    });
  });

  describe('Property add/update/remove', () => {
    it('should add, update, and remove properties on a variant', async () => {
      // Create variant
      const createRes = await request(app)
        .post(`/api/items/${itemId}/variants`)
        .set('Authorization', `Bearer ${token}`)
        .send({
          variantName: 'Regular',
          sellingPrice: 9.99,
          costPrice: 4.50,
          quantity: 50,
          properties: { size: 'Regular' },
        });

      const variantId = createRes.body.data.id;

      // Add/update properties
      const updatePropsRes = await request(app)
        .put(`/api/items/${itemId}/variants/${variantId}/properties`)
        .set('Authorization', `Bearer ${token}`)
        .send({ spiceLevel: 'Hot', size: 'Medium' });

      expect(updatePropsRes.status).toBe(200);
      expect(updatePropsRes.body.data.properties.spiceLevel).toBe('Hot');
      expect(updatePropsRes.body.data.properties.size).toBe('Medium');

      // Remove a property
      const removeRes = await request(app)
        .delete(`/api/items/${itemId}/variants/${variantId}/properties/spiceLevel`)
        .set('Authorization', `Bearer ${token}`);

      expect(removeRes.status).toBe(200);
      expect(removeRes.body.data.properties.spiceLevel).toBeUndefined();
      expect(removeRes.body.data.properties.size).toBe('Medium');
    });
  });

  describe('Non-existent itemId', () => {
    it('returns 404 for a valid but non-existent itemId', async () => {
      const fakeItemId = '507f1f77bcf86cd799439011';
      const res = await request(app)
        .post(`/api/items/${fakeItemId}/variants`)
        .set('Authorization', `Bearer ${token}`)
        .send({
          variantName: 'Large',
          sellingPrice: 12.99,
        });

      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
    });
  });

  describe('Validation', () => {
    it('returns 422 when variantName is missing', async () => {
      const res = await request(app)
        .post(`/api/items/${itemId}/variants`)
        .set('Authorization', `Bearer ${token}`)
        .send({
          sellingPrice: 10,
        });

      expect(res.status).toBe(422);
      expect(res.body.success).toBe(false);
    });

    it('returns 422 when sellingPrice is negative', async () => {
      const res = await request(app)
        .post(`/api/items/${itemId}/variants`)
        .set('Authorization', `Bearer ${token}`)
        .send({
          variantName: 'Large',
          sellingPrice: -5,
        });

      expect(res.status).toBe(422);
      expect(res.body.success).toBe(false);
    });
  });
});
