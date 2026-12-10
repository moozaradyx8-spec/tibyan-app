import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Camera, Check, Clock, Heart, Lock, MapPin, Moon, ShieldCheck, Sparkles, X } from 'lucide-react'
import { Ornament } from './Ornaments'
import { OATH_OPTIONS, oathCountToday, saveOath } from '../salah-times'
import { usePrefs } from '../hooks/usePrefs'

export const PRAYER_LOCK_KEY = 'tibyan.prayerLock.v1'

const SAKINA_ADHKAR = [
  'أَسْتَغْفِرُ اللَّهَ (ثلاثًا)',
  'اللَّهُمَّ أَنْتَ السَّلَامُ وَمِنْكَ السَّلَامُ، تَبَارَكْتَ يَا ذَا الْجَلَالِ وَالْإِكْرَامِ',
  'سُبْحَانَ اللَّهِ · الْحَمْدُ لِلَّهِ · اللَّهُ أَكْبَرُ',
  'اللَّهُمَّ أَعِنِّي عَلَى ذِكْرِكَ وَشُكْرِكَ وَحُسْنِ عِبَادَتِكَ',
]

function stopStream(ref) {
  try {
    ref.current?.getTracks?.().forEach((t) => t.stop())
  } catch {
    /* ignore */
  }
  ref.current = null
}

