import { useCallback, useEffect, useRef, useState } from 'react'
import { RotateCcw, Volume2, VolumeX } from 'lucide-react'
import { db } from '../lib/db'
import { PageHeader, Ornament, GoldRule } from '../components/Ornaments'

const DHIKR = [
  { id: 'subhan', text: 'سُبْحَانَ اللَّهِ', short: 'سبحان الله' },
  { id: 'hamd', text: 'الْحَمْدُ لِلَّهِ', short: 'الحمد لله' },
  { id: 'akbar', text: 'اللَّهُ أَكْبَرُ', short: 'الله أكبر' },
  { id: 'tahlil', text: 'لَا إِلَهَ إِلَّا اللَّهُ', short: 'لا إله إلا الله' },
  { id: 'istighfar', text: 'أَسْتَغْفِرُ اللَّهَ', short: 'أستغفر الله' },
  { id: 'hawla', text: 'لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ', short: 'لا حول ولا قوة إلا بالله' },
  { id: 'salah', text: 'اللَّهُمَّ صَلِّ وَسَلِّمْ عَلَى نَبِيِّنَا مُحَمَّدٍ', short: 'الصلاة على النبي' },
]

const TARGETS = [33, 99, 100, 1000]
const todayKey = () => new Date().toISOString().slice(0, 10)

const AR = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩']
const ar = (n) => String(n).replace(/\d/g, (d) => AR[Number(d)])

