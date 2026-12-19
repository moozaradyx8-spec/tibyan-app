import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { BookOpen, Check, Search, X } from 'lucide-react'
import { SURAHS, toArabicDigits } from '../data/surahs'
import { HIZB_LIST, JUZ_LIST } from '../data/juz'
import { useProgress } from '../hooks/useTibyan'
import { PageHeader } from '../components/Ornaments'

const TABS = [
  { id: 'surahs', label: 'السور (١١٤)' },
  { id: 'juz', label: 'الأجزاء (٣٠)' },
  { id: 'hizb', label: 'الأحزاب (٦٠)' },
]

const FILTERS = [
  { id: 'all', label: 'الكل' },
  { id: 'مكية', label: 'مكية' },
  { id: 'مدنية', label: 'مدنية' },
  { id: 'read', label: 'المقروءة' },
]

export default function Surahs() {
  const [tab, setTab] = useState('surahs')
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

  const filteredJuz = useMemo(() => {
    const q = query.trim()
    if (!q) return JUZ_LIST
    return JUZ_LIST.filter(
      (j) => j.name.includes(q) || String(j.n) === q || toArabicDigits(j.n) === q,
    )
  }, [query])

  const filteredHizb = useMemo(() => {
    const q = query.trim()
    if (!q) return HIZB_LIST
    return HIZB_LIST.filter(
      (h) => h.label.includes(q) || String(h.n) === q || toArabicDigits(h.n) === q,
    )
  }, [query])

  const surahName = (n) => SURAHS.find((s) => s.n === n)?.name || ''

  return (
    <div className="h-full overflow-y-auto pb-nav">
      <PageHeader title="الفهرس" subtitle="السور (١١٤) · الأجزاء (٣٠) · الأحزاب (٦٠)" />

      <div className="mx-auto w-full max-w-6xl px-4 py-4 md:px-8">
        {/* تبويب: السور / الأجزاء / الأحزاب */}
        <div className="mb-3 grid grid-cols-3 gap-2">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`rounded-2xl py-2.5 text-xs font-bold transition ${
                tab === t.id ? 'btn-gold' : 'btn-ghost-gold'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="relative">
          <Search size={17} className="absolute end-4 top-1/2 -translate-y-1/2 text-[#a99b80]" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              tab === 'surahs'
                ? 'ابحث باسم السورة أو رقمها'
                : tab === 'juz'
                  ? 'ابحث باسم الجزء أو رقمه (١–٣٠)'
                  : 'ابحث باسم الحزب أو رقمه (١–٦٠)'
            }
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

        {tab === 'surahs' ? (
          <>
            <div className="mt-3 flex flex-wrap gap-2">
              {FILTERS.map((f) => (
                <button
                  key={f.id}
                  onClick={() => setFilter(f.id)}
                  className={`rounded-full px-4 py-1.5 text-xs transition ${
                    filter === f.id
                      ? 'border border-[#d9b45a]/60 bg-[#d9b45a]/15 text-[#f2e0a8] font-bold'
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
                    style={{ animationDelay: `${Math.min(i, 12) * 20}ms` }}
                  >
                    <span className="ayah-star h-9 w-9 shrink-0 text-[13px]">{toArabicDigits(s.n)}</span>
                    <div className="min-w-0 flex-1">
                      <p className="font-display truncate text-base font-bold text-[#f2e0a8]">سورة {s.name}</p>
                      <p className="text-[11px] text-[#a99b80]">
                        {s.type} · {toArabicDigits(s.ayahs)} آية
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
          </>
        ) : null}

        {tab === 'juz' ? (
          <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
            {filteredJuz.map((j) => (
              <Link
                key={j.n}
                to={`/surah/${j.surah}?ayah=${j.ayah}`}
                className="panel flex items-center gap-3 p-3.5 transition hover:border-[#d9b45a]/50 hover:bg-[#d9b45a]/[0.06]"
              >
                <span className="ayah-star h-10 w-10 shrink-0 text-[13px]">{toArabicDigits(j.n)}</span>
                <div className="min-w-0 flex-1">
                  <p className="font-display truncate text-base font-bold text-[#f2e0a8]">
                    الجزء {toArabicDigits(j.n)} — {j.name}
                  </p>
                  <p className="text-[11px] text-[#a99b80]">
                    يبدأ من سورة {surahName(j.surah)} · آية {toArabicDigits(j.ayah)}
                  </p>
                </div>
                <BookOpen size={16} className="shrink-0 text-[#d9b45a]" />
              </Link>
            ))}
          </div>
        ) : null}

        {tab === 'hizb' ? (
          <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
            {filteredHizb.map((h) => (
              <Link
                key={h.n}
                to={`/surah/${h.surah}?ayah=${h.ayah}`}
                className="panel flex items-center gap-3 p-3.5 transition hover:border-[#d9b45a]/50 hover:bg-[#d9b45a]/[0.06]"
              >
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-[#d9b45a]/40 bg-[#d9b45a]/10 text-xs font-bold text-[#d9b45a]">
                  {toArabicDigits(h.n)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-display truncate text-base font-bold text-[#f2e0a8]">
                    الحزب {toArabicDigits(h.n)} (جزء {toArabicDigits(h.juz)})
                  </p>
                  <p className="truncate text-[11px] text-[#a99b80]">
                    {h.label} · سورة {surahName(h.surah)} آية {toArabicDigits(h.ayah)}
                  </p>
                </div>
                <BookOpen size={16} className="shrink-0 text-[#d9b45a]" />
              </Link>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  )
}
