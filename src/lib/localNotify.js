// إشعارات الأندرويد المحلية في الخلفية (تعمل حتى عند إغلاق التطبيق أو قفل الشاشة)
// تعتمد على @capacitor/local-notifications داخل تطبيق الأندرويد ولا تؤثر على الويب

const DHIKR_IDS = Array.from({ length: 24 }, (_, i) => ({ id: 2001 + i }))

export function getLocalNotifications() {
  try {
    if (typeof window === 'undefined') return null
    if (!window.Capacitor?.isNativePlatform?.()) return null
    return window.Capacitor?.Plugins?.LocalNotifications || null
  } catch {
    return null
  }
}

export async function syncNativeDhikrReminders({
  enabled,
  intervalMinutes,
  mode,
  text,
  presets = [],
}) {
  const ln = getLocalNotifications()
  if (!ln) return

  try {
    await ln.cancel({ notifications: DHIKR_IDS })
  } catch {
    /* ignore */
  }

  if (!enabled) return

  try {
    const perm = await ln.requestPermissions()
    if (perm?.display && perm.display !== 'granted') return
  } catch {
    /* continue */
  }

  const mins = Math.max(1, Number(intervalMinutes) || 15)
  const now = Date.now()
  const notifications = []

  for (let i = 0; i < 24; i++) {
    const body =
      mode === 'custom' && text?.trim()
        ? text.trim()
        : presets[i % Math.max(1, presets.length)] || 'سبحان الله وبحمده، سبحان الله العظيم'

    notifications.push({
      id: 2001 + i,
      title: 'تذكير من تبيان',
      body,
      schedule: {
        at: new Date(now + (i + 1) * mins * 60 * 1000),
        allowWhileIdle: true,
      },
    })
  }

  try {
    await ln.schedule({ notifications })
  } catch {
    /* ignore */
  }
}

export async function sendNativeTestNotification(body) {
  const ln = getLocalNotifications()
  if (!ln) return
  try {
    const perm = await ln.requestPermissions()
    if (perm?.display && perm.display !== 'granted') return
    await ln.schedule({
      notifications: [
        {
          id: 2099,
          title: 'تذكير من تبيان',
          body: body || 'سبحان الله وبحمده، سبحان الله العظيم',
          schedule: { at: new Date(Date.now() + 1500), allowWhileIdle: true },
        },
      ],
    })
  } catch {
    /* ignore */
  }
}
