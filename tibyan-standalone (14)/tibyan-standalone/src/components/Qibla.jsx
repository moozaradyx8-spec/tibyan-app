import { useEffect, useRef, useState } from 'react'
import { Compass, Navigation, RefreshCw, TriangleAlert } from 'lucide-react'
import { compassLabel, kaabaDistance, qiblaBearing, arNum } from '../salah-times'
import { Ornament } from './Ornaments'

// بوصلـة القبلة — تستخدم حسّاس الاتجاه في الهاتف (بلا إنترنت)
export default function Qibla({ lat, lng, place }) {
  const [heading, setHeading] = useState(null)
  const [enabled, setEnabled] = useState(false)
  const [err, setErr] = useState(null)
  const listening = useRef(false)

  const bearing = qiblaBearing(lat, lng)
  const distance = kaabaDistance(lat, lng)

  useEffect(() => {
    if (!enabled) return
    const onOrient = (e) => {
      let h = null
      if (typeof e.webkitCompassHeading === 'number' && !Number.isNaN(e.webkitCompassHeading)) {
        h = e.webkitCompassHeading
      } else if (typeof e.alpha === 'number' && e.absolute === true) {
        h = 360 - e.alpha
      }
      if (h == null) return
      const angle =
        typeof window !== 'undefined' && window.screen && window.screen.orientation
          ? Number(window.screen.orientation.angle) || 0
          : 0
      setHeading((h + angle + 360) % 360)
      listening.current = true
    }
    window.addEventListener('deviceorientationabsolute', onOrient, true)
    window.addEventListener('deviceorientation', onOrient, true)
    return () => {
      window.removeEventListener('deviceorientationabsolute', onOrient, true)
      window.removeEventListener('deviceorientation', onOrient, true)
    }
  }, [enabled])

  const start = async () => {
    setErr(null)
    try {
      const DOE = typeof DeviceOrientationEvent !== 'undefined' ? DeviceOrientationEvent : null
      if (DOE && typeof DOE.requestPermission === 'function') {
        const res = await DOE.requestPermission()
        if (res !== 'granted') {
          setErr('لم يُسمح باستخدام البوصلة — يمكنك الاعتماد على الدرجة المكتوبة واتجاه الشمال.')
          return
        }
      }
      setEnabled(true)
      setTimeout(() => {
        if (!listening.current) {
          setErr('هاتفك لا يُرسل قراءة للبوصلة. استخدم الدرجة المكتوبة مع اتجاه الشمال.')
        }
      }, 2500)
    } catch {
      setErr('تعذّر تشغيل البوصلة — استخدم الدرجة المكتوبة واتجاه الشمال.')
    }
  }

  if (bearing == null) {
    return (
      <div className="panel px-5 py-8 text-center">
        <TriangleAlert size={22} className="mx-auto text-[#d9b45a]" />
        <p className="mt-2 text-xs leading-relaxed text-[#a99b80]">
          نحتاج موقعك لحساب اتجاه القبلة. فعّل ميزة الصلاة أو أدخل إحداثياتك.
        </p>
      </div>
    )
  }

  const diff = heading == null ? null : ((bearing - heading + 540) % 360) - 180
  const onTarget = diff != null && Math.abs(diff) <= 5
  const rotation = heading == null ? bearing : diff

  return (
    <div className="panel-strong overflow-hidden p-5">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-[11px] text-[#a99b80]">اتجاه القبلة</p>
          <p className="font-display text-2xl text-[#f2e0a8]">
            {arNum(Math.round(bearing))}°
            <span className="ms-2 font-sans text-[11px] text-[#a99b80]">{compassLabel(bearing)}</span>
          </p>
        </div>
        <span className="grid h-10 w-10 place-items-center rounded-full bg-[#d9b45a]/12 text-[#d9b45a]">
          <Compass size={19} />
        </span>
      </div>

      {/* ── dial ─────────────────────────────────────────────── */}
      <div className="relative mx-auto mt-4 aspect-square w-full max-w-[17rem]">
        <div className="absolute inset-0 rounded-full border border-[#d9b45a]/35 bg-[#0b0907]" />
        <div className="absolute inset-[9%] rounded-full border border-dashed border-[#d9b45a]/20" />
        {['ش', 'شر', 'ج', 'غ'].map((label, i) => {
          const deg = i * 90
          return (
            <span
              key={label}
              className="absolute left-1/2 top-1/2 text-[10px] font-medium text-[#8d8168]"
              style={{
                transform: `translate(-50%,-50%) rotate(${deg}deg) translateY(-44%) rotate(${-deg}deg)`,
              }}
            >
              {label}
            </span>
          )
        })}

        {/* needle */}
        <div
          className="absolute inset-0 transition-transform duration-200 ease-out"
          style={{ transform: `rotate(${rotation}deg)` }}
        >
          <div
            className={`absolute left-1/2 top-[8%] h-[42%] w-[3px] -translate-x-1/2 rounded-full ${
              onTarget ? 'bg-emerald-400' : 'bg-gradient-to-b from-[#f2e0a8] to-[#d9b45a]'
            }`}
          />
          <div className="absolute left-1/2 top-[6%] -translate-x-1/2">
            <span
              className={`grid h-8 w-8 place-items-center rounded-full border text-[11px] font-bold ${
                onTarget
                  ? 'border-emerald-400/60 bg-emerald-400/20 text-emerald-200'
                  : 'border-[#d9b45a]/60 bg-[#d9b45a]/20 text-[#f2e0a8]'
              }`}
            >
              ✦
            </span>
          </div>
        </div>

        <div className="pointer-events-none absolute inset-0 grid place-items-center">
          <div className="text-center">
            <Navigation size={22} className="mx-auto text-[#d9b45a]" />
            {distance != null ? (
              <p className="mt-1 text-[10px] text-[#8d8168]">
                {arNum(distance.toLocaleString('en-US'))} كم
              </p>
            ) : null}
          </div>
        </div>
      </div>

      {/* ── state ────────────────────────────────────────────── */}
      <div className="mt-4 text-center">
        {!enabled ? (
          <button onClick={start} className="btn-gold flex w-full items-center justify-center gap-2 py-3 text-sm">
            <Compass size={16} />
            تشغيل البوصلة
          </button>
        ) : heading == null ? (
          <p className="text-[11.5px] leading-relaxed text-[#a99b80]">
            أمسك الهاتف أفقيًا وحرّكه قليلًا حتى تبدأ البوصلة بالقراءة…
          </p>
        ) : onTarget ? (
          <p className="text-sm font-medium text-emerald-300">أنت الآن في اتجاه القبلة تقريبًا</p>
        ) : (
          <p className="text-[12.5px] text-[#ddd2bb]">
            لفّ الهاتف حتى يشير السهم إلى الأعلى — تبقّى{' '}
            <span className="text-[#f2e0a8]">{arNum(Math.abs(Math.round(diff)))}°</span>{' '}
            {diff > 0 ? 'يمينًا' : 'يسارًا'}
          </p>
        )}

        {err ? (
          <p className="mt-2 rounded-xl border border-[#d9b45a]/25 bg-[#d9b45a]/[0.06] px-3 py-2 text-[11px] leading-relaxed text-[#c9bda3]">
            {err}
          </p>
        ) : null}

        {heading != null ? (
          <p className="mt-2 flex items-center justify-center gap-1 text-[10px] text-[#6f6656]">
            <RefreshCw size={10} />
            قراءة البوصلة الحية: {arNum(Math.round(heading))}°
          </p>
        ) : null}
      </div>

      <Ornament className="mx-auto mt-3 w-32 opacity-40" />
      {place ? <p className="mt-1 text-center text-[10px] text-[#6f6656]">{place}</p> : null}
    </div>
  )
}
