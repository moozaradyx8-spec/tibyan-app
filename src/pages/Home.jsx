import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  BookOpen,
  BookOpenCheck,
  Bookmark as BookmarkIcon,
  BookMarked,
  Check,
  ChevronLeft,
  CircleDot,
  Download,
  Heart,
  Loader2,
  Lock,
  MessageCircle,
  Mic,
  Moon,
  Moon as MoonIcon,
  Play,
  ScrollText,
  Settings,
  Sun,
  Type,
  Users,
} from 'lucide-react'
import { useBookmarks, useProgress } from '../hooks/useTibyan'
import { Calculator, Flame, Shield, Sparkles, Trophy } from 'lucide-react'
import { useSalah } from '../hooks/useSalah'
import { cachedCount, errorMessage, preloadQuran } from '../hooks/useQuran'
import { SURAHS } from '../data/surahs'
import { useLang } from '../i18n'
import { LangButton } from '../components/LangSheet'
import { PROPHETS } from '../data/prophets'
import { HADITHS } from '../data/hadiths'
import { COMPANIONS } from '../data/companions'
import { fmtCountdown, fmtTime } from '../salah-times'
import { COVER_URL, GoldRule, Ornament } from '../components/Ornaments'
import OathBanner from '../components/OathBanner'
import FridayReminder from '../components/FridayReminder'
import { AdBanner, AffiliateCard } from '../components/Monetization'
import { FONT_FAMILIES, usePrefs } from '../hooks/usePrefs'

