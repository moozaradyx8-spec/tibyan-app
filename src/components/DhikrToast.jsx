import { useEffect, useRef, useState } from 'react'
import { Sparkles, X } from 'lucide-react'
import { DHIKR_PRESETS, usePrefs } from '../hooks/usePrefs'
import { sendNativeTestNotification, syncNativeDhikrReminders } from '../lib/localNotify'

function playSoftChime() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext
    if (!AudioCtx) return
    const ctx = new AudioCtx()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(528, ctx.currentTime)
    osc.frequency.exponentialRampToValueAtTime(660, ctx.currentTime + 0.18)
    gain.gain.setValueAtTime(0.08, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.65)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start()
    osc.stop(ctx.currentTime + 0.7)
  } catch {
    /* ignore */
  }
}

export function triggerDhikrToast(customText) {
  window.dispatchEvent(new CustomEvent('tibyan:dhikr-now', { detail: { text: customText } }))
  sendNativeTestNotification(customText)
}

export default function DhikrToast() {
  const { prefs } = usePrefs()
  const { enabled, intervalMinutes, mode, text, sound, browserNotify } = prefs.dhikrReminder
  const [toast, setToast] = useState(null)
  const idxRef = useRef(0)

  const showReminder = (overrideText) => {
    let chosen = overrideText
    if (!chosen) {
      if (mode === 'custom' && text?.trim()) {
        chosen = text.trim()
      } else {
        chosen = DHIKR_PRESETS[idxRef.current % DHIKR_PRESETS.length]
        idxRef.current += 1
      }
    }
    setToast({ text: chosen, id: Date.now() })
    if (sound) playSoftChime()
    if (browserNotify && typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      try {
        new Notification('تذكير من تبيان', { body: chosen, icon: '/icon-192.png' })
      } catch {
        /* ignore */
      }
    }
  }

  useEffect(() => {
    const onManual = (e) => showReminder(e?.detail?.text)
    window.addEventListener('tibyan:dhikr-now', onManual)
    return () => window.removeEventListener('tibyan:dhikr-now', onManual)
  })

  useEffect(() => {
    syncNativeDhikrReminders({
      enabled,
      intervalMinutes,
      mode,
      text,
      presets: DHIKR_PRESETS,
    })
    if (!enabled) return
    const mins = Math.max(1, Number(intervalMinutes) || 5)
    const id = setInterval(() => {
      showReminder()
    }, mins * 60 * 1000)
    return () => clearInterval(id)
  }, [enabled, intervalMinutes, mode, text, sound, browserNotify])

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 9000)
    return () => clearTimeout(t)
  }, [toast])

  if (!toast) return null

  return (
    <div
      dir="rtl"
      className="fixed inset-x-0 top-[calc(0.85rem+env(safe-area-inset-top,0px))] z-[70] mx-auto w-[calc(100%-1.5rem)] max-w-md px-1"
    >
      <div className="anim-up flex items-center gap-3 rounded-2xl border border-[#d9b45a]/50 bg-[#14120e]/95 px-4 py-3 text-[#f2e0a8] shadow-2xl backdrop-blur">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#d9b45a]/20 text-[#d9b45a]">
          <Sparkles size={17} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[10px] tracking-[0.15em] text-[#d9b45a]">تذكير بالذكر</p>
          <p className="font-display mt-0.5 text-base leading-snug">{toast.text}</p>
        </div>
        <button
          onClick={() => setToast(null)}
          aria-label="إغلاق"
          className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-[#a99b80] hover:bg-white/10"
        >
          <X size={15} />
        </button>
      </div>
    </div>
  )
}
