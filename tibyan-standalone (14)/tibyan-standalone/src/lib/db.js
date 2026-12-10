// Standalone database client backed by your own server (/api/data)
// with automatic localStorage fallback for offline resilience.

const API_BASE = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_BASE) || ''
const DEVICE_KEY = 'tibyan.device.uid.v1'
const LOCAL_PREFIX = 'tibyan.db.v1.'

function getDeviceId() {
  try {
    let id = localStorage.getItem(DEVICE_KEY)
    if (!id) {
      id = typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : `dev-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
      localStorage.setItem(DEVICE_KEY, id)
    }
    return id
  } catch {
    return 'default'
  }
}

function readLocalCollection(col) {
  try {
    const raw = localStorage.getItem(LOCAL_PREFIX + col)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function writeLocalCollection(col, rows) {
  try {
    localStorage.setItem(LOCAL_PREFIX + col, JSON.stringify(rows))
  } catch {
    /* ignore storage quota errors */
  }
}

function sortRows(rows, order) {
  if (!order) return rows
  const desc = order.startsWith('-')
  const field = desc ? order.slice(1) : order
  return [...rows].sort((a, b) => {
    const av = a?.[field] ?? ''
    const bv = b?.[field] ?? ''
    if (av < bv) return desc ? 1 : -1
    if (av > bv) return desc ? -1 : 1
    return 0
  })
}

function matchFilter(row, filter) {
  if (!filter || typeof filter !== 'object') return true
  for (const [k, v] of Object.entries(filter)) {
    if (v !== undefined && row?.[k] !== v) return false
  }
  return true
}

function headers() {
  return {
    'Content-Type': 'application/json',
    'X-User-Id': getDeviceId(),
  }
}

export const db = {
  async get(collection, id) {
    try {
      const res = await fetch(`${API_BASE}/api/data/${encodeURIComponent(collection)}/${encodeURIComponent(id)}`, {
        headers: headers(),
      })
      if (res.status === 404) return null
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const row = await res.json()
      // Cache locally
      const rows = readLocalCollection(collection)
      const idx = rows.findIndex((r) => r.id === id)
      if (idx >= 0) rows[idx] = row
      else rows.push(row)
      writeLocalCollection(collection, rows)
      return row
    } catch {
      const rows = readLocalCollection(collection)
      return rows.find((r) => r.id === id) || null
    }
  },

  async select(collection, filter = {}, options = {}) {
    try {
      const qs = new URLSearchParams()
      if (options.order) qs.set('order', options.order)
      const query = qs.toString() ? `?${qs.toString()}` : ''
      const res = await fetch(`${API_BASE}/api/data/${encodeURIComponent(collection)}${query}`, {
        headers: headers(),
      })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const rows = await res.json()
      if (Array.isArray(rows)) {
        writeLocalCollection(collection, rows)
        return sortRows(rows.filter((r) => matchFilter(r, filter)), options.order)
      }
      return []
    } catch {
      const rows = readLocalCollection(collection)
      return sortRows(rows.filter((r) => matchFilter(r, filter)), options.order)
    }
  },

  async insert(collection, doc) {
    const now = new Date().toISOString()
    const temp = {
      id: doc?.id || (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `row-${Date.now()}`),
      createdAt: now,
      updatedAt: now,
      ...doc,
    }
    try {
      const res = await fetch(`${API_BASE}/api/data/${encodeURIComponent(collection)}`, {
        method: 'POST',
        headers: headers(),
        body: JSON.stringify(temp),
      })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const saved = await res.json()
      const rows = readLocalCollection(collection)
      rows.push(saved)
      writeLocalCollection(collection, rows)
      return saved
    } catch {
      const rows = readLocalCollection(collection)
      rows.push(temp)
      writeLocalCollection(collection, rows)
      return temp
    }
  },

  async upsert(collection, patch, id) {
    const now = new Date().toISOString()
    try {
      const res = await fetch(`${API_BASE}/api/data/${encodeURIComponent(collection)}/${encodeURIComponent(id)}`, {
        method: 'PUT',
        headers: headers(),
        body: JSON.stringify(patch),
      })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const saved = await res.json()
      const rows = readLocalCollection(collection)
      const idx = rows.findIndex((r) => r.id === id)
      if (idx >= 0) rows[idx] = saved
      else rows.push(saved)
      writeLocalCollection(collection, rows)
      return saved
    } catch {
      const rows = readLocalCollection(collection)
      const idx = rows.findIndex((r) => r.id === id)
      const next = idx >= 0
        ? { ...rows[idx], ...patch, id, updatedAt: now }
        : { id, createdAt: now, updatedAt: now, ...patch }
      if (idx >= 0) rows[idx] = next
      else rows.push(next)
      writeLocalCollection(collection, rows)
      return next
    }
  },

  async delete(collection, id) {
    try {
      const res = await fetch(`${API_BASE}/api/data/${encodeURIComponent(collection)}/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: headers(),
      })
      if (!res.ok && res.status !== 404) throw new Error(`HTTP ${res.status}`)
    } catch {
      /* remove locally anyway */
    }
    const rows = readLocalCollection(collection).filter((r) => r.id !== id)
    writeLocalCollection(collection, rows)
    return { deleted: true, id }
  },
}
