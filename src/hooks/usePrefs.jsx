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

export const FONT_FAMILIES = [
  { id: 'naskh', label: 'خط النسخ', css: "'Noto Naskh Arabic', 'Amiri', 'Tajawal', serif" },
  { id: 'ruqah', label: 'خط الرقعة', css: "'Aref Ruqaa', 'Amiri', serif" },
  { id: 'kufi', label: 'خط كوفي', css: "'Reem Kufi', 'Tajawal', sans-serif" },
  { id: 'cairo', label: 'خط حديث', css: "'Cairo', 'Tajawal', sans-serif" },
]

const DEFAULTS = {
  theme: 'light', // 'dark' | 'light'
  fontScale: 1, // 0.85 | 1 | 1.15 | 1.3
  fontFamily: 'naskh', // 'naskh' | 'ruqah' | 'kufi' | 'cairo'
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

  // Apply theme, fontScale, and fontFamily to <html>
  useEffect(() => {
    const root = document.documentElement
    root.setAttribute('data-theme', prefs.theme)
    root.setAttribute('data-font', prefs.fontFamily || 'naskh')
    root.style.setProperty('--font-scale', String(prefs.fontScale || 1))
    const selectedFont = FONT_FAMILIES.find((f) => f.id === prefs.fontFamily) || FONT_FAMILIES[0]
    root.style.setProperty('--app-font', selectedFont.css)

    const meta = document.querySelector('meta[name="theme-color"]')
    if (meta) {
      const colors = { light: '#fbf9f4', sepia: '#f5ebd6', green: '#edf4ee', dark: '#0a0908' }
      meta.setAttribute('content', colors[prefs.theme] || '#fbf9f4')
    }
  }, [prefs.theme, prefs.fontScale, prefs.fontFamily])

  const updatePrefs = (patch) => {
    setPrefs((prev) => ({
      ...prev,
      ...patch,
      dhikrReminder: patch.dhikrReminder
        ? { ...prev.dhikrReminder, ...patch.dhikrReminder }
        : prev.dhikrReminder,
    }))
  }

  const THEME_ORDER = ['light', 'sepia', 'green', 'dark']
  const toggleTheme = () => {
    const idx = THEME_ORDER.indexOf(prefs.theme)
    const next = THEME_ORDER[(idx + 1) % THEME_ORDER.length]
    updatePrefs({ theme: next })
  }
  const setTheme = (theme) => updatePrefs({ theme })

  const stepFont = (delta) => {
    const steps = [0.85, 1, 1.15, 1.3]
    const curIdx = steps.findIndex((s) => Math.abs(s - prefs.fontScale) < 0.05)
    const idx = curIdx >= 0 ? curIdx : 1
    const nextIdx = Math.max(0, Math.min(steps.length - 1, idx + delta))
    updatePrefs({ fontScale: steps[nextIdx] })
  }

  const setFontFamily = (fontFamily) => {
    updatePrefs({ fontFamily })
  }

  return (
    <PrefsContext.Provider value={{ prefs, updatePrefs, toggleTheme, setTheme, stepFont, setFontFamily }}>
      {children}
    </PrefsContext.Provider>
  )
}

export function usePrefs() {
  const ctx = useContext(PrefsContext)
  if (!ctx) throw new Error('usePrefs must be used inside PrefsProvider')
  return ctx
}
