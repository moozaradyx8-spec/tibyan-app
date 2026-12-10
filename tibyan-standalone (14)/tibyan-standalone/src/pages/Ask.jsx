import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ChevronRight, Loader2, RotateCcw, Search, Send, Sparkles, Trash2 } from 'lucide-react'
import { ai } from '../lib/ai'
import { db } from '../lib/db'
import { Ornament } from '../components/Ornaments'

const SYSTEM = `أنت «تبيان»، مساعد مسلم يجاوب على أسئلة الناس في الدين بالعربية الفصحى المبسّطة وبنبرة رحيمة وواضحة.
قواعدك:
- استند إلى القرآن الكريم والسنة الصحيحة، واذكر المرجع عند ذكر نص (اسم السورة ورقم الآية، أو اسم الحديث ومصدره).
- لا تخترع آية ولا حديثًا أبدًا. إن لم تتأكد من نص أو مرجع فقل ذلك صريحًا.
- عند اختلاف المذاهب أو العلماء اذكر الخلاف بإيجاز دون تعصّب، وبيّن أن الأمر فيه سعة.
- الأسئلة الشخصية المعقّدة (طلاق، ميراث، فتوى خاصة، مشاكل أسرية) اشرح المبدأ العام ووجّه السائل إلى عالم موثوق في بلده.
- لا تُصدر حكمًا قاطعًا في مسألة خلافية، ولا تُحرّم أو تُحلّل بلا دليل.
- اذكر أن الإجابة إرشاد عام لا فتوى ملزمة عند الحاجة.
- أجب في حدود ٥٠–٢٥٠ كلمة، بعناوين قصيرة أو نقاط عند الحاجة، وبلغة سهلة يفهمها غير المتخصص.
- إن سأل السائل عن شيء خارج الدين (برمجة، رياضيات، طب) أجب عنه بإيجاز وبلطف.
- إن كان السؤال مسيئًا أو فيه سبّ لأحد أو لشعائر دين، ارفض بلطف وذكّر بآداب السؤال.`

const SUGGESTIONS = [
  'ما هي أركان الإسلام الخمسة؟',
  'كيف أصلي صلاة الوتر؟',
  'ما هي أذكار الصباح والمساء؟',
  'لماذا نصوم رمضان؟',
  'ما هي أحكام الزكاة باختصار؟',
  'من هو النبي يونس؟',
  'كيف أُقبل على القرآن؟',
  'ما معنى أسماء الله الحسنى؟',
]

