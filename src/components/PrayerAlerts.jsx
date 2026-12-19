import { useState } from 'react'
import { Bell, BellOff, BellRing, Loader2, Send, ShieldAlert } from 'lucide-react'
import { push } from '../lib/push'
import { LOCKABLE, fmtTime } from '../salah-times'
import { updateSalah } from '../hooks/useSalah'

// دقائق المتابعة بعد دخول الوقت — «صلاتك أولًا»
const NAG_OFFSETS = [10, 25]

/**
 * تنبيه الأذان + المنبّه المُصرّ: إشعارات يومية على المواقيت المحفوظة،
 * ثم إشعارات متابعة بعد دخول الوقت تذكّرك أن تصلي.
 * يصلها الخادم حتى لو كان تبيان مقفولًا — من النسخة المنشورة والمثبّتة فقط.
 */
export default function PrayerAlerts({ settings, times }) {
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState(null)
  const ids = Array.isArray(settings.alertIds) ? settings.alertIds : []
  const nagIds = Array.isArray(settings.nagIds) ? settings.nagIds : []
  const on = ids.length > 0
  const nagOn = nagIds.length > 0

  const cancelAll = async (list) => {
    for (const id of list) {
      try {
        await push.cancelSchedule(id)
      } catch {
        /* تجاهل */
      }
    }
  }

  const build = async ({ nag }) => {
    setBusy(true)
    setMsg(null)
    try {
      const perm = await push.requestPermission()
      if (perm !== 'granted') {
        setMsg('لم يُسمح بالإشعارات. افتح إعدادات المتصفح واسمح لإشعارات تبيان، ثم أعد المحاولة.')
        setBusy(false)
        return
      }
      await push.subscribe()
      await cancelAll(ids)
      await cancelAll(nagIds)

      const fresh = []
      const freshNag = []
      let failed = 0

      for (const p of LOCKABLE) {
        const hours = times && times[p.key]
        if (hours == null) continue
        const total = Math.round(hours * 60)
        const at = new Date()
        at.setHours(Math.floor(total / 60), total % 60, 0, 0)
        if (at <= new Date()) at.setDate(at.getDate() + 1)

        try {
          const res = await push.schedule({
            at,
            title: `${p.name} — حان وقت الصلاة`,
            body: 'صلاتك أولًا 🤲 قم إلى الصلاة',
            url: '#/prayer',
            repeat: 'daily',
            sound: 'adhan',
          })
          if (res && res.id) fresh.push(res.id)
        } catch {
          failed += 1
        }

        if (!nag) continue

        for (const off of NAG_OFFSETS) {
          const nagAt = new Date(at.getTime() + off * 60000)
          try {
            const res = await push.schedule({
              at: nagAt,
              title: `صلاتك أولًا — ${p.name}`,
              body:
                off === NAG_OFFSETS[0]
                  ? 'دخل وقت الصلاة ولم تُعلَّم بعد. قم فصلِّ، ثم علّمها في تبيان.'
                  : 'لم تسجّل صلاة ' + p.name + ' بعد. لا تؤخّرها.',
              url: '#/prayer',
              repeat: 'daily',
              sound: 'siren',
            })
            if (res && res.id) freshNag.push(res.id)
          } catch {
            failed += 1
          }
        }
      }

      updateSalah({
        alertIds: fresh,
        nagIds: freshNag,
        alertTimes: JSON.stringify(times || {}),
      })

      if (!fresh.length) {
        setMsg('لم أجد مواقيت محفوظة. اكتب مواقيتك في الأعلى ثم أعد المحاولة.')
      } else if (failed) {
        setMsg(
          `تم تشغيل التنبيه على ${formatCount(fresh.length)}، وتعذّر جدولة ${failed} إشعارًا. جرّب «أعد الضبط» مرة أخرى.`,
        )
      } else {
        setMsg(
          nag
            ? `تم — ${formatCount(fresh.length)} مع تنبيه الأذان، وإشعارا متابعة بعد كل صلاة: «صلاتك أولًا».`
            : `تم تشغيل تنبيه الأذان على ${formatCount(fresh.length)} — يوميًا على المواقيت المحفوظة.`,
        )
      }
    } catch {
      setMsg('تعذّر تشغيل التنبيه الآن. جرّب مرة أخرى بعد لحظات.')
    }
    setBusy(false)
  }

  const disable = async () => {
    setBusy(true)
    await cancelAll(ids)
    await cancelAll(nagIds)
    updateSalah({ alertIds: [], nagIds: [] })
    setMsg('أُوقفت تنبيهات الصلاة كلها.')
    setBusy(false)
  }

  const test = async () => {
    setBusy(true)
    setMsg(null)
    try {
      const r = await push.send(null, {
        title: 'صلاتك أولًا — تجربة',
        body: 'هكذا سيصلك التنبيه عند دخول الوقت، حتى لو كان تبيان مقفولًا.',
        url: '#/prayer',
      })
      setMsg(
        r && r.sent > 0
          ? 'أُرسلت التجربة — لو وصل الإشعار فهاتفك جاهز.'
          : 'لم يُرسل الإشعار. ثبّت تبيان على الشاشة الرئيسية وافتحه من أيقونته، ثم جرّب مرة أخرى.',
      )
    } catch {
      setMsg('الإشعارات لا تعمل هنا. افتحها من النسخة المنشورة بعد تثبيتها على الشاشة الرئيسية.')
    }
    setBusy(false)
  }

  const timesKey = JSON.stringify(times || {})
  const stale = on && settings.alertTimes && settings.alertTimes !== timesKey

  return (
    <div className="panel p-4">
      <div className="flex items-start gap-2">
        <BellRing size={15} className="mt-0.5 shrink-0 text-[#d9b45a]" />
        <div className="min-w-0 flex-1">
          <p className="text-[13px] text-[#f2e0a8]">صلاتك أولًا — تنبيه الأذان والمتابعة</p>
          <p className="mt-0.5 text-[10.5px] leading-relaxed text-[#8d8168]">
            إشعار عند دخول كل وقت صلاة على المواقيت المحفوظة، وإشعارا متابعة بعدها بـ١٠ و٢٥ دقيقة إن لم
            تكن علّمت الصلاة. يوصلك وأنت في أي تطبيق آخر، حتى لو كان تبيان مقفولًا.
          </p>
        </div>
      </div>

      {times ? (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {LOCKABLE.map((p) => (
            <span
              key={p.key}
              className="rounded-full border border-[#d9b45a]/20 bg-[#d9b45a]/[0.06] px-2.5 py-1 text-[10px] text-[#c9bda3]"
            >
              {p.name} {times[p.key] == null ? '—' : fmtTime(times[p.key])}
            </span>
          ))}
        </div>
      ) : null}

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          onClick={() => build({ nag: true })}
          disabled={busy}
          className="btn-gold flex items-center gap-1.5 px-4 py-2.5 text-[11.5px] disabled:opacity-60"
        >
          {busy ? <Loader2 size={13} className="animate-spin" /> : <Bell size={13} />}
          {on ? 'أعد ضبط التنبيه والمتابعة' : 'شغّل تنبيه الأذان والمتابعة'}
        </button>

        {nagOn ? (
          <button
            onClick={() => build({ nag: false })}
            disabled={busy}
            className="btn-ghost-gold px-3.5 py-2.5 text-[11px] disabled:opacity-60"
          >
            أذان فقط، بلا متابعة
          </button>
        ) : on ? (
          <button
            onClick={() => build({ nag: true })}
            disabled={busy}
            className="btn-ghost-gold px-3.5 py-2.5 text-[11px] disabled:opacity-60"
          >
            أضف إشعارات المتابعة
          </button>
        ) : null}

        {on ? (
          <button
            onClick={disable}
            disabled={busy}
            className="btn-ghost-gold flex items-center gap-1.5 px-3.5 py-2.5 text-[11px] disabled:opacity-60"
          >
            <BellOff size={12} />
            إيقاف
          </button>
        ) : null}
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-2">
        <button
          onClick={test}
          disabled={busy}
          className="btn-ghost-gold flex items-center gap-1.5 px-3.5 py-2 text-[10.5px] disabled:opacity-60"
        >
          <Send size={11} />
          أرسل إشعار تجربة الآن
        </button>
        <span className="text-[10px] text-[#7d735f]">
          {on ? (nagOn ? 'الأذان + متابعة ١٠ و٢٥ دقيقة' : 'الأذان فقط') : 'التنبيه متوقف'}
        </span>
      </div>

      {stale ? (
        <p className="mt-2 text-[10px] leading-relaxed text-[#e3b489]">
          غيّرت المواقيت — اضغط «أعد ضبط التنبيه والمتابعة» ليعمل على المواقيت الجديدة.
        </p>
      ) : null}

      {msg ? <p className="mt-2 text-[10.5px] leading-relaxed text-[#c9bda3]">{msg}</p> : null}

      <div className="mt-3 rounded-xl border border-[#d9b45a]/18 bg-[#d9b45a]/[0.04] px-3 py-2">
        <p className="flex items-center gap-1.5 text-[10px] text-[#d9b45a]">
          <ShieldAlert size={11} />
          بصراحة
        </p>
        <p className="mt-1 text-[10px] leading-relaxed text-[#a99b80]">
          الإشعار لا يعمل داخل المعاينة، بل في التطبيق المنشور بعد تثبيته على الشاشة الرئيسية. وهو إشعارٌ
          نظامي: صوت الأذان الكامل يُشغّله نسخة المتجر على شاشة القفل، أما نسخة الويب فتصلك بنغمة الهاتف
          الافتراضية. ولا يفتح الإشعار شاشة على كل التطبيقات — هذا ما تفعله التطبيقات الأصلية بصلاحية
          خاصة في النظام لا تُمنح لتطبيق ويب؛ القفل الكامل داخل تبيان نفسه.
        </p>
      </div>
    </div>
  )
}

function formatCount(n) {
  const names = ['', 'الفجر', 'الفجر والظهر', 'ثلاث صلوات', 'أربع صلوات', 'الصلوات الخمس']
  return names[n] || `${n} صلوات`
}
