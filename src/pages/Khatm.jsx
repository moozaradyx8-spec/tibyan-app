import { useState } from 'react'
import { createPortal } from 'react-dom'
import { Check, RotateCcw } from 'lucide-react'
import { SURAHS, toArabicDigits } from '../data/surahs'
import { resetKhatm, toggleSurahRead, useProgress } from '../hooks/useTibyan'
import { Ornament, PageHeader } from '../components/Ornaments'

function ResetDialog({ onCancel, onConfirm, busy }) {
  const target = typeof document !== 'undefined' ? document.getElementById('app-shell') : null
  const body = (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 md:items-center"
      style={{ height: 'var(--visual-height, 100dvh)' }}
      onClick={onCancel}
    >
      <div
        dir="rtl"
        className="w-full max-w-sm rounded-t-3xl border border-[#d9b45a]/25 bg-[#11100d] p-6 md:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="font-display text-lg text-[#f2e0a8]">بدء ختمة جديدة؟</h2>
        <p className="mt-2 text-sm leading-relaxed text-[#a99b80]">
          سيتم تصفير كل السور المعلّمة كمقروءة. علاماتك المرجعية ستبقى محفوظة.
        </p>
        <div className="mt-5 flex gap-2 pb-[env(safe-area-inset-bottom,0px)]">
          <button onClick={onCancel} className="btn-ghost-gold flex-1 py-3 text-sm">
            إلغاء
          </button>
          <button onClick={onConfirm} disabled={busy} className="btn-gold flex-1 py-3 text-sm disabled:opacity-60">
            {busy ? 'جارٍ...' : 'تصفير'}
          </button>
        </div>
      </div>
    </div>
  )
  return target ? createPortal(body, target) : body
}

export default function Khatm() {
  const { readSurahs, loading } = useProgress()
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState(null)

  const readCount = readSurahs.length
  const percent = Math.round((readCount / SURAHS.length) * 100)

  const onToggle = async (n) => {
    setErr(null)
    try {
      await toggleSurahRead(n)
    } catch {
      setErr('تعذّر الحفظ، تحقّق من الاتصال')
    }
  }

  const onReset = async () => {
    setBusy(true)
    setErr(null)
    try {
      await resetKhatm()
      setConfirming(false)
    } catch {
      setErr('تعذّر الحفظ، تحقّق من الاتصال')
    }
    setBusy(false)
  }

  return (
    <div className="h-full overflow-y-auto pb-nav">
      <PageHeader
        title="الختمة"
        subtitle="علّم كل سورة تُتمّها لتتابع تقدّمك"
        action={
          <button
            onClick={() => setConfirming(true)}
            className="grid h-10 w-10 place-items-center rounded-full border border-[#d9b45a]/25 text-[#d9b45a] transition hover:bg-[#d9b45a]/10"
            aria-label="ختمة جديدة"
          >
            <RotateCcw size={17} />
          </button>
        }
      />

      <div className="mx-auto w-full max-w-6xl px-4 py-5 md:px-8">
        <div className="panel-strong relative overflow-hidden p-6 text-center">
          <Ornament className="pointer-events-none absolute -top-2 left-1/2 w-64 -translate-x-1/2 opacity-20" />
          <p className="text-[11px] tracking-[0.3em] text-[#d9b45a]/80">تقدّمك في المصحف</p>
          <p className="font-display gold-text mt-2 text-5xl leading-none">{percent}٪</p>
          <p className="mt-2 text-xs text-[#a99b80]">
            {readCount} من {SURAHS.length} سورة · {SURAHS.length - readCount} متبقية
          </p>
          <div className="mx-auto mt-5 h-2.5 w-full max-w-md overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-gradient-to-l from-[#f0d894] via-[#d9b45a] to-[#a4822f] transition-all duration-700"
              style={{ width: `${percent}%` }}
            />
          </div>
        </div>

        {err ? (
          <p className="mt-3 rounded-xl border border-red-400/30 bg-red-500/10 px-4 py-2 text-center text-xs text-red-200">
            {err}
          </p>
        ) : null}

        <div className="mt-6 grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">
          {SURAHS.map((s) => {
            const isRead = readSurahs.includes(s.n)
            return (
              <button
                key={s.n}
                onClick={() => onToggle(s.n)}
                disabled={loading}
                className={`relative flex flex-col items-center gap-1 rounded-2xl border px-2 py-3 transition ${
                  isRead
                    ? 'border-[#d9b45a]/60 bg-[#d9b45a]/15 text-[#f2e0a8]'
                    : 'border-white/10 bg-white/[0.025] text-[#b9ad93] hover:border-[#d9b45a]/35'
                }`}
              >
                <span className="text-[10px] opacity-60">{toArabicDigits(s.n)}</span>
                <span className="font-display w-full truncate text-[13px] leading-tight">{s.name}</span>
                {isRead ? (
                  <span className="absolute end-1 top-1 grid h-4 w-4 place-items-center rounded-full bg-[#d9b45a] text-[#170f04]">
                    <Check size={10} strokeWidth={3} />
                  </span>
                ) : null}
              </button>
            )
          })}
        </div>
      </div>

      {confirming ? (
        <ResetDialog busy={busy} onCancel={() => setConfirming(false)} onConfirm={onReset} />
      ) : null}
    </div>
  )
}
