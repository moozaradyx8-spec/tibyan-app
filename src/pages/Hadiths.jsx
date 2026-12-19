import { useMemo, useState } from 'react'
import { BookOpenCheck, ChevronDown, ChevronUp, Search, Sparkles } from 'lucide-react'
import { HADITH_CATEGORIES, HADITHS } from '../data/hadiths'
import { toArabicDigits } from '../data/surahs'
import { PageHeader, Ornament } from '../components/Ornaments'

export default function Hadiths() {
  const [cat, setCat] = useState('all')
  const [q, setQ] = useState('')
  const [openId, setOpenId] = useState('n1')

  const list = useMemo(() => {
    const t = q.trim()
    return HADITHS.filter((h) => {
      if (cat !== 'all' && h.category !== cat) return false
      if (!t) return true
      return (
        h.title.includes(t) ||
        h.text.includes(t) ||
        h.tafsir.includes(t) ||
        h.narrator.includes(t)
      )
    })
  }, [cat, q])

  return (
    <div className="h-full overflow-y-auto pb-nav">
      <PageHeader
        title="الأربعون النووية والأحاديث"
        subtitle={`${toArabicDigits(HADITHS.length)} حديثًا صحيحًا مع الشرح والتفسير الميسّر`}
        back="/"
      />

      <div className="mx-auto w-full max-w-4xl px-4 pt-4 md:px-8 md:pt-6">
        {/* بحث */}
        <div className="flex items-center gap-2 rounded-full border border-[#d9b45a]/30 bg-[#11100d]/80 px-4 py-1">
          <Search size={16} className="shrink-0 text-[#d9b45a]/80" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="ابحث في نص الحديث أو العنوان أو التفسير…"
            className="min-w-0 flex-1 bg-transparent py-2.5 text-sm text-[#efe6d2] outline-none placeholder:text-[#7d735f]"
          />
        </div>

        {/* تصنيفات */}
        <div className="mt-3 flex flex-wrap gap-2">
          {HADITH_CATEGORIES.map((c) => (
            <button
              key={c.id}
              onClick={() => setCat(c.id)}
              className={`rounded-full px-3.5 py-1.5 text-xs transition ${
                cat === c.id ? 'btn-gold' : 'btn-ghost-gold'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        {list.length === 0 ? (
          <div className="panel mt-5 px-5 py-12 text-center">
            <Ornament className="mx-auto w-32 opacity-50" />
            <p className="mt-3 text-sm text-[#a99b80]">لم نجد حديثًا يطابق بحثك</p>
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            {list.map((h) => {
              const isOpen = openId === h.id
              return (
                <div key={h.id} className="panel overflow-hidden transition hover:border-[#d9b45a]/45">
                  <button
                    onClick={() => setOpenId(isOpen ? null : h.id)}
                    className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-right"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        {h.number ? (
                          <span className="rounded-full bg-[#d9b45a]/20 px-2.5 py-0.5 text-[10.5px] font-bold text-[#d9b45a]">
                            حديث {toArabicDigits(h.number)}
                          </span>
                        ) : (
                          <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10.5px] text-emerald-300">
                            حديث مختار
                          </span>
                        )}
                        <span className="text-[10.5px] text-[#8d8168]">{h.source}</span>
                      </div>
                      <h3 className="font-display mt-1.5 text-lg text-[#f2e0a8]">{h.title}</h3>
                    </div>
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-[#d9b45a]/25 text-[#d9b45a]">
                      {isOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                    </span>
                  </button>

                  {isOpen ? (
                    <div className="border-t border-[#d9b45a]/15 px-4 pb-4 pt-3">
                      <p className="text-[11px] text-[#a99b80]">عن {h.narrator}:</p>
                      <p className="font-display mt-2 text-[1.15rem] leading-[2.1] text-[#efe6d2]">
                        {h.text}
                      </p>
                      <div className="mt-3 rounded-xl border border-[#d9b45a]/25 bg-[#d9b45a]/[0.06] p-3.5">
                        <p className="flex items-center gap-1.5 text-[11px] font-bold text-[#d9b45a]">
                          <Sparkles size={12} />
                          التفسير والفوائد
                        </p>
                        <p className="mt-1.5 text-[13px] leading-relaxed text-[#ddd2bb]">
                          {h.tafsir}
                        </p>
                      </div>
                    </div>
                  ) : null}
                </div>
              )
            })}
          </div>
        )}

        <div className="mt-6 flex items-center justify-center gap-2 text-[11px] text-[#7d735f]">
          <BookOpenCheck size={14} className="text-[#d9b45a]/70" />
          <span>الأربعون النووية للإمام النووي رحمه الله مع مختارات صحيحة</span>
        </div>
      </div>
    </div>
  )
}
