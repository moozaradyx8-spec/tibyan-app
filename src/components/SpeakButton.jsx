import { useEffect, useState } from 'react'
import { Volume2, VolumeX } from 'lucide-react'

export default function SpeakButton({ text, label = 'استمع للقصة', className = '' }) {
  const [speaking, setSpeaking] = useState(false)
  const supported = typeof window !== 'undefined' && 'speechSynthesis' in window

  useEffect(() => {
    return () => {
      try {
        window.speechSynthesis?.cancel?.()
      } catch {
        /* ignore */
      }
    }
  }, [text])

  if (!supported || !text) return null

  const toggle = () => {
    if (speaking) {
      window.speechSynthesis.cancel()
      setSpeaking(false)
      return
    }
    try {
      window.speechSynthesis.cancel()
      const u = new SpeechSynthesisUtterance(text)
      u.lang = 'ar-SA'
      u.rate = 0.92
      u.onend = () => setSpeaking(false)
      u.onerror = () => setSpeaking(false)
      setSpeaking(true)
      window.speechSynthesis.speak(u)
    } catch {
      setSpeaking(false)
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      className={`btn-ghost-gold inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs ${className}`}
    >
      {speaking ? <VolumeX size={14} /> : <Volume2 size={14} />}
      {speaking ? 'إيقاف القراءة' : label}
    </button>
  )
}
