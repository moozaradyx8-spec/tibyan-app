import { Link } from 'react-router-dom'
import { ChevronLeft, Sparkles } from 'lucide-react'
import { FEMALE_COMPANIONS } from '../data/femaleCompanions'
import { toArabicDigits } from '../data/surahs'
import { PageHeader } from '../components/Ornaments'

export default function FemaleCompanions() {
  return (
    <div className="h-full overflow-y-auto pb-nav">
      <PageHeader
        title="قصص الصحابيات"
        subtitle={`${toArabicDigits(FEMALE_COMPANIONS.length)} سير عطرة · كل سيرة في ٥ صفحات كاملة`}
        back="/"
      />

      <div className="mx-auto w-full max-w-5xl px-4 pt-4 md:px-8">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {FEMALE_COMPANIONS.map((c) => (
            <Link
              key={c.id}
              to={`/female-companions/${c.id}`}
              className="anim-up panel flex flex-col p-5 transition hover:border-[#d9b45a]/50 hover:bg-[#d9b45a]/[0.06]"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="grid h-10 w-10 place-items-center rounded-2xl border border-[#d9b45a]/25 bg-[#d9b45a]/10 text-[#d9b45a]">
                  <Sparkles size={18} />
                </span>
                <span className="rounded-full border border-[#d9b45a]/25 px-2.5 py-0.5 text-[10px] text-[#d9b45a]">
                  {toArabicDigits(c.pages.length)} صفحات
                </span>
              </div>
              <h2 className="font-display mt-3 text-lg font-bold text-[#f2e0a8]">{c.name}</h2>
              <p className="text-[11px] text-[#d9b45a]">{c.title}</p>
              <p className="mt-1.5 text-[12px] leading-relaxed text-[#a99b80]">{c.brief}</p>
              <span className="mt-3 flex items-center gap-0.5 text-[11px] font-bold text-[#d9b45a]">
                اقرأ السيرة
                <ChevronLeft size={13} />
              </span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  )
}
