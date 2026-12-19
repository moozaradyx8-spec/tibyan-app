import { MapPin, Shield } from 'lucide-react'
import { SEERAH_EVENTS } from '../data/seerah'
import { PageHeader, GoldRule } from '../components/Ornaments'
import SpeakButton from '../components/SpeakButton'

export default function Seerah() {
  return (
    <div className="h-full overflow-y-auto pb-nav">
      <PageHeader title="السيرة والغزوات" subtitle="محطات خالدة من حياة النبي ﷺ مرتّبة زمنيًا" back="/" />

      <div className="mx-auto w-full max-w-4xl px-4 pt-4 md:px-8">
        <div className="space-y-3.5">
          {SEERAH_EVENTS.map((ev) => (
            <article key={ev.id} className="anim-up panel p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#d9b45a]/35 bg-[#d9b45a]/10 px-3 py-1 text-[11px] font-bold text-[#d9b45a]">
                  <Shield size={12} />
                  {ev.year}
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] text-[#a99b80]">
                  <MapPin size={12} />
                  {ev.place}
                </span>
              </div>

              <h2 className="font-display mt-3 text-xl font-bold text-[#f2e0a8]">{ev.title}</h2>
              <p className="mt-2 text-[14px] leading-[1.95] text-[#e9dfc9]">{ev.summary}</p>
              <p className="mt-3 rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-3.5 py-2.5 text-[12.5px] leading-relaxed text-emerald-600">
                <strong>الدرس المستفاد:</strong> {ev.lesson}
              </p>
              <div className="mt-3">
                <SpeakButton
                  text={`${ev.title}. ${ev.summary}. الدرس المستفاد: ${ev.lesson}`}
                  label="استمع لهذه المحطة"
                />
              </div>
            </article>
          ))}
        </div>

        <GoldRule className="mx-auto my-8 w-2/3 opacity-60" />
      </div>
    </div>
  )
}