function fmtSecs(s) {
  const m = Math.floor(s / 60)
  const rem = s % 60
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`
}

export default function PrayerLock({ startLocked = false, prayer = null, onClose }) {
  const { prefs, updatePrefs } = usePrefs()
  const isSakina = prefs.prayerLockMode !== 'camera'

  const [mode, setMode] = useState(startLocked ? 'locked' : 'intro')
  const [photo, setPhoto] = useState(null)
  const [camErr, setCamErr] = useState(null)
  const [starting, setStarting] = useState(false)
  const [oathPick, setOathPick] = useState(45)
  const [sworn, setSworn] = useState(false)

  // وضع السكينة وختمة: عداد الخشوع + أذكار بعد الصلاة
  const [focusMins, setFocusMins] = useState(5)
  const [elapsed, setElapsed] = useState(0)
  const [checkedAdhkar, setCheckedAdhkar] = useState([])

  const videoRef = useRef(null)
  const streamRef = useRef(null)

  useEffect(() => {
    if (mode !== 'locked' || !isSakina) return
    const id = setInterval(() => setElapsed((e) => e + 1), 1000)
    return () => clearInterval(id)
  }, [mode, isSakina])

  // الكاميرا تعمل فقط في وضع الكاميرا
  useEffect(() => {
    if (mode !== 'locked' || isSakina || photo) return
    let alive = true
    setStarting(true)
    setCamErr(null)
    ;(async () => {
      try {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          throw new Error('unsupported')
        }
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
          audio: false,
        })
        if (!alive) {
          stream.getTracks().forEach((t) => t.stop())
          return
        }
        streamRef.current = stream
        if (videoRef.current) {
          videoRef.current.srcObject = stream
          await videoRef.current.play().catch(() => {})
        }
      } catch {
        if (alive) setCamErr('لم نتمكّن من تشغيل الكاميرا — يمكنك التبديل إلى وضع السكينة بالأسفل.')
      }
      if (alive) setStarting(false)
    })()
    return () => {
      alive = false
      stopStream(streamRef)
    }
  }, [mode, isSakina, photo])

  useEffect(() => () => stopStream(streamRef), [])

  const capture = () => {
    const v = videoRef.current
    if (!v || !v.videoWidth) {
      setCamErr('الصورة لم تُجهّز بعد، انتظر لحظة ثم أعد المحاولة.')
      return
    }
    const targetW = 900
    const ratio = v.videoHeight / v.videoWidth || 1.33
    const canvas = document.createElement('canvas')
    canvas.width = targetW
    canvas.height = Math.round(targetW * ratio)
    const ctx = canvas.getContext('2d')
    ctx.drawImage(v, 0, 0, canvas.width, canvas.height)
    setPhoto(canvas.toDataURL('image/jpeg', 0.8))
    stopStream(streamRef)
  }

  const begin = () => {
    try {
      localStorage.setItem(PRAYER_LOCK_KEY, '1')
    } catch {
      /* ignore */
    }
    setElapsed(0)
    setMode('locked')
  }

  const unlock = () => {
    try {
      localStorage.removeItem(PRAYER_LOCK_KEY)
    } catch {
      /* ignore */
    }
    setPhoto(null)
    stopStream(streamRef)
    setMode('done')
  }

  const toggleDhikrCheck = (i) => {
    setCheckedAdhkar((prev) => (prev.includes(i) ? prev.filter((x) => x !== i) : [...prev, i]))
  }

  const target = typeof document !== 'undefined' ? document.getElementById('app-shell') : null

  const body = (
    <div
      dir="rtl"
      className="fixed inset-0 z-[60] flex flex-col bg-[#070605]"
      style={{ height: 'var(--visual-height, 100dvh)' }}
    >
      {/* ── intro ───────────────────────────────────────────── */}
      {mode === 'intro' ? (
        <div className="flex h-full flex-col overflow-y-auto px-5 pb-[calc(1.2rem+env(safe-area-inset-bottom,0px))] pt-[calc(1.2rem+env(safe-area-inset-top,0px))]">
          <div className="mx-auto w-full max-w-md">
            <button
              onClick={onClose}
              aria-label="إغلاق"
              className="ms-auto grid h-10 w-10 place-items-center rounded-full text-[#a99b80] transition hover:bg-white/5"
            >
              <X size={18} />
            </button>

            <div className="mt-2 text-center">
              <span className="mx-auto grid h-16 w-16 place-items-center rounded-full border border-[#d9b45a]/40 bg-[#d9b45a]/10 text-[#d9b45a]">
                {isSakina ? <Sparkles size={26} /> : <Lock size={26} />}
              </span>
              <h1 className="font-display gold-text mt-4 text-3xl">
                {isSakina ? 'وضع السكينة والصلاة' : 'قفل الصلاة'}
              </h1>
              <Ornament className="mx-auto mt-2 w-40 opacity-70" />
              <p className="mx-auto mt-3 max-w-sm text-[13px] leading-relaxed text-[#b3a68c]">
                {isSakina
                  ? 'لحظة هدوء وخشوع على طريقة ختمة وسكينة — تتوقّف شاشة التطبيق وقت الصلاة وتذكّرك بأذكار ما بعد الصلاة حتى تُتمّ صلاتك.'
                  : 'فعّل القفل قبل الأذان، فيتوقّف تبيان عن العمل حتى تصوّر سجادة الصلاة التي صلّيت عليها.'}
              </p>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-2">
              <button
                onClick={() => updatePrefs({ prayerLockMode: 'sakina' })}
                className={`rounded-2xl px-3 py-2.5 text-xs ${isSakina ? 'btn-gold' : 'panel text-[#b9ad93]'}`}
              >
                وضع السكينة وختمة
              </button>
              <button
                onClick={() => updatePrefs({ prayerLockMode: 'camera' })}
                className={`rounded-2xl px-3 py-2.5 text-xs ${!isSakina ? 'btn-gold' : 'panel text-[#b9ad93]'}`}
              >
                تحدي الكاميرا
              </button>
            </div>

            <div className="mt-5 space-y-2.5">
              {(isSakina
                ? [
                    { Icon: Moon, text: 'شاشة هادئة تذكّرك بوقت الصلاة وتبعدك عن التشتّت.' },
                    { Icon: Clock, text: 'مؤقت خشوع هادئ مع أذكار ما بعد الصلاة.' },
                    { Icon: Heart, text: 'تأكيد صادق بضغطة زر «أدّيت الصلاة — الحمد لله».' },
                    { Icon: MapPin, text: 'إمكانية التأجيل المؤقت لظرف طارئ.' },
                  ]
                : [
                    { Icon: Moon, text: 'اضغط «ابدأ الصلاة» عند الأذان أو قبل الوقت بقليل.' },
                    { Icon: Lock, text: 'تُغلق شاشة تبيان ولا يمكن استخدامه حتى تنتهي.' },
                    { Icon: Camera, text: 'صوّر سجادتك بكاميرا هاتفك ليُفتح القفل.' },
                    { Icon: ShieldCheck, text: 'القفل عهدٌ بينك وبين نفسك، وليس رقابةً عليك.' },
                  ]
              ).map(({ Icon, text }, i) => (
                <div key={i} className="panel flex items-center gap-3 px-4 py-3">
                  <Icon size={16} className="shrink-0 text-[#d9b45a]" />
                  <p className="text-[12.5px] leading-relaxed text-[#ddd2bb]">{text}</p>
                </div>
              ))}
            </div>

            <button onClick={begin} className="btn-gold mt-5 w-full py-3.5 text-sm">
              {isSakina ? 'ادخل وضع السكينة' : 'ابدأ الصلاة'}
            </button>
            <button
              onClick={onClose}
              className="mt-2 w-full py-2.5 text-center text-[11px] text-[#7d735f] hover:text-[#a99b80]"
            >
              ليس الآن
            </button>
          </div>
        </div>
      ) : null}

      {/* ── locked: Sakina & Khatma Mode ────────────────────── */}
      {mode === 'locked' && isSakina ? (
        <div className="flex h-full flex-col overflow-y-auto px-5 pb-[calc(1.2rem+env(safe-area-inset-bottom,0px))] pt-[calc(1.2rem+env(safe-area-inset-top,0px))]">
          <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-between py-2">
            <div className="text-center">
              <p className="text-[11px] tracking-[0.25em] text-[#d9b45a]/85">
                {prayer ? `حان وقت صلاة ${prayer.name}` : 'وقت السكينة والصلاة'}
              </p>
              <h1 className="font-display gold-text mt-1.5 text-4xl">أَرِحْنَا بِهَا يَا بِلَال</h1>
              <Ornament className="mx-auto mt-2 w-40 opacity-75" />
              <p className="mt-2 text-xs text-[#a99b80]">
                ﴿قَدْ أَفْلَحَ الْمُؤْمِنُونَ ۝ الَّذِينَ هُمْ فِي صَلَاتِهِمْ خَاشِعُونَ﴾
              </p>
            </div>

            {/* مؤقت الخشوع الهادئ */}
            <div className="panel-strong my-4 p-5 text-center">
              <p className="text-[11px] text-[#a99b80]">مدة السكينة والخشوع</p>
              <p className="font-display gold-text mt-1 text-4xl tabular-nums">{fmtSecs(elapsed)}</p>
              <div className="mt-3 flex justify-center gap-2">
                {[5, 10, 15].map((m) => (
                  <button
                    key={m}
                    onClick={() => setFocusMins(m)}
                    className={`rounded-full px-3 py-1 text-[11px] ${
                      focusMins === m ? 'btn-gold' : 'btn-ghost-gold'
                    }`}
                  >
                    {m} دقائق
                  </button>
                ))}
              </div>
              <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-[#d9b45a] transition-all"
                  style={{ width: `${Math.min(100, (elapsed / (focusMins * 60)) * 100)}%` }}
                />
              </div>
            </div>

            {/* أذكار ما بعد الصلاة */}
            <div className="panel p-4">
              <p className="mb-2 text-xs font-medium text-[#f2e0a8]">أذكار ما بعد الصلاة (اختياري)</p>
              <div className="space-y-2">
                {SAKINA_ADHKAR.map((line, i) => {
                  const done = checkedAdhkar.includes(i)
                  return (
                    <button
                      key={i}
                      onClick={() => toggleDhikrCheck(i)}
                      className={`flex w-full items-center gap-2.5 rounded-xl border px-3 py-2 text-start text-xs transition ${
                        done
                          ? 'border-[#d9b45a]/50 bg-[#d9b45a]/15 text-[#f2e0a8]'
                          : 'border-[#d9b45a]/15 text-[#c9bda3] hover:bg-white/[0.03]'
                      }`}
                    >
                      <span className={`grid h-5 w-5 shrink-0 place-items-center rounded-full border ${done ? 'border-[#d9b45a] bg-[#d9b45a] text-black' : 'border-[#d9b45a]/40'}`}>
                        {done ? <Check size={12} /> : null}
                      </span>
                      <span>{line}</span>
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="mt-4 space-y-2.5">
              <button onClick={unlock} className="btn-gold flex w-full items-center justify-center gap-2 py-3.5 text-sm">
                <Check size={16} />
                أدّيت الصلاة — الحمد لله
              </button>

              {prayer ? (
                <button
                  onClick={() => {
                    setSworn(false)
                    setMode('oath')
                  }}
                  className="btn-ghost-gold flex w-full items-center justify-center gap-1.5 py-2.5 text-xs"
                >
                  <MapPin size={13} />
                  تأجيل لظرف (يمين مؤقت)
                </button>
              ) : (
                <button
                  onClick={onClose}
                  className="w-full py-2 text-center text-[11px] text-[#7d735f] hover:text-[#a99b80]"
                >
                  إغلاق وضع السكينة
                </button>
              )}
            </div>
          </div>
        </div>
      ) : null}

      {/* ── locked: Camera Challenge Mode ───────────────────── */}
      {mode === 'locked' && !isSakina ? (
        <div className="flex h-full flex-col">
          <div className="shrink-0 px-5 pt-[calc(1rem+env(safe-area-inset-top,0px))] text-center">
            <p className="text-[10px] tracking-[0.4em] text-[#d9b45a]/80">
              {prayer ? `حان وقت صلاة ${prayer.name}` : 'حان وقت الصلاة'}
            </p>
            <h1 className="font-display gold-text mt-1 text-4xl">الله أكبر</h1>
            <p className="mt-1 text-[11px] text-[#a99b80]">
              تبيان مقفل الآن — صوّر سجادة الصلاة لفتحه
            </p>
          </div>

          <div className="relative mx-auto mt-4 w-full max-w-md flex-1 overflow-hidden rounded-3xl border border-[#d9b45a]/30 bg-black">
            {photo ? (
              <img src={photo} alt="سجادة الصلاة" className="h-full w-full object-cover" />
            ) : (
              <>
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  autoPlay
                  className="h-full w-full object-cover"
                />
                <div className="pointer-events-none absolute inset-0 grid place-items-center p-8">
                  <div className="h-full w-full rounded-2xl border-2 border-dashed border-[#d9b45a]/45" />
                </div>
                {starting ? (
                  <p className="absolute inset-x-0 bottom-3 text-center text-[10px] text-[#d9b45a]/80">
                    جارٍ تشغيل الكاميرا…
                  </p>
                ) : null}
                {camErr ? (
                  <p className="absolute inset-x-0 bottom-3 mx-auto max-w-[85%] rounded-xl bg-black/70 px-3 py-2 text-center text-[10px] leading-relaxed text-red-200">
                    {camErr}
                  </p>
                ) : null}
              </>
            )}
          </div>

          <div className="shrink-0 px-5 pb-[calc(1rem+env(safe-area-inset-bottom,0px))] pt-4">
            {photo ? (
              <div className="mx-auto w-full max-w-md">
                <button onClick={unlock} className="btn-gold flex w-full items-center justify-center gap-2 py-3.5 text-sm">
                  <Check size={16} />
                  أتممت الصلاة — افتح القفل
                </button>
                <button
                  onClick={() => {
                    setPhoto(null)
                    setCamErr(null)
                  }}
                  className="mt-2 w-full py-2 text-center text-[11px] text-[#7d735f] hover:text-[#a99b80]"
                >
                  إعادة التصوير
                </button>
              </div>
            ) : (
              <div className="mx-auto w-full max-w-md">
                <button
                  onClick={capture}
                  disabled={!!camErr}
                  className="btn-gold flex w-full items-center justify-center gap-2 py-3.5 text-sm disabled:opacity-40"
                >
                  <Camera size={17} />
                  تصوير سجادة الصلاة
                </button>
              </div>
            )}

            <button
              onClick={() => {
                stopStream(streamRef)
                updatePrefs({ prayerLockMode: 'sakina' })
              }}
              className="mx-auto mt-2.5 flex w-full max-w-md items-center justify-center gap-1.5 rounded-2xl border border-[#d9b45a]/25 bg-[#d9b45a]/[0.06] py-2.5 text-[11px] text-[#e6d3a3]"
            >
              <Sparkles size={13} />
              التبديل إلى وضع السكينة (بدون كاميرا)
            </button>

            {prayer ? (
              <button
                onClick={() => {
                  stopStream(streamRef)
                  setSworn(false)
                  setMode('oath')
                }}
                className="mx-auto mt-2 flex w-full max-w-md items-center justify-center gap-1.5 py-2 text-[11px] text-[#a99b80]"
              >
                <MapPin size={13} />
                أنا في مكان عام — تأجيل باليمين
              </button>
            ) : null}
          </div>
        </div>
      ) : null}

      {/* ── oath ────────────────────────────────────────────── */}
      {mode === 'oath' ? (
        <div className="flex h-full flex-col overflow-y-auto px-5 pb-[calc(1.2rem+env(safe-area-inset-bottom,0px))] pt-[calc(1.4rem+env(safe-area-inset-top,0px))]">
          <div className="mx-auto w-full max-w-md">
            <div className="text-center">
              <span className="mx-auto grid h-14 w-14 place-items-center rounded-full border border-[#c08a5a]/40 bg-[#c08a5a]/10 text-[#e3b489]">
                <MapPin size={22} />
              </span>
              <p className="mt-3 text-[10px] tracking-[0.35em] text-[#c08a5a]">عهد بينك وبين الله</p>
              <h1 className="font-display gold-text mt-1 text-3xl">تأجيل باليمين</h1>
              <Ornament className="mx-auto mt-2 w-36 opacity-70" />
            </div>

            <div className="mt-5 rounded-2xl border border-[#c08a5a]/35 bg-[#c08a5a]/[0.07] p-4 text-center">
              <p className="font-display text-lg leading-relaxed text-[#f2e0a8]">
                «والله العظيم سأصلّي {prayer?.name || 'الصلاة'} فور عودتي»
              </p>
              <p className="mt-2 text-[11px] leading-relaxed text-[#b3a68c]">
                يُفتح التطبيق مؤقتاً الآن، ثم يعود التذكير بعد المدة التي تختارها.
              </p>
            </div>

            <p className="mt-5 text-[11px] text-[#a99b80]">أعود خلال:</p>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {OATH_OPTIONS.map((m) => (
                <button
                  key={m}
                  onClick={() => setOathPick(m)}
                  className={`rounded-xl py-2.5 text-xs transition ${
                    oathPick === m
                      ? 'border border-[#d9b45a] bg-[#d9b45a]/18 font-bold text-[#f2e0a8]'
                      : 'panel text-[#b9ad93]'
                  }`}
                >
                  {m} دقيقة
                </button>
              ))}
            </div>

            <button
              onClick={() => setSworn((v) => !v)}
              className={`mt-5 flex w-full items-center gap-3 rounded-2xl border p-3.5 text-start transition ${
                sworn
                  ? 'border-[#d9b45a]/55 bg-[#d9b45a]/12 text-[#f2e0a8]'
                  : 'border-[#d9b45a]/20 bg-white/[0.02] text-[#b9ad93]'
              }`}
            >
              <span
                className={`grid h-6 w-6 shrink-0 place-items-center rounded-md border ${
                  sworn ? 'border-[#d9b45a] bg-[#d9b45a] text-[#170f04]' : 'border-[#d9b45a]/40'
                }`}
              >
                {sworn ? <Check size={14} /> : null}
              </span>
              <span className="text-xs leading-relaxed">
                أشهد بالله أنني في عذر/مكان عام الآن وسأصلّي فور تيسّر الأمر.
              </span>
            </button>

            {oathCountToday() > 0 ? (
              <p className="mt-3 text-center text-[10.5px] text-[#c08a5a]">
                ملاحظة: هذا هو التأجيل رقم {oathCountToday() + 1} لك اليوم.
              </p>
            ) : null}

            <button
              disabled={!sworn}
              onClick={() => {
                saveOath(prayer, oathPick)
                try {
                  localStorage.removeItem(PRAYER_LOCK_KEY)
                } catch {
                  /* ignore */
                }
                onClose?.('oath')
              }}
              className="btn-gold mt-5 w-full py-3.5 text-sm disabled:opacity-35"
            >
              تأكيد التأجيل والفتح مؤقتاً
            </button>

            <button
              onClick={() => setMode('locked')}
              className="mt-2 w-full py-2.5 text-center text-[11px] text-[#7d735f] hover:text-[#a99b80]"
            >
              رجوع لشاشة الصلاة
            </button>
          </div>
        </div>
      ) : null}

      {/* ── done ────────────────────────────────────────────── */}
      {mode === 'done' ? (
        <div className="grid flex-1 place-items-center px-6 text-center">
          <div className="max-w-sm">
            <span className="mx-auto grid h-16 w-16 place-items-center rounded-full border border-[#d9b45a]/50 bg-[#d9b45a]/15 text-[#d9b45a]">
              <Check size={28} />
            </span>
            <h1 className="font-display gold-text mt-4 text-3xl">تقبّل الله منك</h1>
            <Ornament className="mx-auto mt-2 w-36 opacity-75" />
            <p className="mt-3 text-xs leading-relaxed text-[#b3a68c]">
              طوبى لمن حفظ صلاته في وقتها. بارك الله في يومك.
            </p>
            <button onClick={() => onClose?.('done')} className="btn-gold mt-6 px-8 py-3 text-sm">
              عودة إلى تبيان
            </button>
          </div>
        </div>
      ) : null}
    </div>
  )

  return target ? createPortal(body, target) : body
}
