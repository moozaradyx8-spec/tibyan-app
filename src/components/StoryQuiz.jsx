import { useMemo, useState } from 'react'
import { CheckCircle2, HelpCircle, XCircle } from 'lucide-react'
import { toArabicDigits } from '../data/surahs'

export default function StoryQuiz({ name, title, era, place }) {
  const questions = useMemo(() => {
    return [
      {
        q: `بماذا اشتُهر/ت ${name}؟`,
        options: [title, 'قائد بحري في الأندلس', 'كاتب شعر في العصر العباسي'],
        answer: 0,
      },
      {
        q: `أي من العبارات التالية صحيحة عن ${name}؟`,
        options: [
          place ? `مرتبط/ة بـ: ${place}` : `مكانته/ها: ${era || 'من أعلام الإسلام'}`,
          'عاش بعد القرن العاشر الهجري',
          'لم يُذكر في السيرة أو التاريخ',
        ],
        answer: 0,
      },
      {
        q: 'ما أبرز ما نتعلمه من قراءة سير الأنبياء والصحابة؟',
        options: [
          'الصبر والثبات وحسن التوكل على الله',
          'الاستعجال وترك العمل',
          'تجاهل القيم والأخلاق',
        ],
        answer: 0,
      },
    ]
  }, [name, title, era, place])

  const [picked, setPicked] = useState({})
  const answeredCount = Object.keys(picked).length
  const correctCount = questions.filter((item, idx) => picked[idx] === item.answer).length

  return (
    <div className="panel mt-6 p-4 md:p-5">
      <div className="flex items-center justify-between gap-2">
        <p className="flex items-center gap-2 text-xs font-bold text-[#d9b45a]">
          <HelpCircle size={15} />
          اختبار سريع بعد القصة (٣ أسئلة)
        </p>
        {answeredCount === questions.length ? (
          <span className="rounded-full border border-emerald-500/35 bg-emerald-500/15 px-3 py-0.5 text-[11px] font-bold text-emerald-500">
            النتيجة: {toArabicDigits(correctCount)} / {toArabicDigits(questions.length)}
          </span>
        ) : null}
      </div>

      <div className="mt-4 space-y-4">
        {questions.map((item, qi) => {
          const sel = picked[qi]
          return (
            <div key={qi} className="rounded-xl border border-[#d9b45a]/20 bg-white/[0.03] p-3">
              <p className="text-[13px] font-bold text-[#f2e0a8]">
                {toArabicDigits(qi + 1)}. {item.q}
              </p>
              <div className="mt-2.5 grid gap-2">
                {item.options.map((opt, oi) => {
                  const isSel = sel === oi
                  const isAns = oi === item.answer
                  let cls =
                    'flex items-center justify-between gap-2 rounded-xl border border-[#d9b45a]/20 px-3 py-2 text-right text-[12px] transition'
                  if (sel !== undefined) {
                    if (isAns) cls += ' border-emerald-500/60 bg-emerald-500/15 text-emerald-600 font-bold'
                    else if (isSel) cls += ' border-red-400/60 bg-red-500/15 text-red-500'
                  } else {
                    cls += ' hover:border-[#d9b45a]/50 hover:bg-[#d9b45a]/[0.06] text-[#efe6d2]'
                  }
                  return (
                    <button
                      key={oi}
                      type="button"
                      disabled={sel !== undefined}
                      onClick={() => setPicked((p) => ({ ...p, [qi]: oi }))}
                      className={cls}
                    >
                      <span>{opt}</span>
                      {sel !== undefined && isAns ? <CheckCircle2 size={15} className="shrink-0" /> : null}
                      {sel !== undefined && isSel && !isAns ? <XCircle size={15} className="shrink-0" /> : null}
                    </button>
                  )
                })}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
