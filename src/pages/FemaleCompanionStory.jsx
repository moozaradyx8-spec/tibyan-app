import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { BookOpen, ChevronLeft, ChevronRight } from 'lucide-react'
import { FEMALE_COMPANIONS, getFemaleCompanion } from '../data/femaleCompanions'
import { toArabicDigits } from '../data/surahs'
import { Ornament } from '../components/Ornaments'
import SpeakButton from '../components/SpeakButton'
import StoryQuiz from '../components/StoryQuiz'

export default function FemaleCompanionStory() {
  const { id } = useParams()
  const item = getFemaleCompanion(id)
  const [pageIdx, setPageIdx] = useState(0)

  useEffect(() => {
    setPageIdx(0)
  }, [id])

  if (!item) {
    return (
      <div className="grid h-full place-items-center p-8 text-center">
        <div>
          <Ornament className="mx-auto w-32 opacity-50" />
          <p className="mt-3 text-sm text-[#a99b80]">لم نجد هذه السيرة</p>
          <Link to="/female-companions" className="btn-ghost-gold mt-5 inline-block px-5 py-2.5 text-xs">
            عودة إلى قصص الصحابيات
          </Link>
        </div>
      </div>
    )
  }

  const totalPages = item.pages.length
  const safeIdx = Math.min(pageIdx, totalPages - 1)
  const currentPage = item.pages[safeIdx]
  const idx = FEMALE_COMPANIONS.findIndex((c) => c.id === item.id)
  const prev = FEMALE_COMPANIONS[idx - 1]
  const next = FEMALE_COMPANIONS[idx + 1]

  return (
    <div className="h-full overflow-y-auto pb-nav">
      <header className="sticky top-0 z-20 border-b border-[#d9b45a]/15 bg-[#0a0908]/93 backdrop-blur">
        <div className="mx-auto flex w-full max-w-4xl items-center gap-3 px-4 pb-3 pt-[calc(0.75rem+env(safe-area-inset-top,0px))]">
          <Link
            to="/female-companions"
            aria-label="رجوع"
            className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-[#d9b45a]/25 text-[#d9b45a]"
          >
            <ChevronRight size={20} />
          </Link>
          <div className="min-w-0 flex-1">
            <h1 className="font-display truncate text-xl text-[#f2e0a8]">{item.name}</h1>
            <p className="truncate text-[11px] text-[#a99b80]">{item.title}</p>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#d9b45a]/30 bg-[#d9b45a]/10 px-3 py-1 text-[11px] text-[#f2e0a8]">
            <BookOpen size={12} className="text-[#d9b45a]" />
            الصفحة {toArabicDigits(safeIdx + 1)} من {toArabicDigits(totalPages)}
          </span>
        </div>
      </header>

      <article className="mx-auto w-full max-w-4xl px-4 pt-5">
        <div className="mb-4 flex flex-wrap justify-center gap-2">
          {item.pages.map((_, pIdx) => (
            <button
              key={pIdx}
              onClick={() => setPageIdx(pIdx)}
              className={`rounded-full px-4 py-1.5 text-xs transition ${
                safeIdx === pIdx ? 'btn-gold' : 'btn-ghost-gold'
              }`}
            >
              صفحة {toArabicDigits(pIdx + 1)}
            </button>
          ))}
        </div>

        <div className="mushaf-frame px-5 pb-8 pt-7 md:px-10">
          <div className="text-center">
            <p className="text-[10px] tracking-[0.35em] text-[#d9b45a]/80">سيرة الصحابية الجليلة</p>
            <h2 className="font-display gold-text mt-1 text-3xl leading-tight md:text-5xl">{item.name}</h2>
            <p className="mt-1 text-xs text-[#a99b80]">
              {item.title} · {item.era}
            </p>
            <Ornament className="mx-auto mt-3 w-44 opacity-80" />
            <div className="mt-3">
              <SpeakButton text={`${currentPage.title}. ${currentPage.paragraphs.join(' ')}`} label="استمع لهذه الصفحة" />
            </div>
          </div>

          <h3 className="font-display mt-6 rounded-2xl border border-[#d9b45a]/25 bg-[#d9b45a]/10 px-4 py-2.5 text-center text-lg text-[#f2e0a8]">
            {currentPage.title}
          </h3>

          <div className="mt-6 space-y-5">
            {currentPage.paragraphs.map((para, i) => (
              <p key={i} className="font-display text-[1.18rem] leading-[2.25] text-[#e9dfc9] md:text-[1.3rem]">
                {para}
              </p>
            ))}
          </div>

          <div className="mt-8 flex items-center justify-between gap-3 border-t border-[#d9b45a]/20 pt-5">
            <button
              disabled={safeIdx === 0}
              onClick={() => setPageIdx((i) => Math.max(0, i - 1))}
              className="btn-ghost-gold flex items-center gap-1.5 px-4 py-2 text-xs disabled:opacity-35"
            >
              <ChevronRight size={14} />
              الصفحة السابقة
            </button>
            <span className="text-xs text-[#a99b80]">
              {toArabicDigits(safeIdx + 1)} / {toArabicDigits(totalPages)}
            </span>
            <button
              disabled={safeIdx >= totalPages - 1}
              onClick={() => setPageIdx((i) => Math.min(totalPages - 1, i + 1))}
              className="btn-gold flex items-center gap-1.5 px-5 py-2 text-xs disabled:opacity-35"
            >
              الصفحة التالية
              <ChevronLeft size={14} />
            </button>
          </div>
        </div>

        {safeIdx === totalPages - 1 ? (
          <StoryQuiz name={item.name} title={item.title} era={item.era} />
        ) : null}

        <div className="mt-4 grid grid-cols-2 gap-3">
          {prev ? (
            <Link to={`/female-companions/${prev.id}`} className="panel p-4 transition hover:border-[#d9b45a]/45">
              <p className="flex items-center gap-1 text-[10px] text-[#8d8168]">
                <ChevronRight size={12} />
                السابقة
              </p>
              <p className="font-display mt-1 truncate text-base text-[#f2e0a8]">{prev.name}</p>
            </Link>
          ) : (
            <div />
          )}
          {next ? (
            <Link
              to={`/female-companions/${next.id}`}
              className="panel p-4 text-left transition hover:border-[#d9b45a]/45"
            >
              <p className="flex items-center justify-end gap-1 text-[10px] text-[#8d8168]">
                التالية
                <ChevronLeft size={12} />
              </p>
              <p className="font-display mt-1 truncate text-base text-[#f2e0a8]">{next.name}</p>
            </Link>
          ) : (
            <div />
          )}
        </div>
      </article>
    </div>
  )
}
