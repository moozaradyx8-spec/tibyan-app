import { useEffect, useRef, useState } from 'react'
import { HashRouter, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import { Bookmark, BookOpen, BookOpenCheck, CircleDot, Crown, Heart, Home, ListChecks, Lock, Mic, Moon, ScrollText, Settings, Sun, Users } from 'lucide-react'
import HomePage from './pages/Home'
import Surahs from './pages/Surahs'
import Reader from './pages/Reader'
import Khatm from './pages/Khatm'
import Bookmarks from './pages/Bookmarks'
import Stories from './pages/Stories'
import Story from './pages/Story'
import Hadiths from './pages/Hadiths'
import Companions from './pages/Companions'
import CompanionStory from './pages/CompanionStory'
import Prayer from './pages/Prayer'
import Adhkar from './pages/Adhkar'
import Tasbih from './pages/Tasbih'
import TestQuran from './pages/TestQuran'
import Zakat from './pages/Zakat'
import Seerah from './pages/Seerah'
import DailyQuiz from './pages/DailyQuiz'
import FemaleCompanions from './pages/FemaleCompanions'
import FemaleCompanionStory from './pages/FemaleCompanionStory'
import { ORNAMENT_URL } from './components/Ornaments'
import PrayerLock from './components/PrayerLock'
import SalahSetup from './components/SalahSetup'
import WelcomeSheet from './components/WelcomeSheet'
import LangSheet, { LangButton } from './components/LangSheet'
import { LanguageProvider, useLang } from './i18n'
import { PrefsProvider, usePrefs } from './hooks/usePrefs'
import DhikrToast from './components/DhikrToast'
import SettingsSheet from './components/SettingsSheet'
import { InterstitialManager } from './components/Monetization'
import { duePrayer, effectiveTimes, loadSalahSettings, markPrayerDone } from './salah-times'
import { updateSalah } from './hooks/useSalah'

const WELCOME_KEY = 'tibyan.welcome.v4'

const NAV = [
  { to: '/', key: 'nav.home', Icon: Home, end: true, m: true },
  { to: '/surahs', key: 'nav.surahs', Icon: BookOpen, end: false, m: true },
  { to: '/hadiths', key: 'nav.hadiths', Icon: BookOpenCheck, end: false, m: true },
  { to: '/adhkar', key: 'nav.adhkar', Icon: Heart, end: false, m: true },
  { to: '/prayer', key: 'nav.prayer', Icon: Moon, end: false, m: true },
  { to: '/tasbih', key: 'nav.tasbih', Icon: CircleDot, end: false },
  { to: '/test', key: 'nav.test', shortKey: 'nav.testShort', Icon: Mic, end: false, m: true },
  { to: '/stories', key: 'nav.stories', Icon: ScrollText, end: false },
  { to: '/companions', key: 'nav.companions', Icon: Users, end: false },
  { to: '/khatm', key: 'nav.khatm', Icon: ListChecks, end: false },
  { to: '/bookmarks', key: 'nav.bookmarks', Icon: Bookmark, end: false },
]

// الشاشات التي تأخذ العرض كاملًا بلا شريط سفلي
const IMMERSIVE_PREFIX = ['/surah/', '/stories/', '/companions/', '/female-companions/']

function Shell({ onOpenLock, onOpenSettings }) {
  const location = useLocation()
  const path = location.pathname
  const { t, rtl } = useLang()
  const { prefs, toggleTheme, stepFont } = usePrefs()
  const [langOpen, setLangOpen] = useState(false)

  const hideNav = IMMERSIVE_PREFIX.some((p) => path.startsWith(p))

  return (
    <div
      dir={rtl ? 'rtl' : 'ltr'}
      className="flex h-full flex-col bg-[#0a0908] text-[#ede3ce]"
    >
      <div className="flex min-h-0 flex-1">
        {/* ── desktop sidebar ─────────────────────────────────── */}
        <aside className="hidden w-60 shrink-0 flex-col border-e border-[#d9b45a]/15 bg-[#0b0907]/80 px-4 py-7 md:flex">
          <div className="px-2">
            <p className="text-[9px] tracking-[0.3em] text-[#d9b45a]/70">{t('tagline')}</p>
            <h1 className="font-display gold-text mt-1 text-4xl leading-none">{t('appName')}</h1>
            <img src={ORNAMENT_URL} alt="" aria-hidden="true" className="ornament-fade mt-2 w-36 opacity-80" />
          </div>

          <nav className="mt-6 flex min-h-0 flex-col gap-1 overflow-y-auto">
            {NAV.map(({ to, key, Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition ${
                    isActive
                      ? 'border border-[#d9b45a]/45 bg-[#d9b45a]/12 text-[#f2e0a8]'
                      : 'border border-transparent text-[#b9ad93] hover:bg-white/[0.04] hover:text-[#efe6d2]'
                  }`
                }
              >
                <Icon size={17} />
                <span className="truncate">{t(key)}</span>
              </NavLink>
            ))}
          </nav>

          <button
            onClick={onOpenLock}
            className="mt-3 flex items-center gap-3 rounded-xl border border-[#d9b45a]/30 bg-[#d9b45a]/[0.07] px-3 py-2.5 text-sm text-[#f2e0a8] transition hover:bg-[#d9b45a]/15"
          >
            <Lock size={17} />
            {t('lockNow')}
          </button>

          <div className="mt-2 grid grid-cols-2 gap-1.5">
            <button
              onClick={toggleTheme}
              title="تبديل المظهر (أبيض / أسود)"
              className="flex items-center justify-center gap-1.5 rounded-xl border border-[#d9b45a]/25 px-2.5 py-2 text-xs text-[#b9ad93] hover:bg-white/[0.04]"
            >
              {prefs.theme === 'dark' ? <Sun size={14} className="text-[#d9b45a]" /> : <Moon size={14} className="text-[#d9b45a]" />}
              {prefs.theme === 'dark' ? 'أبيض' : 'أسود'}
            </button>
            <div className="flex items-center justify-center gap-1 rounded-xl border border-[#d9b45a]/25 px-2 py-1 text-xs text-[#b9ad93]">
              <button onClick={() => stepFont(-1)} className="px-1.5 py-0.5 hover:text-[#f2e0a8]">أ-</button>
              <span className="opacity-30">|</span>
              <button onClick={() => stepFont(1)} className="px-1.5 py-0.5 hover:text-[#f2e0a8]">أ+</button>
            </div>
          </div>

          <div className="mt-1.5">
            <button
              onClick={onOpenSettings}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#d9b45a]/25 px-2.5 py-2 text-xs text-[#b9ad93] hover:bg-white/[0.04]"
            >
              <Settings size={14} className="text-[#d9b45a]" />
              الإعدادات
            </button>
          </div>

          <div className="mt-2">
            <LangButton onClick={() => setLangOpen(true)} className="w-full justify-center" />
          </div>

          <div className="mt-auto px-2 pt-4">
            <div className="gold-rule opacity-60" />
            <p className="mt-2 text-[10px] leading-relaxed text-[#7d735f]">{t('footer')}</p>
          </div>
        </aside>

        {/* ── routed content ──────────────────────────────────── */}
        <main className="min-h-0 min-w-0 flex-1" style={{ paddingBottom: 'var(--admob-banner-h, 0px)' }}>
          <Routes>
            <Route path="/" element={<HomePage onOpenLock={onOpenLock} onOpenLang={() => setLangOpen(true)} onOpenSettings={onOpenSettings} />} />
            <Route path="/surahs" element={<Surahs />} />
            <Route path="/surah/:id" element={<Reader />} />
            <Route path="/hadiths" element={<Hadiths />} />
            <Route path="/adhkar" element={<Adhkar />} />
            <Route path="/tasbih" element={<Tasbih />} />
            <Route path="/test" element={<TestQuran />} />
            <Route path="/prayer" element={<Prayer onOpenLock={onOpenLock} onSetup={onSetupRequest} />} />
            <Route path="/stories" element={<Stories />} />
            <Route path="/stories/:id" element={<Story />} />
            <Route path="/companions" element={<Companions />} />
            <Route path="/companions/:id" element={<CompanionStory />} />
            <Route path="/female-companions" element={<FemaleCompanions />} />
            <Route path="/female-companions/:id" element={<FemaleCompanionStory />} />
            <Route path="/seerah" element={<Seerah />} />
            <Route path="/zakat" element={<Zakat />} />
            <Route path="/quiz" element={<DailyQuiz />} />
            <Route path="/khatm" element={<Khatm />} />
            <Route path="/bookmarks" element={<Bookmarks />} />
            <Route path="*" element={<HomePage onOpenLock={onOpenLock} onOpenLang={() => setLangOpen(true)} onOpenSettings={onOpenSettings} />} />
          </Routes>
        </main>
      </div>

      {/* ── mobile bottom nav ─────────────────────────────────── */}
      {!hideNav && (
        <nav style={{ bottom: 'var(--admob-banner-h, 0px)' }} className="fixed inset-x-0 z-40 border-t border-[#d9b45a]/20 bg-[#0b0907]/97 pb-[env(safe-area-inset-bottom,0px)] backdrop-blur md:hidden">
          <div className="mx-auto flex max-w-lg items-stretch justify-around px-0.5">
            {NAV.filter((n) => n.m).map(({ to, key, shortKey, Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  `flex min-w-0 flex-1 flex-col items-center gap-0.5 py-2 text-[9px] transition ${
                    isActive ? 'text-[#f2e0a8]' : 'text-[#8d8168]'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <span
                      className={`grid h-8 w-8 place-items-center rounded-full transition ${
                        isActive ? 'bg-[#d9b45a]/16 text-[#d9b45a]' : ''
                      }`}
                    >
                      <Icon size={16} />
                    </span>
                    <span className="w-full truncate px-0.5 text-center">
                      {t(shortKey || key)}
                    </span>
                  </>
                )}
              </NavLink>
            ))}
          </div>
        </nav>
      )}

      <LangSheet open={langOpen} onClose={() => setLangOpen(false)} />
    </div>
  )
}

