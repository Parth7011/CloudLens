import test from 'node:test';
import assert from 'node:assert/strict';
import { app } from '../src/app.js';

test('CloudLens Backend Base Routes', async (t) => {
  let server;
  let baseUrl;

  // Start server on an ephemeral port
  await new Promise((resolve) => {
    server = app.listen(0, () => {
      const { port } = server.address();
      baseUrl = `http://localhost:${port}`;
      resolve();
    });
  });

  t.after(() => {
    server.close();
  });

  await t.test('GET / returns operational message', async () => {
    const res = await fetch(`${baseUrl}/`);
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.version, '0.1.0');
    assert.ok(data.message.includes('CloudLens API'));
  });

  await t.test('GET /api/v1/health returns health status', async () => {
    const res = await fetch(`${baseUrl}/api/v1/health`);
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.status, 'ok');
    assert.equal(data.service, 'cloudlens-backend');
    assert.ok(data.database !== undefined);
  });

  await t.test('GET /api/v1/overview returns financial KPIs', async () => {
    const res = await fetch(`${baseUrl}/api/v1/overview`);
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.currency, 'USD');
    assert.ok(data.totalCost > 0);
    assert.ok(Array.isArray(data.topServices));
  });

  await t.test('GET /unknown-route returns standard 404 error envelope', async () => {
    const res = await fetch(`${baseUrl}/unknown-endpoint-xyz`);
    assert.equal(res.status, 404);
    const data = await res.json();
    assert.equal(data.error.code, 'NOT_FOUND');
    assert.ok(data.error.requestId);
  });
});
