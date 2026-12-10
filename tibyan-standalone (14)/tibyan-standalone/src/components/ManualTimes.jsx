import { useEffect, useState } from 'react'
import { Check, Clock, RefreshCw, Zap } from 'lucide-react'
import { PRAYERS, computeTimes, toHM } from '../salah-times'
import { updateSalah } from '../hooks/useSalah'

/**
 * لوحة كتابة مواقيت الصلاة يدويًا.
 * المواقيت المحسوبة قد تختلف عن مسجدك بضع دقائق، فيكتب المستخدم المواقيت التي يسمعها بنفسه.
 */
export default function ManualTimes({ settings, compact = false }) {
  const computed = settings.lat != null && settings.lng != null ? computeTimes(new Date(), settings) : null
  const manual = settings.timeMode === 'manual'

  const seed = () => {
    const out = {}
    for (const p of PRAYERS) {
      const written = settings.manualTimes && settings.manualTimes[p.key]
      out[p.key] = written || (computed ? toHM(computed[p.key]) : '')
    }
    return out
  }

  const [draft, setDraft] = useState(seed)
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    setDraft(seed())
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings.timeMode, JSON.stringify(settings.manualTimes || {}), settings.lat, settings.lng, settings.method])

  const set = (key, value) => {
    setDraft((d) => ({ ...d, [key]: value }))
    setSaved(false)
  }

  const fillFromComputed = () => {
    if (!computed) return
    const out = {}
    for (const p of PRAYERS) out[p.key] = toHM(computed[p.key])
    setDraft(out)
    setSaved(false)
  }

  const save = () => {
    const clean = {}
    for (const p of PRAYERS) if (draft[p.key]) clean[p.key] = draft[p.key]
    updateSalah({ timeMode: 'manual', manualTimes: clean, enabled: true })
    setSaved(true)
  }

  const backToAuto = () => {
    updateSalah({ timeMode: 'auto', manualTimes: {} })
    setSaved(false)
  }

  return (
    <div className={compact ? 'panel-strong p-4' : 'panel p-4'}>
      <div className="flex items-start gap-2">
        <Clock size={15} className="mt-0.5 shrink-0 text-[#d9b45a]" />
        <div className="min-w-0 flex-1">
          <p className="text-[13px] text-[#f2e0a8]">أنا اللي أكتب المواقيت</p>
          <p className="mt-0.5 text-[10.5px] leading-relaxed text-[#8d8168]">
            اكتب الوقت الذي تسمعه من مسجدك: الفجر كذا، العصر كذا، المغرب كذا. لا تحتاج تختار هيئة ولا
            طريقة حساب — العدّاد والقفل التلقائي يمشون على مواقيتك أنت.
          </p>
        </div>
      </div>

      <div className="mt-3 divide-y divide-[#d9b45a]/12">
        {PRAYERS.map((p) => (
          <div key={p.key} className="flex items-center justify-between gap-3 py-2">
            <span className={`text-[13px] ${p.optional ? 'text-[#8d8168]' : 'text-[#ddd2bb]'}`}>{p.name}</span>
            <input
              type="time"
              value={draft[p.key] || ''}
              onChange={(e) => set(p.key, e.target.value)}
              dir="ltr"
              aria-label={`وقت ${p.name}`}
              className={`w-[7.5rem] rounded-lg border bg-[#11100d] px-2 py-2 text-center text-[14px] tabular-nums outline-none transition ${
                manual ? 'border-[#d9b45a]/45 text-[#f2e0a8]' : 'border-[#d9b45a]/20 text-[#ddd2bb]'
              } focus:border-[#d9b45a]/70`}
            />
          </div>
        ))}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button onClick={save} className="btn-gold flex items-center gap-1.5 px-4 py-2.5 text-[11.5px]">
          <Check size={13} />
          {saved ? 'تم الحفظ' : 'احفظ مواقيتي'}
        </button>
        <button
          onClick={fillFromComputed}
          disabled={!computed}
          className="btn-ghost-gold flex items-center gap-1.5 px-3.5 py-2.5 text-[11px] disabled:opacity-40"
        >
          <RefreshCw size={12} />
          املأ من الحساب
        </button>
        {manual ? (
          <button onClick={backToAuto} className="px-2 py-2 text-[10.5px] text-[#7d735f] hover:text-[#a99b80]">
            رجوع للحساب التلقائي
          </button>
        ) : null}
      </div>

      {manual ? (
        <p className="mt-2 flex items-center gap-1.5 text-[10px] text-[#d9b45a]">
          <Zap size={11} />
          المواقيت الحالية هي التي كتبتها بنفسك — وهي التي يعمل عليها القفل والتنبيه.
        </p>
      ) : (
        <p className="mt-2 text-[10px] leading-relaxed text-[#7d735f]">
          {computed
            ? 'المعروض الآن مواقيت محسوبة فلكيًا كنقطة بداية. عدّلها كما تسمعها ثم اضغط «احفظ مواقيتي».'
            : 'لا يوجد موقع محفوظ — اكتب مواقيتك كما تسمعها ثم اضغط «احفظ مواقيتي».'}
        </p>
      )}
    </div>
  )
}