// يُمرَّر إلى صفحة الصلاة عبر السياق لفتح شاشة الإعداد
let setupRequest = null
function onSetupRequest(firstRun) {
  if (setupRequest) setupRequest(firstRun)
}

function AppInner() {
  const [lockCtx, setLockCtx] = useState(null)
  const [setup, setSetup] = useState(null)
  const [welcome, setWelcome] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const lockRef = useRef(null)

  useEffect(() => {
    lockRef.current = lockCtx
  }, [lockCtx])

  useEffect(() => {
    try {
      if (localStorage.getItem(WELCOME_KEY) !== '1') setWelcome(true)
    } catch {
      /* التخزين غير متاح */
    }
  }, [])

  // ── القفل التلقائي عند دخول وقت الصلاة ──────────────────
  useEffect(() => {
    const tick = () => {
      if (lockRef.current) return
      const settings = loadSalahSettings()
      if (!settings.enabled || !settings.autoLock) return
      const now = new Date()
      const times = effectiveTimes(now, settings)
      const due = duePrayer(settings, times, now)
      if (due) setLockCtx({ startLocked: true, prayer: due })
    }
    const first = setTimeout(tick, 900)
    const id = setInterval(tick, 20000)
    return () => {
      clearTimeout(first)
      clearInterval(id)
    }
  }, [])

  const closeWelcome = () => {
    setWelcome(false)
    try {
      localStorage.setItem(WELCOME_KEY, '1')
    } catch {
      /* ignore */
    }
  }

  const openLock = () => setLockCtx({ startLocked: false, prayer: null })
  const openSetup = (firstRun) => setSetup({ firstRun: !!firstRun })

  useEffect(() => {
    setupRequest = openSetup
    return () => {
      setupRequest = null
    }
  }, [])

  // reason = 'oath' عندما يؤجّل المستخدم القفل بيمين — فلا تُعلَّم الصلاة كأنها صُلّيت
  const closeLock = (reason) => {
    if (reason !== 'oath' && lockCtx?.startLocked && lockCtx?.prayer?.key) {
      markPrayerDone(lockCtx.prayer.key)
    }
    setLockCtx(null)
  }

  const finishSetup = (payload) => {
    updateSalah(payload)
    setSetup(null)
    closeWelcome()
    // افحص الوقت فورًا بعد التفعيل
    setTimeout(() => {
      const settings = loadSalahSettings()
      const now = new Date()
      const due = duePrayer(settings, effectiveTimes(now, settings), now)
      if (due) setLockCtx({ startLocked: true, prayer: due })
    }, 400)
  }

  const enableFromWelcome = () => {
    closeWelcome()
    setSetup({ firstRun: true })
  }

  return (
    <HashRouter>
      <DhikrToast />
      <InterstitialManager />
      <Shell onOpenLock={openLock} onOpenSettings={() => setSettingsOpen(true)} />
      <SettingsSheet open={settingsOpen} onClose={() => setSettingsOpen(false)} />
      {welcome ? <WelcomeSheet onClose={closeWelcome} onEnable={enableFromWelcome} /> : null}
      {setup ? (
        <SalahSetup
          firstRun={setup.firstRun}
          onClose={() => setSetup(null)}
          onDone={finishSetup}
        />
      ) : null}
      {lockCtx ? (
        <PrayerLock
          startLocked={!!lockCtx.startLocked}
          prayer={lockCtx.prayer}
          onClose={closeLock}
        />
      ) : null}
    </HashRouter>
  )
}

export default function App() {
  return (
    <PrefsProvider>
      <LanguageProvider>
        <AppInner />
      </LanguageProvider>
    </PrefsProvider>
  )
}
