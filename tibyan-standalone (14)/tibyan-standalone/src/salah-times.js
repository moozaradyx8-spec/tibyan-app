// حسابات مواقيت الصلاة واتجاه القبلة — تعمل بالكامل على الجهاز بلا إنترنت.
// الطريقة: حساب موضع الشمس (زاوية الميل ومعادلة الزمن) ثم زوايا الساعة.

const D2R = Math.PI / 180
const R2D = 180 / Math.PI
const sin = (d) => Math.sin(d * D2R)
const cos = (d) => Math.cos(d * D2R)
const tan = (d) => Math.tan(d * D2R)
const asin = (x) => R2D * Math.asin(x)
const acos = (x) => R2D * Math.acos(x)
const atan2 = (y, x) => R2D * Math.atan2(y, x)
const fixAngle = (a) => ((a % 360) + 360) % 360
const fixHour = (a) => ((a % 24) + 24) % 24

export const METHODS = [
  { id: 'mwl', label: 'رابطة العالم الإسلامي', fajr: 18, isha: 17 },
  { id: 'umm', label: 'أم القرى (مكة المكرمة)', fajr: 18.5, isha: 90 },
  { id: 'egypt', label: 'الهيئة المصرية العامة للمساحة', fajr: 19.5, isha: 17.5 },
  { id: 'karachi', label: 'جامعة العلوم الإسلامية بكراتشي', fajr: 18, isha: 18 },
  { id: 'dubai', label: 'الإمارات (دبي)', fajr: 18.2, isha: 18.2 },
  { id: 'kuwait', label: 'الكويت', fajr: 18, isha: 17.5 },
  { id: 'qatar', label: 'قطر', fajr: 18, isha: 90 },
  { id: 'turkey', label: 'تركيا (ديانت)', fajr: 18, isha: 17 },
]

export const PRAYERS = [
  { key: 'fajr', name: 'الفجر' },
  { key: 'sunrise', name: 'الشروق', optional: true },
  { key: 'dhuhr', name: 'الظهر' },
  { key: 'asr', name: 'العصر' },
  { key: 'maghrib', name: 'المغرب' },
  { key: 'isha', name: 'العشاء' },
]

export const LOCKABLE = PRAYERS.filter((p) => !p.optional)

function julian(y, m, d) {
  if (m <= 2) {
    y -= 1
    m += 12
  }
  const A = Math.floor(y / 100)
  const B = 2 - A + Math.floor(A / 4)
  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + B - 1524.5
}

function sunPosition(jd) {
  const D = jd - 2451545.0
  const g = fixAngle(357.529 + 0.98560028 * D)
  const q = fixAngle(280.459 + 0.98564736 * D)
  const L = fixAngle(q + 1.915 * sin(g) + 0.02 * sin(2 * g))
  const e = 23.439 - 0.00000036 * D
  let RA = fixHour(atan2(cos(e) * sin(L), cos(L)) / 15)
  let eqt = q / 15 - RA
  eqt = ((((eqt + 12) % 24) + 24) % 24) - 12
  const decl = asin(sin(e) * sin(L))
  return { decl, eqt }
}

/**
 * مواقيت اليوم بالساعات العشرية (توقيت الجهاز).
 * @param {Date} date
 * @param {{lat:number, lng:number, method?:string}} opts
 * @returns {null | {fajr:number,sunrise:number,dhuhr:number,asr:number,maghrib:number,isha:number}}
 */
