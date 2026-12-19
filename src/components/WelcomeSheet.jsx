import { createPortal } from 'react-dom'
import { Camera, CircleDot, Clock, Compass, Heart, Lock, Mic, Moon, ScrollText, Sparkles, X } from 'lucide-react'
import { Ornament } from './Ornaments'

const ITEMS = [
  {
    Icon: Sparkles,
    title: 'اسأل تبيان',
    text: 'خانة بحث في أعلى الرئيسية: اكتب أي سؤال في الدين وتصلك إجابة مبسّطة بمراجعها.',
  },
  {
    Icon: Moon,
    title: 'مواقيت الصلاة والقبلة',
    text: 'القسم الجديد «الصلاة»: مواقيت يومك على مدينتك، والقبلة ببوصلة الهاتف — بلا إنترنت.',
  },
  {
    Icon: Lock,
    title: 'قفل الصلاة',
    text: 'عند دخول الوقت يُقفل تبيان ولا يُفتح إلا بعد تصوير سجادة الصلاة بكاميرتك.',
  },
  {
    Icon: Heart,
    title: 'الأدعية والأذكار',
    text: 'أكثر من ستين دعاءً: دعاء التوبة، دعاء ختم القرآن، أدعية الهم والرزق والشفاء — بمصادرها.',
  },
  {
    Icon: CircleDot,
    title: 'السبحة',
    text: 'عدّاد تسبيح بلمسة واحدة، يُحفظ على حسابك ويظهر لك مجموع أذكارك.',
  },
  {
    Icon: Mic,
    title: 'اختبر حفظك',
    text: 'سمّع الآيات بصوتك فيقيس التطبيق دقتها ويظهر لك الكلمات الناقصة.',
  },
  {
    Icon: ScrollText,
    title: 'قصص الأنبياء',
    text: 'خمسة وعشرون نبيًّا، كل قصة مختصرة من القرآن مع مواضعها ودرّسها.',
  },
]

export default function WelcomeSheet({ onClose, onEnable }) {
  const target = typeof document !== 'undefined' ? document.getElementById('app-shell') : null

  const body = (
    <div
      dir="rtl"
      className="fixed inset-0 z-[55] flex items-end justify-center bg-black/80 backdrop-blur-sm md:items-center"
      style={{ height: 'var(--visual-height, 100dvh)' }}
      onClick={onClose}
    >
      <div
        className="w-full max-w-md overflow-y-auto rounded-t-[1.75rem] border border-[#d9b45a]/30 bg-[#0d0b09]/98 p-5 md:rounded-[1.75rem]"
        style={{ maxHeight: 'calc(var(--visual-height, 100dvh) - 2rem)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between">
          <div>
            <p className="text-[10px] tracking-[0.35em] text-[#d9b45a]/80">أهلاً بك</p>
            <h2 className="font-display gold-text mt-1 text-3xl leading-none">تبيان</h2>
          </div>
          <button
            onClick={onClose}
            aria-label="إغلاق"
            className="grid h-9 w-9 place-items-center rounded-full text-[#a99b80] hover:bg-white/5"
          >
            <X size={17} />
          </button>
        </div>
        <Ornament className="mt-3 w-full opacity-70" />

        <p className="mt-3 text-[12.5px] leading-relaxed text-[#b3a68c]">
          مصحف مزخرف بخلفية داكنة، تلاوة صوتية، فهرس سور، وعلامات لتتبّع ختمتك — وفيه:
        </p>

        <div className="mt-4 space-y-2">
          {ITEMS.map(({ Icon, title, text }) => (
            <div key={title} className="panel flex items-start gap-3 p-3.5">
              <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#d9b45a]/12 text-[#d9b45a]">
                <Icon size={15} />
              </span>
              <div className="min-w-0">
                <p className="text-[13px] font-medium text-[#f2e0a8]">{title}</p>
                <p className="mt-0.5 text-[11.5px] leading-relaxed text-[#a99b80]">{text}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-3 rounded-2xl border border-[#d9b45a]/25 bg-[#d9b45a]/[0.06] p-3.5">
          <p className="flex items-center gap-1.5 text-[11px] text-[#d9b45a]">
            <Camera size={12} />
            بصراحة تامة
          </p>
          <p className="mt-1 text-[11.5px] leading-relaxed text-[#ddd2bb]">
            لا يستطيع تبيان أن يُغلق تطبيقات أخرى على هاتفك — نظام التشغيل لا يسمح بذلك لأي تطبيق من هذا
            النوع. القفل يعمل داخل تبيان نفسه: تفتحه في وقت الصلاة فتجد الشاشة مقفلة حتى تصوّر سجادتك.
          </p>
        </div>

        <div className="mt-4">
          <p className="text-center text-[12px] text-[#ddd2bb]">أتفعّل لك ميزة الصلاة الآن؟</p>
          <button onClick={onEnable} className="btn-gold mt-2 flex w-full items-center justify-center gap-2 py-3.5 text-sm">
            <Clock size={15} />
            نعم، اضبط مواقيت الصلاة
          </button>
          <button
            onClick={onClose}
            className="mt-1.5 flex w-full items-center justify-center gap-1.5 py-2.5 text-[11px] text-[#7d735f] hover:text-[#a99b80]"
          >
            <Compass size={12} />
            لاحقًا — نبدأ بالقراءة
          </button>
        </div>
        <div className="h-[env(safe-area-inset-bottom,0px)]" />
      </div>
    </div>
  )

  return target ? createPortal(body, target) : body
}
