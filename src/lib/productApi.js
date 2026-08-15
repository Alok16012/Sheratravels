const API_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8787'

async function request(path, options = {}) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 5000)
  try {
    const response = await fetch(`${API_URL}${path}`, {
      ...options,
      headers: { 'Content-Type': 'application/json', ...options.headers },
      signal: controller.signal,
    })
    if (!response.ok) throw new Error(`API request failed (${response.status})`)
    return await response.json()
  } finally {
    clearTimeout(timer)
  }
}

export const productApi = {
  health: () => request('/health'),
  sendMessage: ({ body, language }) => request('/api/conversations/conv_1/messages', { method: 'POST', body: JSON.stringify({ text: body, language }) }),
  generateItinerary: (payload) => request('/api/itineraries/generate', { method: 'POST', body: JSON.stringify(payload) }),
  listAutomations: () => request('/api/automations'),
}
