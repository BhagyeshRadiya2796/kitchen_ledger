import request from 'supertest';
import app from '../../src/app';
import {
  setupTestDB,
  clearTestDB,
  teardownTestDB,
  seedStoreAndBranch,
  getAuthToken,
} from '../setup';

describe('Item CRUD Integration', () => {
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

  describe('Full CRUD lifecycle', () => {
    it('should create, read, update, and delete an item', async () => {
      // CREATE
      const createRes = await request(app)
        .post(`/api/branches/${branchId}/items`)
        .set('Authorization', `Bearer ${token}`)
        .send({
          name: 'Chicken Burger',
          brand: 'BurgerKing',
          category: 'Burgers',
          productCode: 'BRG-001',
        });

      expect(createRes.status).toBe(201);
      expect(createRes.body.success).toBe(true);
      expect(createRes.body.data.name).toBe('Chicken Burger');
      const itemId = createRes.body.data.id;

      // READ single
      const getRes = await request(app)
        .get(`/api/branches/${branchId}/items/${itemId}`)
        .set('Authorization', `Bearer ${token}`);

      expect(getRes.status).toBe(200);
      expect(getRes.body.data.name).toBe('Chicken Burger');
      expect(getRes.body.data.productCode).toBe('BRG-001');

      // LIST
      const listRes = await request(app)
        .get(`/api/branches/${branchId}/items`)
        .set('Authorization', `Bearer ${token}`);

      expect(listRes.status).toBe(200);
      expect(listRes.body.data.data).toHaveLength(1);
      expect(listRes.body.data.pagination.total).toBe(1);

      // UPDATE
      const updateRes = await request(app)
        .put(`/api/branches/${branchId}/items/${itemId}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ name: 'Veggie Burger' });

      expect(updateRes.status).toBe(200);
      expect(updateRes.body.data.name).toBe('Veggie Burger');

      // DELETE
      const deleteRes = await request(app)
        .delete(`/api/branches/${branchId}/items/${itemId}`)
        .set('Authorization', `Bearer ${token}`);

      expect(deleteRes.status).toBe(204);

      // Verify deleted
      const getAfterDelete = await request(app)
        .get(`/api/branches/${branchId}/items/${itemId}`)
        .set('Authorization', `Bearer ${token}`);

      expect(getAfterDelete.status).toBe(404);
    });
  });

  describe('Validation errors', () => {
    it('returns 422 when required fields are missing', async () => {
      const res = await request(app)
        .post(`/api/branches/${branchId}/items`)
        .set('Authorization', `Bearer ${token}`)
        .send({ name: 'Burger' }); // missing brand, category, productCode

      expect(res.status).toBe(422);
      expect(res.body.success).toBe(false);
    });

    it('returns 422 when name is empty string', async () => {
      const res = await request(app)
        .post(`/api/branches/${branchId}/items`)
        .set('Authorization', `Bearer ${token}`)
        .send({
          name: '',
          brand: 'BK',
          category: 'Burgers',
          productCode: 'BRG-002',
        });

      expect(res.status).toBe(422);
      expect(res.body.success).toBe(false);
    });
  });

  describe('Duplicate productCode', () => {
    it('returns 409 when productCode already exists in the branch', async () => {
      // Create first item
      await request(app)
        .post(`/api/branches/${branchId}/items`)
        .set('Authorization', `Bearer ${token}`)
        .send({
          name: 'Chicken Burger',
          brand: 'BK',
          category: 'Burgers',
          productCode: 'BRG-001',
        });

      // Create second item with same productCode
      const res = await request(app)
        .post(`/api/branches/${branchId}/items`)
        .set('Authorization', `Bearer ${token}`)
        .send({
          name: 'Beef Burger',
          brand: 'BK',
          category: 'Burgers',
          productCode: 'BRG-001',
        });

      expect(res.status).toBe(409);
      expect(res.body.success).toBe(false);
      expect(res.body.error).toContain('BRG-001');
    });
  });

  describe('Non-existent branchId', () => {
    it('returns 404 for a valid but non-existent branchId', async () => {
      const fakeBranchId = '507f1f77bcf86cd799439011';
      const res = await request(app)
        .post(`/api/branches/${fakeBranchId}/items`)
        .set('Authorization', `Bearer ${token}`)
        .send({
          name: 'Chicken Burger',
          brand: 'BK',
          category: 'Burgers',
          productCode: 'BRG-001',
        });

      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
    });
  });

  describe('Authentication', () => {
    it('returns 401 without auth token', async () => {
      const res = await request(app)
        .get(`/api/branches/${branchId}/items`);

      expect(res.status).toBe(401);
    });
  });
});
