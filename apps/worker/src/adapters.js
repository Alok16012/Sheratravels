export class DemoWhatsAppAdapter {
  constructor({ logger = console } = {}) { this.logger = logger; this.sent = []; }
  async send(message) {
    const receipt = { id: `demo_${crypto.randomUUID()}`, at: new Date().toISOString(), ...message };
    this.sent.push(receipt);
    this.logger.info?.('[demo-whatsapp] simulated send', { to: message.to, language: message.language });
    return receipt;
  }
  async close() {}
}

export async function createWhatsAppAdapter({ env = process.env, logger = console } = {}) {
  if (env.WHATSAPP_ADAPTER !== 'baileys') return new DemoWhatsAppAdapter({ logger });
  if (env.ALLOW_REAL_WHATSAPP !== 'true') {
    throw new Error('Baileys is gated: set ALLOW_REAL_WHATSAPP=true only in an approved environment');
  }
  let baileys;
  try { baileys = await import('@whiskeysockets/baileys'); }
  catch { throw new Error('Baileys adapter requested but optional package is not installed'); }
  if (!env.WHATSAPP_AUTH_DIR) throw new Error('WHATSAPP_AUTH_DIR is required for Baileys');
  const { state, saveCreds } = await baileys.useMultiFileAuthState(env.WHATSAPP_AUTH_DIR);
  const socket = baileys.default({ auth: state, printQRInTerminal: env.WHATSAPP_PRINT_QR === 'true' });
  socket.ev.on('creds.update', saveCreds);
  return {
    async send(message) {
      const jid = `${String(message.to).replace(/\D/g, '')}@s.whatsapp.net`;
      const result = await socket.sendMessage(jid, { text: message.text });
      return { id: result.key.id, at: new Date().toISOString(), to: message.to };
    },
    async close() { socket.end?.(new Error('worker shutdown')); },
  };
}
