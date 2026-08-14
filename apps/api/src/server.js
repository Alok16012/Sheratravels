import http from 'node:http';
import crypto from 'node:crypto';
import { leads, conversations, messages, automations } from './data.js';

const env = process.env;
const port = Number(env.PORT || 8787);
const host = env.HOST || '127.0.0.1';
const startedAt = Date.now();
const allowedOrigins = new Set((env.CORS_ORIGINS || 'http://127.0.0.1:5173,http://127.0.0.1:5174,http://localhost:5173,http://localhost:5174').split(',').map(v => v.trim()).filter(Boolean));
const rate = new Map();

function json(res, status, body, extra = {}) {
  const payload = JSON.stringify(body);
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'content-length': Buffer.byteLength(payload), 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer', ...extra });
  res.end(payload);
}

function fail(res, status, code, message) { json(res, status, { error: { code, message } }); }

function cors(req, res) {
  const origin = req.headers.origin;
  if (!origin) return true;
  if (!allowedOrigins.has(origin)) { fail(res, 403, 'ORIGIN_FORBIDDEN', 'Origin is not allowed'); return false; }
  res.setHeader('access-control-allow-origin', origin);
  res.setHeader('vary', 'Origin');
  res.setHeader('access-control-allow-methods', 'GET,POST,PATCH,OPTIONS');
  res.setHeader('access-control-allow-headers', 'Content-Type,Authorization,Idempotency-Key');
  return true;
}

function authorized(req) {
  if (!env.API_KEY) return true;
  const supplied = req.headers.authorization?.replace(/^Bearer\s+/i, '') || '';
  const a = Buffer.from(supplied), b = Buffer.from(env.API_KEY);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function rateLimited(req) {
  const key = req.socket.remoteAddress || 'unknown';
  const now = Date.now();
  const entry = rate.get(key) || { start: now, count: 0 };
  if (now - entry.start > 60_000) { entry.start = now; entry.count = 0; }
  entry.count += 1; rate.set(key, entry);
  return entry.count > 120;
}

async function body(req) {
  let raw = '';
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > 100_000) throw Object.assign(new Error('Payload too large'), { status: 413 });
  }
  try { return raw ? JSON.parse(raw) : {}; } catch { throw Object.assign(new Error('Invalid JSON'), { status: 400 }); }
}

const clean = (value, max = 200) => typeof value === 'string' ? value.trim().slice(0, max) : '';
const id = prefix => `${prefix}_${crypto.randomUUID()}`;

function fallbackItinerary(input) {
  const destination = clean(input.destination, 80) || 'Kashmir';
  const days = Math.min(14, Math.max(1, Number(input.days) || 5));
  const interests = Array.isArray(input.interests) ? input.interests.map(v => clean(v, 30)).filter(Boolean).slice(0, 5) : ['culture', 'nature'];
  return {
    title: `${days}-day ${destination} escape`, destination, days, currency: 'INR', estimatedTotal: days * 8500,
    summary: `A balanced ${destination} journey shaped around ${interests.join(', ')}.`,
    itinerary: Array.from({ length: days }, (_, index) => ({ day: index + 1, title: index === 0 ? `Arrive in ${destination}` : index === days - 1 ? 'Leisure and departure' : `${interests[index % interests.length]} experience`, morning: index === 0 ? 'Hotel transfer and check-in' : 'Guided local discovery', afternoon: 'Regional lunch and signature attraction', evening: 'Free time and local dinner' })),
    source: 'deterministic-demo'
  };
}

async function generateWithGemini(input) {
  if (!env.GEMINI_API_KEY) return fallbackItinerary(input);
  const model = encodeURIComponent(env.GEMINI_MODEL || 'gemini-2.0-flash');
  const prompt = `Return only JSON with title, destination, days, currency, estimatedTotal, summary, itinerary (array of day,title,morning,afternoon,evening). Travel request: ${JSON.stringify(input).slice(0, 4000)}`;
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(env.GEMINI_API_KEY)}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { responseMimeType: 'application/json', temperature: 0.3 } }), signal: AbortSignal.timeout(12_000) });
  if (!response.ok) throw new Error(`Gemini returned ${response.status}`);
  const result = await response.json();
  return { ...JSON.parse(result.candidates?.[0]?.content?.parts?.[0]?.text || '{}'), source: 'gemini' };
}

