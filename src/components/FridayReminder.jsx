import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Bell, BookOpen, Heart, Loader2, Moon, Sparkles } from 'lucide-react'
import { push } from '../lib/push'
import { updateSalah, useSalah } from '../hooks/useSalah'
import { Ornament } from './Ornaments'

const ITEMS = [
  {
    to: '/surah/18',
    Icon: BookOpen,
    title: 'سورة الكهف',
    text: 'من قرأها يوم الجمعة أضاء له من النور ما بين الجمعتين.',
  },
  {
    to: '/adhkar',
    Icon: Heart,
    title: 'الصلاة على النبي ﷺ',
    text: 'أكثِر منها في يوم الجمعة وليلتها.',
  },
  {
    to: '/prayer',
    Icon: Moon,
    title: 'ساعة الاستجابة',
    text: 'آخر ساعة قبل المغرب — أكثر فيها من الدعاء.',
  },
]

/** بطاقة يوم الجمعة + تذكير أسبوعي */
export default function FridayReminder() {
  const { settings } = useSalah()
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState(null)
  const day = new Date().getDay()
  const isThursday = day === 4
  const isFriday = day === 5
  const on = !!settings.fridayAlertId

  // تظهر بطاقة "استعد لجمعة الغد" يوم الخميس فقط، وبطاقة الجمعة يوم الجمعة
  if (!isThursday && !isFriday) return null

  const nextFriday = () => {
    const at = new Date()
    const diff = (5 - at.getDay() + 7) % 7
    at.setDate(at.getDate() + diff)
    at.setHours(8, 0, 0, 0)
    if (at <= new Date()) at.setDate(at.getDate() + 7)
    return at
  }

  const toggle = async () => {
    setBusy(true)
    setMsg(null)
    try {
      if (on) {
        await push.cancelSchedule(settings.fridayAlertId).catch(() => {})
        updateSalah({ fridayAlertId: '' })
        setMsg('أُوقف تذكير الجمعة.')
      } else {
        const perm = await push.requestPermission()
        if (perm !== 'granted') {
          setMsg('لم يُسمح بالإشعارات. اسمح لإشعارات تبيان من إعدادات المتصفح ثم أعد المحاولة.')
          setBusy(false)
          return
        }
        await push.subscribe()
        const { id } = await push.schedule({
          at: nextFriday(),
          title: 'جمعة مباركة 🌿',
          body: 'اقرأ سورة الكهف، وأكثِر من الصلاة على النبي ﷺ، وادعُ في ساعة الاستجابة.',
          url: '#/',
          repeat: 'weekly',
          sound: 'chime',
        })
        updateSalah({ fridayAlertId: id })
        setMsg('تم — يصلك تذكير كل جمعة صباحًا حتى لو كان التطبيق مقفولًا.')
      }
    } catch {
      setMsg('تعذّر ضبط التذكير الآن. جرّب بعد لحظات.')
    }
    setBusy(false)
  }

  return (
    <div className="panel relative overflow-hidden border-[#d9b45a]/30 p-4">
      <div className="pointer-events-none absolute -left-6 -top-8 text-[#d9b45a]/[0.07]">
        <Sparkles size={130} />
      </div>
      <div className="relative">
        <div className="flex items-center justify-between">
          <p className="flex items-center gap-1.5 text-[11px] text-[#d9b45a]">
            <Moon size={12} />
            {isFriday ? 'اليوم جمعة — جمعة مباركة' : 'يوم الجمعة'}
          </p>
          <button
            onClick={toggle}
            disabled={busy}
            className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[10px] transition disabled:opacity-60 ${
              on
                ? 'border border-[#d9b45a]/45 bg-[#d9b45a]/12 text-[#f2e0a8]'
                : 'border border-white/12 text-[#a99b80] hover:text-[#ddd2bb]'
            }`}
          >
            {busy ? <Loader2 size={11} className="animate-spin" /> : <Bell size={11} />}
            {on ? 'التذكير مفعّل' : 'ذكّرني كل جمعة'}
          </button>
        </div>

        <h3 className="font-display mt-2 text-xl text-[#f2e0a8]">
          {isFriday ? 'حقّ الجمعة: اقرأ الكهف وصلِّ على النبي' : 'استعد لجمعة الغد'}
        </h3>
        <Ornament className="mt-1 w-24 opacity-60" />

        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          {ITEMS.map(({ to, Icon, title, text }) => (
            <Link
              key={to + title}
              to={to}
              className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5 transition hover:border-[#d9b45a]/45 hover:bg-[#d9b45a]/[0.07]"
            >
              <Icon size={14} className="text-[#d9b45a]" />
              <p className="mt-1.5 text-[12px] text-[#efe6d2]">{title}</p>
              <p className="mt-0.5 text-[10px] leading-relaxed text-[#8d8168]">{text}</p>
            </Link>
          ))}
        </div>

        {msg ? <p className="mt-2 text-[10px] leading-relaxed text-[#c9bda3]">{msg}</p> : null}
      </div>
    </div>
  )
}
