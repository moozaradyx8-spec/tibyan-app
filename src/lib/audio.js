// Standalone audio client:
// - audio.play(): native HTMLAudioElement + MediaSession via _audio-series.js
// - audio.record({ onInterim }): MediaRecorder + live Web Speech API (interimResults=true) + /api/audio/transcribe fallback

import { playSeries } from './_audio-series'

const API_BASE = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_BASE) || ''

function getNativeSpeech() {
  try {
    if (typeof window === 'undefined') return null
    if (!window.Capacitor?.isNativePlatform?.()) return null
    return window.Capacitor?.Plugins?.SpeechRecognition || null
  } catch {
    return null
  }
}

const isSupported =
  Boolean(getNativeSpeech()) ||
  (typeof navigator !== 'undefined' &&
    !!navigator.mediaDevices &&
    typeof navigator.mediaDevices.getUserMedia === 'function' &&
    typeof MediaRecorder !== 'undefined')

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

const QURAN_CDN = 'https://cdn.islamic.network/quran/audio'

const QURAN_RECITERS = [
  { id: 'alafasy', name: 'Mishary Alafasy', arabic: 'مشاري العفاسي', edition: 'ar.alafasy', bitrate: 128 },
  { id: 'sudais', name: 'Abdurrahman As-Sudais', arabic: 'عبدالرحمن السديس', edition: 'ar.abdurrahmaansudais', bitrate: 64 },
  { id: 'shuraim', name: 'Saud Ash-Shuraim', arabic: 'سعود الشريم', edition: 'ar.saoodshuraym', bitrate: 64 },
  { id: 'husary', name: 'Mahmoud Khalil Al-Husary', arabic: 'محمود خليل الحصري', edition: 'ar.husary', bitrate: 128 },
  { id: 'minshawi', name: 'Mohamed Siddiq El-Minshawi', arabic: 'محمد صديق المنشاوي', edition: 'ar.minshawi', bitrate: 128 },
  { id: 'maher', name: 'Maher Al-Muaiqly', arabic: 'ماهر المعيقلي', edition: 'ar.mahermuaiqly', bitrate: 128 },
  { id: 'hudhaify', name: 'Ali Al-Hudhaify', arabic: 'علي الحذيفي', edition: 'ar.hudhaify', bitrate: 128 },
  { id: 'shaatree', name: 'Abu Bakr Ash-Shaatree', arabic: 'أبو بكر الشاطري', edition: 'ar.shaatree', bitrate: 128 },
  { id: 'ajamy', name: 'Ahmed Al-Ajamy', arabic: 'أحمد العجمي', edition: 'ar.ahmedajamy', bitrate: 128 },
  { id: 'husary_mujawwad', name: 'Al-Husary (Mujawwad)', arabic: 'الحصري (مجوّد)', edition: 'ar.husarymujawwad', bitrate: 128 },
]

const QURAN_AYAH_COUNTS = [
  7, 286, 200, 176, 120, 165, 206, 75, 129, 109, 123, 111, 43, 52, 99, 128, 111, 110, 98, 135,
  112, 78, 118, 64, 77, 227, 93, 88, 69, 60, 34, 30, 73, 54, 45, 83, 182, 88, 75, 85,
  54, 53, 89, 59, 37, 35, 38, 29, 18, 45, 60, 49, 62, 55, 78, 96, 29, 22, 24, 13,
  14, 11, 11, 18, 12, 12, 30, 52, 52, 44, 28, 28, 20, 56, 40, 31, 50, 40, 46, 42,
  29, 19, 36, 25, 22, 17, 19, 26, 30, 20, 15, 21, 11, 8, 8, 19, 5, 8, 8, 11,
  11, 8, 3, 9, 5, 4, 7, 3, 6, 3, 5, 4, 5, 6,
]

const QURAN_GLOBAL_OFFSET = (() => {
  const out = [0]
  for (let i = 0; i < QURAN_AYAH_COUNTS.length; i++) out.push(out[i] + QURAN_AYAH_COUNTS[i])
  return out
})()

function quranReciter(id) {
  return QURAN_RECITERS.find((r) => r.id === id) || QURAN_RECITERS[0]
}

function quranAyahUrl(surah, ayah, reciterId) {
  const s = Number(surah), a = Number(ayah)
  if (!Number.isInteger(s) || s < 1 || s > 114) throw new Error(`Quran: surah must be 1-114 (got ${surah})`)
  const max = QURAN_AYAH_COUNTS[s - 1]
  if (!Number.isInteger(a) || a < 1 || a > max) throw new Error(`Quran: surah ${s} has ${max} ayahs (got ayah ${ayah})`)
  const r = quranReciter(reciterId)
  const global = QURAN_GLOBAL_OFFSET[s - 1] + a
  return `${QURAN_CDN}/${r.bitrate}/${r.edition}/${global}.mp3`
}

