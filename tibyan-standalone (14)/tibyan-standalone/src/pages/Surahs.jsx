import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Check, Search, X } from 'lucide-react'
import { SURAHS, toArabicDigits } from '../data/surahs'
import { useProgress } from '../hooks/useTibyan'
import { PageHeader } from '../components/Ornaments'

const FILTERS = [
  { id: 'all', label: 'الكل' },
  { id: 'مكية', label: 'مكية' },
  { id: 'مدنية', label: 'مدنية' },
  { id: 'read', label: 'المقروءة' },
]

export default function Surahs() {
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('all')
  const { readSurahs } = useProgress()

  const list = useMemo(() => {
    const q = query.trim()
    return SURAHS.filter((s) => {
      if (filter === 'مكية' && s.type !== 'مكية') return false
      if (filter === 'مدنية' && s.type !== 'مدنية') return false
      if (filter === 'read' && !readSurahs.includes(s.n)) return false
      if (!q) return true
      return s.name.includes(q) || String(s.n) === q || toArabicDigits(s.n) === q
    })
  }, [query, filter, readSurahs])

  return (
    <div className="h-full overflow-y-auto pb-nav">
      <PageHeader title="فهرس السور" subtitle={`${SURAHS.length} سورة · الرسم العثماني`} />

      <div className="mx-auto w-full max-w-6xl px-4 py-4 md:px-8">
        <div className="relative">
          <Search size={17} className="absolute end-4 top-1/2 -translate-y-1/2 text-[#a99b80]" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ابحث باسم السورة أو رقمها"
            className="w-full rounded-2xl border border-[#d9b45a]/25 bg-white/[0.04] py-3.5 pe-11 ps-4 text-sm text-[#efe6d2] placeholder:text-[#7d735f] focus:border-[#d9b45a]/60 focus:outline-none"
          />
          {query ? (
            <button
              onClick={() => setQuery('')}
              aria-label="مسح البحث"
              className="absolute start-2 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full text-[#a99b80]"
            >
              <X size={16} />
            </button>
          ) : null}
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              onClick={() => setFilter(f.id)}
              className={`rounded-full px-4 py-1.5 text-xs transition ${
                filter === f.id
                  ? 'border border-[#d9b45a]/60 bg-[#d9b45a]/15 text-[#f2e0a8]'
                  : 'border border-white/10 bg-white/[0.03] text-[#a99b80] hover:border-[#d9b45a]/35'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
          {list.map((s, i) => {
            const isRead = readSurahs.includes(s.n)
            return (
              <Link
                key={s.n}
                to={`/surah/${s.n}`}
                className="anim-up panel flex items-center gap-3 p-3 transition hover:border-[#d9b45a]/50 hover:bg-[#d9b45a]/[0.06]"
                style={{ animationDelay: `${Math.min(i, 12) * 25}ms` }}
              >
                <span className="ayah-star h-9 w-9 shrink-0 text-[13px]">
                  {toArabicDigits(s.n)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-display truncate text-base text-[#f2e0a8]">سورة {s.name}</p>
                  <p className="text-[11px] text-[#a99b80]">
                    {s.type} · {s.ayahs} آية
                  </p>
                </div>
                {isRead ? (
                  <span className="grid h-6 w-6 place-items-center rounded-full bg-[#d9b45a]/20 text-[#d9b45a]">
                    <Check size={13} />
                  </span>
                ) : null}
              </Link>
            )
          })}
        </div>

        {list.length === 0 ? (
          <p className="py-16 text-center text-sm text-[#a99b80]">لا توجد سورة مطابقة</p>
        ) : null}
      </div>
    </div>
  )
}
