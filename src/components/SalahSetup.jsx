import { useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  Camera,
  Check,
  ChevronLeft,
  Clock,
  Loader2,
  Lock,
  MapPin,
  Moon,
  ShieldAlert,
  X,
} from 'lucide-react'
import { computeTimes, METHODS, PRAYERS, qiblaBearing, toHM } from '../salah-times'
import { maps } from '../lib/maps'
import { Ornament } from './Ornaments'

// شاشة تفعيل ميزة الصلاة: السؤال → تحديد الموقع → تأكيد المواقيت
export default function SalahSetup({ firstRun = false, onClose, onDone }) {
  const [step, setStep] = useState(firstRun ? 'choice' : 'location')
  const [lat, setLat] = useState('')
  const [lng, setLng] = useState('')
  const [place, setPlace] = useState('')
  const [method, setMethod] = useState('mwl')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState(null)
  const [draft, setDraft] = useState(null)
  const hasCoords = lat !== '' && lng !== '' && Number.isFinite(Number(lat)) && Number.isFinite(Number(lng))
  const manualReady = !!draft && PRAYERS.filter((p) => !p.optional).every((p) => draft[p.key])

  const preview = useMemo(() => {
    if (!hasCoords) return null
    return computeTimes(new Date(), { lat: Number(lat), lng: Number(lng), method })
  }, [hasCoords, lat, lng, method])

  const bearing = hasCoords ? qiblaBearing(Number(lat), Number(lng)) : null

  // يبدأ كل حقل بالوقت المحسوب، ثم يعدّله المستخدم كما يسمعه من مسجده
  const seedDraft = (computed) => {
    const out = {}
    for (const p of PRAYERS) out[p.key] = computed && computed[p.key] != null ? toHM(computed[p.key]) : ''
    return out
  }

  const enterTimes = (la, lo) => {
    setDraft(seedDraft(computeTimes(new Date(), { lat: Number(la), lng: Number(lo), method })))
    setStep('times')
  }

  const locate = async () => {
    setErr(null)
    setBusy(true)
    try {
      if (!navigator.geolocation) throw new Error('unsupported')
      const pos = await new Promise((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 15000,
          maximumAge: 60000,
        })
      })
      const la = Number(pos.coords.latitude.toFixed(5))
      const lo = Number(pos.coords.longitude.toFixed(5))
      setLat(String(la))
      setLng(String(lo))
      enterTimes(la, lo)
      try {
        const { details, address } = await maps.reverseGeocode(la, lo)
        const city =
          details?.city || details?.town || details?.village || details?.state || details?.country
        setPlace(city || (address || '').split(',')[0] || '')
      } catch {
        /* الاسم اختياري — المواقيت تُحسب دون إنترنت */
      }
    } catch (e) {
      const code = e && e.code
      if (code === 1) setErr('لم تسمح للتطبيق بالوصول إلى موقعك. يمكنك إدخال الإحداثيات يدويًا.')
      else if (code === 2) setErr('تعذّر تحديد الموقع الآن، جرّب مرة أخرى أو أدخل الإحداثيات يدويًا.')
      else setErr('تعذّر تحديد الموقع. أدخل الإحداثيات يدويًا بالأسفل.')
    }
    setBusy(false)
  }

  const finish = () => {
    const written = draft || {}
    let manual = true
    if (hasCoords && preview) {
      const auto = seedDraft(preview)
      manual = JSON.stringify(written) !== JSON.stringify(auto)
    }
    onDone({
      enabled: true,
      asked: true,
      autoLock: true,
      lat: hasCoords ? Number(lat) : undefined,
      lng: hasCoords ? Number(lng) : undefined,
      place: place.trim(),
      method,
      timeMode: manual ? 'manual' : 'auto',
      manualTimes: manual ? written : {},
    })
  }

  const target = typeof document !== 'undefined' ? document.getElementById('app-shell') : null

  const body = (
    <div
      dir="rtl"
      className="fixed inset-0 z-[58] flex flex-col overflow-y-auto bg-[#070605]"
      style={{ height: 'var(--visual-height, 100dvh)' }}
    >
      <div className="mx-auto w-full max-w-md px-5 pb-[calc(1.4rem+env(safe-area-inset-bottom,0px))] pt-[calc(1.1rem+env(safe-area-inset-top,0px))]">
        <div className="flex items-center justify-between">
          <span className="text-[10px] tracking-[0.3em] text-[#d9b45a]/70">ميزة الصلاة</span>
          <button
            onClick={onClose}
            aria-label="إغلاق"
            className="grid h-9 w-9 place-items-center rounded-full text-[#a99b80] hover:bg-white/5"
          >
            <X size={17} />
          </button>
        </div>

        {/* ── choice ─────────────────────────────────────────── */}
        {step === 'choice' ? (
          <div className="anim-up mt-4">
            <div className="text-center">
              <span className="mx-auto grid h-16 w-16 place-items-center rounded-full border border-[#d9b45a]/40 bg-[#d9b45a]/10 text-[#d9b45a]">
                <Moon size={26} />
              </span>
              <h1 className="font-display gold-text mt-4 text-3xl leading-tight">
                أتفعّل لك ميزة الصلاة؟
              </h1>
              <Ornament className="mx-auto mt-2 w-40 opacity-70" />
              <p className="mt-3 text-[12.5px] leading-relaxed text-[#b3a68c]">
                نضبط مواقيت الصلاة على مدينتك، فإذا جاء وقت الأذان يُقفل تبيان ولا يُفتح إلا بعد أن تصوّر
                سجادة الصلاة.
              </p>
            </div>

            <div className="mt-5 space-y-2.5">
              {[
                { Icon: Clock, text: 'مواقيت الصلاة الخمسة تُحسب على جهازك بلا إنترنت.' },
                { Icon: Lock, text: 'عند دخول الوقت يتوقف تبيان ويُقفل، وفيه عدّاد للصلاة القادمة.' },
                { Icon: Camera, text: 'يُفتح القفل بعد تصوير سجادة الصلاة — الصورة لا تُحفظ ولا تُرسل.' },
              ].map(({ Icon, text }, i) => (
                <div key={i} className="panel flex items-center gap-3 px-4 py-3">
                  <Icon size={16} className="shrink-0 text-[#d9b45a]" />
                  <p className="text-[12.5px] leading-relaxed text-[#ddd2bb]">{text}</p>
                </div>
              ))}
            </div>

            <div className="mt-3 rounded-2xl border border-[#d9b45a]/20 bg-[#d9b45a]/[0.05] px-4 py-3">
              <p className="flex items-center gap-1.5 text-[11px] text-[#d9b45a]">
                <ShieldAlert size={12} />
                بصراحة تامة
              </p>
              <p className="mt-1 text-[11.5px] leading-relaxed text-[#a99b80]">
                لا يستطيع أي تطبيق ويب — ومنه تبيان — أن يُغلق تطبيقات أخرى على هاتفك، فالسماح بذلك داخل
                نظام التشغيل نفسه. القفل يعمل داخل تبيان: بمجرد فتحه في وقت الصلاة تجد الشاشة مقفلة حتى
                تصوّر سجادتك.
              </p>
            </div>

            <button onClick={() => setStep('location')} className="btn-gold mt-5 flex w-full items-center justify-center gap-2 py-3.5 text-sm">
              <Check size={16} />
              نعم، فعّل ميزة الصلاة
            </button>
            <button
              onClick={() => {
                setDraft(seedDraft(null))
                setStep('manual')
              }}
              className="btn-ghost-gold mt-2.5 flex w-full items-center justify-center gap-2 py-3.5 text-sm"
            >
              <Clock size={16} />
              أكتب المواقيت بنفسي (بلا هيئة ولا حساب)
            </button>
            <button
              onClick={onClose}
              className="mt-2 w-full py-2.5 text-center text-[11px] text-[#7d735f] hover:text-[#a99b80]"
            >
              لا، ليس الآن
            </button>
          </div>
        ) : null}

        {/* ── location ───────────────────────────────────────── */}
        {step === 'location' ? (
          <div className="anim-up mt-4">
            <h1 className="font-display text-2xl text-[#f2e0a8]">أين تُصلّي؟</h1>
            <p className="mt-1 text-[12px] leading-relaxed text-[#a99b80]">
              نحتاج موقعك لحساب المواقيت واتجاه القبلة. يبقى الموقع على جهازك ولا يُرسل إلى أي مكان.
            </p>

            <button
              onClick={locate}
              disabled={busy}
              className="btn-gold mt-5 flex w-full items-center justify-center gap-2 py-3.5 text-sm disabled:opacity-60"
            >
              {busy ? <Loader2 size={16} className="animate-spin" /> : <MapPin size={16} />}
              {busy ? 'جارٍ تحديد الموقع…' : 'استخدم موقعي الحالي'}
            </button>

            {err ? (
              <p className="mt-2 rounded-xl border border-red-400/25 bg-red-500/10 px-3 py-2 text-[11px] leading-relaxed text-red-200">
                {err}
              </p>
            ) : null}

            <div className="mt-5 flex items-center gap-3">
              <div className="gold-rule flex-1 opacity-60" />
              <span className="text-[10px] text-[#7d735f]">أو أدخلها يدويًا</span>
              <div className="gold-rule flex-1 opacity-60" />
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2">
              <label className="block">
                <span className="text-[10px] text-[#a99b80]">خط العرض</span>
                <input
                  value={lat}
                  onChange={(e) => setLat(e.target.value)}
                  inputMode="decimal"
                  dir="ltr"
                  placeholder="21.4225"
                  className="mt-1 w-full rounded-xl border border-[#d9b45a]/25 bg-[#11100d] px-3 py-2.5 text-sm text-[#efe6d2] outline-none focus:border-[#d9b45a]/60"
                />
              </label>
              <label className="block">
                <span className="text-[10px] text-[#a99b80]">خط الطول</span>
                <input
                  value={lng}
                  onChange={(e) => setLng(e.target.value)}
                  inputMode="decimal"
                  dir="ltr"
                  placeholder="39.8262"
                  className="mt-1 w-full rounded-xl border border-[#d9b45a]/25 bg-[#11100d] px-3 py-2.5 text-sm text-[#efe6d2] outline-none focus:border-[#d9b45a]/60"
                />
              </label>
            </div>

            <label className="mt-2 block">
              <span className="text-[10px] text-[#a99b80]">المدينة (اختياري)</span>
              <input
                value={place}
                onChange={(e) => setPlace(e.target.value)}
                placeholder="مكة المكرمة"
                className="mt-1 w-full rounded-xl border border-[#d9b45a]/25 bg-[#11100d] px-3 py-2.5 text-sm text-[#efe6d2] outline-none focus:border-[#d9b45a]/60"
              />
            </label>

            <button
              onClick={() => enterTimes(lat, lng)}
              disabled={!hasCoords}
              className="btn-ghost-gold mt-4 flex w-full items-center justify-center gap-1 py-3 text-sm disabled:opacity-40"
            >
              التالي
              <ChevronLeft size={16} />
            </button>
            <p className="mt-2 text-center text-[10px] text-[#6f6656]">
              تعرف إحداثياتك من خرائط جوجل: اضغط طويلًا على موقعك لتظهر الأرقام.
            </p>
          </div>
        ) : null}

        {/* ── times ──────────────────────────────────────────── */}
        {step === 'times' ? (
          <div className="anim-up mt-4">
            <h1 className="font-display text-2xl text-[#f2e0a8]">مواقيت اليوم</h1>
            <p className="mt-1 text-[12px] text-[#a99b80]">
              {place ? `${place} · ` : ''}
              {hasCoords ? `${Number(lat).toFixed(2)}، ${Number(lng).toFixed(2)}` : ''}
              {bearing != null ? ` · القبلة ${Math.round(bearing)}°` : ''}
            </p>

            <p className="mt-2 rounded-xl border border-[#d9b45a]/20 bg-[#d9b45a]/[0.05] px-3 py-2 text-[10.5px] leading-relaxed text-[#b3a68c]">
              هذه مواقيت محسوبة تقريبيًا. عدّل أي وقت كما تسمعه من مسجدك — والعدّاد والقفل يعملان على ما
              تكتبه أنت.
            </p>

            <div className="mushaf-frame mt-3 divide-y divide-[#d9b45a]/12 px-4 py-2">
              {(draft || preview) ? (
                PRAYERS.map((p) => (
                  <div key={p.key} className="flex items-center justify-between gap-3 py-2">
                    <span className="text-sm text-[#ddd2bb]">{p.name}</span>
                    <input
                      type="time"
                      dir="ltr"
                      aria-label={`وقت ${p.name}`}
                      value={(draft && draft[p.key]) || (preview ? toHM(preview[p.key]) : '')}
                      onChange={(e) =>
                        setDraft((d) => ({ ...(d || seedDraft(preview)), [p.key]: e.target.value }))
                      }
                      className="w-[7.5rem] rounded-lg border border-[#d9b45a]/35 bg-[#11100d] px-2 py-1.5 text-center text-[13px] tabular-nums text-[#f2e0a8] outline-none focus:border-[#d9b45a]/70"
                    />
                  </div>
                ))
              ) : (
                <p className="py-6 text-center text-xs text-[#a99b80]">
                  الإحداثيات غير صحيحة — ارجع للخطوة السابقة.
                </p>
              )}
            </div>

            <div className="mt-4">
              <p className="mb-2 text-[11px] text-[#a99b80]">طريقة الحساب</p>
              <div className="grid gap-1.5">
                {METHODS.map((m) => (
                  <button
                    key={m.id}
                    onClick={() => {
                      setMethod(m.id)
                      if (hasCoords) {
                        setDraft(
                          seedDraft(computeTimes(new Date(), { lat: Number(lat), lng: Number(lng), method: m.id })),
                        )
                      }
                    }}
                    className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-right text-[12px] transition ${
                      method === m.id
                        ? 'border-[#d9b45a]/60 bg-[#d9b45a]/12 text-[#f2e0a8]'
                        : 'border-white/10 bg-white/[0.03] text-[#ddd2bb]'
                    }`}
                  >
                    {m.label}
                    {method === m.id ? <Check size={14} className="text-[#d9b45a]" /> : null}
                  </button>
                ))}
              </div>
            </div>

            <button
              onClick={finish}
              disabled={!preview}
              className="btn-gold mt-5 flex w-full items-center justify-center gap-2 py-3.5 text-sm disabled:opacity-40"
            >
              <Lock size={16} />
              حفظ وتفعيل القفل
            </button>
            <button
              onClick={() => setStep('location')}
              className="mt-2 w-full py-2.5 text-center text-[11px] text-[#7d735f] hover:text-[#a99b80]"
            >
              تعديل الموقع
            </button>
          </div>
        ) : null}

        {/* ── manual ─────────────────────────────────────────── */}
        {step === 'manual' ? (
          <div className="anim-up mt-4">
            <h1 className="font-display text-2xl text-[#f2e0a8]">اكتب مواقيتك أنت</h1>
            <p className="mt-1 text-[12px] leading-relaxed text-[#a99b80]">
              اكتب الوقت الذي يُؤذَّن فيه عندك — بلا موقع ولا هيئة ولا طريقة حساب. هذه المواقيت هي التي
              يدور عليها عدّاد الصلاة والقفل والتنبيه.
            </p>

            <div className="mushaf-frame mt-4 divide-y divide-[#d9b45a]/12 px-4 py-2">
              {PRAYERS.map((p) => (
                <div key={p.key} className="flex items-center justify-between gap-3 py-2">
                  <span className="text-sm text-[#ddd2bb]">{p.name}</span>
                  <input
                    type="time"
                    dir="ltr"
                    aria-label={`وقت ${p.name}`}
                    value={(draft && draft[p.key]) || ''}
                    onChange={(e) => setDraft((d) => ({ ...(d || {}), [p.key]: e.target.value }))}
                    className="w-[7.5rem] rounded-lg border border-[#d9b45a]/35 bg-[#11100d] px-2 py-2 text-center text-[14px] tabular-nums text-[#f2e0a8] outline-none focus:border-[#d9b45a]/70"
                  />
                </div>
              ))}
            </div>

            <p className="mt-2 text-[10px] leading-relaxed text-[#7d735f]">
              الصلوات الخمس مطلوبة (الشروق اختياري). يمكنك تعديلها في أي وقت من صفحة الصلاة.
            </p>

            <button
              onClick={finish}
              disabled={!manualReady}
              className="btn-gold mt-4 flex w-full items-center justify-center gap-2 py-3.5 text-sm disabled:opacity-40"
            >
              <Lock size={16} />
              حفظ وتفعيل القفل
            </button>
            <button
              onClick={() => setStep('choice')}
              className="mt-2 w-full py-2.5 text-center text-[11px] text-[#7d735f] hover:text-[#a99b80]"
            >
              رجوع
            </button>
          </div>
        ) : null}
      </div>
    </div>
  )

  return target ? createPortal(body, target) : body
}
