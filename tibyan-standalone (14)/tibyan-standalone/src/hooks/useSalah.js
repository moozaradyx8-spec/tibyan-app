import { useEffect, useMemo, useState } from 'react'
import {
  activeOath,
  clearOath,
  duePrayer,
  effectiveTimes,
  loadSalahSettings,
  markPrayerDone,
  prayerStatus,
  saveOath,
  saveSalahSettings,
  todayKey,
} from '../salah-times'

const listeners = new Set()

function emit() {
  listeners.forEach((fn) => {
    try {
      fn()
    } catch {
      /* ignore */
    }
  })
}

export function updateSalah(patch) {
  const next = saveSalahSettings(patch)
  emit()
  return next
}

/** إعدادات الصلاة + مواقيت اليوم + الصلاة القادمة + الصلاة المستحقة (للقفل) */
export function useSalah() {
  const [settings, setSettings] = useState(loadSalahSettings)
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const fn = () => setSettings(loadSalahSettings())
    listeners.add(fn)
    return () => listeners.delete(fn)
  }, [])

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 20000)
    return () => clearInterval(id)
  }, [])

  const day = todayKey(now)
  const minute = Math.floor(now.getTime() / 60000)
  const manualKey = JSON.stringify(settings.manualTimes || {})

  const times = useMemo(() => {
    if (!settings.enabled) return null
    return effectiveTimes(now, settings)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [day, settings.enabled, settings.lat, settings.lng, settings.method, settings.timeMode, manualKey])

  const status = useMemo(
    () => prayerStatus(times, now),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [times, minute],
  )

  const due = useMemo(
    () => duePrayer(settings, times, now),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [settings, times, minute],
  )

  const oath = activeOath(now)

  return {
    settings,
    times,
    status,
    due,
    oath,
    save: updateSalah,
    swear: (payload) => {
      const next = saveOath(payload)
      emit()
      return next
    },
    clearOath: () => {
      clearOath()
      emit()
    },
    /** «صليت الآن» — تُعلَّم الصلاة ويتبرّأ اليمين */
    fulfill: (prayerKey) => {
      if (prayerKey) markPrayerDone(prayerKey)
      clearOath()
      emit()
    },
  }
}
