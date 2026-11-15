import test from 'node:test';
import assert from 'node:assert/strict';
import { app } from '../src/app.js';

test('CloudLens Backend Foundation & Health Routes', async (t) => {
  let server;
  let baseUrl;

  // Start server on an ephemeral port bound explicitly to 127.0.0.1
  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      baseUrl = `http://127.0.0.1:${port}`;
      resolve();
    });
  });

  t.after(async () => {
    server.close();
    const { getPool, getDirectPool } = await import('../src/config/db.js');
    const p = getPool();
    if (p) await p.end();
    const dp = getDirectPool();
    if (dp) await dp.end();
  });

  await t.test('GET / returns operational message', async () => {
    const res = await fetch(`${baseUrl}/`);
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.version, '0.1.0');
    assert.ok(data.message.includes('CloudLens'));
  });

  await t.test('GET /api/v1/health returns health status and database diagnostic structure', async () => {
    const res = await fetch(`${baseUrl}/api/v1/health`);
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.status, 'ok');
    assert.equal(data.service, 'cloudlens-backend');
    assert.ok(data.database !== undefined);
    assert.equal(typeof data.database.connected, 'boolean');
  });

  await t.test('GET /api/v1/db-test returns structured database connection status', async () => {
    const res = await fetch(`${baseUrl}/api/v1/db-test`);
    // Status is 200 when connected to Neon, or 503 if DATABASE_URL is pending configuration
    assert.ok(res.status === 200 || res.status === 503 || res.status === 500);
    const data = await res.json();
    assert.ok(data.status === 'success' || data.status === 'error');
    assert.ok(data.message);
  });

  await t.test('GET /unknown-route returns standard 404 error envelope per API_SPEC.md', async () => {
    const res = await fetch(`${baseUrl}/unknown-endpoint-test-route`);
    assert.equal(res.status, 404);
    const data = await res.json();
    assert.equal(data.error.code, 'NOT_FOUND');
    assert.ok(data.error.requestId);
  });
});
