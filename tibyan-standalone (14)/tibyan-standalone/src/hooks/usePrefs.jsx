import { createContext, useContext, useEffect, useState } from 'react'

const PREFS_KEY = 'tibyan.prefs.v1'

export const DHIKR_PRESETS = [
  'اذكر الله',
  'سبحان الله وبحمده، سبحان الله العظيم',
  'الحمد لله رب العالمين',
  'لا إله إلا الله وحده لا شريك له',
  'أستغفر الله العظيم وأتوب إليه',
  'اللهم صلِّ وسلِّم على نبينا محمد',
  'لا حول ولا قوة إلا بالله',
]

const DEFAULTS = {
  theme: 'dark', // 'dark' | 'light'
  fontScale: 1, // 0.85 | 1 | 1.15 | 1.3
  dhikrReminder: {
    enabled: false,
    intervalMinutes: 5,
    mode: 'rotate', // 'rotate' | 'custom'
    text: 'اذكر الله',
    sound: true,
    browserNotify: true,
  },
  prayerLockMode: 'sakina', // 'sakina' (خشوع وتأكيد مثل ختمة وسكينة) | 'camera' (تحدي الكاميرا)
}

function loadPrefs() {
  try {
    const raw = localStorage.getItem(PREFS_KEY)
    if (!raw) return DEFAULTS
    const parsed = JSON.parse(raw)
    return {
      ...DEFAULTS,
      ...parsed,
      dhikrReminder: {
        ...DEFAULTS.dhikrReminder,
        ...(parsed?.dhikrReminder || {}),
      },
    }
  } catch {
    return DEFAULTS
  }
}

const PrefsContext = createContext(null)

export function PrefsProvider({ children }) {
  const [prefs, setPrefs] = useState(loadPrefs)

  useEffect(() => {
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(prefs))
    } catch {
      /* ignore */
    }
  }, [prefs])

  // Apply theme & fontScale to <html>
  useEffect(() => {
    const root = document.documentElement
    root.setAttribute('data-theme', prefs.theme)
    root.style.setProperty('--font-scale', String(prefs.fontScale || 1))
    const meta = document.querySelector('meta[name="theme-color"]')
    if (meta) {
      meta.setAttribute('content', prefs.theme === 'light' ? '#faf7f0' : '#0a0908')
    }
  }, [prefs.theme, prefs.fontScale])

  const updatePrefs = (patch) => {
    setPrefs((prev) => ({
      ...prev,
      ...patch,
      dhikrReminder: patch.dhikrReminder
        ? { ...prev.dhikrReminder, ...patch.dhikrReminder }
        : prev.dhikrReminder,
    }))
  }

  const toggleTheme = () => {
    updatePrefs({ theme: prefs.theme === 'dark' ? 'light' : 'dark' })
  }

  const stepFont = (delta) => {
    const steps = [0.85, 1, 1.15, 1.3]
    const curIdx = steps.findIndex((s) => Math.abs(s - prefs.fontScale) < 0.05)
    const idx = curIdx >= 0 ? curIdx : 1
    const nextIdx = Math.max(0, Math.min(steps.length - 1, idx + delta))
    updatePrefs({ fontScale: steps[nextIdx] })
  }

  return (
    <PrefsContext.Provider value={{ prefs, updatePrefs, toggleTheme, stepFont }}>
      {children}
    </PrefsContext.Provider>
  )
}

export function usePrefs() {
  const ctx = useContext(PrefsContext)
  if (!ctx) throw new Error('usePrefs must be used inside PrefsProvider')
  return ctx
}