export default function Home({ onOpenLock, onOpenLang, onOpenSettings }) {
  const { prefs, toggleTheme, stepFont, setFontFamily } = usePrefs()
  const { t, num, lang } = useLang()
  const { readSurahs, last, loading } = useProgress()
  const { bookmarks } = useBookmarks()
  const { settings: salah, status: salahStatus, times: salahTimes } = useSalah()

  const [cached, setCached] = useState(0)
  const [dl, setDl] = useState(null)

  useEffect(() => setCached(cachedCount()), [])

  const downloadAll = async () => {
    setDl({ done: 0, busy: true })
    try {
      const res = await preloadQuran((done) => setDl({ done, busy: true }))
      setCached(cachedCount())
      setDl({ done: res.saved, busy: false })
    } catch (e) {
      setDl({ error: errorMessage(e), busy: false })
    }
  }

  const cycleFont = () => {
    const idx = FONT_FAMILIES.findIndex((f) => f.id === (prefs.fontFamily || 'naskh'))
    const next = FONT_FAMILIES[(idx + 1) % FONT_FAMILIES.length]
    setFontFamily(next.id)
  }
  const currentFont = FONT_FAMILIES.find((f) => f.id === (prefs.fontFamily || 'naskh')) || FONT_FAMILIES[0]

  const [streak, setStreak] = useState(1)
  useEffect(() => {
    try {
      const today = new Date()
      const key = `${today.getFullYear()}-${today.getMonth() + 1}-${today.getDate()}`
      const y = new Date(today)
      y.setDate(y.getDate() - 1)
      const yKey = `${y.getFullYear()}-${y.getMonth() + 1}-${y.getDate()}`
      const raw = JSON.parse(localStorage.getItem('tibyan.streak.v1') || 'null')
      if (!raw) {
        localStorage.setItem('tibyan.streak.v1', JSON.stringify({ last: key, count: 1 }))
        setStreak(1)
      } else if (raw.last === key) {
        setStreak(raw.count || 1)
      } else if (raw.last === yKey) {
        const c = (raw.count || 1) + 1
        localStorage.setItem('tibyan.streak.v1', JSON.stringify({ last: key, count: c }))
        setStreak(c)
      } else {
        localStorage.setItem('tibyan.streak.v1', JSON.stringify({ last: key, count: 1 }))
        setStreak(1)
      }
    } catch {}
  }, [])

  const DAILY_AYAT = [
    { t: 'أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ', s: 'الرعد · ٢٨' },
    { t: 'فَإِنَّ مَعَ الْعُسْرِ يُسْرًا ۝ إِنَّ مَعَ الْعُسْرِ يُسْرًا', s: 'الشرح · ٥–٦' },
    { t: 'وَمَن يَتَّقِ اللَّهَ يَجْعَل لَّهُ مَخْرَجًا', s: 'الطلاق · ٢' },
    { t: 'رَبِّ اشْرَحْ لِي صَدْرِي وَيَسِّرْ لِي أَمْرِي', s: 'طه · ٢٥–٢٦' },
    { t: 'إِنَّ اللَّهَ مَعَ الصَّابِرِينَ', s: 'البقرة · ١٥٣' },
  ]
  const dayIdx = Math.floor(Date.now() / 86400000)
  const dailyAyah = DAILY_AYAT[dayIdx % DAILY_AYAT.length]
  const dailyHadith = HADITHS[dayIdx % HADITHS.length]
  const themeLabels = { light: 'أبيض', sepia: 'ورق', green: 'أخضر', dark: 'أسود' }

  const readCount = readSurahs.length
  const percent = Math.round((readCount / SURAHS.length) * 100)
  const lastSurah = last ? SURAHS.find((s) => s.n === last.surah) : null
  const recent = bookmarks.slice(0, 3)

  const SECTIONS = [
    {
      key: 'hadiths',
      to: '/hadiths',
      Icon: BookOpenCheck,
      title: t('secHadithsT'),
      text: t('secHadithsD', { n: num(HADITHS.length) }),
    },
    {
      key: 'companions',
      to: '/companions',
      Icon: Users,
      title: t('secCompanionsT'),
      text: t('secCompanionsD', { n: num(COMPANIONS.length) }),
    },
    {
      key: 'stories',
      to: '/stories',
      Icon: ScrollText,
      title: t('secStoriesT'),
      text: t('secStoriesD', { n: num(PROPHETS.length) }),
    },
    {
      key: 'test',
      to: '/test',
      Icon: Mic,
      title: t('secTestT'),
      text: t('secTestD'),
    },
    {
      key: 'prayer',
      to: '/prayer',
      Icon: Moon,
      title: t('secPrayerT'),
      text: salah.enabled ? t('secPrayerDOn') : t('secPrayerD'),
    },
    {
      key: 'adhkar',
      to: '/adhkar',
      Icon: Heart,
      title: t('secAdhkarT'),
      text: t('secAdhkarD'),
    },
    {
      key: 'tasbih',
      to: '/tasbih',
      Icon: CircleDot,
      title: t('secTasbihT'),
      text: t('secTasbihD'),
    },
    {
      key: 'lock',
      Icon: Lock,
      title: t('secLockT'),
      text: salah.enabled ? t('secLockDOn') : t('secLockD'),
    },
    {
      key: 'bookmarks',
      to: '/bookmarks',
      Icon: BookMarked,
      title: t('secBookmarksT'),
      text: t('secBookmarksD', { n: num(bookmarks.length) }),
    },
    {
      key: 'seerah',
      to: '/seerah',
      Icon: Shield,
      title: 'السيرة والغزوات',
      text: 'محطات خالدة من حياة النبي ﷺ',
    },
    {
      key: 'femaleCompanions',
      to: '/female-companions',
      Icon: Sparkles,
      title: 'قصص الصحابيات',
      text: 'أمهات المؤمنين · كل سيرة في ٥ صفحات',
    },
    {
      key: 'quiz',
      to: '/quiz',
      Icon: Trophy,
      title: 'المسابقة اليومية',
      text: '٥ أسئلة في القرآن والسيرة يوميًا',
    },
    {
      key: 'zakat',
      to: '/zakat',
      Icon: Calculator,
      title: 'حاسبة الزكاة',
      text: 'احسب زكاة المال والذهب بسهولة',
    },
    {
      key: 'askSoon',
      soon: true,
      badge: 'قريباً',
      Icon: MessageCircle,
      title: 'اسأل',
      text: 'اسأل في القرآن والسيرة والأحكام — قريباً بإذن الله',
    },
  ]

  return (
    <div className="h-full overflow-y-auto pb-nav">
      <div className="mx-auto w-full max-w-6xl px-4 pt-[calc(0.9rem+env(safe-area-inset-top,0px))] md:px-8 md:pt-8">
        {/* ── شريط علوي للجوال ─────────────────────────────── */}
        <div className="anim-up mb-3 flex items-center justify-between md:hidden">
          <span className="font-display gold-text text-2xl leading-none">{t('appName')}</span>
          <div className="flex items-center gap-1.5">
            {onOpenSettings ? (
              <button
                onClick={onOpenSettings}
                aria-label="الإعدادات"
                className="grid h-9 w-9 place-items-center rounded-full border border-[#d9b45a]/25 text-[#d9b45a]"
              >
                <Settings size={16} />
              </button>
            ) : null}
            <LangButton onClick={onOpenLang} />
          </div>
        </div>

        {/* ── prayer strip ─────────────────────────────── */}
        <section className="anim-up" style={{ animationDelay: '40ms' }}>
          <Link
            to="/prayer"
            className="panel flex items-center gap-3 px-4 py-3 transition hover:border-[#d9b45a]/45 hover:bg-[#d9b45a]/[0.05]"
          >
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl border border-[#d9b45a]/25 bg-[#d9b45a]/10 text-[#d9b45a]">
              <Moon size={18} />
            </span>
            {salah.enabled && salahStatus ? (
              <>
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] text-[#a99b80]">{t('nextPrayer')}</p>
                  <p className="font-display truncate text-base text-[#f2e0a8]">
                    {salahStatus.next.name}
                    <span className="ms-2 font-sans text-xs text-[#d9b45a]">
                      {fmtTime(salahTimes[salahStatus.next.key])}
                    </span>
                  </p>
                </div>
                <span className="shrink-0 rounded-full border border-[#d9b45a]/30 px-3 py-1 text-[10px] text-[#c9bda3]">
                  {fmtCountdown(salahStatus.nextIn)}
                </span>
              </>
            ) : (
              <>
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] text-[#f2e0a8]">{t('prayerEnableTitle')}</p>
                  <p className="text-[10.5px] leading-relaxed text-[#a99b80]">
                    {t('prayerEnableHint')}
                  </p>
                </div>
                <ChevronLeft size={16} className="shrink-0 text-[#d9b45a]" />
              </>
            )}
          </Link>
        </section>

        {/* ── اختبر حفظك ───────────────────────────────────── */}
        <section className="anim-up mt-3" style={{ animationDelay: '55ms' }}>
          <Link
            to="/test"
            className="panel flex items-center gap-3 border-[#d9b45a]/40 bg-[#d9b45a]/[0.07] px-4 py-3 transition hover:border-[#d9b45a]/60 hover:bg-[#d9b45a]/[0.12]"
          >
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl border border-[#d9b45a]/35 bg-[#d9b45a]/15 text-[#f2e0a8]">
              <Mic size={18} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-display text-[13px] text-[#f2e0a8]">{t('testBannerT')}</p>
              <p className="text-[10.5px] leading-relaxed text-[#a99b80]">{t('testBannerD')}</p>
            </div>
            <ChevronLeft size={16} className="shrink-0 text-[#d9b45a]" />
          </Link>
        </section>

        {/* ── Hero (اضغط لفتح المصحف) ──────────────────────── */}
        <section className="anim-up mt-4" style={{ animationDelay: '70ms' }}>
          <Link
            to={lastSurah ? `/surah/${lastSurah.n}${last?.ayah ? `?ayah=${last.ayah}` : ''}` : '/surah/1'}
            aria-label="افتح المصحف الشريف"
            className="group relative block overflow-hidden rounded-[1.75rem] border border-[#d9b45a]/35 transition hover:border-[#d9b45a]/65 active:scale-[0.99]"
          >
            <img
              src={COVER_URL}
              alt=""
              aria-hidden="true"
              className="absolute inset-0 h-full w-full object-cover opacity-70 transition duration-500 group-hover:scale-[1.03]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0a0908] via-[#0a0908]/75 to-[#0a0908]/25" />
            <div className="relative px-6 pb-8 pt-12 text-center md:pb-12 md:pt-20">
              <p className="text-[10px] tracking-[0.4em] text-[#d9b45a]/85 md:text-[11px]">{t('heroTag')}</p>
              <h1 className="font-display gold-text mt-2 text-[3.4rem] leading-none md:text-7xl">تبيان</h1>
              <Ornament className="mx-auto mt-4 w-48 opacity-90 md:w-64" />
              <p className="mx-auto mt-3 max-w-md text-xs leading-relaxed text-[#c9bda3] md:text-sm">
                {t('heroDesc')}
              </p>
            </div>
          </Link>
        </section>

        {/* ── Continue reading ──────────────────────────────── */}
        <section className="anim-up mt-4" style={{ animationDelay: '130ms' }}>
          <div className="panel-strong flex flex-col gap-4 p-4 sm:flex-row sm:items-center md:p-5">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-[#d9b45a]/15 text-[#d9b45a]">
              <BookOpen size={22} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[11px] text-[#a99b80]">
                {lastSurah ? t('lastRead') : t('startJourney')}
              </p>
              <p className="font-display truncate text-lg text-[#f2e0a8]">
                {lastSurah ? `${t('surahWord')} ${lastSurah.name}` : `${t('surahWord')} الفاتحة`}
                {lastSurah && last?.ayah ? (
                  <span className="ms-2 font-sans text-xs text-[#a99b80]">
                    {t('ayah')} {num(last.ayah)}
                  </span>
                ) : null}
              </p>
            </div>
            <Link
              to={lastSurah ? `/surah/${lastSurah.n}${last?.ayah ? `?ayah=${last.ayah}` : ''}` : '/surah/1'}
              className="btn-gold flex items-center justify-center gap-2 px-5 py-3 text-sm"
            >
              <Play size={15} />
              {lastSurah ? t('continueReading') : t('startReading')}
            </Link>
          </div>
        </section>

                {/* ── السلسلة اليومية + آية وحديث اليوم ───────────────── */}
        <section className="anim-up mt-4 grid grid-cols-1 gap-3 md:grid-cols-3" style={{ animationDelay: '150ms' }}>
          <div className="panel flex items-center gap-3 p-4">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-[#d9b45a]/15 text-[#d9b45a]">
              <Flame size={22} />
            </span>
            <div>
              <p className="text-[11px] font-bold text-[#a99b80]">سلسلة القراءة اليومية</p>
              <p className="font-display text-xl font-bold text-[#f2e0a8]">
                {num(streak)} {streak === 1 ? 'يوم متواصل' : 'أيام متواصلة'}
              </p>
            </div>
          </div>

          <div className="panel p-4 md:col-span-2">
            <p className="text-[10.5px] font-bold text-[#d9b45a]">آية اليوم</p>
            <p className="font-quran mt-1 text-lg leading-[2] text-[#efe6d2]">﴿{dailyAyah.t}﴾</p>
            <p className="text-[10.5px] text-[#a99b80]">سورة {dailyAyah.s}</p>
            {dailyHadith ? (
              <p className="mt-2 border-t border-[#d9b45a]/20 pt-2 text-[11.5px] leading-relaxed text-[#c9bda3]">
                <strong className="text-[#d9b45a]">حديث اليوم:</strong> {dailyHadith.title}
              </p>
            ) : null}
          </div>
        </section>

        {/* ── يمين التأجيل (مكان عام) ────────────────────────── */}
        <section className="mt-4">
          <OathBanner />
        </section>

        {/* ── يوم الجمعة ───────────────────────────────────── */}
        <section className="anim-up mt-4" style={{ animationDelay: '170ms' }}>
          <FridayReminder />
        </section>

        {/* ── Sections ─────────────────────────────────────── */}
        <section className="anim-up mt-6" style={{ animationDelay: '190ms' }}>
          <h2 className="font-display mb-3 text-lg text-[#f2e0a8]">{t('sectionsTitle')}</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {SECTIONS.map(({ key, to, soon, badge, Icon, title, text }) => {
              if (soon) {
                return (
                  <div key={key} className="panel relative flex flex-col p-4 text-right opacity-85">
                    <div className="flex items-start justify-between">
                      <span className="grid h-10 w-10 place-items-center rounded-2xl border border-[#d9b45a]/25 bg-[#d9b45a]/10 text-[#d9b45a]">
                        <Icon size={18} />
                      </span>
                      <span className="rounded-full border border-[#d9b45a]/40 bg-[#d9b45a]/15 px-2.5 py-0.5 text-[10px] font-medium text-[#f2e0a8]">
                        {badge}
                      </span>
                    </div>
                    <p className="font-display mt-3 text-base text-[#f2e0a8]">{title}</p>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-[#a99b80]">{text}</p>
                  </div>
                )
              }
              const inner = (
                <>
                  <span className="grid h-10 w-10 place-items-center rounded-2xl border border-[#d9b45a]/25 bg-[#d9b45a]/10 text-[#d9b45a]">
                    <Icon size={18} />
                  </span>
                  <p className="font-display mt-3 text-base text-[#f2e0a8]">{title}</p>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-[#a99b80]">{text}</p>
                  <span className="mt-3 flex items-center gap-0.5 text-[10px] text-[#d9b45a]">
                    {t('open')}
                    <ChevronLeft size={12} />
                  </span>
                </>
              )
              const cls =
                'panel flex flex-col p-4 text-right transition hover:border-[#d9b45a]/50 hover:bg-[#d9b45a]/[0.06]'
              return to ? (
                <Link key={key} to={to} className={cls}>
                  {inner}
                </Link>
              ) : (
                <button key={key} onClick={onOpenLock} className={cls}>
                  {inner}
                </button>
              )
            })}
          </div>
        </section>

        {/* ── Khatm progress + stats ────────────────────────── */}
        <section className="anim-up mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3" style={{ animationDelay: '250ms' }}>
          <div className="panel p-5 lg:col-span-2">
            <div className="flex items-end justify-between">
              <div>
                <p className="text-[11px] text-[#a99b80]">{t('khatmProgress')}</p>
                <p className="font-display mt-1 text-3xl text-[#f2e0a8]">
                  {num(percent)}
                  {lang === 'ar' ? '٪' : '%'}
                  <span className="ms-2 font-sans text-xs text-[#a99b80]">
                    {t('khatmOf', { a: num(readCount), b: num(SURAHS.length) })}
                  </span>
                </p>
              </div>
              <Link to="/khatm" className="btn-ghost-gold flex items-center gap-1 px-3 py-2 text-xs">
                {t('khatmBtn')}
                <ChevronLeft size={14} />
              </Link>
            </div>
            <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-gradient-to-l from-[#f0d894] via-[#d9b45a] to-[#a4822f] transition-all duration-700"
                style={{ width: `${Math.max(percent, readCount ? 2 : 0)}%` }}
              />
            </div>
            {loading ? null : (
              <p className="mt-3 text-[11px] text-[#8d8168]">
                {readCount === 0
                  ? t('khatmHint0')
                  : readCount < SURAHS.length
                    ? t('khatmHintMid')
                    : t('khatmHintDone')}
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Link to="/bookmarks" className="panel flex flex-col justify-between p-4 transition hover:border-[#d9b45a]/45">
              <BookmarkIcon size={18} className="text-[#d9b45a]" />
              <div className="mt-6">
                <p className="font-display text-2xl text-[#f2e0a8]">{num(bookmarks.length)}</p>
                <p className="text-[11px] text-[#a99b80]">{t('bmUnit')}</p>
              </div>
            </Link>
            <Link to="/surahs" className="panel flex flex-col justify-between p-4 transition hover:border-[#d9b45a]/45">
              <ScrollText size={18} className="text-[#d9b45a]" />
              <div className="mt-6">
                <p className="font-display text-2xl text-[#f2e0a8]">{num(SURAHS.length)}</p>
                <p className="text-[11px] text-[#a99b80]">{t('surahsUnit')}</p>
              </div>
            </Link>
          </div>
        </section>

        {/* ── Recent bookmarks ─────────────────────────────── */}
        <section className="anim-up mt-6" style={{ animationDelay: '310ms' }}>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display flex items-center gap-2 text-lg text-[#f2e0a8]">
              <BookMarked size={17} className="text-[#d9b45a]" />
              {t('recentBm')}
            </h2>
            {recent.length ? (
              <Link to="/bookmarks" className="flex items-center gap-0.5 text-xs text-[#d9b45a]">
                {t('all')}
                <ChevronLeft size={13} />
              </Link>
            ) : null}
          </div>

          {recent.length === 0 ? (
            <div className="panel px-5 py-8 text-center">
              <Ornament className="mx-auto w-32 opacity-50" />
              <p className="mt-3 text-sm text-[#a99b80]">{t('emptyBm')}</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              {recent.map((bm) => (
                <Link
                  key={`${bm.surah}-${bm.ayah}`}
                  to={`/surah/${bm.surah}?ayah=${bm.ayah}`}
                  className="panel block p-4 transition hover:border-[#d9b45a]/45"
                >
                  <p className="text-[11px] text-[#d9b45a]">
                    {t('surahWord')} {bm.surahName} · {t('ayah')} {num(bm.ayah)}
                  </p>
                  <p className="font-quran mt-2 line-clamp-2 text-[0.95rem] leading-loose text-[#e3d8c0]">
                    {bm.text}
                  </p>
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* ── offline text ─────────────────────────────────── */}
        <section className="anim-up mt-4" style={{ animationDelay: '280ms' }}>
          <div className="panel flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-[#d9b45a]/12 text-[#d9b45a]">
              <Download size={18} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[13px] text-[#f2e0a8]">{t('offlineTitle')}</p>
              <p className="text-[10.5px] leading-relaxed text-[#a99b80]">
                {cached >= SURAHS.length
                  ? t('offlineAll')
                  : t('offlinePartial', { a: num(cached), b: num(SURAHS.length) })}
              </p>
              {dl?.error ? <p className="mt-1 text-[10px] text-red-300">{dl.error}</p> : null}
            </div>
            <button
              onClick={downloadAll}
              disabled={dl?.busy || cached >= SURAHS.length}
              className={`shrink-0 px-4 py-2.5 text-[11px] ${
                cached >= SURAHS.length ? 'btn-ghost-gold' : 'btn-gold'
              } disabled:opacity-60`}
            >
              {cached >= SURAHS.length ? (
                <span className="flex items-center gap-1.5">
                  <Check size={13} />
                  {t('saved')}
                </span>
              ) : dl?.busy ? (
                <span className="flex items-center gap-1.5">
                  <Loader2 size={13} className="animate-spin" />
                  {num(dl.done)}
                </span>
              ) : (
                t('downloadAll')
              )}
            </button>
          </div>
        </section>

        {/* ── تخصيص سريع: الخط + المظهر + إزالة الإعلانات ── */}
        <section className="mt-5 grid gap-3 md:grid-cols-2">
          <div className="panel flex flex-wrap items-center justify-between gap-2 px-4 py-3">
            <span className="text-xs font-medium text-[#f2e0a8]">تخصيص الخط والمظهر</span>
            <div className="flex flex-wrap items-center gap-1.5">
              <button onClick={cycleFont} className="btn-ghost-gold inline-flex items-center gap-1 px-2.5 py-1 text-[11px]">
                <Type size={12} />
                {currentFont.label}
              </button>
              <button onClick={toggleTheme} className="btn-ghost-gold inline-flex items-center gap-1 px-2.5 py-1 text-[11px]">
                {prefs.theme === 'dark' ? <Sun size={12} /> : <MoonIcon size={12} />}
                {themeLabels[prefs.theme] || 'أبيض'}
              </button>
              <button onClick={() => stepFont(-1)} className="btn-ghost-gold px-2 py-1 text-[11px]">أ-</button>
              <button onClick={() => stepFont(1)} className="btn-ghost-gold px-2 py-1 text-[11px]">أ+</button>
              {onOpenSettings ? (
                <button onClick={onOpenSettings} className="btn-ghost-gold inline-flex items-center gap-1 px-2.5 py-1 text-[11px]">
                  <Settings size={12} />
                  الإعدادات
                </button>
              ) : null}
            </div>
          </div>
          <AffiliateCard />
        </section>

        <AdBanner className="mt-4" />

        <GoldRule className="mx-auto mt-8 w-2/3 opacity-60" />
        <p className="py-6 text-center text-[11px] text-[#7d735f]">{t('homeFooter')}</p>
      </div>
    </div>
  )
}
