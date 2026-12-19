import { useMemo, useState } from 'react'
import { Calculator, Coins, Info } from 'lucide-react'
import { PageHeader, GoldRule } from '../components/Ornaments'
import { toArabicDigits } from '../data/surahs'

const NISAB_GOLD_GRAMS = 85

export default function Zakat() {
  const [cash, setCash] = useState('')
  const [goldGrams, setGoldGrams] = useState('')
  const [goldPrice, setGoldPrice] = useState('4500')
  const [debts, setDebts] = useState('')

  const calc = useMemo(() => {
    const c = Math.max(0, Number(cash) || 0)
    const g = Math.max(0, Number(goldGrams) || 0)
    const p = Math.max(0, Number(goldPrice) || 0)
    const d = Math.max(0, Number(debts) || 0)
    const totalAssets = c + g * p
    const net = Math.max(0, totalAssets - d)
    const nisab = NISAB_GOLD_GRAMS * p
    const eligible = p > 0 && net >= nisab
    const zakat = eligible ? net * 0.025 : 0
    return { totalAssets, net, nisab, eligible, zakat }
  }, [cash, goldGrams, goldPrice, debts])

  const fmt = (n) => Math.round(n).toLocaleString('en-US')

  return (
    <div className="h-full overflow-y-auto pb-nav">
      <PageHeader title="حاسبة الزكاة" subtitle="احسب زكاة المال والذهب بسهولة (٢.٥٪)" back="/" />

      <div className="mx-auto w-full max-w-2xl px-4 pt-4 md:pt-6">
        <div className="anim-up panel p-5">
          <div className="grid gap-3">
            <label className="block">
              <span className="text-[11.5px] font-bold text-[#a99b80]">السيولة النقدية والمدخرات (بالجنيه أو عملتك)</span>
              <input
                value={cash}
                onChange={(e) => setCash(e.target.value)}
                inputMode="decimal"
                placeholder="مثال: 50000"
                className="mt-1 w-full rounded-xl border border-[#d9b45a]/30 bg-white/[0.04] px-3.5 py-3 text-sm text-[#efe6d2] outline-none focus:border-[#d9b45a]"
              />
            </label>

            <div className="grid grid-cols-2 gap-2.5">
              <label className="block">
                <span className="text-[11.5px] font-bold text-[#a99b80]">وزن الذهب (جرام عيار ٢٤)</span>
                <input
                  value={goldGrams}
                  onChange={(e) => setGoldGrams(e.target.value)}
                  inputMode="decimal"
                  placeholder="0"
                  className="mt-1 w-full rounded-xl border border-[#d9b45a]/30 bg-white/[0.04] px-3.5 py-3 text-sm text-[#efe6d2] outline-none focus:border-[#d9b45a]"
                />
              </label>
              <label className="block">
                <span className="text-[11.5px] font-bold text-[#a99b80]">سعر جرام الذهب ٢٤ اليوم</span>
                <input
                  value={goldPrice}
                  onChange={(e) => setGoldPrice(e.target.value)}
                  inputMode="decimal"
                  placeholder="4500"
                  className="mt-1 w-full rounded-xl border border-[#d9b45a]/30 bg-white/[0.04] px-3.5 py-3 text-sm text-[#efe6d2] outline-none focus:border-[#d9b45a]"
                />
              </label>
            </div>

            <label className="block">
              <span className="text-[11.5px] font-bold text-[#a99b80]">الديون المستحقة عليك (تُخصم)</span>
              <input
                value={debts}
                onChange={(e) => setDebts(e.target.value)}
                inputMode="decimal"
                placeholder="0"
                className="mt-1 w-full rounded-xl border border-[#d9b45a]/30 bg-white/[0.04] px-3.5 py-3 text-sm text-[#efe6d2] outline-none focus:border-[#d9b45a]"
              />
            </label>
          </div>
        </div>

        <div className="anim-up panel-strong mt-4 p-5 text-center">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-[#d9b45a]/15 text-[#d9b45a]">
            {calc.eligible ? <Coins size={24} /> : <Calculator size={24} />}
          </span>
          <p className="mt-3 text-xs text-[#a99b80]">
            النصاب الحالي ({toArabicDigits(NISAB_GOLD_GRAMS)} جرام ذهب):{' '}
            <strong className="text-[#f2e0a8]">{fmt(calc.nisab)}</strong>
          </p>
          <p className="mt-1 text-xs text-[#a99b80]">
            صافي المال الخاضع للزكاة: <strong className="text-[#f2e0a8]">{fmt(calc.net)}</strong>
          </p>

          <div className="mt-4 rounded-2xl border border-[#d9b45a]/35 bg-[#d9b45a]/10 p-4">
            {calc.eligible ? (
              <>
                <p className="text-[11px] font-bold text-[#d9b45a]">قيمة الزكاة الواجبة (٢.٥٪)</p>
                <p className="font-display gold-text mt-1 text-4xl">{fmt(calc.zakat)}</p>
              </>
            ) : (
              <p className="text-sm font-bold text-[#f2e0a8]">
                لم يبلغ المال النصاب بعد — لا زكاة واجبة عليه
              </p>
            )}
          </div>
        </div>

        <div className="mt-4 flex items-start gap-2 rounded-2xl border border-[#d9b45a]/25 bg-white/[0.03] p-4 text-[11.5px] leading-relaxed text-[#a99b80]">
          <Info size={16} className="mt-0.5 shrink-0 text-[#d9b45a]" />
          <p>
            تجب الزكاة إذا بلغ المال النصاب وحال عليه الحول (عام هجري كامل). عدّل سعر جرام الذهب عيار ٢٤ وفق السعر اليومي في بلدك.
          </p>
        </div>

        <GoldRule className="mx-auto my-6 w-2/3 opacity-60" />
      </div>
    </div>
  )
}
