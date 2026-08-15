# Shera automation worker

Production-shaped messaging worker with safe local defaults. The included in-memory store is for proof-of-product use; replace `MemoryStore` with a durable Postgres/Redis implementation before horizontal scaling.

```bash
cd apps/worker
npm test
npm run demo
npm start                 # health: http://127.0.0.1:8788/healthz
```

The default adapter only logs and records simulated sends. Real WhatsApp is deliberately double-gated and dynamically loaded:

```bash
npm install
WHATSAPP_ADAPTER=baileys ALLOW_REAL_WHATSAPP=true WHATSAPP_AUTH_DIR=/secure/path npm start
```

Never commit the auth directory. Baileys is an unofficial WhatsApp Web client; account restrictions are possible. Obtain consent, honor opt-outs, rate-limit sends, and use Meta's official Cloud API for regulated or business-critical deployments.

Jobs support scheduled `runAt` timestamps, deterministic idempotency keys, exponential retries, multilingual templates, inbound language detection, STOP suppression, graceful shutdown, and health metrics. Only bind the health endpoint to a public interface behind authentication and TLS.
