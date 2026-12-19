import { useEffect, useMemo, useState } from 'react'
import { Check, Copy, Heart, Search, Sparkles } from 'lucide-react'
import { ADHKAR, ADHKAR_CATEGORIES, searchAdhkar } from '../data/adhkar'
import { db } from '../lib/db'
import { PageHeader, Ornament, GoldRule } from '../components/Ornaments'

const FEATURED = ['quran-1', 'tawba-2']

export default function Adhkar() {
  const [cat, setCat] = useState('all')
  const [q, setQ] = useState('')
  const [openId, setOpenId] = useState(null)
  const [copied, setCopied] = useState(null)
  const [favs, setFavs] = useState([])
  const [counts, setCounts] = useState({})

  useEffect(() => {
    let alive = true
    db.get('adhkar_fav', 'me')
      .then((row) => {
        if (alive && row && Array.isArray(row.ids)) setFavs(row.ids)
      })
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [])

  const toggleFav = async (id) => {
    const next = favs.includes(id) ? favs.filter((x) => x !== id) : [...favs, id]
    setFavs(next)
    try {
      await db.upsert('adhkar_fav', { ids: next }, 'me')
    } catch {
      /* يبقى محفوظًا على الشاشة */
    }
  }

  const copy = async (d) => {
    const text = `${d.body}\n\n${d.title}${d.source ? ` — ${d.source}` : ''}`
    try {
      await navigator.clipboard.writeText(text)
      setCopied(d.id)
      setTimeout(() => setCopied(null), 1600)
    } catch {
      setCopied(null)
    }
  }

  const list = useMemo(() => {
    const base = cat === 'all' ? ADHKAR : ADHKAR.filter((d) => d.cat === cat)
    return searchAdhkar(base, q)
  }, [cat, q])

  const featured = ADHKAR.filter((d) => FEATURED.includes(d.id))
  const favList = ADHKAR.filter((d) => favs.includes(d.id))

  const Card = ({ d, delay = 0 }) => {
    const open = openId === d.id
    const isFav = favs.includes(d.id)
    return (
      <article
        className={`panel anim-up overflow-hidden transition ${open ? 'border-[#d9b45a]/55 bg-[#d9b45a]/[0.06]' : 'hover:border-[#d9b45a]/40'}`}
        style={{ animationDelay: `${delay}ms` }}
      >
        <button onClick={() => setOpenId(open ? null : d.id)} className="flex w-full items-start gap-3 p-4 text-right">
          <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full border border-[#d9b45a]/30 bg-[#d9b45a]/10 text-[#d9b45a]">
            <Sparkles size={14} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="font-display block text-[15px] leading-snug text-[#f2e0a8]">{d.title}</span>
            <span className="mt-0.5 block text-[10.5px] text-[#8d8168]">
              {d.source}
              {d.repeat ? ` · تُقال ${d.repeat} مرة` : ''}
            </span>
          </span>
          <span className={`shrink-0 text-[10px] text-[#d9b45a] ${open ? 'rotate-180' : ''} transition`}>▾</span>
        </button>

        {open ? (
          <div className="px-4 pb-4">
            <div className="gold-rule mb-3 opacity-50" />
            <p className="font-quran text-[1.1rem] leading-[2.2] text-[#efe6d2] md:text-[1.25rem]">{d.body}</p>
            {d.note ? (
              <p className="mt-3 rounded-xl border border-[#d9b45a]/18 bg-[#d9b45a]/[0.05] px-3 py-2 text-[11px] leading-relaxed text-[#b3a68c]">
                {d.note}
              </p>
            ) : null}
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {(() => {
                const target = Math.max(1, Number(d.repeat) || 1)
                const cur = counts[d.id] || 0
                const done = cur >= target
                return (
                  <button
                    onClick={() => {
                      setCounts((prev) => ({ ...prev, [d.id]: done ? 0 : cur + 1 }))
                      try { navigator.vibrate?.(done ? 35 : 15) } catch {}
                    }}
                    className={`rounded-full px-4 py-2 text-[11px] font-bold transition ${
                      done
                        ? 'border border-emerald-500/60 bg-emerald-500/15 text-emerald-600'
                        : 'btn-gold'
                    }`}
                  >
                    {done ? `تم بحمد الله (${target}/${target})` : `تسبيح ${cur} / ${target}`}
                  </button>
                )
              })()}
              <button onClick={() => copy(d)} className="btn-ghost-gold flex items-center gap-1.5 px-3 py-2 text-[11px]">
                {copied === d.id ? <Check size={12} /> : <Copy size={12} />}
                {copied === d.id ? 'تم النسخ' : 'نسخ الدعاء'}
              </button>
              <button
                onClick={() => toggleFav(d.id)}
                className={`flex items-center gap-1.5 rounded-full border px-3 py-2 text-[11px] transition ${
                  isFav
                    ? 'border-[#d9b45a]/60 bg-[#d9b45a]/15 text-[#f2e0a8]'
                    : 'border-white/12 text-[#a99b80] hover:border-[#d9b45a]/40'
                }`}
              >
                <Heart size={12} className={isFav ? 'fill-[#d9b45a]' : ''} />
                {isFav ? 'في المفضلة' : 'أضف للمفضلة'}
              </button>
            </div>
          </div>
        ) : null}
      </article>
    )
  }

  return (
    <div className="h-full overflow-y-auto pb-nav">
      <PageHeader title="الأدعية والأذكار" subtitle={`${ADHKAR.length} دعاءً مختارًا بمصادره`} />

      <div className="mx-auto w-full max-w-6xl px-4 pt-4 md:px-8 md:pt-6">
        {/* search */}
        <div className="anim-up flex items-center gap-2 rounded-full border border-[#d9b45a]/30 bg-[#11100d]/85 px-4 py-1">
          <Search size={16} className="shrink-0 text-[#d9b45a]/80" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="ابحث في الأدعية… (توبة، رزق، شفاء)"
            className="min-w-0 flex-1 bg-transparent py-2.5 text-[13px] text-[#efe6d2] outline-none placeholder:text-[#7d735f]"
          />
        </div>

        {/* categories */}
        <div className="anim-up -mx-4 mt-3 overflow-x-auto px-4 pb-1" style={{ animationDelay: '50ms' }}>
          <div className="flex w-max gap-2">
            {ADHKAR_CATEGORIES.map((c) => (
              <button
                key={c.id}
                onClick={() => setCat(c.id)}
                className={`whitespace-nowrap rounded-full border px-3.5 py-2 text-[11.5px] transition ${
                  cat === c.id
                    ? 'border-[#d9b45a]/60 bg-[#d9b45a]/15 text-[#f2e0a8]'
                    : 'border-white/10 bg-white/[0.03] text-[#a99b80] hover:border-[#d9b45a]/35'
                }`}
              >
                {c.name}
              </button>
            ))}
          </div>
        </div>

        {/* featured */}
        {cat === 'all' && !q ? (
          <section className="mt-4 grid gap-3 md:grid-cols-2">
            {featured.map((d, i) => (
              <div
                key={d.id}
                className="anim-up mushaf-frame relative overflow-hidden p-5"
                style={{ animationDelay: `${80 + i * 60}ms` }}
              >
                <p className="text-[10px] tracking-[0.25em] text-[#d9b45a]/80">دعاء مختار</p>
                <h2 className="font-display mt-1 text-xl text-[#f2e0a8]">{d.title}</h2>
                <Ornament className="mt-1 w-28 opacity-60" />
                <p className="font-quran mt-3 line-clamp-4 text-[1.02rem] leading-[2] text-[#e3d8c0]">{d.body}</p>
                <button
                  onClick={() => {
                    setOpenId(d.id)
                    setCat(d.cat)
                  }}
                  className="btn-ghost-gold mt-3 px-3.5 py-2 text-[11px]"
                >
                  اقرأ الدعاء كاملًا
                </button>
              </div>
            ))}
          </section>
        ) : null}

        {/* favorites */}
        {cat === 'all' && !q && favList.length ? (
          <section className="mt-6">
            <h2 className="font-display mb-3 flex items-center gap-2 text-lg text-[#f2e0a8]">
              <Heart size={16} className="fill-[#d9b45a] text-[#d9b45a]" />
              مفضّلتي
            </h2>
            <div className="grid gap-3 md:grid-cols-2">
              {favList.map((d, i) => (
                <Card key={d.id} d={d} delay={i * 40} />
              ))}
            </div>
          </section>
        ) : null}

        {/* list */}
        <section className="mt-6">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-lg text-[#f2e0a8]">
              {ADHKAR_CATEGORIES.find((c) => c.id === cat)?.name || 'الأدعية'}
            </h2>
            <span className="text-[10.5px] text-[#7d735f]">{list.length} دعاءً</span>
          </div>

          {list.length === 0 ? (
            <div className="panel px-5 py-10 text-center">
              <Ornament className="mx-auto w-32 opacity-50" />
              <p className="mt-3 text-sm text-[#a99b80]">لا يوجد دعاء مطابق لبحثك — جرّب كلمة أخرى</p>
            </div>
          ) : (
            <div className="grid gap-2.5 md:grid-cols-2">
              {list.map((d, i) => (
                <Card key={d.id} d={d} delay={Math.min(i * 25, 300)} />
              ))}
            </div>
          )}
        </section>

        <GoldRule className="mx-auto mt-8 w-2/3 opacity-60" />
        <p className="px-4 py-6 text-center text-[10.5px] leading-relaxed text-[#6f6656]">
          النصوص منقولة من القرآن والسنة بمصادرها · راجع أهل العلم فيما يُشكل عليك
        </p>
      </div>
    </div>
  )
}
