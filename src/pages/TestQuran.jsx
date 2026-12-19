import { useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Eye,
  EyeOff,
  Loader2,
  Mic,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Square,
} from 'lucide-react'
import { SURAHS, toArabicDigits } from '../data/surahs'
import { loadSurah, errorMessage } from '../hooks/useQuran'
import { PageHeader, Ornament, GoldRule } from '../components/Ornaments'

const ERROR_LABELS = {
  wrong_word: 'كلمة مختلفة',
  omitted_word: 'كلمة ناقصة',
  added_word: 'كلمة زائدة',
  skipped_passage: 'تجاوز موضع',
  haraka: 'تشكيل / حركة',
  harakat: 'تشكيل / حركة',
  shadda: 'شدّة',
  madd: 'مدّ',
  ghunna: 'غنّة',
  qalqalah: 'قلقلة',
  tafkheem: 'تفخيم / ترقيق',
  makharij: 'مخرج حرف',
  letter: 'إبدال حرف',
}

function errorLabel(cls) {
  if (!cls) return 'ملاحظة'
  return ERROR_LABELS[cls] || ERROR_LABELS[String(cls).toLowerCase()] || String(cls)
}

function splitWords(text) {
  return String(text || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
}

const R = 54
const C = 2 * Math.PI * R

export default function TestQuran() {
  const [surah, setSurah] = useState(1)
  const [from, setFrom] = useState('1')
  const [to, setTo] = useState('7')
  const [surahData, setSurahData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [loadErr, setLoadErr] = useState(null)
  const [showText, setShowText] = useState(true)
  const [checkTajweed, setCheckTajweed] = useState(true)

  // Tilawa engine state
  const [engineReady, setEngineReady] = useState(false)
  const [modelLoading, setModelLoading] = useState(false)
  const [modelProgress, setModelProgress] = useState(0)
  const [modelStatus, setModelStatus] = useState('')
  const [listening, setListening] = useState(false)
  const [stopping, setStopping] = useState(false)
  const [recErr, setRecErr] = useState(null)

  // Live tracking
  const [currentWord, setCurrentWord] = useState(null) // { surah, ayah, word }
  const [trackState, setTrackState] = useState('') // acquiring | locked | ambiguous | lost
  const [mistakes, setMistakes] = useState([]) // confirmed checker events
  const [finished, setFinished] = useState(false)

  const tilawaRef = useRef(null)
  const sessionRef = useRef(null)
  const micRef = useRef(null)
  const unsubRef = useRef(null)
  const mistakeMapRef = useRef(new Map())

  useEffect(() => {
    let alive = true
    setLoading(true)
    setLoadErr(null)
    loadSurah(surah)
      .then((data) => {
        if (!alive) return
        setSurahData(data)
        const count = data?.ayahs?.length || 1
        setFrom('1')
        setTo(String(Math.min(7, count)))
      })
      .catch((e) => alive && setLoadErr(errorMessage(e)))
      .finally(() => alive && setLoading(false))
    return () => {
      alive = false
    }
  }, [surah])

  useEffect(() => {
    return () => {
      try {
        unsubRef.current?.()
      } catch {
        /* ignore */
      }
      try {
        micRef.current?.stop?.()
      } catch {
        /* ignore */
      }
      try {
        sessionRef.current?.dispose?.()
      } catch {
        /* ignore */
      }
      try {
        tilawaRef.current?.dispose?.()
      } catch {
        /* ignore */
      }
    }
  }, [])

  const total = surahData?.ayahs?.length || 0
  const fromN = Math.min(Math.max(1, Number(from) || 1), Math.max(1, total))
  const toN = Math.min(Math.max(fromN, Number(to) || fromN), Math.max(1, total))

  const expected = useMemo(() => {
    if (!surahData?.ayahs) return []
    return surahData.ayahs.filter((a) => a.n >= fromN && a.n <= toN)
  }, [surahData, fromN, toN])

  const totalWords = useMemo(
    () => expected.reduce((sum, a) => sum + splitWords(a.text).length, 0),
    [expected],
  )

  const confirmedMistakeKeys = useMemo(() => {
    const map = new Map()
    for (const m of mistakes) {
      if (m?.location?.ayah != null && m?.location?.word != null) {
        map.set(`${m.location.ayah}:${m.location.word}`, m)
      }
    }
    return map
  }, [mistakes])

  const memMistakeCount = useMemo(
    () =>
      mistakes.filter((m) =>
        ['wrong_word', 'omitted_word', 'added_word', 'skipped_passage'].includes(m.errorClass),
      ).length,
    [mistakes],
  )

  const score = useMemo(() => {
    if (!totalWords) return 100
    const penalty = Math.min(totalWords, mistakes.length)
    return Math.max(0, Math.round(((totalWords - penalty) / totalWords) * 100))
  }, [totalWords, mistakes.length])

  const ensureEngine = async () => {
    if (tilawaRef.current) return tilawaRef.current
    setModelLoading(true)
    setModelProgress(0)
    setModelStatus('جارٍ تحميل محرك Tilawa للتعرف على التلاوة…')
    setRecErr(null)
    try {
      const mod = await import('@tilawa/core/web')
      const tilawa = await mod.createTilawa({
        tier: 'auto',
        telemetry: false,
        onProgress: (p) => {
          const frac = typeof p?.fraction === 'number' ? p.fraction : 0
          setModelProgress(Math.min(100, Math.round(frac * 100)))
          if (p?.stage === 'reference') {
            setModelStatus('جارٍ تجهيز مرجع القرآن الكريم…')
          } else {
            setModelStatus(`جارٍ تحميل نموذج التلاوة (${toArabicDigits(Math.round(frac * 100))}٪)…`)
          }
        },
      })
      tilawaRef.current = tilawa
      setEngineReady(true)
      setModelStatus('')
      return tilawa
    } catch (e) {
      const msg = String(e?.message || '')
      if (msg.includes('Failed to fetch') || msg.includes('Network')) {
        setRecErr(
          'أول مرة يحتاج التطبيق للإنترنت لتحميل نموذج Tilawa (حوالي ٢٥ ميجابايت)، وبعدها يعمل بدون إنترنت تمامًا.',
        )
      } else {
        setRecErr('تعذّر تحميل محرك Tilawa الآن. تأكد من اتصالك بالإنترنت وحاول مرة أخرى.')
      }
      return null
    } finally {
      setModelLoading(false)
    }
  }

  const startRec = async () => {
    setRecErr(null)
    setFinished(false)
    setMistakes([])
    setCurrentWord(null)
    setTrackState('acquiring')
    mistakeMapRef.current = new Map()

    const tilawa = await ensureEngine()
    if (!tilawa) return

    try {
      const session = tilawa.startMemorization(
        { surah, fromAyah: fromN, toAyah: toN },
        {
          confirm: { after: 'next-word' },
          pronunciation: checkTajweed,
        },
      )
      sessionRef.current = session

      unsubRef.current?.()
      unsubRef.current = session.subscribe((e) => {
        if (e.type === 'position') {
          setTrackState(e.state || '')
          const w = e.observed?.[0]?.word || e.expected
          if (w) setCurrentWord(w)
        } else if (e.type === 'checker') {
          const map = mistakeMapRef.current
          if (e.state === 'confirmed') {
            map.set(e.id, e)
            setMistakes(Array.from(map.values()))
          } else if (e.state === 'resolved' || e.state === 'uncertain') {
            map.delete(e.id)
            setMistakes(Array.from(map.values()))
          }
        }
      })

      const mic = await tilawa.listen(session)
      micRef.current = mic
      setListening(true)
    } catch (e) {
      const reason = e?.reason || ''
      const isApp = typeof window !== 'undefined' && window.Capacitor?.isNativePlatform?.()
      if (reason === 'denied') {
        setRecErr(
          isApp
            ? 'لم تسمح بالإذن للمايك. افتح إعدادات الهاتف ← التطبيقات ← تبيان ← الأذونات وفعّل الميكروفون.'
            : 'لم تسمح بالإذن للمايك. اسمح به من إعدادات المتصفح.',
        )
      } else if (reason === 'insecure-context') {
        setRecErr('الميكروفون يعمل فقط على اتصال آمن (HTTPS أو داخل التطبيق).')
      } else {
        setRecErr('تعذّر بدء الاستماع، تحقّق من إذن الميكروفون وحاول مرة أخرى.')
      }
      setTrackState('')
      setListening(false)
    }
  }

  const stopRec = async () => {
    if (stopping) return
    setStopping(true)
    try {
      await micRef.current?.stop?.()
      const finalMistakes = sessionRef.current?.mistakes?.()
      if (Array.isArray(finalMistakes)) {
        const merged = new Map(mistakeMapRef.current)
        for (const m of finalMistakes) {
          if (m?.id) merged.set(m.id, m)
        }
        setMistakes(Array.from(merged.values()))
      }
    } catch {
      /* ignore */
    } finally {
      try {
        unsubRef.current?.()
      } catch {
        /* ignore */
      }
      unsubRef.current = null
      micRef.current = null
      sessionRef.current = null
      setListening(false)
      setStopping(false)
      setTrackState('')
      setFinished(true)
    }
  }

  const reset = () => {
    setFinished(false)
    setMistakes([])
    setCurrentWord(null)
    setTrackState('')
    setRecErr(null)
    mistakeMapRef.current = new Map()
  }

  const surahName = SURAHS.find((s) => s.n === surah)?.name || ''

  return (
    <div className="h-full overflow-y-auto pb-nav">
      <PageHeader
        title="اختبر حفظك"
        subtitle="مدعوم بمحرك Tilawa — متابعة كلمة بكلمة ورصد الأخطاء والتجويد على جهازك"
      />

      <div className="mx-auto w-full max-w-3xl px-4 pt-4 md:pt-6">
        {/* شارة المحرك */}
        <div className="anim-up panel mb-3 flex items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-[#d9b45a]/30 bg-[#d9b45a]/10 text-[#d9b45a]">
              <ShieldCheck size={17} />
            </span>
            <div className="min-w-0">
              <p className="text-[12px] font-medium text-[#f2e0a8]">
                محرك Tilawa الذكي {engineReady ? '· جاهز بدون إنترنت' : '· يُحمَّل مرة واحدة فقط'}
              </p>
              <p className="text-[10px] text-[#a99b80]">
                صوتك لا يغادر جهازك أبدًا — التحقق يتم محليًا داخل الهاتف
              </p>
            </div>
          </div>
          {!engineReady && !modelLoading ? (
            <button
              type="button"
              onClick={ensureEngine}
              className="btn-ghost-gold inline-flex shrink-0 items-center gap-1.5 px-3 py-1.5 text-[11px]"
            >
              <Download size={12} />
              تحميل
            </button>
          ) : null}
        </div>

        {/* شريط تقدم تحميل النموذج */}
        {modelLoading ? (
          <div className="anim-up panel mb-3 p-4">
            <div className="flex items-center gap-2 text-[12px] text-[#f2e0a8]">
              <Loader2 size={15} className="animate-spin text-[#d9b45a]" />
              <span>{modelStatus || 'جارٍ التحضير…'}</span>
            </div>
            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-gradient-to-l from-[#f0d894] via-[#d9b45a] to-[#a4822f] transition-all duration-300"
                style={{ width: `${Math.max(4, modelProgress)}%` }}
              />
            </div>
            <p className="mt-2 text-[10px] text-[#a99b80]">
              المرة الأولى فقط (حوالي ٢٥ ميجابايت)، وبعدها يُحفظ على جهازك ويعمل أوفلاين.
            </p>
          </div>
        ) : null}

        {/* اختيار السورة والآيات */}
        <div className="anim-up panel p-4">
          <label className="block">
            <span className="text-[10.5px] text-[#a99b80]">السورة</span>
            <select
              value={surah}
              disabled={listening}
              onChange={(e) => {
                setSurah(Number(e.target.value))
                reset()
              }}
              className="mt-1 w-full rounded-xl border border-[#d9b45a]/25 bg-[#11100d] px-3 py-2.5 text-sm text-[#efe6d2] outline-none focus:border-[#d9b45a]/60 disabled:opacity-60"
            >
              {SURAHS.map((s) => (
                <option key={s.n} value={s.n}>
                  {toArabicDigits(s.n)} — سورة {s.name}
                </option>
              ))}
            </select>
          </label>

          <div className="mt-3 grid grid-cols-2 gap-2">
            <label className="block">
              <span className="text-[10.5px] text-[#a99b80]">من آية</span>
              <input
                value={from}
                disabled={listening}
                onChange={(e) => setFrom(e.target.value)}
                inputMode="numeric"
                className="mt-1 w-full rounded-xl border border-[#d9b45a]/25 bg-[#11100d] px-3 py-2.5 text-sm text-[#efe6d2] outline-none focus:border-[#d9b45a]/60 disabled:opacity-60"
              />
            </label>
            <label className="block">
              <span className="text-[10.5px] text-[#a99b80]">إلى آية</span>
              <input
                value={to}
                disabled={listening}
                onChange={(e) => setTo(e.target.value)}
                inputMode="numeric"
                className="mt-1 w-full rounded-xl border border-[#d9b45a]/25 bg-[#11100d] px-3 py-2.5 text-sm text-[#efe6d2] outline-none focus:border-[#d9b45a]/60 disabled:opacity-60"
              />
            </label>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#d9b45a]/15 pt-3">
            <p className="text-[10px] text-[#8d8168]">
              {total ? `سورة ${surahName} فيها ${toArabicDigits(total)} آية` : 'جارٍ التحميل…'}
            </p>
            <label className="flex cursor-pointer items-center gap-2 text-[11px] text-[#d9b45a]">
              <input
                type="checkbox"
                checked={checkTajweed}
                disabled={listening}
                onChange={(e) => setCheckTajweed(e.target.checked)}
                className="h-4 w-4 accent-[#d9b45a]"
              />
              فحص النطق والتجويد (V5)
            </label>
          </div>
        </div>

        {/* الآيات المطلوبة مع تظليل الكلمة الحالية والأخطاء */}
        <div className="anim-up mushaf-frame mt-4 p-5" style={{ animationDelay: '60ms' }}>
          <div className="flex items-center justify-between">
            <p className="text-[10px] tracking-[0.25em] text-[#d9b45a]/80">المطلوب تسميعه</p>
            <button
              type="button"
              onClick={() => setShowText((v) => !v)}
              className="flex items-center gap-1 text-[10.5px] text-[#d9b45a]"
            >
              {showText ? <EyeOff size={12} /> : <Eye size={12} />}
              {showText ? 'أخفِ النص' : 'أظهر النص'}
            </button>
          </div>

          {loading ? (
            <div className="flex items-center justify-center gap-2 py-10 text-[12px] text-[#a99b80]">
              <Loader2 size={15} className="animate-spin" />
              جارٍ تحضير الآيات…
            </div>
          ) : loadErr ? (
            <p className="py-8 text-center text-[12px] text-red-400">{loadErr}</p>
          ) : showText || finished ? (
            <div className="mt-3 space-y-3">
              {expected.map((a) => {
                const words = splitWords(a.text)
                return (
                  <p
                    key={a.n}
                    className="font-quran text-[1.16rem] leading-[2.3] text-[#efe6d2] md:text-[1.35rem]"
                  >
                    {words.map((w, idx) => {
                      const wordNum = idx + 1
                      const isCurrent =
                        listening && currentWord?.ayah === a.n && currentWord?.word === wordNum
                      const mistake = confirmedMistakeKeys.get(`${a.n}:${wordNum}`)
                      const cls = mistake
                        ? 'mx-[2px] rounded-md bg-red-500/20 px-1 text-red-400 underline decoration-red-400/70'
                        : isCurrent
                          ? 'mx-[2px] rounded-md bg-[#d9b45a]/25 px-1 text-[#d9b45a] ring-1 ring-[#d9b45a]/50'
                          : ''
                      return (
                        <span key={idx} className={cls}>
                          {w}{' '}
                        </span>
                      )
                    })}
                    <span className="ayah-star mx-1">{toArabicDigits(a.n)}</span>
                  </p>
                )
              })}
            </div>
          ) : (
            <div className="py-10 text-center">
              <Ornament className="mx-auto w-40 opacity-60" />
              <p className="mt-3 text-[12px] text-[#a99b80]">
                النص مخفي — سمّع من حفظك وسيرصد Tilawa أي خطأ تلقائيًا، ثم يظهر النص عند الانتهاء
              </p>
            </div>
          )}
        </div>

        {/* التحكم في التسميع */}
        <div className="anim-up panel-strong mt-4 p-5 text-center" style={{ animationDelay: '110ms' }}>
          {listening ? (
            <>
              <div className="mx-auto grid h-16 w-16 place-items-center rounded-full border border-red-400/40 bg-red-500/10">
                <span className="h-4 w-4 animate-pulse rounded-full bg-red-400" />
              </div>
              <p className="mt-3 text-[12.5px] font-medium text-[#f2e0a8]">
                {trackState === 'locked'
                  ? 'يتابعك الآن كلمة بكلمة… استمر في التلاوة'
                  : trackState === 'ambiguous'
                    ? 'جارٍ تثبيت الموضع… واصل القراءة بوضوح'
                    : 'جارٍ الاستماع… ابدأ التلاوة بصوت واضح'}
              </p>
              {mistakes.length > 0 ? (
                <p className="mt-1.5 text-[11px] text-red-400">
                  تم رصد {toArabicDigits(mistakes.length)} ملاحظة حتى الآن
                </p>
              ) : (
                <p className="mt-1.5 text-[11px] text-emerald-500">لا توجد أخطاء مرصودة حتى الآن</p>
              )}

              <button
                type="button"
                onClick={stopRec}
                disabled={stopping}
                className="btn-gold mx-auto mt-4 flex items-center gap-2 px-6 py-3 text-sm disabled:opacity-60"
              >
                {stopping ? <Loader2 size={14} className="animate-spin" /> : <Square size={14} />}
                {stopping ? 'جارٍ إنهاء الجلسة…' : 'توقّف واعرض النتيجة'}
              </button>
            </>
          ) : (
            <>
              <p className="text-[12px] leading-relaxed text-[#b3a68c]">
                اضغط «ابدأ التسميع» واقرأ الآيات بصوت واضح؛ سيتابعك المحرك كلمة بكلمة ويرصد الخطأ أو النسيان أو الزيادة مباشرة.
              </p>
              <button
                type="button"
                onClick={startRec}
                disabled={modelLoading || !expected.length}
                className="btn-gold mx-auto mt-4 flex items-center gap-2 px-6 py-3.5 text-sm disabled:opacity-50"
              >
                {modelLoading ? <Loader2 size={15} className="animate-spin" /> : <Mic size={15} />}
                {modelLoading ? 'جارٍ تحميل النموذج…' : 'ابدأ التسميع'}
              </button>
              {recErr ? (
                <div className="mt-3 flex items-start justify-center gap-1.5 text-[11.5px] leading-relaxed text-red-400">
                  <AlertCircle size={14} className="mt-0.5 shrink-0" />
                  <span>{recErr}</span>
                </div>
              ) : null}
            </>
          )}
        </div>

        {/* النتيجة النهائية */}
        {finished ? (
          <div className="anim-up panel mt-4 p-5" style={{ animationDelay: '60ms' }}>
            <div className="flex items-center gap-4">
              <div className="relative h-28 w-28 shrink-0">
                <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
                  <circle cx="60" cy="60" r={R} fill="none" stroke="rgba(217,180,90,0.18)" strokeWidth="8" />
                  <circle
                    cx="60"
                    cy="60"
                    r={R}
                    fill="none"
                    stroke="url(#scoreGold)"
                    strokeWidth="8"
                    strokeLinecap="round"
                    strokeDasharray={C}
                    strokeDashoffset={C * (1 - score / 100)}
                    style={{ transition: 'stroke-dashoffset 0.6s ease' }}
                  />
                  <defs>
                    <linearGradient id="scoreGold" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="#f7ecc6" />
                      <stop offset="60%" stopColor="#d9b45a" />
                      <stop offset="100%" stopColor="#a4822f" />
                    </linearGradient>
                  </defs>
                </svg>
                <div className="absolute inset-0 grid place-items-center">
                  <span className="font-display gold-text text-2xl leading-none">
                    {toArabicDigits(score)}٪
                  </span>
                </div>
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-display text-lg text-[#f2e0a8]">
                  {score >= 95
                    ? 'ما شاء الله، إتقان ممتاز!'
                    : score >= 80
                      ? 'تسميع جيد جدًا، واصل'
                      : score >= 60
                        ? 'مستوى جيد وتحتاج مراجعة بسيطة'
                        : 'راجع الآيات وأعد المحاولة'}
                </p>
                <p className="mt-1 text-[11px] leading-relaxed text-[#a99b80]">
                  إجمالي الملاحظات: {toArabicDigits(mistakes.length)} (أخطاء حفظ:{' '}
                  {toArabicDigits(memMistakeCount)}) من أصل {toArabicDigits(totalWords)} كلمة.
                </p>
                <button
                  type="button"
                  onClick={reset}
                  className="btn-ghost-gold mt-2.5 flex items-center gap-1.5 px-3 py-1.5 text-[11px]"
                >
                  <RotateCcw size={12} />
                  إعادة التسميع
                </button>
              </div>
            </div>

            {mistakes.length === 0 ? (
              <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-3.5 text-[12px] text-emerald-600">
                <CheckCircle2 size={16} className="shrink-0" />
                لم يرصد المحرك أي أخطاء في هذه الجلسة — بارك الله في حفظك!
              </div>
            ) : (
              <div className="mt-4 space-y-2">
                <p className="flex items-center gap-1.5 text-[11px] font-bold text-[#d9b45a]">
                  <Sparkles size={12} />
                  تفاصيل الملاحظات المرصودة
                </p>
                {mistakes.map((m, i) => (
                  <div
                    key={m.id || i}
                    className="flex items-center justify-between gap-2 rounded-xl border border-red-400/25 bg-red-500/10 px-3.5 py-2.5 text-[12px]"
                  >
                    <span className="font-medium text-red-500">{errorLabel(m.errorClass)}</span>
                    <span className="text-[11px] text-[#a99b80]">
                      آية {toArabicDigits(m?.location?.ayah || fromN)} · كلمة{' '}
                      {toArabicDigits(m?.location?.word || 1)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : null}

        <GoldRule className="mx-auto mt-8 w-2/3 opacity-60" />
        <p className="px-4 py-6 text-center text-[10.5px] leading-relaxed text-[#6f6656]">
          محرك Tilawa (مفتوح المصدر · MIT) يعمل على جهازك للمساعدة على المراجعة ولا يُغني عن التلقّي من شيخ مجيد.
        </p>
      </div>
    </div>
  )
}