export default function Ask() {
  const [params, setParams] = useSearchParams()
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const [err, setErr] = useState(null)

  const endRef = useRef(null)
  const inputRef = useRef(null)
  const bootRef = useRef(false)

  useEffect(() => {
    let alive = true
    db.select('qas', {}, { order: 'createdAt' })
      .then((rows) => {
        if (alive && Array.isArray(rows)) setMessages(rows)
      })
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [])

  useEffect(() => {
    if (messages.length) endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages, sending])

  const send = useCallback(
    async (raw) => {
      const text = (raw ?? input).trim()
      if (!text || sending) return
      setInput('')
      setErr(null)
      setSending(true)

      const localId = `local-${Date.now()}`
      let userRow = { id: localId, role: 'user', content: text }
      setMessages((prev) => [...prev, userRow])
      try {
        const saved = await db.insert('qas', { role: 'user', content: text })
        if (saved && saved.id) {
          userRow = saved
          setMessages((prev) => prev.map((m) => (m.id === localId ? saved : m)))
        }
      } catch {
        /* يُعرض السؤال حتى لو لم يُحفظ */
      }

      const history = [...messages, userRow]
        .filter((m) => m.content)
        .slice(-12)
        .map((m) => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: m.content }))

      try {
        const reply = await ai.chat({ system: SYSTEM, messages: history })
        const text2 = (reply && reply.text ? reply.text : '').trim()
        if (!text2) throw new Error('empty')
        setMessages((prev) => [...prev, { id: `local-a-${Date.now()}`, role: 'assistant', content: text2 }])
        db.insert('qas', { role: 'assistant', content: text2 }).catch(() => {})
      } catch (e) {
        setErr(
          e && e.say
            ? e.say
            : 'تعذّر الحصول على الإجابة الآن — تحقّق من الاتصال وحاول مرة أخرى.',
        )
      }
      setSending(false)
    },
    [input, messages, sending],
  )

  // سؤال قادم من خانة البحث في الرئيسية
  useEffect(() => {
    const q = params.get('q')
    if (!q || bootRef.current) return
    bootRef.current = true
    setParams({}, { replace: true })
    send(q)
  }, [params, send, setParams])

  const clearThread = async () => {
    const rows = messages.filter((m) => m.id && !String(m.id).startsWith('local-'))
    setMessages([])
    for (const row of rows) {
      try {
        await db.delete('qas', row.id)
      } catch {
        /* تجاهل */
      }
    }
  }

  const empty = messages.length === 0
  const composer = (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        send()
      }}
      className="flex items-center gap-2 rounded-full border border-[#d9b45a]/35 bg-[#11100d]/95 p-1.5 ps-4 shadow-[0_18px_40px_-30px_#000]"
    >
      <Search size={17} className="shrink-0 text-[#d9b45a]/80" />
      <input
        ref={inputRef}
        value={input}
        onChange={(e) => setInput(e.target.value)}
        placeholder="اسأل عن أي شيء في الدين…"
        className="min-w-0 flex-1 bg-transparent py-2.5 text-sm text-[#efe6d2] outline-none placeholder:text-[#7d735f]"
        enterKeyHint="send"
      />
      <button
        type="submit"
        disabled={sending || !input.trim()}
        aria-label="أرسل السؤال"
        className="btn-gold grid h-10 w-10 shrink-0 place-items-center disabled:opacity-40"
      >
        {sending ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
      </button>
    </form>
  )

  return (
    <div className="flex h-full flex-col" style={{ height: 'var(--visual-height, 100%)' }}>
      <header className="shrink-0 border-b border-[#d9b45a]/15 bg-[#0a0908]/95 backdrop-blur">
        <div className="mx-auto flex w-full max-w-3xl items-center gap-3 px-4 pb-3 pt-[calc(0.75rem+env(safe-area-inset-top,0px))]">
          <Link
            to="/"
            aria-label="رجوع"
            className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-[#d9b45a]/25 text-[#d9b45a]"
          >
            <ChevronRight size={20} />
          </Link>
          <div className="min-w-0 flex-1">
            <h1 className="font-display truncate text-xl text-[#f2e0a8]">اسأل تبيان</h1>
            <p className="truncate text-[11px] text-[#a99b80]">بحث في الدين · قرآن وسنة وقصص الأنبياء</p>
          </div>
          {messages.length ? (
            <button
              onClick={clearThread}
              aria-label="مسح المحادثة"
              className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-[#d9b45a]/20 text-[#a99b80] transition hover:text-[#d9b45a]"
            >
              <Trash2 size={16} />
            </button>
          ) : null}
        </div>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto w-full max-w-3xl px-4 py-5">
          {empty ? (
            <div className="anim-up">
              <div className="panel-strong px-5 py-8 text-center md:px-8 md:py-12">
                <Sparkles size={24} className="mx-auto text-[#d9b45a]" />
                <h2 className="font-display mt-3 text-2xl text-[#f2e0a8] md:text-3xl">
                  اسأل عن أي شيء في دينك
                </h2>
                <Ornament className="mx-auto mt-3 w-40 opacity-70" />
                <p className="mx-auto mt-3 max-w-md text-xs leading-relaxed text-[#b3a68c] md:text-sm">
                  آية أو حديث أو حكم أو قصة نبي — اكتب سؤالك بكلماتك، وستصلك إجابة مبسّطة مع مراجعها.
                </p>
                <div className="mt-6">{composer}</div>
              </div>

              <p className="mb-2 mt-6 flex items-center gap-2 text-[11px] text-[#a99b80]">
                <Search size={13} className="text-[#d9b45a]" />
                أسئلة شائعة
              </p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    onClick={() => send(s)}
                    className="rounded-2xl border border-[#d9b45a]/20 bg-white/[0.03] px-4 py-3 text-right text-[13px] text-[#ddd2bb] transition hover:border-[#d9b45a]/50 hover:bg-[#d9b45a]/[0.07]"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {messages.map((m) =>
                m.role === 'user' ? (
                  <div key={m.id} className="flex justify-start">
                    <div className="max-w-[85%] rounded-2xl rounded-ss-md border border-[#d9b45a]/30 bg-[#d9b45a]/12 px-4 py-3 text-[13px] leading-relaxed text-[#f2e0a8] md:text-sm">
                      {m.content}
                    </div>
                  </div>
                ) : (
                  <div key={m.id} className="flex justify-end">
                    <div className="panel max-w-[92%] px-4 py-3.5">
                      <p className="mb-1.5 flex items-center gap-1.5 text-[10px] text-[#d9b45a]">
                        <Sparkles size={11} />
                        تبيان
                      </p>
                      <div className="whitespace-pre-wrap text-[13px] leading-loose text-[#e6dcc6] md:text-[14px]">
                        {m.content}
                      </div>
                    </div>
                  </div>
                ),
              )}
              {sending ? (
                <div className="flex justify-end">
                  <div className="panel flex items-center gap-2 px-4 py-3 text-[11px] text-[#a99b80]">
                    <Loader2 size={13} className="animate-spin text-[#d9b45a]" />
                    يبحث في المصادر…
                  </div>
                </div>
              ) : null}
              <div ref={endRef} />
            </div>
          )}

          {err ? (
            <div className="mt-4 flex items-start gap-2 rounded-2xl border border-red-400/25 bg-red-400/5 px-4 py-3 text-[11px] leading-relaxed text-red-200">
              <RotateCcw size={13} className="mt-0.5 shrink-0" />
              {err}
            </div>
          ) : null}

          <p className="mt-6 rounded-2xl border border-white/5 bg-white/[0.02] px-4 py-3 text-[10px] leading-relaxed text-[#7d735f]">
            الإجابات تُعدّها مساعدة ذكاء اصطناعي من مصادر معتبرة، وهي إرشاد عام وليست فتوى ملزمة. راجع
            النص بنفسك، وللمسائل الشخصية اسأل عالمًا موثوقًا.
          </p>
        </div>
      </div>

      {!empty ? (
        <div className="shrink-0 border-t border-[#d9b45a]/15 bg-[#0a0908]/95 px-3 pb-[calc(0.6rem+env(safe-area-inset-bottom,0px))] pt-2.5 backdrop-blur">
          <div className="mx-auto w-full max-w-3xl">{composer}</div>
        </div>
      ) : (
        <div className="h-[env(safe-area-inset-bottom,0px)] shrink-0" />
      )}
    </div>
  )
}
