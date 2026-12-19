import { Link } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'

export const ORNAMENT_URL =
  '/images/gold_divider.png'

export const COVER_URL =
  '/images/cover.webp'

export function Ornament({ className = '' }) {
  return <img src={ORNAMENT_URL} alt="" aria-hidden="true" className={`ornament-fade ${className}`} />
}

export function GoldRule({ className = '' }) {
  return <div className={`gold-rule ${className}`} />
}

export function Bismala() {
  return (
    <div className="py-5 text-center">
      <p className="font-quran text-[1.28rem] leading-loose text-[#f2e0a8] md:text-[1.5rem]">
        بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
      </p>
      <Ornament className="mx-auto mt-2 w-40 opacity-80" />
    </div>
  )
}

// Page header used by the secondary screens
export function PageHeader({ title, subtitle, back = '/', action = null }) {
  return (
    <div className="sticky top-0 z-20 border-b border-[#d9b45a]/15 bg-[#0a0908]/92 backdrop-blur">
      <div className="mx-auto flex w-full max-w-6xl items-center gap-3 px-4 pb-3 pt-[calc(0.75rem+env(safe-area-inset-top,0px))] md:px-8">
        <Link
          to={back}
          aria-label="رجوع"
          className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-[#d9b45a]/25 text-[#d9b45a] transition hover:bg-[#d9b45a]/10"
        >
          <ChevronRight size={20} />
        </Link>
        <div className="min-w-0 flex-1">
          <h1 className="font-display truncate text-xl text-[#f2e0a8] md:text-2xl">{title}</h1>
          {subtitle ? <p className="truncate text-[11px] text-[#a99b80] md:text-xs">{subtitle}</p> : null}
        </div>
        {action}
      </div>
    </div>
  )
}
