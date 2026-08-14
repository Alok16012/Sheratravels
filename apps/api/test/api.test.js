import test from 'node:test';
import assert from 'node:assert/strict';

process.env.NODE_ENV = 'test';
const { server } = await import('../src/server.js');

test.before(() => new Promise(resolve => server.listen(0, '127.0.0.1', resolve)));
test.after(() => new Promise(resolve => server.close(resolve)));
const call = (path, options) => fetch(`http://127.0.0.1:${server.address().port}${path}`, options);

test('health reports demo mode', async () => {
  const response = await call('/health');
  assert.equal(response.status, 200);
  assert.equal((await response.json()).mode, 'demo');
});

test('lists leads and creates validated leads', async () => {
  assert.equal((await call('/api/leads')).status, 200);
  const invalid = await call('/api/leads', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: 'Test', phone: 'bad' }) });
  assert.equal(invalid.status, 422);
  const valid = await call('/api/leads', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: 'Test User', phone: '+919999999999' }) });
  assert.equal(valid.status, 201);
});

test('generates deterministic itinerary without secrets', async () => {
  const response = await call('/api/itineraries/generate', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ destination: 'Goa', days: 3, interests: ['food'] }) });
  const payload = await response.json();
  assert.equal(payload.data.itinerary.length, 3);
  assert.equal(payload.data.source, 'deterministic-demo');
});