export default function Tasbih() {
  const [dhikr, setDhikr] = useState(DHIKR[0].id)
  const [target, setTarget] = useState(33)
  const [count, setCount] = useState(0)
  const [rounds, setRounds] = useState(0)
  const [today, setToday] = useState(0)
  const [total, setTotal] = useState(0)
  const [buzz, setBuzz] = useState(true)
  const [pulse, setPulse] = useState(false)
  const loadedRef = useRef(false)

  // تحميل العدّاد المحفوظ
  useEffect(() => {
    let alive = true
    db.get('tasbih', 'me')
      .then((row) => {
        if (!alive || !row) return
        if (row.day === todayKey()) {
          setToday(Number(row.today) || 0)
          setCount(Number(row.count) || 0)
          setRounds(Number(row.rounds) || 0)
        }
        setTotal(Number(row.total) || 0)
        if (row.dhikr && DHIKR.some((d) => d.id === row.dhikr)) setDhikr(row.dhikr)
        if (row.target) setTarget(Number(row.target) || 33)
      })
      .catch(() => {})
      .finally(() => {
        loadedRef.current = true
      })
    return () => {
      alive = false
    }
  }, [])

  const persist = useCallback((patch) => {
    if (!loadedRef.current) return
    db.upsert('tasbih', patch, 'me').catch(() => {})
  }, [])

  const tap = () => {
    if (buzz && typeof navigator !== 'undefined' && navigator.vibrate) navigator.vibrate(target > 100 ? 8 : 14)
    setPulse(true)
    setTimeout(() => setPulse(false), 160)

    const nextCount = count + 1
    const nextToday = today + 1
    const nextTotal = total + 1
    setToday(nextToday)
    setTotal(nextTotal)

    if (nextCount >= target) {
      setCount(0)
      setRounds((r) => r + 1)
      if (buzz && navigator.vibrate) navigator.vibrate([20, 60, 20])
      persist({ count: 0, rounds: rounds + 1, today: nextToday, total: nextTotal, day: todayKey(), dhikr, target })
    } else {
      setCount(nextCount)
      persist({ count: nextCount, rounds, today: nextToday, total: nextTotal, day: todayKey(), dhikr, target })
    }
  }

  const reset = () => {
    setCount(0)
    setRounds(0)
    persist({ count: 0, rounds: 0, dhikr, target, day: todayKey(), today, total })
  }

  const pickDhikr = (id) => {
    setDhikr(id)
    setCount(0)
    persist({ dhikr: id, count: 0, rounds, target, day: todayKey(), today, total })
  }

  const pickTarget = (n) => {
    setTarget(n)
    setCount(0)
    persist({ target: n, count: 0, rounds, day: todayKey(), today, total, dhikr })
  }

  const current = DHIKR.find((d) => d.id === dhikr) || DHIKR[0]
  const progress = target > 0 ? Math.min(1, count / target) : 0
  const R = 128
  const C = 2 * Math.PI * R

  return (
    <div className="h-full overflow-y-auto pb-nav">
      <PageHeader title="السبحة" subtitle="عدّ أذكارك بخشوع — يُحفظ تلقائيًا" />

      <div className="mx-auto w-full max-w-3xl px-4 pt-4 md:pt-6">
        {/* stats */}
        <div className="anim-up grid grid-cols-3 gap-2.5">
          {[
            { label: 'اليوم', value: today },
            { label: 'الدورات', value: rounds },
            { label: 'المجموع', value: total },
          ].map((s, i) => (
            <div key={s.label} className="panel px-3 py-3 text-center" style={{ animationDelay: `${i * 50}ms` }}>
              <p className="font-display text-2xl leading-none text-[#f2e0a8]">{ar(s.value)}</p>
              <p className="mt-1 text-[10px] text-[#8d8168]">{s.label}</p>
            </div>
          ))}
        </div>

        {/* dhikr display */}
        <div className="anim-up mt-5 text-center" style={{ animationDelay: '80ms' }}>
          <p className="font-quran text-[1.4rem] leading-[1.9] text-[#f2e0a8] md:text-[1.7rem]">{current.text}</p>
          <Ornament className="mx-auto mt-2 w-36 opacity-70" />
        </div>

        {/* the counter */}
        <div className="anim-up mt-4 flex justify-center" style={{ animationDelay: '120ms' }}>
          <button
            onClick={tap}
            aria-label="سبّح"
            className={`relative grid h-[19rem] w-[19rem] place-items-center rounded-full transition-transform duration-150 ${
              pulse ? 'scale-[0.97]' : 'scale-100'
            }`}
          >
            <span
              className="absolute inset-0 rounded-full border border-[#d9b45a]/25"
              style={{ boxShadow: '0 0 70px -20px rgba(217,180,90,0.55), inset 0 0 60px -30px rgba(217,180,90,0.6)' }}
            />
            <svg viewBox="0 0 300 300" className="absolute inset-0 h-full w-full -rotate-90">
              <circle cx="150" cy="150" r={R} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="10" />
              <circle
                cx="150"
                cy="150"
                r={R}
                fill="none"
                stroke="url(#gold)"
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={C}
                strokeDashoffset={C * (1 - progress)}
                style={{ transition: 'stroke-dashoffset 0.25s ease' }}
              />
              <defs>
                <linearGradient id="gold" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#f7ecc6" />
                  <stop offset="55%" stopColor="#d9b45a" />
                  <stop offset="100%" stopColor="#a4822f" />
                </linearGradient>
              </defs>
            </svg>
            <span className="relative flex flex-col items-center">
              <span className="font-display gold-text text-[4.6rem] leading-none">{ar(count)}</span>
              <span className="mt-1 text-[11px] text-[#a99b80]">من {ar(target)}</span>
              <span className="mt-2 text-[10px] tracking-[0.25em] text-[#d9b45a]/70">اضغط للتسبيح</span>
            </span>
          </button>
        </div>

        {/* controls */}
        <div className="anim-up mt-5 flex items-center justify-center gap-2" style={{ animationDelay: '160ms' }}>
          <button onClick={reset} className="btn-ghost-gold flex items-center gap-1.5 px-4 py-2.5 text-[11px]">
            <RotateCcw size={13} />
            تصفير العدّاد
          </button>
          <button
            onClick={() => setBuzz((b) => !b)}
            className="btn-ghost-gold flex items-center gap-1.5 px-4 py-2.5 text-[11px]"
          >
            {buzz ? <Volume2 size={13} /> : <VolumeX size={13} />}
            الاهتزاز {buzz ? 'مفعّل' : 'متوقف'}
          </button>
        </div>

        {/* dhikr picker */}
        <section className="anim-up mt-6" style={{ animationDelay: '200ms' }}>
          <h2 className="font-display mb-2.5 text-[15px] text-[#f2e0a8]">اختر الذكر</h2>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {DHIKR.map((d) => (
              <button
                key={d.id}
                onClick={() => pickDhikr(d.id)}
                className={`rounded-xl border px-3 py-2.5 text-[11.5px] transition ${
                  dhikr === d.id
                    ? 'border-[#d9b45a]/60 bg-[#d9b45a]/15 text-[#f2e0a8]'
                    : 'border-white/10 bg-white/[0.03] text-[#b3a68c] hover:border-[#d9b45a]/35'
                }`}
              >
                {d.short}
              </button>
            ))}
          </div>

          <h2 className="font-display mb-2.5 mt-5 text-[15px] text-[#f2e0a8]">العدد المستهدف</h2>
          <div className="flex flex-wrap gap-2">
            {TARGETS.map((n) => (
              <button
                key={n}
                onClick={() => pickTarget(n)}
                className={`rounded-full border px-4 py-2 text-[12px] transition ${
                  target === n
                    ? 'border-[#d9b45a]/60 bg-[#d9b45a]/15 text-[#f2e0a8]'
                    : 'border-white/10 bg-white/[0.03] text-[#b3a68c] hover:border-[#d9b45a]/35'
                }`}
              >
                {ar(n)}
              </button>
            ))}
          </div>
        </section>

        <GoldRule className="mx-auto mt-8 w-2/3 opacity-60" />
        <p className="px-4 py-6 text-center text-[10.5px] leading-relaxed text-[#6f6656]">
          يُحفظ عدّادك على حسابك لتتابعه من أي جهاز — ولا يظهر لأحد غيرك
        </p>
      </div>
    </div>
  )
}
