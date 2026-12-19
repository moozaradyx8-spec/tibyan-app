import { Link } from 'react-router-dom'
import { ChevronLeft, Clock, Lock, MapPin, Moon, Play, Settings2, Sunrise } from 'lucide-react'
import { useSalah } from '../hooks/useSalah'
import { computeTimes, fmtCountdown, fmtTime, LOCKABLE, METHODS, PRAYERS, arNum } from '../salah-times'
import { PageHeader, Ornament } from '../components/Ornaments'
import ManualTimes from '../components/ManualTimes'
import PrayerAlerts from '../components/PrayerAlerts'
import Qibla from '../components/Qibla'
import OathBanner from '../components/OathBanner'
import PrayerTracker from '../components/PrayerTracker'

export default function Prayer({ onOpenLock, onSetup }) {
  const { settings, times, status } = useSalah()
  const methodLabel = (METHODS.find((m) => m.id === settings.method) || METHODS[0]).label
  const manualMode = settings.timeMode === 'manual'

  const nextKey = status?.next?.key
  const currentKey = status?.current?.key

  return (
    <div className="h-full overflow-y-auto pb-nav">
      <PageHeader
        title="الصلاة"
        subtitle={settings.enabled ? settings.place || 'مواقيت اليوم والقبلة' : 'المواقيت · القبلة · القفل'}
        action={
          settings.enabled ? (
            <button
              onClick={() => onSetup(false)}
              aria-label="تعديل إعدادات الصلاة"
              className="grid h-10 w-10 place-items-center rounded-full border border-[#d9b45a]/25 text-[#d9b45a]"
            >
              <Settings2 size={17} />
            </button>
          ) : null
        }
      />

      <div className="mx-auto w-full max-w-6xl px-4 pt-4 md:px-8 md:pt-6">
        {!settings.enabled || !times ? (
          <div className="anim-up panel-strong px-5 py-10 text-center">
            <span className="mx-auto grid h-16 w-16 place-items-center rounded-full border border-[#d9b45a]/40 bg-[#d9b45a]/10 text-[#d9b45a]">
              <Moon size={26} />
            </span>
            <h2 className="font-display gold-text mt-4 text-2xl">
              {settings.enabled && !times ? 'تعذّر حساب المواقيت لهذا الموقع' : 'ميزة الصلاة غير مفعّلة'}
            </h2>
            <Ornament className="mx-auto mt-2 w-40 opacity-70" />
            <p className="mx-auto mt-3 max-w-md text-[12.5px] leading-relaxed text-[#b3a68c]">
              {settings.enabled && !times
                ? 'لم تُحسب المواقيت لموقعك. اكتب مواقيت مدينتك بنفسك في الأسفل، أو اضبط موقعك من جديد.'
                : 'فعّلها لتحصل على مواقيت الصلاة الخمسة على مدينتك، وبوصلة القبلة، وقفل تبيان عند دخول الوقت حتى تصوّر سجادة الصلاة.'}
            </p>
            <button onClick={() => onSetup(true)} className="btn-gold mx-auto mt-5 flex items-center gap-2 px-6 py-3 text-sm">
              <Play size={15} />
              {settings.enabled ? 'اضبط موقعي' : 'تفعيل ميزة الصلاة'}
            </button>
            <button
              onClick={() => onOpenLock()}
              className="btn-ghost-gold mx-auto mt-2 flex items-center gap-2 px-5 py-2.5 text-xs"
            >
              <Lock size={14} />
              قفل يدوي الآن
            </button>
            <div className="mx-auto mt-5 max-w-md text-right">
              <ManualTimes settings={settings} compact />
              <PrayerTracker />
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.15fr_1fr]">
            {/* ── next prayer ─────────────────────────────── */}
            <div className="space-y-4">
              <OathBanner />
              <PrayerTracker />
              <div className="anim-up panel-strong relative overflow-hidden p-5">
                <div className="absolute -left-6 -top-8 text-[#d9b45a]/10">
                  <Moon size={140} />
                </div>
                <div className="relative">
                  <p className="text-[11px] text-[#a99b80]">
                    {status?.next?.tomorrow ? 'الصلاة القادمة (غدًا)' : 'الصلاة القادمة'}
                  </p>
                  <div className="mt-1 flex items-end justify-between">
                    <h2 className="font-display text-4xl leading-none text-[#f2e0a8]">
                      {status?.next?.name || '—'}
                    </h2>
                    <span className="font-sans text-2xl text-[#d9b45a]">
                      {status ? fmtTime(times[status.next.key === 'sunrise' ? 'sunrise' : status.next.key]) : '—'}
                    </span>
                  </div>
                  <div className="mt-3 flex items-center gap-2 text-[12px] text-[#c9bda3]">
                    <Clock size={14} className="text-[#d9b45a]" />
                    {status ? `بعد ${fmtCountdown(status.nextIn)}` : '—'}
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2">
                    <button onClick={() => onOpenLock()} className="btn-gold flex items-center gap-1.5 px-4 py-2.5 text-xs">
                      <Lock size={13} />
                      ابدأ الصلاة (قفل الآن)
                    </button>
                    <Link to="/" className="btn-ghost-gold flex items-center gap-1 px-4 py-2.5 text-xs">
                      إلى المصحف
                      <ChevronLeft size={13} />
                    </Link>
                  </div>
                </div>
              </div>

              {/* ── اكتب مواقيتك بنفسك ─────────────────────── */}
              <div className="anim-up" style={{ animationDelay: '60ms' }}>
                <ManualTimes settings={settings} compact />
              </div>

              {/* ── today's times ───────────────────────────── */}
              <div className="anim-up mushaf-frame divide-y divide-[#d9b45a]/12 px-4 py-1.5" style={{ animationDelay: '70ms' }}>
                {PRAYERS.map((p) => {
                  const isNext = p.key === nextKey
                  const isCurrent = p.key === currentKey && !isNext
                  const locked = LOCKABLE.some((l) => l.key === p.key)
                  return (
                    <div
                      key={p.key}
                      className={`flex items-center justify-between rounded-xl px-2 py-2.5 ${
                        isNext ? 'bg-[#d9b45a]/12' : isCurrent ? 'bg-white/[0.03]' : ''
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span className={`text-sm ${isNext ? 'text-[#f2e0a8]' : p.optional ? 'text-[#8d8168]' : 'text-[#ddd2bb]'}`}>
                          {p.name}
                        </span>
                        {locked && !p.optional ? <Lock size={10} className="text-[#d9b45a]/60" /> : null}
                        {isNext ? (
                          <span className="rounded-full border border-[#d9b45a]/40 px-2 py-0.5 text-[9px] text-[#d9b45a]">
                            التالية
                          </span>
                        ) : null}
                      </div>
                      <span className={`font-sans text-sm ${isNext ? 'text-[#f2e0a8]' : 'text-[#a99b80]'}`}>
                        {times[p.key] == null ? '—' : fmtTime(times[p.key])}
                      </span>
                    </div>
                  )
                })}
              </div>

              <div className="anim-up" style={{ animationDelay: '120ms' }}>
                <PrayerAlerts settings={settings} times={times} />
              </div>

              <div className="anim-up panel p-4" style={{ animationDelay: '160ms' }}>
                <div className="flex items-start gap-2">
                  <MapPin size={14} className="mt-0.5 shrink-0 text-[#d9b45a]" />
                  <div className="min-w-0 flex-1">
                    <p className="text-[12px] text-[#ddd2bb]">
                      {settings.place || 'موقعك الحالي'} — {manualMode ? 'مواقيت كتبتها بنفسك' : methodLabel}
                    </p>
                    <p className="mt-0.5 text-[10.5px] leading-relaxed text-[#8d8168]">
                      {manualMode
                        ? 'المواقيت هي التي كتبتها بنفسك، وتعمل بلا إنترنت. '
                        : 'المواقيت تُحسب على جهازك بلا إنترنت. '}
                      القفل التلقائي {settings.autoLock ? 'مفعّل' : 'متوقف'} — يبدأ عند دخول الوقت ويُفتح
                      بتصوير سجادة الصلاة.
                    </p>
                  </div>
                  <button
                    onClick={() => onSetup(false)}
                    className="btn-ghost-gold shrink-0 px-3 py-1.5 text-[10px]"
                  >
                    تعديل
                  </button>
                </div>
              </div>
            </div>

            {/* ── qibla ───────────────────────────────────── */}
            <div className="anim-up" style={{ animationDelay: '110ms' }}>
              {settings.lat != null && settings.lng != null ? (
                <Qibla lat={settings.lat} lng={settings.lng} place={settings.place} />
              ) : null}

              <div className="panel mt-4 p-4">
                <p className="flex items-center gap-1.5 text-[11px] text-[#d9b45a]">
                  <Sunrise size={12} />
                  ملاحظة
                </p>
                <p className="mt-1 text-[11px] leading-relaxed text-[#a99b80]">
                  الاتجاه محسوب هندسيًا من إحداثياتك إلى الكعبة، وقراءة البوصلة تعتمد على حسّاس الهاتف —
                  فقد تنحرف قليلًا قرب المعادن.
                </p>
                <div className="mt-3 rounded-xl border border-[#d9b45a]/20 bg-[#d9b45a]/[0.05] px-3 py-2">
                  <p className="text-[10.5px] leading-relaxed text-[#b3a68c]">
                    <span className="text-[#d9b45a]">لماذا لا تُغلق تطبيقات الهاتف الأخرى؟</span> لأن نظام
                    أندرويد وiOS يمنع أي تطبيق من التحكم في تطبيق آخر أو إغلاقه. لذلك القفل يعمل داخل
                    تبيان: عند دخول الوقت تتوقف شاشته حتى تصوّر سجادة الصلاة، ولا بُدّ من فتح تبيان ليعمل
                    العدّاد والقفل.
                  </p>
                </div>
                <div className="mt-2 rounded-xl border border-[#c08a5a]/25 bg-[#c08a5a]/[0.06] px-3 py-2">
                  <p className="text-[10.5px] leading-relaxed text-[#cbb79e]">
                    <span className="text-[#e3b489]">في مكان عام؟</span> في شاشة القفل زر «أنا في مكان عام —
                    تأجيل باليمين»: تحلف أنك ستصلي عند عودتك، فيُفتح تبيان ويُقفل تلقائيًا بعد المدة التي
                    تختارها (٢٠ دقيقة إلى ثلاث ساعات).
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="h-8" />
        <p className="pb-6 text-center text-[10px] text-[#6f6656]">
          {arNum(5)} صلوات · حساب محلي بلا إنترنت · {methodLabel}
        </p>
      </div>
    </div>
  )
}
