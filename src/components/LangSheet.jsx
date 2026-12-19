import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { Check, Globe, X } from 'lucide-react'
import { LANGS, useLang } from '../i18n'

function Portal({ children }) {
  const host = typeof document !== 'undefined' ? document.getElementById('app-shell') : null
  return host ? createPortal(children, host) : children
}

export function LangButton({ onClick, className = '' }) {
  const { meta } = useLang()
  return (
    <button
      onClick={onClick}
      aria-label="Language"
      className={`flex items-center gap-2 rounded-xl border border-[#d9b45a]/30 bg-[#d9b45a]/[0.06] px-3 py-2 text-xs text-[#f2e0a8] transition hover:bg-[#d9b45a]/15 ${className}`}
    >
      <Globe size={15} />
      <span className="font-semibold tracking-wide">{meta.short}</span>
    </button>
  )
}

export default function LangSheet({ open, onClose }) {
  const { lang, setLang, t, rtl } = useLang()

  useEffect(() => {
    if (!open) return
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  return (
    <Portal>
      <div
        className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 backdrop-blur-sm md:items-center"
        style={{ height: 'var(--visual-height, 100dvh)' }}
        onClick={onClose}
      >
        <div
          dir={rtl ? 'rtl' : 'ltr'}
          onClick={(e) => e.stopPropagation()}
          className="lang-sheet w-full max-w-md overflow-y-auto rounded-t-[1.75rem] border border-[#d9b45a]/30 bg-[#0d0b09] px-5 pb-[calc(1.2rem+env(safe-area-inset-bottom,0px))] pt-4 md:rounded-[1.75rem] md:pb-5"
          style={{ maxHeight: 'calc(var(--visual-height, 100dvh) - 3rem)' }}
        >
          <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-[#d9b45a]/30 md:hidden" />

          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-xl text-[#f2e0a8]">{t('language')}</h2>
              <p className="mt-0.5 text-[11px] text-[#a99b80]">{t('langHint')}</p>
            </div>
            <button
              onClick={onClose}
              aria-label="close"
              className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-[#d9b45a]/25 text-[#c9bda3] transition hover:bg-white/5"
            >
              <X size={16} />
            </button>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {LANGS.map((l) => {
              const active = l.id === lang
              return (
                <button
                  key={l.id}
                  onClick={() => {
                    setLang(l.id)
                    onClose()
                  }}
                  className={`flex items-center justify-between gap-2 rounded-xl border px-4 py-3 text-start transition ${
                    active
                      ? 'border-[#d9b45a]/60 bg-[#d9b45a]/12 text-[#f2e0a8]'
                      : 'border-white/10 bg-white/[0.03] text-[#d5cab2] hover:border-[#d9b45a]/40 hover:bg-white/[0.06]'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <span className="w-7 text-[10px] font-bold tracking-wider text-[#d9b45a]/80">
                      {l.short}
                    </span>
                    <span className="text-sm" dir={l.rtl ? 'rtl' : 'ltr'}>
                      {l.name}
                    </span>
                  </span>
                  {active ? <Check size={15} className="text-[#d9b45a]" /> : null}
                </button>
              )
            })}
          </div>
        </div>
      </div>
    </Portal>
  )
}