export function computeTimes(date, opts) {
  const lat = Number(opts && opts.lat)
  const lng = Number(opts && opts.lng)
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null
  if (Math.abs(lat) > 66) return null // خطوط العرض القطبية لا تُحسب بهذه الطريقة

  const method = METHODS.find((m) => m.id === opts.method) || METHODS[0]
  const y = date.getFullYear()
  const m = date.getMonth() + 1
  const d = date.getDate()
  const tz = -date.getTimezoneOffset() / 60

  const jd = julian(y, m, d) - lng / (15 * 24)
  const { decl, eqt } = sunPosition(jd)
  const noon = fixHour(12 - eqt) + tz - lng / 15

  const hourAngle = (alt) => {
    const c = (sin(alt) - sin(lat) * sin(decl)) / (cos(lat) * cos(decl))
    if (c > 1 || c < -1) return null
    return acos(c) / 15
  }

  const riseHa = hourAngle(-0.833)
  if (riseHa == null) return null

  const sunrise = noon - riseHa
  const sunset = noon + riseHa
  const night = 24 - (sunset - sunrise)

  const fajrHa = hourAngle(-method.fajr)
  const fajr = fajrHa != null ? noon - fajrHa : sunrise - night / 7

  let isha
  if (method.isha > 30) {
    isha = sunset + method.isha / 60
  } else {
    const ishaHa = hourAngle(-method.isha)
    isha = ishaHa != null ? noon + ishaHa : sunset + night / 7
  }

  const asrAlt = Math.atan(1 / (1 + Math.tan(Math.abs(lat - decl) * D2R))) * R2D
  const asrHa = hourAngle(asrAlt)
  const asr = asrHa != null ? noon + asrHa : noon + 3

  return {
    fajr: fixHour(fajr),
    sunrise: fixHour(sunrise),
    dhuhr: fixHour(noon + 1 / 60),
    asr: fixHour(asr),
    maghrib: fixHour(sunset + 1 / 60),
    isha: fixHour(isha),
  }
}

export function toMinutes(hours) {
  return Math.round(Number(hours) * 60)
}

/** «٠٤:٣٠» أو «4:30» → ساعات عشرية (4.5)، أو null */
export function parseHM(str) {
  const m = String(str == null ? '' : str)
    .trim()
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .match(/^(\d{1,2})\s*[:.٫]\s*(\d{1,2})$/)
  if (!m) return null
  const h = Number(m[1])
  const mm = Number(m[2])
  if (!Number.isFinite(h) || !Number.isFinite(mm) || h > 23 || mm > 59) return null
  return h + mm / 60
}

/** ساعات عشرية → «04:30» بأرقام لاتينية (لحقول الإدخال) */
export function toHM(hours) {
  if (!Number.isFinite(Number(hours))) return ''
  const total = toMinutes(hours)
  const h = Math.floor(((total % 1440) + 1440) % 1440 / 60)
  const mm = ((total % 60) + 60) % 60
  return `${String(h).padStart(2, '0')}:${String(mm).padStart(2, '0')}`
}

/**
 * المواقيت الفعلية: المحسوبة فلكيًا، مع إمكانية أن يكتب المستخدم مواقيته بنفسه
 * (timeMode = 'manual'). ما لم يكتبه المستخدم يُكمَل بالحساب إن توفّر الموقع.
 */
export function effectiveTimes(date, settings) {
  const computed = settings && settings.lat != null && settings.lng != null ? computeTimes(date, settings) : null
  if (!settings || settings.timeMode !== 'manual') return computed
  const manual = settings.manualTimes && typeof settings.manualTimes === 'object' ? settings.manualTimes : {}
  const out = computed ? { ...computed } : {}
  let any = false
  for (const p of PRAYERS) {
    const v = parseHM(manual[p.key])
    if (v != null) {
      out[p.key] = v
      any = true
    } else if (out[p.key] == null) {
      delete out[p.key]
    }
  }
  return any ? out : computed
}

const AR_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩']
export function arNum(n) {
  return String(n).replace(/\d/g, (d) => AR_DIGITS[Number(d)])
}

export function fmtTime(hours) {
  if (!Number.isFinite(Number(hours))) return '—'
  const total = toMinutes(hours)
  const h = Math.floor(((total % 1440) + 1440) % 1440 / 60)
  const mm = ((total % 60) + 60) % 60
  return `${arNum(String(h).padStart(2, '0'))}:${arNum(String(mm).padStart(2, '0'))}`
}

