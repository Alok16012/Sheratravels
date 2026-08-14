# Shera Automation API

Zero-dependency Node 20+ demo API for leads, WhatsApp-style conversations, itineraries and automation rules. All state is in memory and resets on restart.

```bash
cd apps/api
cp .env.example .env   # optional; Node does not load this automatically
npm start
```

To load `.env` with Node 20: `node --env-file=.env src/server.js`. The API runs at `http://127.0.0.1:8787`; `GET /health` needs no authentication. Set `API_KEY` to protect `/api/*` with a bearer token. Never expose Gemini or WhatsApp credentials to browser code.

## Routes

- `GET /health`
- `GET|POST /api/leads`
- `GET /api/conversations`
- `GET|POST /api/conversations/:id/messages`
- `POST /api/itineraries/generate`
- `GET|POST /api/automations`
- `PATCH /api/automations/:id` with `{ "enabled": false }`

Outbound messages are deliberately marked `queued-demo`; connect a durable queue and a separate Baileys worker before production. Replace in-memory data with Postgres, add tenant-scoped authorization, encrypt WhatsApp session credentials, and add webhook signature verification before handling real customers.
