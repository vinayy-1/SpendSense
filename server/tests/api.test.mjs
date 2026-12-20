import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_secret_key_for_integration_suite';

const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const createApp = require('../src/app');
const { connectDB, disconnectDB } = require('../src/config/db');

let mongoServer;
let app;

async function registerAndGetToken(userOverrides = {}) {
  const payload = {
    name: userOverrides.name || 'Test User',
    email: userOverrides.email || 'user@example.com',
    password: userOverrides.password || 'Password123',
    currency: userOverrides.currency || 'USD',
  };
  const res = await request(app).post('/api/auth/register').send(payload);
  return { res, token: res.body?.data?.token, user: res.body?.data?.user };
}

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await connectDB(mongoServer.getUri());
  app = createApp();
});

beforeEach(async () => {
  const collections = await mongoose.connection.db.collections();
  for (const collection of collections) {
    await collection.deleteMany({});
  }
});

afterAll(async () => {
  await disconnectDB();
  if (mongoServer) {
    await mongoServer.stop();
  }
});

describe('Health & Error Handling', () => {
  it('GET /api/health returns ok', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.status).toBe('ok');
  });

  it('returns 404 JSON for unknown routes', async () => {
    const res = await request(app).get('/api/does-not-exist');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });
});

describe('Authentication API', () => {
  it('registers a user, hides password, and allows login', async () => {
    const { res } = await registerAndGetToken();
    expect(res.status).toBe(201);
    expect(res.body.data.token).toBeTruthy();
    expect(res.body.data.user.password).toBeUndefined();

    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'user@example.com',
      password: 'Password123',
    });
    expect(loginRes.status).toBe(200);
    expect(loginRes.body.data.token).toBeTruthy();
  });

  it('rejects duplicate email registration with 409', async () => {
    await registerAndGetToken();
    const dup = await request(app).post('/api/auth/register').send({
      name: 'Duplicate',
      email: 'user@example.com',
      password: 'Password123',
    });
    expect(dup.status).toBe(409);
  });

  it('rejects invalid credentials and unauthenticated access to /me', async () => {
    await registerAndGetToken();
    const badLogin = await request(app).post('/api/auth/login').send({
      email: 'user@example.com',
      password: 'WrongPassword1',
    });
    expect(badLogin.status).toBe(401);

    const noToken = await request(app).get('/api/auth/me');
    expect(noToken.status).toBe(401);
  });
});

describe('Transactions API', () => {
  it('supports full CRUD, filtering, pagination, and CSV export', async () => {
    const { token } = await registerAndGetToken();

    const created = await request(app)
      .post('/api/transactions')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Groceries',
        amount: 120.5,
        type: 'expense',
        category: 'Food',
        date: '2026-04-10',
        paymentMethod: 'Card',
      });
    expect(created.status).toBe(201);
    const id = created.body.data.transaction._id;

    await request(app)
      .post('/api/transactions')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Salary',
        amount: 3000,
        type: 'income',
        category: 'Salary',
        date: '2026-04-01',
      });

    const filtered = await request(app)
      .get('/api/transactions?month=2026-04&type=expense&search=groc')
      .set('Authorization', `Bearer ${token}`);
    expect(filtered.status).toBe(200);
    expect(filtered.body.data.items).toHaveLength(1);
    expect(filtered.body.data.pagination.total).toBe(1);

    const updated = await request(app)
      .put(`/api/transactions/${id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ amount: 145.75, title: 'Supermarket Groceries' });
    expect(updated.status).toBe(200);
    expect(updated.body.data.transaction.amount).toBe(145.75);

    const csvRes = await request(app)
      .get('/api/transactions/export?month=2026-04')
      .set('Authorization', `Bearer ${token}`);
    expect(csvRes.status).toBe(200);
    expect(csvRes.headers['content-type']).toContain('text/csv');
    expect(csvRes.text).toContain('Supermarket Groceries');

    const deleted = await request(app)
      .delete(`/api/transactions/${id}`)
      .set('Authorization', `Bearer ${token}`);
    expect(deleted.status).toBe(200);

    const afterDelete = await request(app)
      .get(`/api/transactions/${id}`)
      .set('Authorization', `Bearer ${token}`);
    expect(afterDelete.status).toBe(404);
  });

  it('validates payloads and isolates data between users', async () => {
    const userA = await registerAndGetToken({ email: 'a@example.com' });
    const userB = await registerAndGetToken({ email: 'b@example.com' });

    const invalid = await request(app)
      .post('/api/transactions')
      .set('Authorization', `Bearer ${userA.token}`)
      .send({ title: 'X', amount: -5, type: 'expense', category: 'Food' });
    expect(invalid.status).toBe(400);
    expect(invalid.body.errors.length).toBeGreaterThan(0);

    const tx = await request(app)
      .post('/api/transactions')
      .set('Authorization', `Bearer ${userA.token}`)
      .send({ title: 'Private Expense', amount: 50, type: 'expense', category: 'Other' });
    const txId = tx.body.data.transaction._id;

    const unauthorizedRead = await request(app)
      .get(`/api/transactions/${txId}`)
      .set('Authorization', `Bearer ${userB.token}`);
    expect(unauthorizedRead.status).toBe(404);

    const invalidId = await request(app)
      .get('/api/transactions/not-an-object-id')
      .set('Authorization', `Bearer ${userA.token}`);
    expect(invalidId.status).toBe(400);
  });
});

describe('Budgets & Dashboard Aggregation API', () => {
  it('upserts budgets, calculates alert statuses, and aggregates monthly summary', async () => {
    const { token } = await registerAndGetToken();

    await request(app)
      .post('/api/transactions')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'April Salary',
        amount: 4000,
        type: 'income',
        category: 'Salary',
        date: '2026-04-01',
      });

    await request(app)
      .post('/api/transactions')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Dining Out',
        amount: 450,
        type: 'expense',
        category: 'Food',
        date: '2026-04-08',
      });

    const upsert = await request(app)
      .put('/api/budgets')
      .set('Authorization', `Bearer ${token}`)
      .send({ category: 'Food', month: '2026-04', limitAmount: 400 });
    expect(upsert.status).toBe(200);
    expect(upsert.body.data.budget.status).toBe('exceeded');
    expect(upsert.body.data.budget.percentage).toBe(112.5);

    const listBudgets = await request(app)
      .get('/api/budgets?month=2026-04')
      .set('Authorization', `Bearer ${token}`);
    expect(listBudgets.status).toBe(200);
    expect(listBudgets.body.data.summary.exceededCount).toBe(1);

    const dashboard = await request(app)
      .get('/api/dashboard/summary?month=2026-04')
      .set('Authorization', `Bearer ${token}`);
    expect(dashboard.status).toBe(200);
    expect(dashboard.body.data.summary.totalIncome).toBe(4000);
    expect(dashboard.body.data.summary.totalExpenses).toBe(450);
    expect(dashboard.body.data.summary.netSavings).toBe(3550);
    expect(dashboard.body.data.categoryBreakdown).toHaveLength(1);
    expect(dashboard.body.data.monthlyTrend).toHaveLength(6);
    expect(dashboard.body.data.budgetAlerts).toHaveLength(1);
  });
});
