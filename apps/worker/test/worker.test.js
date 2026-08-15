import test from 'node:test';
import assert from 'node:assert/strict';
import { AutomationWorker } from '../src/automation-worker.js';
import { DemoWhatsAppAdapter } from '../src/adapters.js';
import { detectLanguage } from '../src/language.js';

test('detects supported languages', () => {
  assert.equal(detectLanguage('नमस्ते, मुझे यात्रा चाहिए'), 'hi');
  assert.equal(detectLanguage('Bonjour, je voudrais réserver'), 'fr');
  assert.equal(detectLanguage('Hello there'), 'en');
});

test('deduplicates, sends due work, and honors opt-out', async () => {
  let now = 100;
  const adapter = new DemoWhatsAppAdapter({ logger: { info() {} } });
  const worker = new AutomationWorker({ adapter, clock: () => now });
  const first = worker.enqueue({ to: '+91 99999 00000', text: 'Hello', idempotencyKey: 'lead-1' });
  const duplicate = worker.enqueue({ to: '+91 99999 00000', text: 'Hello', idempotencyKey: 'lead-1' });
  assert.equal(first.id, duplicate.id);
  worker.receiveInbound({ from: '+91 88888 00000', text: 'STOP' });
  worker.enqueue({ to: '+91 88888 00000', text: 'Do not send me' });
  await worker.tick();
  assert.equal(adapter.sent.length, 1);
  assert.deepEqual(worker.stats(), { sent: 1, suppressed: 1 });
});

test('retries with exponential backoff then succeeds', async () => {
  let now = 1_000;
  let calls = 0;
  const adapter = { async send() { if (calls++ === 0) throw new Error('temporary'); return { id: 'ok' }; } };
  const worker = new AutomationWorker({ adapter, clock: () => now, baseDelayMs: 50, logger: { warn() {} } });
  const job = worker.enqueue({ to: '1234567890', text: 'Reminder' });
  await worker.tick();
  assert.equal(worker.store.get(job.id).status, 'queued');
  now += 49;
  assert.equal(await worker.tick(), 0);
  now += 1;
  await worker.tick();
  assert.equal(worker.store.get(job.id).status, 'sent');
  assert.equal(worker.store.get(job.id).attempts, 2);
});
