import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { BookOpen, ChevronLeft, ChevronRight, Lightbulb, MapPin, Quote } from 'lucide-react'
import { PROPHETS, getProphet } from '../data/prophets'
import { toArabicDigits } from '../data/surahs'
import { Ornament } from '../components/Ornaments'
import SpeakButton from '../components/SpeakButton'
import StoryQuiz from '../components/StoryQuiz'

export default function Story() {
  const { id } = useParams()
  const prophet = getProphet(id)
  const [pageIdx, setPageIdx] = useState(0)

  useEffect(() => {
    setPageIdx(0)
  }, [id])

  if (!prophet) {
    return (
      <div className="grid h-full place-items-center p-8 text-center">
        <div>
          <Ornament className="mx-auto w-32 opacity-50" />
          <p className="mt-3 text-sm text-[#a99b80]">لم نجد هذه القصة</p>
          <Link to="/stories" className="btn-ghost-gold mt-5 inline-block px-5 py-2.5 text-xs">
            عودة إلى قصص الأنبياء
          </Link>
        </div>
      </div>
    )
  }

  const pages = Array.isArray(prophet.pages) && prophet.pages.length
    ? prophet.pages
    : [{ title: `قصة نبي الله ${prophet.name}`, paragraphs: prophet.story || [] }]

  const totalPages = pages.length
  const safeIdx = Math.min(pageIdx, totalPages - 1)
  const currentPage = pages[safeIdx]

  const idx = PROPHETS.findIndex((p) => p.id === prophet.id)
  const prev = PROPHETS[idx - 1]
  const next = PROPHETS[idx + 1]

  return (
    <div className="h-full overflow-y-auto pb-nav">
      <header className="sticky top-0 z-20 border-b border-[#d9b45a]/15 bg-[#0a0908]/93 backdrop-blur">
        <div className="mx-auto flex w-full max-w-4xl items-center gap-3 px-4 pb-3 pt-[calc(0.75rem+env(safe-area-inset-top,0px))]">
          <Link
            to="/stories"
            aria-label="رجوع"
            className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-[#d9b45a]/25 text-[#d9b45a]"
          >
            <ChevronRight size={20} />
          </Link>
          <div className="min-w-0 flex-1">
            <h1 className="font-display truncate text-xl text-[#f2e0a8]">{prophet.name}</h1>
            <p className="truncate text-[11px] text-[#a99b80]">{prophet.title}</p>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#d9b45a]/30 bg-[#d9b45a]/10 px-3 py-1 text-[11px] text-[#f2e0a8]">
            <BookOpen size={12} className="text-[#d9b45a]" />
            الصفحة {toArabicDigits(safeIdx + 1)} من {toArabicDigits(totalPages)}
          </span>
        </div>
      </header>

      <article className="mx-auto w-full max-w-4xl px-4 pt-5">
        {/* أزرار التنقل بين الصفحات في الأعلى */}
        <div className="mb-4 flex flex-wrap justify-center gap-2">
          {pages.map((_, pIdx) => (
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
            <p className="text-[10px] tracking-[0.35em] text-[#d9b45a]/80">قصة نبي الله</p>
            <h2 className="font-display gold-text mt-1 text-4xl leading-tight md:text-5xl">{prophet.name}</h2>
            <p className="mt-1.5 text-sm text-[#a99b80]">{prophet.title}</p>
            <Ornament className="mx-auto mt-3 w-44 opacity-80" />
            <div className="mt-3">
              <SpeakButton text={`${currentPage?.title || ""}. ${(currentPage?.paragraphs || []).join(" ")}`} label="استمع لهذه الصفحة" />
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-[11px] text-[#8d8168]">
              <span className="inline-flex items-center gap-1 rounded-full border border-[#d9b45a]/20 px-3 py-1">
                <MapPin size={11} />
                {prophet.place}
              </span>
              <span className="rounded-full border border-[#d9b45a]/20 px-3 py-1">{prophet.era}</span>
            </div>
          </div>

          {currentPage?.title ? (
            <h3 className="font-display mt-6 rounded-2xl border border-[#d9b45a]/25 bg-[#d9b45a]/10 px-4 py-2.5 text-center text-lg text-[#f2e0a8]">
              {currentPage.title}
            </h3>
          ) : null}

          <div className="mt-6 space-y-5">
            {(currentPage?.paragraphs || []).map((para, i) => (
              <p
                key={i}
                className="font-display text-[1.18rem] leading-[2.25] text-[#e9dfc9] md:text-[1.32rem] md:leading-[2.35]"
              >
                {para}
              </p>
            ))}
          </div>

          {safeIdx === totalPages - 1 ? (
            <>
              <div className="mt-8 rounded-2xl border border-[#d9b45a]/25 bg-[#d9b45a]/[0.06] p-4 md:p-5">
                <p className="flex items-center gap-2 text-xs font-bold text-[#d9b45a]">
                  <Quote size={13} />
                  مواضع القصة في القرآن الكريم
                </p>
                <ul className="mt-2.5 space-y-1.5">
                  {prophet.ayat.map((a) => (
                    <li key={a} className="text-[13px] text-[#ddd2bb]">
                      · {a}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-3.5 flex items-start gap-2.5 rounded-2xl border border-emerald-400/20 bg-emerald-400/[0.06] p-4 md:p-5">
                <Lightbulb size={16} className="mt-0.5 shrink-0 text-emerald-300" />
                <p className="text-[13.5px] leading-relaxed text-[#cfe6d8]">{prophet.lesson}</p>
              </div>
            </>
          ) : null}

          {/* التنقل بين صفحات القصة */}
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

        {safeIdx === totalPages - 1 ? <StoryQuiz name={prophet.name} title={prophet.title} place={prophet.place} era={prophet.era} /> : null}

        <div className="mt-4 grid grid-cols-2 gap-3">
          {prev ? (
            <Link to={`/stories/${prev.id}`} className="panel p-4 transition hover:border-[#d9b45a]/45">
              <p className="flex items-center gap-1 text-[10px] text-[#8d8168]">
                <ChevronRight size={12} />
                السابق
              </p>
              <p className="font-display mt-1 truncate text-base text-[#f2e0a8]">{prev.name}</p>
            </Link>
          ) : (
            <div />
          )}
          {next ? (
            <Link
              to={`/stories/${next.id}`}
              className="panel p-4 text-left transition hover:border-[#d9b45a]/45"
            >
              <p className="flex items-center justify-end gap-1 text-[10px] text-[#8d8168]">
                التالي
                <ChevronLeft size={12} />
              </p>
              <p className="font-display mt-1 truncate text-base text-[#f2e0a8]">{next.name}</p>
            </Link>
          ) : (
            <div />
          )}
        </div>

        <Link
          to="/stories"
          className="btn-ghost-gold mx-auto mt-4 block w-fit px-6 py-2.5 text-xs"
        >
          كل قصص الأنبياء
        </Link>

        <p className="py-6 text-center text-[10px] leading-relaxed text-[#6f6656]">
          قصص الأنبياء موثّقة من القرآن الكريم والسنة الصحيحة
        </p>
      </article>
    </div>
  )
}
