export class MemoryStore {
  #jobs = new Map();
  #idempotency = new Map();
  #optedOut = new Set();

  save(job) { this.#jobs.set(job.id, structuredClone(job)); }
  get(id) { const value = this.#jobs.get(id); return value && structuredClone(value); }
  list() { return [...this.#jobs.values()].map((job) => structuredClone(job)); }
  claimKey(key, jobId) {
    if (this.#idempotency.has(key)) return this.#idempotency.get(key);
    this.#idempotency.set(key, jobId);
    return jobId;
  }
  optOut(recipient) { this.#optedOut.add(normalizeRecipient(recipient)); }
  optIn(recipient) { this.#optedOut.delete(normalizeRecipient(recipient)); }
  isOptedOut(recipient) { return this.#optedOut.has(normalizeRecipient(recipient)); }
}

export function normalizeRecipient(value) {
  return String(value).replace(/\D/g, '');
}
