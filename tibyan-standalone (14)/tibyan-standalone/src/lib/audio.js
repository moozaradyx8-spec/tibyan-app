// Standalone audio client:
// - audio.play(): native HTMLAudioElement + MediaSession via _audio-series.js
// - audio.record(): MediaRecorder + /api/audio/transcribe (with browser Web Speech fallback)

import { playSeries } from './_audio-series'

const API_BASE = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_BASE) || ''

const isSupported =
  typeof navigator !== 'undefined' &&
  !!navigator.mediaDevices &&
  typeof navigator.mediaDevices.getUserMedia === 'function' &&
  typeof MediaRecorder !== 'undefined'

function pickMimeType() {
  if (typeof MediaRecorder === 'undefined') return undefined
  if (MediaRecorder.isTypeSupported('audio/webm;codecs=opus')) return 'audio/webm;codecs=opus'
  if (MediaRecorder.isTypeSupported('audio/webm')) return 'audio/webm'
  if (MediaRecorder.isTypeSupported('audio/mp4')) return 'audio/mp4'
  return undefined
}

function applyMediaSession(el, meta = {}) {
  if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return
  try {
    navigator.mediaSession.metadata = new window.MediaMetadata({
      title: meta.title || 'تبيان',
      artist: meta.artist || '',
      album: meta.album || 'تبيان',
      artwork: [{ src: '/icon-512.png', sizes: '512x512', type: 'image/png' }],
    })
  } catch {
    /* ignore */
  }
}

export const audio = {
  isSupported,

  play(urls, options = {}) {
    const list = Array.isArray(urls) ? urls : [urls]
    const player = playSeries(list, options)
    if (player?.element) {
      applyMediaSession(player.element, options)
    }
    return player
  },

  async record() {
    if (!isSupported) {
      const err = new Error('Recording not supported')
      err.code = 'UNSUPPORTED'
      throw err
    }

    let stream
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true })
    } catch (e) {
      const err = new Error('Microphone permission denied')
      err.code = e?.name === 'NotAllowedError' ? 'MIC_DENIED' : 'MIC_ERROR'
      throw err
    }

    const mimeType = pickMimeType()
    const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream)
    const chunks = []

    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) chunks.push(ev.data)
    }

    // Optional live browser Web Speech API fallback if backend has no Whisper key
    let speechTranscript = ''
    let recognition = null
    const SpeechRec =
      typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition)
    if (SpeechRec) {
      try {
        recognition = new SpeechRec()
        recognition.lang = 'ar-SA'
        recognition.continuous = true
        recognition.interimResults = false
        recognition.onresult = (event) => {
          for (let i = event.resultIndex; i < event.results.length; i++) {
            if (event.results[i].isFinal) {
              speechTranscript += ' ' + event.results[i][0].transcript
            }
          }
        }
        recognition.start()
      } catch {
        recognition = null
      }
    }

    recorder.start(250)

    const cleanup = () => {
      try {
        stream.getTracks().forEach((t) => t.stop())
      } catch {
        /* ignore */
      }
      try {
        recognition?.stop?.()
      } catch {
        /* ignore */
      }
    }

    return {
      cancel() {
        try {
          if (recorder.state !== 'inactive') recorder.stop()
        } catch {
          /* ignore */
        }
        cleanup()
      },

      stop() {
        return new Promise((resolve, reject) => {
          recorder.onstop = async () => {
            cleanup()
            const blob = new Blob(chunks, { type: mimeType || 'audio/webm' })
            try {
              const buf = await blob.arrayBuffer()
              const bytes = new Uint8Array(buf)
              let bin = ''
              for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i])
              const base64 = btoa(bin)

              const res = await fetch(`${API_BASE}/api/audio/transcribe`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  audioBase64: base64,
                  mimeType: mimeType || 'audio/webm',
                  language: 'ar',
                }),
              })

              if (res.ok) {
                const data = await res.json()
                if (data?.text) {
                  resolve({ text: data.text.trim(), blob })
                  return
                }
              }

              // Fallback to browser SpeechRecognition if available
              if (speechTranscript.trim()) {
                resolve({ text: speechTranscript.trim(), blob })
                return
              }

              const data = await res.json().catch(() => ({}))
              const err = new Error(data.error || 'Transcription failed')
              err.say = data.say || 'تعذّر تفريغ الصوت. أضف مفتاح Whisper (OPENAI_API_KEY أو GROQ_API_KEY) في ملف .env أو جرّب متصفح Chrome.'
              reject(err)
            } catch {
              if (speechTranscript.trim()) {
                resolve({ text: speechTranscript.trim(), blob })
                return
              }
              const err = new Error('Transcription failed')
              err.say = 'تعذّر الاتصال بخادم التفريغ الصوتي.'
              reject(err)
            }
          }

          try {
            if (recorder.state !== 'inactive') recorder.stop()
            else recorder.onstop()
          } catch (e) {
            cleanup()
            reject(e)
          }
        })
      },
    }
  },
}
