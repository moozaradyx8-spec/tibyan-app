import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { CheckCircle2, Crown, ExternalLink, KeyRound, Megaphone, ShieldCheck, X } from 'lucide-react'
import {
  MONETIZATION_CONFIG,
  isProUnlocked,
  unlockPro,
  verifyActivationCode,
} from '../config/monetization'
import {
  hideNativeBanner,
  isNativeAndroid,
  showNativeBanner,
  showNativeInterstitial,
} from '../lib/admob'

export function useMonetization() {
  const [pro, setPro] = useState(isProUnlocked)

  useEffect(() => {
    // إذا رجع المستخدم من بوابة الدفع ومعه ?pro_unlocked=1 يتم التفعيل تلقائيًا
    try {
      const search = window.location.search + window.location.hash
      if (search.includes('pro_unlocked=1')) {
        unlockPro()
      }
    } catch {
      /* ignore */
    }

    const sync = () => setPro(isProUnlocked())
    window.addEventListener('tibyan:monetization', sync)
    return () => window.removeEventListener('tibyan:monetization', sync)
  }, [])

  return { ...MONETIZATION_CONFIG, isProUnlocked: pro }
}

function loadAdSenseScript(client) {
  if (!client || typeof document === 'undefined') return
  const id = 'tibyan-adsense-js'
  if (document.getElementById(id)) return
  const s = document.createElement('script')
  s.id = id
  s.async = true
  s.crossOrigin = 'anonymous'
  s.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(client)}`
  document.head.appendChild(s)
}

// 1. إعلان البانر الحقيقي (AdMob للأندرويد + AdSense للويب)
export function AdBanner({ className = '', onOpenSupport }) {
  const cfg = useMonetization()
  const pushedRef = useRef(false)
  const native = isNativeAndroid()

  useEffect(() => {
    if (!native) return
    if (!cfg.bannerEnabled || cfg.isProUnlocked || !cfg.admobBannerId) {
      hideNativeBanner()
      return
    }
    showNativeBanner(cfg.admobBannerId, cfg.admobTesting)
  }, [native, cfg.bannerEnabled, cfg.isProUnlocked, cfg.admobBannerId, cfg.admobTesting])

  useEffect(() => {
    if (native) return
    if (!cfg.bannerEnabled || cfg.isProUnlocked) return
    if (!cfg.adsenseClient || !cfg.adsenseSlot) return
    loadAdSenseScript(cfg.adsenseClient)
    if (!pushedRef.current) {
      pushedRef.current = true
      try {
        ;(window.adsbygoogle = window.adsbygoogle || []).push({})
      } catch {
        /* ignore */
      }
    }
  }, [native, cfg.bannerEnabled, cfg.isProUnlocked, cfg.adsenseClient, cfg.adsenseSlot])

  if (!cfg.bannerEnabled || cfg.isProUnlocked) return null
  if (native) return null

  const hasAdSense = Boolean(cfg.adsenseClient && cfg.adsenseSlot)
  if (!hasAdSense) return null

  return (
    <div className={`panel overflow-hidden px-4 py-3 ${className}`}>
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1 rounded-full bg-[#d9b45a]/15 px-2 py-0.5 text-[10px] text-[#d9b45a]">
          <Megaphone size={11} />
          إعلان
        </span>
        {cfg.proEnabled && onOpenSupport ? (
          <button
            onClick={onOpenSupport}
            className="text-[11px] text-[#a99b80] underline decoration-[#d9b45a]/40 hover:text-[#d9b45a]"
          >
            إزالة الإعلانات (15$)
          </button>
        ) : null}
      </div>

      <div className="mt-2 min-h-[60px] text-center">
        <ins
          className="adsbygoogle block"
          style={{ display: 'block' }}
          data-ad-client={cfg.adsenseClient}
          data-ad-slot={cfg.adsenseSlot}
          data-ad-format="auto"
          data-full-width-responsive="true"
        />
      </div>
    </div>
  )
}

// 2. بطاقة التسويق بالعمولة (تظهر فقط عند وجود رابط حقيقي)
export function AffiliateCard({ className = '' }) {
  const cfg = useMonetization()
  if (!cfg.affiliateEnabled || !cfg.affiliateUrl) return null

  return (
    <div className={`panel flex items-center justify-between gap-3 px-4 py-3 ${className}`}>
      <div className="min-w-0">
        <p className="text-[10px] text-[#d9b45a]">ترشيح مميز</p>
        <p className="text-xs font-medium text-[#f2e0a8]">{cfg.affiliateTitle}</p>
        <p className="mt-0.5 text-[11px] text-[#a99b80]">{cfg.affiliateSubtitle}</p>
      </div>
      <a
        href={cfg.affiliateUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="btn-ghost-gold inline-flex shrink-0 items-center gap-1 px-3 py-1.5 text-[11px]"
      >
        تصفح
        <ExternalLink size={12} />
      </a>
    </div>
  )
}

// 3. الإعلان البيني (Interstitial) — يظهر فقط عند ربط AdSense حقيقي
export function InterstitialManager({ onOpenSupport }) {
  const cfg = useMonetization()
  const location = useLocation()
  const [, setNavCount] = useState(0)
  const [open, setOpen] = useState(false)
  const [countdown, setCountdown] = useState(5)

  const native = isNativeAndroid()
  const hasRealAds = native
    ? Boolean(cfg.admobInterstitialId)
    : Boolean(cfg.adsenseClient && cfg.adsenseSlot)

  useEffect(() => {
    if (!cfg.interstitialEnabled || cfg.isProUnlocked || !hasRealAds) return
    setNavCount((n) => {
      const next = n + 1
      const every = Math.max(2, Number(cfg.interstitialEveryN) || 6)
      if (next % every === 0) {
        if (native) {
          showNativeInterstitial(cfg.admobInterstitialId, cfg.admobTesting)
        } else {
          setCountdown(5)
          setOpen(true)
        }
      }
      return next
    })
  }, [
    location.pathname,
    native,
    cfg.interstitialEnabled,
    cfg.interstitialEveryN,
    cfg.isProUnlocked,
    cfg.admobInterstitialId,
    cfg.admobTesting,
    hasRealAds,
  ])

  useEffect(() => {
    if (!open || countdown <= 0) return
    const t = setTimeout(() => setCountdown((c) => c - 1), 1000)
    return () => clearTimeout(t)
  }, [open, countdown])

  if (!open || !hasRealAds) return null

  return (
    <div dir="rtl" className="fixed inset-0 z-[75] grid place-items-center bg-black/80 p-4 backdrop-blur-sm">
      <div className="panel-strong w-full max-w-md p-5">
        <div className="flex items-center justify-between">
          <span className="rounded-full bg-[#d9b45a]/20 px-2.5 py-0.5 text-[10px] text-[#d9b45a]">
            إعلان
          </span>
          <button
            disabled={countdown > 0}
            onClick={() => setOpen(false)}
            className="rounded-full border border-[#d9b45a]/30 px-3 py-1 text-xs text-[#f2e0a8] disabled:opacity-50"
          >
            {countdown > 0 ? `تخطي بعد ${countdown}ث` : 'إغلاق ✕'}
          </button>
        </div>

        <div className="my-5 min-h-[140px] rounded-2xl border border-[#d9b45a]/20 bg-black/25 p-4 text-center">
          <ins
            className="adsbygoogle block"
            style={{ display: 'block' }}
            data-ad-client={cfg.adsenseClient}
            data-ad-slot={cfg.adsenseSlot}
            data-ad-format="auto"
            data-full-width-responsive="true"
          />
        </div>

        {cfg.proEnabled && onOpenSupport ? (
          <button
            onClick={() => {
              setOpen(false)
              onOpenSupport()
            }}
            className="btn-gold w-full py-2.5 text-xs"
          >
            إزالة الإعلانات نهائيًا مقابل 15$
          </button>
        ) : null}
      </div>
    </div>
  )
}

// 4. نافذة إزالة الإعلانات مقابل 15$
export function SupportModal({ open, onClose }) {
  const cfg = useMonetization()
  const [code, setCode] = useState('')
  const [msg, setMsg] = useState(null)

  if (!open) return null

  const submitCode = (e) => {
    e.preventDefault()
    if (verifyActivationCode(code)) {
      setMsg({ ok: true, text: 'تم تفعيل النسخة الخالية من الإعلانات بنجاح!' })
      setCode('')
    } else {
      setMsg({ ok: false, text: 'كود التفعيل غير صحيح.' })
    }
  }

  return (
    <div dir="rtl" className="fixed inset-0 z-[72] grid place-items-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="panel-strong max-h-[88dvh] w-full max-w-md overflow-y-auto p-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Crown size={19} className="text-[#d9b45a]" />
            <h2 className="font-display text-xl text-[#f2e0a8]">إزالة الإعلانات</h2>
          </div>
          <button
            onClick={onClose}
            aria-label="إغلاق"
            className="grid h-9 w-9 place-items-center rounded-full text-[#a99b80] hover:bg-white/10"
          >
            <X size={17} />
          </button>
        </div>

        <div className="panel mt-4 p-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-[#f2e0a8]">تبيان بدون إعلانات مدى الحياة</h3>
            <span className="rounded-full bg-[#d9b45a]/20 px-3 py-1 text-xs font-bold text-[#f2e0a8]">
              15$
            </span>
          </div>

          {cfg.isProUnlocked ? (
            <div className="mt-3 rounded-xl border border-emerald-400/30 bg-emerald-500/10 p-3 text-xs text-emerald-200">
              ✓ النسخة الخالية من الإعلانات مفعّلة على جهازك.
            </div>
          ) : (
            <>
              <p className="mt-2 text-xs leading-relaxed text-[#b9ad93]">
                استمتع بقراءة القرآن والأذكار وقصص الأنبياء والصحابة والأحاديث بدون أي إعلانات نهائيًا —{' '}
                <strong className="text-[#f2e0a8]">{cfg.proPriceText}</strong>.
              </p>

              <ul className="mt-3 space-y-1.5 text-xs text-[#d6cab0]">
                <li className="flex items-center gap-2">
                  <CheckCircle2 size={14} className="shrink-0 text-[#d9b45a]" />
                  إخفاء الإعلانات من جميع صفحات التطبيق
                </li>
                <li className="flex items-center gap-2">
                  <ShieldCheck size={14} className="shrink-0 text-[#d9b45a]" />
                  دفع لمرة واحدة فقط بدون اشتراك شهري
                </li>
              </ul>

              <div className="mt-4">
                {cfg.proCheckoutUrl ? (
                  <a
                    href={cfg.proCheckoutUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-gold inline-flex w-full items-center justify-center gap-1.5 px-4 py-2.5 text-xs"
                  >
                    ادفع 15$ وأزل الإعلانات الآن
                    <ExternalLink size={13} />
                  </a>
                ) : (
                  <p className="rounded-xl border border-[#d9b45a]/20 bg-black/20 px-3 py-2.5 text-[11px] leading-relaxed text-[#a99b80]">
                    بوابة الدفع قيد الربط بحساب المطور (أضف رابط Stripe أو Paymob في ملف <code>src/config/monetization.js</code>).
                  </p>
                )}
              </div>

              <form onSubmit={submitCode} className="mt-4 border-t border-[#d9b45a]/15 pt-3">
                <p className="mb-1.5 flex items-center gap-1.5 text-[11px] text-[#a99b80]">
                  <KeyRound size={12} className="text-[#d9b45a]" />
                  لديك كود تفعيل؟
                </p>
                <div className="flex gap-2">
                  <input
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    placeholder="أدخل كود التفعيل"
                    className="min-w-0 flex-1 rounded-xl border border-[#d9b45a]/25 bg-black/20 px-3 py-2 text-xs text-[#f2e0a8] outline-none"
                  />
                  <button type="submit" className="btn-ghost-gold px-4 py-2 text-xs">
                    تفعيل
                  </button>
                </div>
                {msg ? (
                  <p className={`mt-2 text-[11px] ${msg.ok ? 'text-emerald-300' : 'text-red-300'}`}>
                    {msg.text}
                  </p>
                ) : null}
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
