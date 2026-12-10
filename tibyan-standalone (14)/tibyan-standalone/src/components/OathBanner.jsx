import { Check, Clock, MapPin } from 'lucide-react'
import { useSalah } from '../hooks/useSalah'
import { fmtCountdown } from '../salah-times'

/**
 * شريط اليمين السارية: يظهر ما دام المستخدم أجّل القفل لأنه في مكان عام،
 * مع عدّاد المدة وزر «صليت الآن» ليتبرّأ اليمين.
 */
export default function OathBanner({ className = '' }) {
  const { oath, fulfill } = useSalah()
  if (!oath) return null

  return (
    <div
      className={`anim-up rounded-2xl border border-[#c08a5a]/40 bg-[#c08a5a]/[0.07] p-4 ${className}`}
    >
      <div className="flex items-start gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-[#c08a5a]/40 bg-[#c08a5a]/10 text-[#e3b489]">
          <MapPin size={17} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[10.5px] tracking-[0.15em] text-[#c08a5a]">يمين تأجيل سارية</p>
          <p className="font-display mt-0.5 text-base leading-snug text-[#f2e0a8]">
            {oath.prayerName ? `سأصلّي ${oath.prayerName} عند عودتي` : 'سأصلّي عند عودتي'}
          </p>
          <p className="mt-1 flex items-center gap-1.5 text-[11.5px] text-[#c9bda3]">
            <Clock size={12} className="text-[#c08a5a]" />
            يُقفل تبيان بعد {fmtCountdown(oath.minsLeft)}
            {Number(oath.count) > 1 ? ` · يمينك رقم ${oath.count} اليوم` : ''}
          </p>
        </div>
      </div>

      <button
        onClick={() => fulfill(oath.prayerKey)}
        className="btn-ghost-gold mt-3 flex w-full items-center justify-center gap-1.5 py-2.5 text-[11.5px]"
      >
        <Check size={13} />
        صليت الآن — وفيت بيميني
      </button>

      <p className="mt-2 text-[10px] leading-relaxed text-[#8d8168]">
        اليمين عهدٌ بينك وبين الله، وتبيان لا يرقبك — لكن إن انتهت المدة ولم تصلِّ، أُقفل التطبيق ولم يُفتح
        إلا بسجادة الصلاة.
      </p>
    </div>
  )
}
