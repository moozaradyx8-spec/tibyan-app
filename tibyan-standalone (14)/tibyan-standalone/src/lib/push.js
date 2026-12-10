// Standalone local browser notification & scheduling adapter (no Whacka push server)

const SCHEDULES_KEY = 'tibyan.push.schedules.v1'
const timers = new Map()

function loadSchedules() {
  try {
    const raw = localStorage.getItem(SCHEDULES_KEY)
    return raw ? JSON.parse(raw) : {}
  } catch {
    return {}
  }
}

function saveSchedules(map) {
  try {
    localStorage.setItem(SCHEDULES_KEY, JSON.stringify(map))
  } catch {
    /* ignore */
  }
}

function fireNotification(title, body) {
  if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return false
  try {
    new Notification(title || 'تبيان', {
      body: body || '',
      icon: '/icon-192.png',
    })
    return true
  } catch {
    return false
  }
}

export const push = {
  async requestPermission() {
    if (typeof Notification === 'undefined') return 'denied'
    if (Notification.permission === 'granted') return 'granted'
    return await Notification.requestPermission()
  },

  async subscribe() {
    return { ok: true, local: true }
  },

  async send(_target, { title, body } = {}) {
    const ok = fireNotification(title, body)
    return { ok, sent: ok ? 1 : 0 }
  },

  async schedule({ title, body, at, delayMs } = {}) {
    const id = `sched-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
    const targetMs = at ? new Date(at).getTime() : Date.now() + (Number(delayMs) || 60_000)
    const wait = Math.max(0, targetMs - Date.now())

    const schedules = loadSchedules()
    schedules[id] = { id, title, body, targetMs }
    saveSchedules(schedules)

    if (wait < 2_147_483_647) {
      const t = setTimeout(() => {
        fireNotification(title, body)
        const s = loadSchedules()
        delete s[id]
        saveSchedules(s)
        timers.delete(id)
      }, wait)
      timers.set(id, t)
    }

    return { id }
  },

  async cancelSchedule(id) {
    if (!id) return
    const t = timers.get(id)
    if (t) {
      clearTimeout(t)
      timers.delete(id)
    }
    const schedules = loadSchedules()
    delete schedules[id]
    saveSchedules(schedules)
  },
}