export function fmtCountdown(mins) {
  const m = Math.max(0, Math.round(mins))
  const h = Math.floor(m / 60)
  const rest = m % 60
  if (h <= 0) return `${arNum(rest)} دقيقة`
  return `${arNum(h)} ساعة${rest ? ` و${arNum(rest)} دقيقة` : ''}`
}

/** الصلاة القادمة والصلاة الحالية (بحسب الوقت الآن) */
export function prayerStatus(times, now) {
  if (!times) return null
  const mins = now.getHours() * 60 + now.getMinutes()
  const list = PRAYERS.map((p) => ({ ...p, at: toMinutes(times[p.key]) })).filter((p) =>
    Number.isFinite(p.at),
  )
  if (!list.length) return null
  const current = [...list].reverse().find((p) => p.at <= mins) || null
  const next = list.find((p) => p.at > mins) || { ...list[0], tomorrow: true, at: list[0].at + 1440 }
  return {
    list,
    current,
    next,
    nextIn: next.at - mins,
  }
}

// ── القبلة ────────────────────────────────────────────────
const KAABA_LAT = 21.422487
const KAABA_LNG = 39.826206

export function qiblaBearing(lat, lng) {
  const la = Number(lat)
  const lo = Number(lng)
  if (!Number.isFinite(la) || !Number.isFinite(lo)) return null
  const p1 = la * D2R
  const p2 = KAABA_LAT * D2R
  const dl = (KAABA_LNG - lo) * D2R
  const b = Math.atan2(Math.sin(dl), Math.cos(p1) * Math.tan(p2) - Math.sin(p1) * Math.cos(dl))
  return (b * R2D + 360) % 360
}

/** المسافة بالكيلومترات إلى الكعبة */
export function kaabaDistance(lat, lng) {
  const la = Number(lat)
  const lo = Number(lng)
  if (!Number.isFinite(la) || !Number.isFinite(lo)) return null
  const R = 6371
  const dLat = (KAABA_LAT - la) * D2R
  const dLng = (KAABA_LNG - lo) * D2R
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(la * D2R) * Math.cos(KAABA_LAT * D2R) * Math.sin(dLng / 2) ** 2
  return Math.round(2 * R * Math.asin(Math.sqrt(a)))
}

export function compassLabel(deg) {
  const dirs = ['الشمال', 'الشمال الشرقي', 'الشرق', 'الجنوب الشرقي', 'الجنوب', 'الجنوب الغربي', 'الغرب', 'الشمال الغربي']
  return dirs[Math.round((((deg % 360) + 360) % 360) / 45) % 8]
}

// ── التخزين ───────────────────────────────────────────────
export const SALAH_KEY = 'tibyan.salah.v1'
const STATE_KEY = 'tibyan.salah.state.v1'

export const DEFAULT_SETTINGS = {
  enabled: false,
  asked: false,
  autoLock: true,
  lat: null,
  lng: null,
  place: '',
  method: 'mwl',
  timeMode: 'auto', // 'auto' = حساب فلكي · 'manual' = مواقيت يكتبها المستخدم
  manualTimes: {},
}

export function loadSalahSettings() {
  try {
    const raw = localStorage.getItem(SALAH_KEY)
    if (!raw) return { ...DEFAULT_SETTINGS }
    const parsed = JSON.parse(raw)
    return { ...DEFAULT_SETTINGS, ...(parsed && typeof parsed === 'object' ? parsed : {}) }
  } catch {
    return { ...DEFAULT_SETTINGS }
  }
}

export function saveSalahSettings(patch) {
  const next = { ...loadSalahSettings(), ...patch }
  try {
    localStorage.setItem(SALAH_KEY, JSON.stringify(next))
  } catch {
    /* التخزين غير متاح */
  }
  return next
}

