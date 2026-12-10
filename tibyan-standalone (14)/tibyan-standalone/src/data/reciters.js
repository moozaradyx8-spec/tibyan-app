import { useEffect, useState } from 'react'
import { audio } from '../lib/audio'
import { http } from '../lib/http'

// قرّاء المنصة: تلاوة آية بآية (تزامن مع الآيات وتظليلها)
export const PLATFORM_RECITERS = audio.quran.reciters().map((r) => ({
  id: r.id,
  name: r.name,
  arabic: r.arabic,
  full: false,
  source: 'platform',
}))

// قرّاء السورة كاملة — تُجلب من خدمة mp3quran (تُخزَّن على الجهاز للاستخدام لاحقًا)
const API = 'https://www.mp3quran.net/api/v3/reciters?language=ar'
const CACHE_KEY = 'tibyan.reciters.v2'

// قائمة احتياطية تعمل قبل وصول الخدمة (إن تعذّر الاتصال)
const FALLBACK = [
  ['afs', 'server8', 'مشاري راشد العفاسي'],
  ['sds', 'server7', 'عبد الرحمن السديس'],
  ['shurym', 'server7', 'سعود الشريم'],
  ['yasser', 'server11', 'ياسر الدوسري'],
  ['maher', 'server12', 'ماهر المعيقلي'],
  ['gmd', 'server7', 'سعد الغامدي'],
  ['ajm', 'server10', 'أحمد بن علي العجمي'],
  ['hdh', 'server6', 'علي الحذيفي'],
  ['husary', 'server13', 'محمود خليل الحصري'],
  ['minsh', 'server10', 'محمد صديق المنشاوي'],
  ['tblawi', 'server5', 'محمد محمود الطبلاوي'],
  ['bna', 'server8', 'محمود علي البنا'],
  ['bsfr', 'server6', 'عبد الله بصفر'],
  ['bukhatir', 'server8', 'صلاح بوخاطر'],
  ['qasm', 'server7', 'عبد المحسن القاسم'],
  ['ayyoub', 'server11', 'محمد أيوب'],
  ['raad', 'server9', 'رعد محمد الكردي'],
  ['akdr', 'server7', 'إبراهيم الأخضر'],
  ['klbany', 'server8', 'عادل الكلباني'],
].map(([folder, server, name]) => ({
  id: `mq-${folder}`,
  name,
  arabic: name,
  full: true,
  source: 'mp3quran',
  server: `https://${server}.mp3quran.net/`,
  folder,
}))

function readCache() {
  try {
    const raw = localStorage.getItem(CACHE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (Array.isArray(parsed) && parsed.length > 20) return parsed
  } catch {
    /* ignore */
  }
  return null
}

let fullList = readCache() || FALLBACK
let loadedFrom = readCache() ? 'cache' : 'fallback'
let pending = null

function baseUrl(entry) {
  const server = String(entry.server || '').replace(/\/+$/, '')
  if (!entry.folder) return server
  if (server.endsWith(`/${entry.folder}`)) return server
  return `${server}/${entry.folder}`
}

const pad3 = (n) => String(n).padStart(3, '0')

function normalize(payload) {
  const reciters = payload && payload.reciters
  if (!Array.isArray(reciters)) return []
  const out = []
  const seen = new Set()
  for (const r of reciters) {
    const moshaf = Array.isArray(r.moshaf) ? r.moshaf : []
    const full = moshaf.filter((m) => Number(m.surah_total) >= 114 && m.server)
    if (!full.length) continue
    const preferred =
      full.find((m) => /مرتل/.test(m.name || '')) || full.find((m) => /حفص/.test(m.name || '')) || full[0]
    const entry = {
      id: `mq-${preferred.folder || r.id}`,
      name: String(r.name || '').trim(),
      arabic: String(r.name || '').trim(),
      full: true,
      source: 'mp3quran',
      server: preferred.server,
      folder: preferred.folder || '',
    }
    if (!entry.name || seen.has(entry.id)) continue
    seen.add(entry.id)
    out.push(entry)
  }
  return out
}

/** يجلب قائمة القرّاء مرة واحدة ويخزّنها على الجهاز */
export function ensureReciters() {
  if (pending) return pending
  pending = (async () => {
    let list = []
    try {
      const res = await http.getJSON(API)
      list = normalize(res)
    } catch {
      /* جرّب طلبًا مباشرًا لو لم يكن الخادم مُصرَّحًا */
      try {
        const res = await fetch(API, { headers: { Accept: 'application/json' } })
        if (res.ok) list = normalize(await res.json())
      } catch {
        /* بلا اتصال — تبقى القائمة الاحتياطية */
      }
    }
    if (list.length) {
      fullList = list
      loadedFrom = 'api'
      try {
        localStorage.setItem(CACHE_KEY, JSON.stringify(list))
      } catch {
        /* التخزين ممتلئ */
      }
    }
    return fullList
  })()
  return pending
}

export function allReciters() {
  return [...PLATFORM_RECITERS, ...fullList]
}

export function reciterOrigin() {
  return loadedFrom
}

export function reciterName(id) {
  const r = allReciters().find((x) => x.id === id)
  return r ? r.arabic : PLATFORM_RECITERS[0].arabic
}

export function isFullSurahReciter(id) {
  return !PLATFORM_RECITERS.some((r) => r.id === id)
}

// توافقًا مع الاستيرادات القديمة
export const RECITERS = allReciters()

export function useReciters() {
  const [list, setList] = useState(() => allReciters())
  const [loading, setLoading] = useState(loadedFrom !== 'api')
  const [source, setSource] = useState(loadedFrom)

  useEffect(() => {
    let alive = true
    ensureReciters().then(() => {
      if (!alive) return
      setList(allReciters())
      setSource(loadedFrom)
      setLoading(false)
    })
    return () => {
      alive = false
    }
  }, [])

  return { list, loading, source }
}

/** يجهّز ما يُشغَّل لسورة معيّن بقارئ معيّن */
export function buildSurahAudio(surah, reciterId) {
  if (!isFullSurahReciter(reciterId)) {
    const { urls } = audio.quran.surah(surah, { reciter: reciterId })
    return { urls, perAyah: true }
  }
  const entry = fullList.find((r) => r.id === reciterId) || fullList[0]
  const primary = `${baseUrl(entry)}/${pad3(surah)}.mp3`
  const urls = [primary]
  // بديل للشيخ ياسر الدوسري عند تعذّر الخادم الأول
  if (entry.folder === 'yasser') {
    urls.push(`https://cdn.islamic.network/quran/audio-surah/128/ar.yasseraldossori/${surah}.mp3`)
  }
  return { urls, perAyah: false }
}
