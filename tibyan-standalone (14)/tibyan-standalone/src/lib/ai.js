// Standalone AI client backed by your own server (/api/ai/chat)

const API_BASE = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_BASE) || ''

async function callAi(payload) {
  const res = await fetch(`${API_BASE}/api/ai/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    const err = new Error(data.error || `HTTP ${res.status}`)
    err.say = data.say || data.error || 'تعذّر الاتصال بخادم الذكاء الاصطناعي.'
    throw err
  }
  return { text: data.text || '' }
}

export const ai = {
  async chat({ system, messages }) {
    return callAi({ system, messages })
  },

  async run(prompt, system) {
    return callAi({
      system,
      messages: [{ role: 'user', content: prompt }],
    })
  },
}
