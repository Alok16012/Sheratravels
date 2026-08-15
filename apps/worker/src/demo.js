import { DemoWhatsAppAdapter } from './adapters.js';
import { AutomationWorker } from './automation-worker.js';

const adapter = new DemoWhatsAppAdapter();
const worker = new AutomationWorker({ adapter });
worker.enqueueItinerary({ to: '+91 98765 43210', name: 'Aarav', language: 'hi', itineraryUrl: 'https://example.test/itinerary/demo' });
worker.enqueue({ to: '+971 50 123 4567', text: 'Your resort reminder is scheduled for tomorrow.', idempotencyKey: 'demo-reminder-1' });
await worker.tick();
console.log(JSON.stringify({ stats: worker.stats(), receipts: adapter.sent }, null, 2));
