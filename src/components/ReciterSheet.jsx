import { useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { Check, Loader2, Search, X } from 'lucide-react'
import { useReciters } from '../data/reciters'

export { reciterName } from '../data/reciters'

const norm = (s) =>
  String(s || '')
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .trim()

export default function ReciterSheet({ value, onSelect, onClose }) {
  const { list, loading, source } = useReciters()
  const [q, setQ] = useState('')

  const { platform, full } = useMemo(() => {
    const needle = norm(q)
    const match = (r) => !needle || norm(r.arabic).includes(needle) || norm(r.name).includes(needle)
    return {
      platform: list.filter((r) => !r.full && match(r)),
      full: list.filter((r) => r.full && match(r)),
    }
  }, [list, q])

  const target = typeof document !== 'undefined' ? document.getElementById('app-shell') : null

  const row = (r) => {
    const active = r.id === value
    return (
      <button
        key={r.id}
        onClick={() => onSelect(r.id)}
        className={`flex w-full items-center gap-3 rounded-xl border px-3.5 py-2.5 text-right transition ${
          active
            ? 'border-[#d9b45a]/60 bg-[#d9b45a]/12 text-[#f2e0a8]'
            : 'border-white/10 bg-white/[0.03] text-[#ddd2bb] hover:border-[#d9b45a]/35'
        }`}
      >
        <span className="min-w-0 flex-1 truncate text-[13px] font-medium">{r.arabic}</span>
        {active ? <Check size={15} className="shrink-0 text-[#d9b45a]" /> : null}
      </button>
    )
  }

  const body = (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 md:items-center"
      style={{ height: 'var(--visual-height, 100dvh)' }}
      onClick={onClose}
    >
      <div
        dir="rtl"
        className="flex w-full max-w-md flex-col overflow-hidden rounded-t-3xl border border-[#d9b45a]/25 bg-[#11100d] md:rounded-3xl"
        style={{ maxHeight: 'calc(var(--visual-height, 100dvh) - 2rem)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="shrink-0 px-5 pb-3 pt-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg text-[#f2e0a8]">اختر القارئ</h2>
              <p className="text-[10px] text-[#7d735f]">
                {list.length} قارئًا · {loading ? 'جارٍ التحديث…' : 'آية بآية وسورة كاملة'}
              </p>
            </div>
            <button
              onClick={onClose}
              aria-label="إغلاق"
              className="grid h-9 w-9 place-items-center rounded-full text-[#a99b80] hover:bg-white/5"
            >
              <X size={18} />
            </button>
          </div>

          <div className="mt-3 flex items-center gap-2 rounded-full border border-[#d9b45a]/25 bg-[#0b0907] px-3">
            <Search size={14} className="shrink-0 text-[#d9b45a]/70" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="ابحث باسم القارئ…"
              className="min-w-0 flex-1 bg-transparent py-2 text-[12.5px] text-[#efe6d2] outline-none placeholder:text-[#6f6656]"
            />
            {loading ? <Loader2 size={13} className="animate-spin text-[#d9b45a]/70" /> : null}
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-2">
          {platform.length ? (
            <>
              <p className="mb-1.5 mt-1 text-[10px] tracking-[0.2em] text-[#d9b45a]/70">
                تلاوة آية بآية
              </p>
              <div className="space-y-1.5">{platform.map(row)}</div>
            </>
          ) : null}

          {full.length ? (
            <>
              <p className="mb-1.5 mt-3 text-[10px] tracking-[0.2em] text-[#d9b45a]/70">
                السورة كاملة · {full.length} قارئًا
              </p>
              <div className="space-y-1.5">{full.map(row)}</div>
            </>
          ) : null}

          {!platform.length && !full.length ? (
            <p className="py-10 text-center text-xs text-[#8d8168]">
              لا يوجد قارئ بهذا الاسم
            </p>
          ) : null}

          {source !== 'api' && !loading ? (
            <p className="mt-3 rounded-xl border border-[#d9b45a]/20 bg-[#d9b45a]/[0.05] px-3 py-2 text-[10px] leading-relaxed text-[#a99b80]">
              تُعرض الآن قائمة أساسية من القرّاء. القائمة الكاملة (أكثر من مئة قارئ) تُحدَّث بالإنترنت مرة
              واحدة ثم تُحفظ على جهازك.
            </p>
          ) : null}
        </div>

        <div className="shrink-0 grid place-items-center border-t border-[#d9b45a]/15 px-5 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))]">
          <button onClick={onClose} className="btn-ghost-gold px-6 py-2.5 text-sm">
            تم
          </button>
        </div>
      </div>
    </div>
  )

  return target ? createPortal(body, target) : body
}
