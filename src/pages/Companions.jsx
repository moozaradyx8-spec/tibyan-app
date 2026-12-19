import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronLeft, Search, Users } from 'lucide-react'
import { COMPANIONS } from '../data/companions'
import { toArabicDigits } from '../data/surahs'
import { PageHeader, Ornament } from '../components/Ornaments'

export default function Companions() {
  const [q, setQ] = useState('')

  const list = useMemo(() => {
    const t = q.trim()
    if (!t) return COMPANIONS
    return COMPANIONS.filter(
      (c) => c.name.includes(t) || c.title.includes(t) || c.brief.includes(t),
    )
  }, [q])

  return (
    <div className="h-full overflow-y-auto pb-nav">
      <PageHeader
        title="قصص الصحابة"
        subtitle={`${toArabicDigits(COMPANIONS.length)} صحابيًّا · كل سيرة في ٥ صفحات كاملة تغطي حياته`}
        back="/"
      />

      <div className="mx-auto w-full max-w-5xl px-4 pt-4 md:px-8 md:pt-6">
        <div className="flex items-center gap-2 rounded-full border border-[#d9b45a]/30 bg-[#11100d]/80 px-4 py-1">
          <Search size={16} className="shrink-0 text-[#d9b45a]/80" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="ابحث باسم الصحابي أو لقبه…"
            className="min-w-0 flex-1 bg-transparent py-2.5 text-sm text-[#efe6d2] outline-none placeholder:text-[#7d735f]"
          />
        </div>

        {list.length === 0 ? (
          <div className="panel mt-5 px-5 py-12 text-center">
            <Ornament className="mx-auto w-32 opacity-50" />
            <p className="mt-3 text-sm text-[#a99b80]">لم نجد سيرة بهذا الاسم</p>
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 md:gap-4 lg:grid-cols-3">
            {list.map((c, i) => (
              <Link
                key={c.id}
                to={`/companions/${c.id}`}
                className="panel anim-up group flex flex-col p-4 transition hover:border-[#d9b45a]/50 hover:bg-[#d9b45a]/[0.06] md:p-5"
                style={{ animationDelay: `${Math.min(i * 25, 300)}ms` }}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="font-display text-xl text-[#f2e0a8]">{c.name}</h3>
                    <p className="mt-0.5 text-[11px] text-[#d9b45a]/85">{c.title}</p>
                  </div>
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-[#d9b45a]/25 text-[#d9b45a] transition group-hover:bg-[#d9b45a]/15">
                    <Users size={15} />
                  </span>
                </div>
                <p className="mt-3 line-clamp-3 flex-1 text-[12.5px] leading-relaxed text-[#b3a68c]">
                  {c.brief}
                </p>
                <div className="mt-3 flex items-center justify-between border-t border-white/5 pt-2.5">
                  <span className="text-[10px] text-[#7d735f]">{toArabicDigits(c.pages.length)} صفحات كاملة</span>
                  <span className="flex items-center gap-0.5 text-[10px] text-[#d9b45a]">
                    اقرأ السيرة
                    <ChevronLeft size={12} />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
