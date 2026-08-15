import { detectLanguage, localize } from './language.js';
import { MemoryStore, normalizeRecipient } from './store.js';

const STOP_WORDS = /^(?:stop|unsubscribe|cancel|end|quit|बंद|रोकें)$/iu;

export class AutomationWorker {
  constructor({ adapter, store = new MemoryStore(), clock = () => Date.now(), logger = console, maxAttempts = 3, baseDelayMs = 1_000 } = {}) {
    if (!adapter) throw new TypeError('adapter is required');
    Object.assign(this, { adapter, store, clock, logger, maxAttempts, baseDelayMs });
    this.timer = null;
  }

  enqueue(input) {
    if (!input?.to || !input?.text) throw new TypeError('to and text are required');
    const now = this.clock();
    const key = input.idempotencyKey ?? `${normalizeRecipient(input.to)}:${input.campaignId ?? 'message'}:${input.text}`;
    const id = crypto.randomUUID();
    const claimed = this.store.claimKey(key, id);
    if (claimed !== id) return this.store.get(claimed);
    const job = { id, key, to: normalizeRecipient(input.to), text: input.text, language: input.language ?? detectLanguage(input.text), status: 'queued', attempts: 0, runAt: input.runAt ? new Date(input.runAt).getTime() : now, createdAt: now };
    this.store.save(job);
    return job;
  }

  enqueueItinerary({ to, name = 'Traveller', language = 'en', itineraryUrl, runAt, idempotencyKey }) {
    const text = `${localize('itinerary_ready', language, { name })}${itineraryUrl ? `\n${itineraryUrl}` : ''}`;
    return this.enqueue({ to, text, language, runAt, idempotencyKey, campaignId: 'itinerary' });
  }

  receiveInbound({ from, text }) {
    if (STOP_WORDS.test(String(text).trim())) { this.store.optOut(from); return { action: 'opted_out' }; }
    return { action: 'received', language: detectLanguage(text) };
  }

  async tick() {
    const now = this.clock();
    const due = this.store.list().filter((job) => job.status === 'queued' && job.runAt <= now).sort((a, b) => a.runAt - b.runAt);
    for (const job of due) await this.#process(job);
    return due.length;
  }

  async #process(job) {
    if (this.store.isOptedOut(job.to)) { this.store.save({ ...job, status: 'suppressed', reason: 'recipient_opted_out', finishedAt: this.clock() }); return; }
    const active = { ...job, status: 'processing', attempts: job.attempts + 1 };
    this.store.save(active);
    try {
      const receipt = await this.adapter.send({ to: job.to, text: job.text, language: job.language });
      this.store.save({ ...active, status: 'sent', receipt, finishedAt: this.clock() });
    } catch (error) {
      const terminal = active.attempts >= this.maxAttempts;
      this.store.save({ ...active, status: terminal ? 'failed' : 'queued', error: error.message, runAt: terminal ? active.runAt : this.clock() + this.baseDelayMs * 2 ** (active.attempts - 1), finishedAt: terminal ? this.clock() : undefined });
      this.logger.warn?.('[worker] delivery failed', { jobId: job.id, attempt: active.attempts, terminal });
    }
  }

  start(intervalMs = 500) { if (!this.timer) this.timer = setInterval(() => this.tick().catch((error) => this.logger.error?.(error)), intervalMs); this.timer.unref?.(); }
  async stop() { if (this.timer) clearInterval(this.timer); this.timer = null; await this.adapter.close?.(); }
  stats() { return this.store.list().reduce((out, job) => ({ ...out, [job.status]: (out[job.status] ?? 0) + 1 }), {}); }
}
