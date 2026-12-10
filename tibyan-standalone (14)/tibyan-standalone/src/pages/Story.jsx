import { Link, useParams } from 'react-router-dom'
import { ChevronLeft, ChevronRight, Lightbulb, MapPin, Quote } from 'lucide-react'
import { PROPHETS, getProphet } from '../data/prophets'
import { Ornament } from '../components/Ornaments'

export default function Story() {
  const { id } = useParams()
  const prophet = getProphet(id)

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

  const idx = PROPHETS.findIndex((p) => p.id === prophet.id)
  const prev = PROPHETS[idx - 1]
  const next = PROPHETS[idx + 1]

  return (
    <div className="h-full overflow-y-auto pb-nav">
      <header className="sticky top-0 z-20 border-b border-[#d9b45a]/15 bg-[#0a0908]/93 backdrop-blur">
        <div className="mx-auto flex w-full max-w-3xl items-center gap-3 px-4 pb-3 pt-[calc(0.75rem+env(safe-area-inset-top,0px))]">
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
        </div>
      </header>

      <article className="mx-auto w-full max-w-3xl px-4 pt-5">
        <div className="mushaf-frame px-5 pb-7 pt-8 md:px-9">
          <div className="text-center">
            <p className="text-[10px] tracking-[0.35em] text-[#d9b45a]/80">قصة</p>
            <h2 className="font-display gold-text mt-1 text-4xl leading-tight md:text-5xl">{prophet.name}</h2>
            <p className="mt-1 text-xs text-[#a99b80]">{prophet.title}</p>
            <Ornament className="mx-auto mt-3 w-44 opacity-80" />
            <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-[10px] text-[#8d8168]">
              <span className="inline-flex items-center gap-1 rounded-full border border-[#d9b45a]/20 px-2.5 py-1">
                <MapPin size={10} />
                {prophet.place}
              </span>
              <span className="rounded-full border border-[#d9b45a]/20 px-2.5 py-1">{prophet.era}</span>
            </div>
          </div>

          <div className="mt-6 space-y-4">
            {prophet.story.map((para, i) => (
              <p
                key={i}
                className="font-quran text-[1.05rem] leading-[2.15] text-[#e9dfc9] md:text-[1.2rem] md:leading-[2.2]"
              >
                {para}
              </p>
            ))}
          </div>

          <div className="mt-7 rounded-2xl border border-[#d9b45a]/25 bg-[#d9b45a]/[0.06] p-4">
            <p className="flex items-center gap-2 text-[11px] text-[#d9b45a]">
              <Quote size={12} />
              مواضع القصة في القرآن
            </p>
            <ul className="mt-2 space-y-1">
              {prophet.ayat.map((a) => (
                <li key={a} className="text-[12.5px] text-[#ddd2bb]">
                  · {a}
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-3 flex items-start gap-2 rounded-2xl border border-emerald-400/20 bg-emerald-400/[0.06] p-4">
            <Lightbulb size={14} className="mt-0.5 shrink-0 text-emerald-300" />
            <p className="text-[12.5px] leading-relaxed text-[#cfe6d8]">{prophet.lesson}</p>
          </div>
        </div>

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
          كل القصص
        </Link>

        <p className="py-6 text-center text-[10px] leading-relaxed text-[#6f6656]">
          القصص مختصرة من القرآن الكريم · ما لم يذكره الوحي لا نجزم به
        </p>
      </article>
    </div>
  )
}
