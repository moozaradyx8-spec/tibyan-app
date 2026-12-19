// Standalone HTTP helper: fetches public CORS APIs directly, falling back to /api/proxy

const API_BASE = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_BASE) || ''

export const http = {
  async getJSON(url) {
    try {
      const res = await fetch(url)
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      return await res.json()
    } catch {
      const proxyRes = await fetch(`${API_BASE}/api/proxy?url=${encodeURIComponent(url)}`)
      if (!proxyRes.ok) {
        const err = new Error(`HTTP ${proxyRes.status}`)
        err.code = proxyRes.status === 429 ? 'RATE_LIMITED' : 'NETWORK'
        throw err
      }
      return await proxyRes.json()
    }
  },
}