export const audio = {
  quran: {
    reciters() {
      return QURAN_RECITERS.map((r) => ({ id: r.id, name: r.name, arabic: r.arabic }))
    },
    ayahCount(surah) {
      const s = Number(surah)
      if (!Number.isInteger(s) || s < 1 || s > 114) throw new Error(`Quran: surah must be 1-114 (got ${surah})`)
      return QURAN_AYAH_COUNTS[s - 1]
    },
    ayah(surah, ayah, opts = {}) {
      return quranAyahUrl(surah, ayah, opts.reciter)
    },
    surah(surah, opts = {}) {
      const s = Number(surah)
      if (!Number.isInteger(s) || s < 1 || s > 114) throw new Error(`Quran: surah must be 1-114 (got ${surah})`)
      const r = quranReciter(opts.reciter)
      const count = QURAN_AYAH_COUNTS[s - 1]
      const urls = []
      for (let a = 1; a <= count; a++) urls.push(quranAyahUrl(s, a, r.id))
      return { surah: s, reciter: r.id, ayahCount: count, urls }
    },
  },

  isSupported,

  play(urls, options = {}) {
    const list = Array.isArray(urls) ? urls : [urls]
    const player = playSeries(list, options)
    if (player?.element) {
      applyMediaSession(player.element, options)
    }
    return player
  },

  async record(options = {}) {
    const nativeSpeech = getNativeSpeech()
    if (nativeSpeech) {
      try {
        const perm = await nativeSpeech.requestPermissions()
        if (perm?.speechRecognition && perm.speechRecognition !== 'granted') {
          const err = new Error('Microphone permission denied')
          err.code = 'MIC_DENIED'
          throw err
        }
      } catch (e) {
        if (e?.code === 'MIC_DENIED') throw e
      }

      try {
        const avail = await nativeSpeech.available?.()
        if (avail && avail.available === false) {
          const err = new Error('Speech recognition unavailable')
          err.say = 'خدمة التعرّف على الصوت غير مفعّلة على الهاتف. فعّل تطبيق Google من إعدادات الهاتف.'
          throw err
        }
      } catch (e) {
        if (e?.say) throw e
      }

      let latestText = ''
      let startErr = null
      let listenerHandle = null
      try {
        listenerHandle = await nativeSpeech.addListener('partialResults', (data) => {
          const match = data?.matches?.[0]
          if (match) {
            latestText = String(match).replace(/\s+/g, ' ').trim()
            if (typeof options.onInterim === 'function') {
              options.onInterim(latestText)
            }
          }
        })
      } catch {
        /* ignore listener errors */
      }

      try {
        nativeSpeech
          .start({
            language: 'ar-SA',
            maxResults: 3,
            prompt: 'رتّل الآية بصوت واضح',
            partialResults: true,
            popup: false,
          })
          .then((res) => {
            const match = res?.matches?.[0]
            if (match) {
              latestText = String(match).replace(/\s+/g, ' ').trim()
              if (typeof options.onInterim === 'function') {
                options.onInterim(latestText)
              }
            }
          })
          .catch((e) => {
            startErr = e
          })
      } catch {
        const err = new Error('Microphone error')
        err.code = 'MIC_ERROR'
        throw err
      }

      const cleanupNative = async () => {
        try {
          await listenerHandle?.remove?.()
        } catch {
          /* ignore */
        }
      }

      return {
        cancel() {
          Promise.race([
            Promise.resolve(nativeSpeech.stop()).catch(() => {}),
            new Promise((r) => setTimeout(r, 800)),
          ]).finally(cleanupNative)
        },
        async stop() {
          await Promise.race([
            Promise.resolve(nativeSpeech.stop()).catch(() => {}),
            new Promise((r) => setTimeout(r, 1200)),
          ])
          await new Promise((r) => setTimeout(r, 350))
          await cleanupNative()
          if (latestText) {
            return { text: latestText, blob: null }
          }
          if (startErr) {
            const err = new Error('Speech recognition failed')
            err.say = 'تعذّر تشغيل التعرّف على الصوت — تأكد من تفعيل الميكروفون وتطبيق Google على الهاتف.'
            throw err
          }
          return { text: '', blob: null }
        },
      }
    }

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

    // Live browser Web Speech API with interimResults=true
    let finalTranscript = ''
    let latestCombined = ''
    let recognition = null
    const SpeechRec =
      typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition)
    if (SpeechRec) {
      try {
        recognition = new SpeechRec()
        recognition.lang = 'ar-SA'
        recognition.continuous = true
        recognition.interimResults = true
        recognition.onresult = (event) => {
          let interim = ''
          for (let i = event.resultIndex; i < event.results.length; i++) {
            const t = event.results[i][0]?.transcript || ''
            if (event.results[i].isFinal) {
              finalTranscript += ' ' + t
            } else {
              interim += ' ' + t
            }
          }
          latestCombined = `${finalTranscript} ${interim}`.replace(/\s+/g, ' ').trim()
          if (typeof options.onInterim === 'function') {
            options.onInterim(latestCombined)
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
            const liveBest = (finalTranscript || latestCombined || '').replace(/\s+/g, ' ').trim()

            // Try server transcription if available, otherwise return live Web Speech transcript immediately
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

              if (liveBest) {
                resolve({ text: liveBest, blob })
                return
              }

              const data = await res.json().catch(() => ({}))
              const err = new Error(data.error || 'Transcription failed')
              err.say = data.say || 'تعذّر تفريغ الصوت. جرّب استخدام متصفح Chrome مع السماح بالمايك.'
              reject(err)
            } catch {
              if (liveBest) {
                resolve({ text: liveBest, blob })
                return
              }
              const err = new Error('Transcription failed')
              err.say = 'لم نتمكن من سماع صوت واضح — تأكد من المايك وحاول مرة أخرى.'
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
