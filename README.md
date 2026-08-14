# Safar AI — Shera Travels Automation Platform

An AI-assisted travel operations product for qualifying WhatsApp leads, creating personalised itineraries, scheduling follow-ups and handing sensitive conversations to people.

The repository runs without paid services in demo mode. Gemini and Baileys are optional server-side integrations; credentials are never included in the web bundle.

## Product surfaces

- Responsive React web app with operations overview, multilingual inbox, journey builder and automation control.
- Node API for leads, conversations, messages, itinerary generation and automation rules.
- Automation worker with scheduling, idempotency, retry/backoff, opt-out suppression and language-aware templates.
- Supabase/Postgres migrations with tenant isolation and row-level security.
- Deterministic demo data and tests for all backend workflows.

## Run locally

Requires Node 20 or newer. Open three terminals:

```bash
npm install
npm run api
```

```bash
npm run worker
```

```bash
npm run dev
```

Open the Vite URL shown in the third terminal. The normal defaults are web `http://127.0.0.1:5173`, API `http://127.0.0.1:8787`, and worker health `http://127.0.0.1:8788/healthz`.

## Optional Gemini connection

Copy `apps/api/.env.example`, set `GEMINI_API_KEY`, and start the API with Node's environment-file support:

```bash
node --env-file=apps/api/.env apps/api/src/server.js
```

If Gemini is absent, rate-limited or unavailable, the API returns a deterministic itinerary so the workflow never breaks.

## Optional WhatsApp connection

The worker uses a simulated adapter by default. Real Baileys operation is deliberately double-gated:

```bash
cd apps/worker
npm install
WHATSAPP_ADAPTER=baileys \
ALLOW_REAL_WHATSAPP=true \
WHATSAPP_AUTH_DIR=/secure/non-repository/path \
npm start
```

Baileys is an unofficial WhatsApp Web client and can create account reliability or restriction risks. Meta's official WhatsApp Cloud API is recommended for commercial or regulated deployments.

## Verification

```bash
npm run build
npm run test:product
npx eslint src/App.jsx src/lib/productApi.js
```

## Production checklist

Before processing real customer data:

1. Apply the Supabase migrations and verify tenant RLS with separate test users.
2. Replace the in-memory API/worker stores with Postgres and a durable queue.
3. Use Supabase Auth or another server-verified identity provider; do not use the legacy localStorage authentication code.
4. Keep Gemini keys, Supabase service keys and WhatsApp session state in a secret manager.
5. Put the API and worker behind TLS, tenant authorization, audit logging and monitoring.
6. Obtain WhatsApp consent, enforce quiet hours and immediately honor STOP/opt-out requests.
7. Use licensed/open destination knowledge with recorded source URLs; do not describe retrieval-augmented generation as model training.

The older catalogue/admin pages remain in the repository for migration reference but are not reachable from the new product interface.
