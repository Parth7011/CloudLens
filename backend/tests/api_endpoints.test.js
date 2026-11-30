import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'http';
import { app } from '../src/app.js';
import { getPool } from '../src/config/db.js';

describe('CloudLens Real Backend Endpoints on Neon PostgreSQL', () => {
  let server;
  let baseUrl;
  let authToken;

  before(async () => {
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, resolve));
    const port = server.address().port;
    baseUrl = `http://127.0.0.1:${port}`;
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
    const pool = getPool();
    if (pool) await pool.end();
  });

  test('POST /api/v1/auth/login logs in demo user and returns JWT', async () => {
    const res = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'demo@cloudlens.local',
        password: process.env.DEMO_USER_PASSWORD || 'DemoCloudLens#2026!'
      })
    });

    assert.equal(res.status, 200);
    const body = await res.json();
    assert.ok(body.token);
    assert.equal(body.user.email, 'demo@cloudlens.local');
    assert.equal(body.user.displayName, 'Alex Morgan');
    assert.ok(Array.isArray(body.cloudAccounts));
    assert.equal(body.cloudAccounts[0].is_demo, true);
    authToken = body.token;
  });

  test('GET /api/v1/auth/me verifies Bearer token and returns profile', async () => {
    const res = await fetch(`${baseUrl}/api/v1/auth/me`, {
      headers: { Authorization: `Bearer ${authToken}` }
    });

    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.user.email, 'demo@cloudlens.local');
    assert.equal(body.user.displayName, 'Alex Morgan');
  });

  test('GET /api/v1/overview returns live KPIs from 66,427 rows in Neon', async () => {
    const res = await fetch(`${baseUrl}/api/v1/overview`, {
      headers: { Authorization: `Bearer ${authToken}` }
    });

    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.currency, 'USD');
    assert.equal(body.isDemo, true);
    assert.ok(body.totalSpend > 0);
    assert.ok(Array.isArray(body.topServices));
    assert.ok(body.topServices.length > 0);
    assert.ok(Array.isArray(body.dailyTrend));
    assert.equal(body.selectedMonth, '2026-11');
    assert.equal(body.meta.totalRecords, 126548);
    assert.equal(body.meta.lifetimeSpend, 1798711.79);
  });

  test('GET /api/v1/costs returns paginated records with filters', async () => {
    const res = await fetch(`${baseUrl}/api/v1/costs?page=1&limit=10&service=EC2`, {
      headers: { Authorization: `Bearer ${authToken}` }
    });

    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.data.length, 10);
    assert.equal(body.data[0].service, 'EC2');
    assert.ok(body.pagination.total > 1000);
  });

  test('GET /api/v1/costs/trends returns time-series trends', async () => {
    const res = await fetch(`${baseUrl}/api/v1/costs/trends?granularity=monthly`, {
      headers: { Authorization: `Bearer ${authToken}` }
    });

    assert.equal(res.status, 200);
    const body = await res.json();
    assert.ok(Array.isArray(body.trends));
    assert.ok(body.trends.length >= 18); // 18 months in dataset
  });

  test('GET /api/v1/anomalies returns detected spend spikes', async () => {
    const res = await fetch(`${baseUrl}/api/v1/anomalies`, {
      headers: { Authorization: `Bearer ${authToken}` }
    });

    assert.equal(res.status, 200);
    const body = await res.json();
    assert.ok(Array.isArray(body.data));
    assert.ok(body.data.length > 0);
  });

  test('GET /api/v1/budgets returns budgets with live utilization', async () => {
    const res = await fetch(`${baseUrl}/api/v1/budgets`, {
      headers: { Authorization: `Bearer ${authToken}` }
    });

    assert.equal(res.status, 200);
    const body = await res.json();
    assert.ok(Array.isArray(body.data));
    assert.ok(body.data.length > 0);
  });

  test('GET /api/v1/recommendations returns dataset optimization insights', async () => {
    const res = await fetch(`${baseUrl}/api/v1/recommendations`, {
      headers: { Authorization: `Bearer ${authToken}` }
    });

    assert.equal(res.status, 200);
    const body = await res.json();
    assert.ok(Array.isArray(body.data));
    assert.ok(body.summary.totalPotentialMonthlySavings > 0);
  });
});