export function todayKey(date = new Date()) {
  return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`
}

export function loadSalahState() {
  try {
    const raw = localStorage.getItem(STATE_KEY)
    const parsed = raw ? JSON.parse(raw) : null
    if (!parsed || typeof parsed !== 'object') return { day: todayKey(), done: {} }
    if (parsed.day !== todayKey()) return { day: todayKey(), done: {} }
    return { day: parsed.day, done: parsed.done && typeof parsed.done === 'object' ? parsed.done : {} }
  } catch {
    return { day: todayKey(), done: {} }
  }
}

export function markPrayerDone(key) {
  const state = loadSalahState()
  const next = { day: todayKey(), done: { ...state.done, [key]: true } }
  try {
    localStorage.setItem(STATE_KEY, JSON.stringify(next))
  } catch {
    /* ignore */
  }
  const oath = loadOath()
  if (oath && oath.prayerKey === key) clearOath()
  return next
}

// ── يمين التأجيل (لمن هو في مكان عام) ───────────────────────
export const OATH_KEY = 'tibyan.oath.v1'

export const OATH_OPTIONS = [
  { minutes: 20, label: '٢٠ دقيقة' },
  { minutes: 45, label: '٤٥ دقيقة' },
  { minutes: 90, label: 'ساعة ونصف' },
  { minutes: 180, label: 'حتى أعود إلى البيت' },
]

export function loadOath() {
  try {
    const raw = localStorage.getItem(OATH_KEY)
    const parsed = raw ? JSON.parse(raw) : null
    if (!parsed || typeof parsed !== 'object' || !parsed.prayerKey) return null
    if (parsed.day !== todayKey()) return null
    return parsed
  } catch {
    return null
  }
}

/** كم يمينًا حلفتَه اليوم لهذه الصلاة */
export function oathCountToday(prayerKey) {
  const o = loadOath()
  if (!o || o.prayerKey !== prayerKey) return 0
  return Number(o.count) || 1
}

/** يسجّل يمين التأجيل ويؤجّل القفل حتى انتهاء المدة */
export function saveOath({ prayerKey, prayerName, minutes }) {
  const now = Date.now()
  const prev = loadOath()
  const same = prev && prev.prayerKey === prayerKey
  const count = same ? (Number(prev.count) || 1) + 1 : 1
  const next = {
    day: todayKey(),
    prayerKey,
    prayerName: prayerName || '',
    minutes: Number(minutes) || 45,
    at: now,
    until: now + (Number(minutes) || 45) * 60000,
    count,
  }
  try {
    localStorage.setItem(OATH_KEY, JSON.stringify(next))
  } catch {
    /* ignore */
  }
  return next
}

export function clearOath() {
  try {
    localStorage.removeItem(OATH_KEY)
  } catch {
    /* ignore */
  }
}

/** اليمين السارية الآن (لم ينته وقتها بعد) */
export function activeOath(now = new Date()) {
  const o = loadOath()
  if (!o) return null
  const msLeft = Number(o.until) - now.getTime()
  if (!Number.isFinite(msLeft) || msLeft <= 0) return null
  return { ...o, msLeft, minsLeft: Math.ceil(msLeft / 60000) }
}

/**
 * الصلاة المستحقة الآن (وقتها حان ولم تُعلَّم بعد) — تُستخدم لقفل التطبيق.
 * @returns {null | {key:string,name:string,at:number}}
 */
export function duePrayer(settings, times, now = new Date()) {
  if (!settings || !settings.enabled || !settings.autoLock || !times) return null
  const nowMins = now.getHours() * 60 + now.getMinutes()
  const done = loadSalahState().done
  const oath = loadOath()
  const oathActive =
    oath && oath.day === todayKey(now) && Number(oath.until) > now.getTime() ? oath : null
  for (const p of LOCKABLE) {
    const at = toMinutes(times[p.key])
    if (!Number.isFinite(at) || Number.isNaN(at)) continue
    if (oathActive && oathActive.prayerKey === p.key) continue // مؤجّل بيمين
    if (nowMins >= at && nowMins < at + 100 && !done[p.key]) {
      return { ...p, at }
    }
  }
  return null
}
