import { http } from '../lib/http'

// cache for surah text & tafsir: memory + localStorage per device
const mem = new Map()
const tafsirMem = new Map()
const CACHE_PREFIX = 'tibyan.surah.v1.'
const TAFSIR_PREFIX = 'tibyan.tafsir.v1.'

const TASHKEEL_G = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g
const TASHKEEL_ONE = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/
const ALEF_G = /[\u0622\u0623\u0625\u0671]/g
const BASMALA_PLAIN = 'بسماللهالرحمنالرحيم'

function plainForm(s) {
  return s.replace(TASHKEEL_G, '').replace(ALEF_G, '\u0627').replace(/\s+/g, '')
}

// The API prefixes the basmala to the first ayah of every surah except 1 and 9.
// We render it as its own decorative header, so cut it off the ayah text.
function stripBasmala(text) {
  if (!text) return text
  const plain = plainForm(text)
  if (!plain.startsWith(BASMALA_PLAIN)) return text
  let counted = 0
  let i = 0
  for (; i < text.length; i++) {
    const ch = text[i]
    if (!TASHKEEL_ONE.test(ch) && !/\s/.test(ch)) counted++
    if (counted >= BASMALA_PLAIN.length) {
      i++
      break
    }
  }
  const rest = text.slice(i).trim()
  return rest || text
}

export function errorMessage(err) {
  const code = err && err.code
  if (code === 'HOST_NOT_APPROVED') return 'بانتظار موافقة مالك التطبيق على الاتصال بخدمة النص القرآني'
  if (code === 'SECRET_MISSING') return 'بانتظار إدخال مفتاح الخدمة'
  if (code === 'RATE_LIMITED' || code === 'DAILY_LIMIT' || code === 'QUOTA_EXCEEDED')
    return 'تم تجاوز حد الطلبات مؤقتًا، حاول بعد قليل'
  if (code === 'TIMEOUT' || code === 'NETWORK') return 'تعذّر الاتصال بالشبكة، تحقّق من الإنترنت'
  return 'تعذّر تحميل نص السورة، حاول مرة أخرى'
}

export async function loadSurah(n) {
  const num = Number(n)
  if (mem.has(num)) return mem.get(num)

  try {
    const raw = localStorage.getItem(CACHE_PREFIX + num)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (parsed && Array.isArray(parsed.ayahs) && parsed.ayahs.length) {
        mem.set(num, parsed)
        return parsed
      }
    }
  } catch {
    /* ignore a broken cache entry */
  }

  const res = await http.getJSON(`https://api.alquran.cloud/v1/surah/${num}/quran-uthmani`)
  const data = res && res.data
  if (!data || !Array.isArray(data.ayahs)) throw new Error('bad payload')

  const ayahs = data.ayahs.map((a) => ({
    n: a.numberInSurah,
    text: a.numberInSurah === 1 ? stripBasmala(a.text) : a.text,
    page: a.page,
    juz: a.juz,
  }))

  const surah = {
    n: num,
    name: data.name ? data.name.replace(/^سُورَةُ\s*/, '').trim() : '',
    ayahs,
    page: ayahs[0] ? ayahs[0].page : null,
  }

  mem.set(num, surah)
  try {
    localStorage.setItem(CACHE_PREFIX + num, JSON.stringify(surah))
  } catch {
    /* storage full — memory cache still works */
  }
  return surah
}

/** تحميل التفسير الميسّر لسورة كاملة مع التخزين المحلي */
export async function loadSurahTafsir(n) {
  const num = Number(n)
  if (tafsirMem.has(num)) return tafsirMem.get(num)

  try {
    const raw = localStorage.getItem(TAFSIR_PREFIX + num)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (parsed && typeof parsed === 'object') {
        tafsirMem.set(num, parsed)
        return parsed
      }
    }
  } catch {
    /* ignore broken cache */
  }

  const res = await http.getJSON(`https://api.alquran.cloud/v1/surah/${num}/ar.muyassar`)
  const data = res && res.data
  if (!data || !Array.isArray(data.ayahs)) throw new Error('bad tafsir payload')

  const map = {}
  for (const a of data.ayahs) {
    map[a.numberInSurah] = a.text || ''
  }

  tafsirMem.set(num, map)
  try {
    localStorage.setItem(TAFSIR_PREFIX + num, JSON.stringify(map))
  } catch {
    /* storage full */
  }
  return map
}

/** عدد السور المحفوظة على الجهاز للقراءة بلا إنترنت */
export function cachedCount() {
  let n = 0
  for (let i = 1; i <= 114; i++) {
    if (mem.has(i)) {
      n++
      continue
    }
    try {
      if (localStorage.getItem(CACHE_PREFIX + i)) n++
    } catch {
      return n
    }
  }
  return n
}

/**
 * تحميل نص القرآن كاملًا مرة واحدة وحفظه على الجهاز للقراءة بلا إنترنت.
 * (التلاوة الصوتية تحتاج اتصالًا — النص فقط يُحفظ.)
 */
export async function preloadQuran(onProgress) {
  const res = await http.getJSON('https://api.alquran.cloud/v1/quran/quran-uthmani')
  const surahs = res && res.data && res.data.surahs
  if (!Array.isArray(surahs)) throw new Error('bad payload')

  let saved = 0
  let failed = 0
  for (const s of surahs) {
    const num = Number(s.number)
    const ayahs = (s.ayahs || []).map((a) => ({
      n: a.numberInSurah,
      text: a.numberInSurah === 1 ? stripBasmala(a.text) : a.text,
      page: a.page,
      juz: a.juz,
    }))
    const obj = {
      n: num,
      name: String(s.name || '').replace(/^سُورَةُ\s*/, '').trim(),
      ayahs,
    }
    mem.set(num, obj)
    try {
      localStorage.setItem(CACHE_PREFIX + num, JSON.stringify(obj))
      saved++
    } catch {
      failed++
      if (failed > 5) break // مساحة الجهاز لا تكفي — نكتفي بما حُفظ
    }
    if (onProgress) onProgress(saved, 114)
  }
  return { saved, failed }
}

export function hasCachedSurah(n) {
  if (mem.has(Number(n))) return true
  try {
    return !!localStorage.getItem(CACHE_PREFIX + Number(n))
  } catch {
    return false
  }
}