export const server = http.createServer(async (req, res) => {
  const requestId = crypto.randomUUID();
  res.setHeader('x-request-id', requestId);
  if (!cors(req, res)) return;
  if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }
  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  if (url.pathname === '/health') return json(res, 200, { status: 'ok', mode: env.GEMINI_API_KEY ? 'connected' : 'demo', uptimeSeconds: Math.floor((Date.now() - startedAt) / 1000) });
  if (!url.pathname.startsWith('/api/')) return fail(res, 404, 'NOT_FOUND', 'Route not found');
  if (!authorized(req)) return fail(res, 401, 'UNAUTHORIZED', 'Valid bearer token required');
  if (rateLimited(req)) return fail(res, 429, 'RATE_LIMITED', 'Try again shortly');

  try {
    if (req.method === 'GET' && url.pathname === '/api/leads') return json(res, 200, { data: leads });
    if (req.method === 'POST' && url.pathname === '/api/leads') {
      const input = await body(req); const name = clean(input.name, 80); const phone = clean(input.phone, 24);
      if (!name || !/^\+?[0-9]{8,15}$/.test(phone)) return fail(res, 422, 'VALIDATION_ERROR', 'Valid name and phone are required');
      const lead = { id: id('lead'), name, phone, language: clean(input.language, 10) || 'en', status: 'new', score: 50, destination: clean(input.destination, 80), createdAt: new Date().toISOString() };
      leads.unshift(lead); return json(res, 201, { data: lead });
    }
    if (req.method === 'GET' && url.pathname === '/api/conversations') return json(res, 200, { data: conversations.map(c => ({ ...c, lead: leads.find(l => l.id === c.leadId) })) });
    const match = url.pathname.match(/^\/api\/conversations\/([^/]+)\/messages$/);
    if (match && req.method === 'GET') return json(res, 200, { data: messages.filter(m => m.conversationId === match[1]) });
    if (match && req.method === 'POST') {
      if (!conversations.some(c => c.id === match[1])) return fail(res, 404, 'NOT_FOUND', 'Conversation not found');
      const input = await body(req); const text = clean(input.text, 2000);
      if (!text) return fail(res, 422, 'VALIDATION_ERROR', 'Message text is required');
      const message = { id: id('msg'), conversationId: match[1], direction: 'outbound', text, language: clean(input.language, 10) || 'en', status: 'queued-demo', createdAt: new Date().toISOString() };
      messages.push(message); return json(res, 202, { data: message, simulated: true });
    }
    if (req.method === 'POST' && url.pathname === '/api/itineraries/generate') {
      const input = await body(req); let itinerary;
      try { itinerary = await generateWithGemini(input); } catch (error) { itinerary = { ...fallbackItinerary(input), fallbackReason: error.message }; }
      return json(res, 200, { data: { id: id('itin'), ...itinerary, createdAt: new Date().toISOString() } });
    }
    if (req.method === 'GET' && url.pathname === '/api/automations') return json(res, 200, { data: automations });
    if (req.method === 'POST' && url.pathname === '/api/automations') {
      const input = await body(req); const name = clean(input.name, 100);
      if (!name) return fail(res, 422, 'VALIDATION_ERROR', 'Automation name is required');
      const automation = { id: id('auto'), name, trigger: clean(input.trigger, 50) || 'manual', action: clean(input.action, 50) || 'send_whatsapp', enabled: input.enabled !== false, delayMinutes: Math.max(0, Number(input.delayMinutes) || 0) };
      automations.push(automation); return json(res, 201, { data: automation });
    }
    const autoMatch = url.pathname.match(/^\/api\/automations\/([^/]+)$/);
    if (autoMatch && req.method === 'PATCH') {
      const automation = automations.find(a => a.id === autoMatch[1]); if (!automation) return fail(res, 404, 'NOT_FOUND', 'Automation not found');
      const input = await body(req); if (typeof input.enabled === 'boolean') automation.enabled = input.enabled;
      return json(res, 200, { data: automation });
    }
    return fail(res, 404, 'NOT_FOUND', 'Route not found');
  } catch (error) { return fail(res, error.status || 500, error.status ? 'BAD_REQUEST' : 'INTERNAL_ERROR', error.status ? error.message : 'Unexpected server error'); }
});

if (process.env.NODE_ENV !== 'test') server.listen(port, host, () => console.log(`Shera API listening on http://${host}:${port}`));
