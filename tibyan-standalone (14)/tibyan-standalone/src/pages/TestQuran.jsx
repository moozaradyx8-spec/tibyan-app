import { useEffect, useMemo, useRef, useState } from 'react'
import { Eye, EyeOff, Loader2, Mic, Sparkles, Square, RotateCcw } from 'lucide-react'
import { audio } from '../lib/audio'
import { ai } from '../lib/ai'
import { SURAHS, toArabicDigits } from '../data/surahs'
import { loadSurah, errorMessage } from '../hooks/useQuran'
import { PageHeader, Ornament, GoldRule } from '../components/Ornaments'

// ── تطبيع النص العربي للمقارنة (بلا تشكيل ولا فروق رسم) ──────────
const DIACRITICS = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640\u06DD\u08F0-\u08F2]/g
const NON_LETTER = /[^\u0621-\u064A\s]/g

function normalize(text) {
  return String(text || '')
    .replace(DIACRITICS, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(NON_LETTER, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function tokens(text) {
  const n = normalize(text)
  return n ? n.split(' ') : []
}

// أطول تسلسل مشترك — يعطي مواضع الكلمات التي وُفّقت
function lcsFlags(expected, heard) {
  const a = expected.map(normalize)
  const b = heard.map(normalize)
  const n = a.length
  const m = b.length

  // مقطع طويل جدًا: مطابقة تسلسلية بسيطة توفيرًا للذاكرة
  if (n * m > 2_000_000) {
    const flags = new Array(n).fill(false)
    let j = 0
    for (let i = 0; i < n; i++) {
      for (let k = j; k < Math.min(m, j + 12); k++) {
        if (a[i] === b[k]) {
          flags[i] = true
          j = k + 1
          break
        }
      }
    }
    return flags
  }
  const dp = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1))
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1])
    }
  }
  const flags = new Array(n).fill(false)
  let i = 0
  let j = 0
  while (i < n && j < m) {
    if (a[i] === b[j]) {
      flags[i] = true
      i++
      j++
    } else if (dp[i + 1][j] >= dp[i][j + 1]) i++
    else j++
  }
  return flags
}

const R = 54
const C = 2 * Math.PI * R

