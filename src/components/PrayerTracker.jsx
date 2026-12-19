import { useEffect, useState } from 'react'
import { Check, CheckSquare } from 'lucide-react'
import { toArabicDigits } from '../data/surahs'

const ITEMS = [
  { id: 'fajr', label: 'الفجر' },
  { id: 'dhuhr', label: 'الظهر' },
  { id: 'asr', label: 'العصر' },
  { id: 'maghrib', label: 'المغرب' },
  { id: 'isha', label: 'العشاء' },
  { id: 'sunnah', label: 'السنن الرواتب' },
  { id: 'witr', label: 'الوتر / قيام الليل' },
]

function todayKey() {
  const d = new Date()
  return `tibyan.tracker.${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`
}

export default function PrayerTracker() {
  const [done, setDone] = useState({})

  useEffect(() => {
    try {
      const raw = localStorage.getItem(todayKey())
      if (raw) setDone(JSON.parse(raw))
    } catch {
      /* ignore */
    }
  }, [])

  const toggle = (id) => {
    setDone((prev) => {
      const next = { ...prev, [id]: !prev[id] }
      try {
        localStorage.setItem(todayKey(), JSON.stringify(next))
      } catch {
        /* ignore */
      }
      return next
    })
    try {
      navigator.vibrate?.(15)
    } catch {
      /* ignore */
    }
  }

  const count = ITEMS.filter((i) => done[i.id]).length

  return (
    <div className="panel mt-4 p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="flex items-center gap-2 text-xs font-bold text-[#d9b45a]">
          <CheckSquare size={15} />
          متابعة صلوات اليوم
        </p>
        <span className="rounded-full border border-[#d9b45a]/30 bg-[#d9b45a]/10 px-2.5 py-0.5 text-[10.5px] font-bold text-[#f2e0a8]">
          {toArabicDigits(count)} / {toArabicDigits(ITEMS.length)}
        </span>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
        {ITEMS.map((item) => {
          const checked = !!done[item.id]
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => toggle(item.id)}
              className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-xs font-bold transition ${
                checked
                  ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-600'
                  : 'border-[#d9b45a]/25 bg-white/[0.03] text-[#efe6d2] hover:border-[#d9b45a]/50'
              }`}
            >
              <span>{item.label}</span>
              <span
                className={`grid h-5 w-5 place-items-center rounded-full border ${
                  checked ? 'border-emerald-500 bg-emerald-500 text-white' : 'border-[#d9b45a]/40'
                }`}
              >
                {checked ? <Check size={12} /> : null}
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
