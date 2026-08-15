export const leads = [
  { id: 'lead_1', name: 'Aarav Mehta', phone: '+919876543210', language: 'hi', status: 'qualified', score: 92, destination: 'Kashmir', createdAt: '2026-08-14T09:00:00.000Z' },
  { id: 'lead_2', name: 'Sara Khan', phone: '+971501234567', language: 'en', status: 'new', score: 78, destination: 'Umrah', createdAt: '2026-08-14T10:30:00.000Z' },
  { id: 'lead_3', name: 'Rohan Das', phone: '+919812345678', language: 'bn', status: 'nurturing', score: 64, destination: 'Bali', createdAt: '2026-08-14T12:00:00.000Z' }
];

export const conversations = [
  { id: 'conv_1', leadId: 'lead_1', channel: 'whatsapp', status: 'open', unread: 1, updatedAt: '2026-08-15T06:15:00.000Z' },
  { id: 'conv_2', leadId: 'lead_2', channel: 'whatsapp', status: 'open', unread: 0, updatedAt: '2026-08-15T05:10:00.000Z' }
];

export const messages = [
  { id: 'msg_1', conversationId: 'conv_1', direction: 'inbound', text: 'हमें अक्टूबर में 5 दिन की कश्मीर यात्रा चाहिए।', language: 'hi', status: 'read', createdAt: '2026-08-15T06:15:00.000Z' },
  { id: 'msg_2', conversationId: 'conv_2', direction: 'outbound', text: 'I can prepare an Umrah itinerary for your preferred dates.', language: 'en', status: 'delivered', createdAt: '2026-08-15T05:10:00.000Z' }
];

export const automations = [
  { id: 'auto_1', name: 'New lead welcome', trigger: 'lead.created', action: 'send_whatsapp', enabled: true, delayMinutes: 0 },
  { id: 'auto_2', name: 'Quote follow-up', trigger: 'itinerary.created', action: 'schedule_whatsapp', enabled: true, delayMinutes: 1440 },
  { id: 'auto_3', name: 'Departure reminder', trigger: 'trip.upcoming', action: 'send_whatsapp', enabled: true, delayMinutes: 0 }
];