export default function TestQuran() {
  const [surah, setSurah] = useState(1)
  const [from, setFrom] = useState('1')
  const [to, setTo] = useState('3')
  const [surahData, setSurahData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [loadErr, setLoadErr] = useState(null)
  const [showText, setShowText] = useState(true)

  const [recorder, setRecorder] = useState(null)
  const [busy, setBusy] = useState(false)
  const [heard, setHeard] = useState(null)
  const [recErr, setRecErr] = useState(null)
  const [analysis, setAnalysis] = useState(null)
  const [analysing, setAnalysing] = useState(false)

  const recRef = useRef(null)
  const playerRef = useRef(null)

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
        setTo(String(Math.min(3, count)))
      })
      .catch((e) => alive && setLoadErr(errorMessage(e)))
      .finally(() => alive && setLoading(false))
    return () => {
      alive = false
    }
  }, [surah])

  useEffect(
    () => () => {
      try {
        recRef.current?.cancel?.()
      } catch {
        /* تجاهل */
      }
      try {
        playerRef.current?.pause?.()
      } catch {
        /* تجاهل */
      }
    },
    [],
  )

  const total = surahData?.ayahs?.length || 0
  const fromN = Math.min(Math.max(1, Number(from) || 1), Math.max(1, total))
  const toN = Math.min(Math.max(fromN, Number(to) || fromN), Math.max(1, total))

  const expected = useMemo(() => {
    if (!surahData?.ayahs) return []
    return surahData.ayahs.filter((a) => a.n >= fromN && a.n <= toN)
  }, [surahData, fromN, toN])

  const expectedText = expected.map((a) => a.text).join(' ')
  const expectedWords = useMemo(() => tokens(expectedText), [expectedText])
  const heardWords = useMemo(() => (heard ? tokens(heard) : []), [heard])
  const flags = useMemo(
    () => (heard ? lcsFlags(expectedWords, heardWords) : []),
    [heard, expectedWords, heardWords],
  )
  const matched = flags.filter(Boolean).length
  const score = expectedWords.length ? Math.round((matched / expectedWords.length) * 100) : 0

  const startRec = async () => {
    setRecErr(null)
    setHeard(null)
    setAnalysis(null)
    if (!audio.isSupported) {
      setRecErr('جهازك أو المتصفح لا يدعم التسجيل الصوتي. جرّب من متصفح آخر.')
      return
    }
    try {
      setBusy(true)
      const rec = await audio.record()
      recRef.current = rec
      setRecorder(rec)
    } catch (e) {
      setBusy(false)
      setRecErr(e?.code === 'MIC_DENIED' ? 'لم تسمح بالإذن للمايك. اسمح به من إعدادات المتصفح.' : 'تعذّر بدء التسجيل، تحقّق من إذن المايك.')
    }
  }

  const stopRec = async () => {
    const rec = recRef.current
    if (!rec) return
    setBusy(true)
    try {
      const { text } = await rec.stop()
      setHeard(text || '')
    } catch (e) {
      setRecErr(e?.say || 'تعذّر تفريغ التسجيل، حاول مرة أخرى في مكان أهدأ.')
    } finally {
      recRef.current = null
      setRecorder(null)
      setBusy(false)
    }
  }

  const analyse = async () => {
    if (!heard) return
    setAnalysing(true)
    setAnalysis(null)
    try {
      const missing = expectedWords.filter((_, i) => !flags[i])
      const { text } = await ai.run(
        `تسميع طالب لآيات من سورة ${SURAHS.find((s) => s.n === surah)?.name || ''} (الآيات ${fromN}-${toN}).\n\nالنص الصحيح:\n${expectedText}\n\nما سُمع من التسميع (تفريغ آلي قد يخطئ):\n${heard}\n\nكلمات ناقصة بحسب المقارنة: ${missing.slice(0, 25).join(' · ') || 'لا شيء'}\n\nاكتب في ٣-٥ أسطر: تقديرًا للمستوى، وأهم الأخطاء، ونصيحة عملية واحدة للمراجعة. كن مشجعًا ومختصرًا، وذكّر أن التفريغ الآلي قد يخطئ وأن التقييم النهائي للأذن البشرية.`,
      )
      setAnalysis(text || '')
    } catch (e) {
      setAnalysis(e?.say || 'تعذّر التحليل الآن، لكن نتيجتك ظاهرة أعلاه.')
    } finally {
      setAnalysing(false)
    }
  }

  const reset = () => {
    setHeard(null)
    setAnalysis(null)
    setRecErr(null)
  }

  return (
    <div className="h-full overflow-y-auto pb-nav">
      <PageHeader title="اختبر حفظك" subtitle="سمّع الآيات ويقيس لك التطبيق دقتها" />

      <div className="mx-auto w-full max-w-3xl px-4 pt-4 md:pt-6">
        {/* اختيار السورة والآيات */}
        <div className="anim-up panel p-4">
          <label className="block">
            <span className="text-[10.5px] text-[#a99b80]">السورة</span>
            <select
              value={surah}
              onChange={(e) => setSurah(Number(e.target.value))}
              className="mt-1 w-full rounded-xl border border-[#d9b45a]/25 bg-[#11100d] px-3 py-2.5 text-sm text-[#efe6d2] outline-none focus:border-[#d9b45a]/60"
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
                onChange={(e) => setFrom(e.target.value)}
                inputMode="numeric"
                className="mt-1 w-full rounded-xl border border-[#d9b45a]/25 bg-[#11100d] px-3 py-2.5 text-sm text-[#efe6d2] outline-none focus:border-[#d9b45a]/60"
              />
            </label>
            <label className="block">
              <span className="text-[10.5px] text-[#a99b80]">إلى آية</span>
              <input
                value={to}
                onChange={(e) => setTo(e.target.value)}
                inputMode="numeric"
                className="mt-1 w-full rounded-xl border border-[#d9b45a]/25 bg-[#11100d] px-3 py-2.5 text-sm text-[#efe6d2] outline-none focus:border-[#d9b45a]/60"
              />
            </label>
          </div>
          <p className="mt-2 text-[10px] text-[#7d735f]">
            {total ? `سورة ${SURAHS.find((s) => s.n === surah)?.name} فيها ${toArabicDigits(total)} آية` : 'جارٍ التحميل…'}
          </p>
        </div>

        {/* النص المطلوب */}
        <div className="anim-up mushaf-frame mt-4 p-5" style={{ animationDelay: '60ms' }}>
          <div className="flex items-center justify-between">
            <p className="text-[10px] tracking-[0.25em] text-[#d9b45a]/80">المطلوب تسميعه</p>
            <button onClick={() => setShowText((v) => !v)} className="flex items-center gap-1 text-[10.5px] text-[#d9b45a]">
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
            <p className="py-8 text-center text-[12px] text-red-300">{loadErr}</p>
          ) : showText ? (
            <div className="mt-3 space-y-3">
              {expected.map((a) => (
                <p key={a.n} className="font-quran text-[1.12rem] leading-[2.2] text-[#efe6d2] md:text-[1.3rem]">
                  {a.text}
                  <span className="ayah-star mx-1">{toArabicDigits(a.n)}</span>
                </p>
              ))}
            </div>
          ) : (
            <div className="py-10 text-center">
              <Ornament className="mx-auto w-40 opacity-60" />
              <p className="mt-3 text-[12px] text-[#a99b80]">
                النص مخفي — سمّع من حفظك ثم اضغط «توقّف» لقياس الدقة
              </p>
            </div>
          )}
        </div>

        {/* التسجيل */}
        <div className="anim-up mt-4 panel-strong p-5 text-center" style={{ animationDelay: '110ms' }}>
          {recorder ? (
            <>
              <div className="mx-auto grid h-20 w-20 place-items-center rounded-full border border-red-400/40 bg-red-500/10">
                <span className="h-4 w-4 animate-pulse rounded-full bg-red-400" />
              </div>
              <p className="mt-3 text-[12.5px] text-[#f2e0a8]">جارٍ التسجيل… سمّع الآيات بصوت واضح</p>
              <button onClick={stopRec} className="btn-gold mx-auto mt-4 flex items-center gap-2 px-6 py-3 text-sm">
                <Square size={14} />
                توقّف وقيّم
              </button>
            </>
          ) : (
            <>
              <p className="text-[12px] leading-relaxed text-[#b3a68c]">
                اضغط المايك وسمّع الآيات المطلوبة، وسنقارن ما سُمع بالنص القرآني ونعطيك نسبة الدقة
                والكلمات الناقصة.
              </p>
              <button
                onClick={startRec}
                disabled={busy || !expectedWords.length}
                className="btn-gold mx-auto mt-4 flex items-center gap-2 px-6 py-3.5 text-sm disabled:opacity-50"
              >
                {busy ? <Loader2 size={15} className="animate-spin" /> : <Mic size={15} />}
                {busy ? 'جارٍ التحضير…' : 'ابدأ التسميع'}
              </button>
              {recErr ? <p className="mt-3 text-[11px] text-red-300">{recErr}</p> : null}
            </>
          )}
        </div>

        {/* النتيجة */}
        {heard !== null ? (
          <div className="anim-up mt-4 panel p-5" style={{ animationDelay: '60ms' }}>
            <div className="flex items-center gap-4">
              <div className="relative h-32 w-32 shrink-0">
                <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
                  <circle cx="60" cy="60" r={R} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="8" />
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
                  <span className="font-display gold-text text-3xl leading-none">{toArabicDigits(score)}٪</span>
                </div>
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-display text-lg text-[#f2e0a8]">
                  {score >= 90 ? 'ما شاء الله، إتقان' : score >= 70 ? 'تسميع جيد، واصل' : score >= 40 ? 'تحتاج مراجعة' : 'راجع الآيات من جديد'}
                </p>
                <p className="mt-1 text-[11px] leading-relaxed text-[#a99b80]">
                  وُفّق {toArabicDigits(matched)} من {toArabicDigits(expectedWords.length)} كلمة ·
                  التفريغ الآلي قد يخطئ، فاعتبر النسبة تقديرًا.
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <button onClick={reset} className="btn-ghost-gold flex items-center gap-1.5 px-3 py-2 text-[11px]">
                    <RotateCcw size={12} />
                    إعادة
                  </button>
                  <button
                    onClick={analyse}
                    disabled={analysing}
                    className="btn-ghost-gold flex items-center gap-1.5 px-3 py-2 text-[11px] disabled:opacity-60"
                  >
                    {analysing ? <Loader2 size={12} className="animate-spin" /> : <Sparkles size={12} />}
                    تحليل الأداء
                  </button>
                </div>
              </div>
            </div>

            {/* diff */}
            <div className="mt-4">
              <p className="text-[10.5px] text-[#8d8168]">مواضع الوفاق والخلاف</p>
              <p className="font-quran mt-2 text-[1.08rem] leading-[2.2]">
                {expectedWords.map((w, i) => (
                  <span
                    key={i}
                    className={
                      flags[i]
                        ? 'text-[#e8dcc0]'
                        : 'mx-[1px] rounded bg-red-500/15 px-[2px] text-red-200 underline decoration-red-400/40'
                    }
                  >
                    {w}{' '}
                  </span>
                ))}
              </p>
            </div>

            {heard ? (
              <div className="mt-4 rounded-xl border border-white/10 bg-white/[0.03] p-3">
                <p className="text-[10.5px] text-[#8d8168]">ما سُمع من تسميعك</p>
                <p className="mt-1 text-[12px] leading-relaxed text-[#c9bda3]">{heard}</p>
              </div>
            ) : (
              <p className="mt-4 text-[11px] text-[#a99b80]">
                لم نتمكّن من تفريغ أي كلام — تأكد من المايك وسمّع بصوت أعلى.
              </p>
            )}

            {analysis ? (
              <div className="mt-4 rounded-xl border border-[#d9b45a]/25 bg-[#d9b45a]/[0.06] p-3">
                <p className="flex items-center gap-1.5 text-[10.5px] text-[#d9b45a]">
                  <Sparkles size={11} />
                  تحليل الأداء
                </p>
                <p className="mt-1 whitespace-pre-wrap text-[12px] leading-relaxed text-[#ddd2bb]">{analysis}</p>
              </div>
            ) : null}
          </div>
        ) : null}

        <GoldRule className="mx-auto mt-8 w-2/3 opacity-60" />
        <p className="px-4 py-6 text-center text-[10.5px] leading-relaxed text-[#6f6656]">
          التقييم آليّ للمساعدة على المراجعة ولا يُغني عن التلقّي من شيخ مجيد
        </p>
      </div>
    </div>
  )
}
