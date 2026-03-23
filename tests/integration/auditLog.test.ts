import request from 'supertest';
import app from '../../src/app';
import { AuditLog } from '../../src/models/AuditLog.model';
import {
  setupTestDB,
  clearTestDB,
  teardownTestDB,
  seedStoreAndBranch,
  getAuthToken,
} from '../setup';

describe('Audit Log Integration', () => {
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

  it('CREATE operation logs all initial values', async () => {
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

    // Fetch audit logs
    const logs = await AuditLog.find({
      entityId: createRes.body.data.id,
      action: 'CREATE',
    });

    expect(logs).toHaveLength(1);
    const log = logs[0];
    expect(log.action).toBe('CREATE');
    expect(log.entityType).toBe('ITEM');
    expect(log.entityName).toBe('Chicken Burger');

    // All initial values should be logged (oldValue=null, newValue=actual)
    const nameChange = log.changes.find((c) => c.attribute === 'name');
    expect(nameChange).toBeDefined();
    expect(nameChange!.oldValue).toBeNull();
    expect(nameChange!.newValue).toBe('Chicken Burger');

    const brandChange = log.changes.find((c) => c.attribute === 'brand');
    expect(brandChange).toBeDefined();
    expect(brandChange!.newValue).toBe('BurgerKing');
  });

  it('UPDATE operation logs only changed attributes', async () => {
    // Create item
    const createRes = await request(app)
      .post(`/api/branches/${branchId}/items`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'Chicken Burger',
        brand: 'BurgerKing',
        category: 'Burgers',
        productCode: 'BRG-001',
      });

    const itemId = createRes.body.data.id;

    // Update only the name
    await request(app)
      .put(`/api/branches/${branchId}/items/${itemId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Veggie Burger' });

    // Fetch UPDATE audit logs
    const logs = await AuditLog.find({
      entityId: itemId,
      action: 'UPDATE',
    });

    expect(logs).toHaveLength(1);
    const log = logs[0];
    expect(log.changes).toHaveLength(1);
    expect(log.changes[0].attribute).toBe('name');
    expect(log.changes[0].oldValue).toBe('Chicken Burger');
    expect(log.changes[0].newValue).toBe('Veggie Burger');
  });

  it('DELETE operation logs all final values', async () => {
    // Create item
    const createRes = await request(app)
      .post(`/api/branches/${branchId}/items`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'Chicken Burger',
        brand: 'BurgerKing',
        category: 'Burgers',
        productCode: 'BRG-001',
      });

    const itemId = createRes.body.data.id;

    // Delete
    await request(app)
      .delete(`/api/branches/${branchId}/items/${itemId}`)
      .set('Authorization', `Bearer ${token}`);

    // Fetch DELETE audit logs
    const logs = await AuditLog.find({
      entityId: itemId,
      action: 'DELETE',
    });

    expect(logs).toHaveLength(1);
    const log = logs[0];
    expect(log.action).toBe('DELETE');

    // All final values should be logged (oldValue=actual, newValue=null)
    const nameChange = log.changes.find((c) => c.attribute === 'name');
    expect(nameChange).toBeDefined();
    expect(nameChange!.oldValue).toBe('Chicken Burger');
    expect(nameChange!.newValue).toBeNull();
  });

  it('requestId groups related changes', async () => {
    // Create item — the requestId from the response should be present in audit logs
    const createRes = await request(app)
      .post(`/api/branches/${branchId}/items`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'Chicken Burger',
        brand: 'BurgerKing',
        category: 'Burgers',
        productCode: 'BRG-001',
      });

    const requestId = createRes.body.requestId;
    expect(requestId).toBeDefined();

    // Verify audit log has the same requestId
    const logs = await AuditLog.find({ requestId });
    expect(logs.length).toBeGreaterThanOrEqual(1);
    for (const log of logs) {
      expect(log.requestId).toBe(requestId);
    }

    // Query by requestId via API
    const logRes = await request(app)
      .get(`/api/audit-logs/request/${requestId}`)
      .set('Authorization', `Bearer ${token}`);

    expect(logRes.status).toBe(200);
    expect(logRes.body.data.length).toBeGreaterThanOrEqual(1);
  });

  it('pagination works correctly', async () => {
    // Create multiple items to generate multiple audit logs
    for (let i = 0; i < 5; i++) {
      await request(app)
        .post(`/api/branches/${branchId}/items`)
        .set('Authorization', `Bearer ${token}`)
        .send({
          name: `Item ${i}`,
          brand: 'TestBrand',
          category: 'TestCategory',
          productCode: `TST-${i}`,
        });
    }

    // Fetch page 1 with limit 2
    const page1Res = await request(app)
      .get('/api/audit-logs?page=1&limit=2')
      .set('Authorization', `Bearer ${token}`);

    expect(page1Res.status).toBe(200);
    expect(page1Res.body.data.data).toHaveLength(2);
    expect(page1Res.body.data.pagination.total).toBe(5);
    expect(page1Res.body.data.pagination.totalPages).toBe(3);
    expect(page1Res.body.data.pagination.page).toBe(1);

    // Fetch page 2
    const page2Res = await request(app)
      .get('/api/audit-logs?page=2&limit=2')
      .set('Authorization', `Bearer ${token}`);

    expect(page2Res.status).toBe(200);
    expect(page2Res.body.data.data).toHaveLength(2);
    expect(page2Res.body.data.pagination.page).toBe(2);
  });
});
