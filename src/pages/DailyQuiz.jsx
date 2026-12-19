import { useMemo, useState } from 'react'
import { CheckCircle2, RotateCcw, Trophy, XCircle } from 'lucide-react'
import { getTodayQuiz } from '../data/quizQuestions'
import { toArabicDigits } from '../data/surahs'
import { PageHeader, GoldRule } from '../components/Ornaments'

const SCORE_KEY = 'tibyan.quiz.best.v1'

export default function DailyQuiz() {
  const questions = useMemo(() => getTodayQuiz(5), [])
  const [idx, setIdx] = useState(0)
  const [picked, setPicked] = useState(null)
  const [score, setScore] = useState(0)
  const [done, setDone] = useState(false)

  const current = questions[idx]

  const choose = (optIdx) => {
    if (picked !== null) return
    setPicked(optIdx)
    if (optIdx === current.answer) {
      setScore((s) => s + 1)
    }
  }

  const next = () => {
    if (idx + 1 >= questions.length) {
      setDone(true)
      try {
        const prev = Number(localStorage.getItem(SCORE_KEY) || 0)
        if (score > prev) localStorage.setItem(SCORE_KEY, String(score))
      } catch {
        /* ignore */
      }
      return
    }
    setIdx((i) => i + 1)
    setPicked(null)
  }

  const restart = () => {
    setIdx(0)
    setPicked(null)
    setScore(0)
    setDone(false)
  }

  return (
    <div className="h-full overflow-y-auto pb-nav">
      <PageHeader title="المسابقة اليومية" subtitle="٥ أسئلة في القرآن والسيرة تتجدد كل يوم" back="/" />

      <div className="mx-auto w-full max-w-2xl px-4 pt-4 md:pt-6">
        {done ? (
          <div className="anim-up panel-strong p-6 text-center">
            <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-[#d9b45a]/20 text-[#d9b45a]">
              <Trophy size={32} />
            </span>
            <h2 className="font-display gold-text mt-4 text-3xl">
              نتيجتك: {toArabicDigits(score)} / {toArabicDigits(questions.length)}
            </h2>
            <p className="mt-2 text-sm text-[#a99b80]">
              {score === questions.length
                ? 'ما شاء الله، إجابات كاملة ومميزة!'
                : score >= 3
                  ? 'أداء ممتاز، زادك الله علمًا وفهمًا.'
                  : 'محاولة طيبة، راجع المعلومات وجرّب غدًا.'}
            </p>
            <button onClick={restart} className="btn-gold mx-auto mt-5 inline-flex items-center gap-2 px-6 py-3 text-sm">
              <RotateCcw size={15} />
              إعادة المسابقة
            </button>
          </div>
        ) : (
          <div className="anim-up panel p-5">
            <div className="flex items-center justify-between text-xs text-[#a99b80]">
              <span>
                السؤال {toArabicDigits(idx + 1)} من {toArabicDigits(questions.length)}
              </span>
              <span className="font-bold text-[#d9b45a]">النقاط: {toArabicDigits(score)}</span>
            </div>

            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-gradient-to-l from-[#f0d894] via-[#d9b45a] to-[#a4822f] transition-all"
                style={{ width: `${((idx + 1) / questions.length) * 100}%` }}
              />
            </div>

            <h2 className="font-display mt-5 text-xl font-bold leading-relaxed text-[#f2e0a8]">
              {current.q}
            </h2>

            <div className="mt-4 grid gap-2.5">
              {current.options.map((opt, oi) => {
                const isSel = picked === oi
                const isAns = oi === current.answer
                let cls =
                  'flex items-center justify-between gap-2 rounded-2xl border border-[#d9b45a]/25 px-4 py-3 text-right text-sm transition'
                if (picked !== null) {
                  if (isAns) cls += ' border-emerald-500 bg-emerald-500/15 font-bold text-emerald-600'
                  else if (isSel) cls += ' border-red-400 bg-red-500/15 text-red-500'
                } else {
                  cls += ' hover:border-[#d9b45a]/60 hover:bg-[#d9b45a]/[0.07] text-[#efe6d2]'
                }
                return (
                  <button key={oi} disabled={picked !== null} onClick={() => choose(oi)} className={cls}>
                    <span>{opt}</span>
                    {picked !== null && isAns ? <CheckCircle2 size={17} className="shrink-0" /> : null}
                    {picked !== null && isSel && !isAns ? <XCircle size={17} className="shrink-0" /> : null}
                  </button>
                )
              })}
            </div>

            {picked !== null ? (
              <div className="mt-4 rounded-xl border border-[#d9b45a]/25 bg-[#d9b45a]/10 p-3.5 text-[12.5px] leading-relaxed text-[#e9dfc9]">
                {current.note}
              </div>
            ) : null}

            {picked !== null ? (
              <button onClick={next} className="btn-gold mt-4 w-full py-3 text-sm">
                {idx + 1 >= questions.length ? 'عرض النتيجة النهائية' : 'السؤال التالي'}
              </button>
            ) : null}
          </div>
        )}

        <GoldRule className="mx-auto my-8 w-2/3 opacity-60" />
      </div>
    </div>
  )
}
