import http from 'node:http';
import { createWhatsAppAdapter } from './adapters.js';
import { AutomationWorker } from './automation-worker.js';

const adapter = await createWhatsAppAdapter();
const worker = new AutomationWorker({ adapter });
worker.start(Number(process.env.WORKER_POLL_MS ?? 500));

const port = Number(process.env.WORKER_PORT ?? 8788);
const server = http.createServer((request, response) => {
  if (request.url === '/healthz') {
    response.writeHead(200, { 'content-type': 'application/json' });
    response.end(JSON.stringify({ ok: true, adapter: process.env.WHATSAPP_ADAPTER ?? 'demo', jobs: worker.stats() }));
    return;
  }
  response.writeHead(404).end();
});
server.listen(port, '127.0.0.1', () => console.info(`[worker] ready on http://127.0.0.1:${port} (${process.env.WHATSAPP_ADAPTER ?? 'demo'} mode)`));

async function shutdown() { server.close(); await worker.stop(); }
process.once('SIGINT', shutdown);
process.once('SIGTERM', shutdown);
