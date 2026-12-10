import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { Check, Copy, Crown, ExternalLink, HeartHandshake, Megaphone, Sparkles, X } from 'lucide-react'
import { loadMonetization, saveMonetization } from '../config/monetization'

export function useMonetization() {
  const [cfg, setCfg] = useState(loadMonetization)
  useEffect(() => {
    const sync = () => setCfg(loadMonetization())
    window.addEventListener('tibyan:monetization', sync)
    return () => window.removeEventListener('tibyan:monetization', sync)
  }, [])
  return cfg
}

// 1. إعلان البانر (AdSense / مخصص)
export function AdBanner({ className = '', onOpenSupport }) {
  const cfg = useMonetization()
  if (!cfg.bannerEnabled || cfg.isProUnlocked) return null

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
            إزالة الإعلانات
          </button>
        ) : null}
      </div>

      {cfg.adsenseClient && cfg.adsenseSlot ? (
        <div className="mt-2 min-h-[60px] text-center text-xs text-[#a99b80]">
          <ins
            className="adsbygoogle block"
            style={{ display: 'block' }}
            data-ad-client={cfg.adsenseClient}
            data-ad-slot={cfg.adsenseSlot}
            data-ad-format="auto"
            data-full-width-responsive="true"
          />
        </div>
      ) : (
        <div className="mt-2 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-medium text-[#f2e0a8]">{cfg.customBannerTitle}</p>
            <p className="mt-0.5 text-[11px] text-[#a99b80]">{cfg.customBannerSubtitle}</p>
          </div>
          {cfg.customBannerUrl ? (
            <a
              href={cfg.customBannerUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-ghost-gold shrink-0 px-3 py-1.5 text-[11px]"
            >
              زيارة
            </a>
          ) : null}
        </div>
      )}
    </div>
  )
}

// 2. بطاقة التسويق بالعمولة / المتجر الإسلامي
export function AffiliateCard({ className = '' }) {
  const cfg = useMonetization()
  if (!cfg.affiliateEnabled) return null

  return (
    <div className={`panel flex items-center justify-between gap-3 px-4 py-3 ${className}`}>
      <div className="min-w-0">
        <p className="text-[10px] text-[#d9b45a]">ترشيح مميز</p>
        <p className="text-xs font-medium text-[#f2e0a8]">{cfg.affiliateTitle}</p>
        <p className="mt-0.5 text-[11px] text-[#a99b80]">{cfg.affiliateSubtitle}</p>
      </div>
      {cfg.affiliateUrl ? (
        <a
          href={cfg.affiliateUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-ghost-gold inline-flex shrink-0 items-center gap-1 px-3 py-1.5 text-[11px]"
        >
          تصفح
          <ExternalLink size={12} />
        </a>
      ) : null}
    </div>
  )
}

// 3. الإعلان البيني (Interstitial)
export function InterstitialManager({ onOpenSupport }) {
  const cfg = useMonetization()
  const location = useLocation()
  const [navCount, setNavCount] = useState(0)
  const [open, setOpen] = useState(false)
  const [countdown, setCountdown] = useState(5)

  useEffect(() => {
    const onTest = () => {
      setCountdown(5)
      setOpen(true)
    }
    window.addEventListener('tibyan:test-interstitial', onTest)
    return () => window.removeEventListener('tibyan:test-interstitial', onTest)
  }, [])

  useEffect(() => {
    if (!cfg.interstitialEnabled || cfg.isProUnlocked) return
    setNavCount((n) => {
      const next = n + 1
      const every = Math.max(2, Number(cfg.interstitialEveryN) || 6)
      if (next % every === 0) {
        setCountdown(5)
        setOpen(true)
      }
      return next
    })
  }, [location.pathname, cfg.interstitialEnabled, cfg.interstitialEveryN, cfg.isProUnlocked])

  useEffect(() => {
    if (!open || countdown <= 0) return
    const t = setTimeout(() => setCountdown((c) => c - 1), 1000)
    return () => clearTimeout(t)
  }, [open, countdown])

  if (!open) return null

  return (
    <div dir="rtl" className="fixed inset-0 z-[75] grid place-items-center bg-black/80 p-4 backdrop-blur-sm">
      <div className="panel-strong w-full max-w-md p-5">
        <div className="flex items-center justify-between">
          <span className="rounded-full bg-[#d9b45a]/20 px-2.5 py-0.5 text-[10px] text-[#d9b45a]">
            إعلان بيني (Interstitial)
          </span>
          <button
            disabled={countdown > 0}
            onClick={() => setOpen(false)}
            className="rounded-full border border-[#d9b45a]/30 px-3 py-1 text-xs text-[#f2e0a8] disabled:opacity-50"
          >
            {countdown > 0 ? `تخطي بعد ${countdown}ث` : 'إغلاق ✕'}
          </button>
        </div>

        <div className="my-5 rounded-2xl border border-[#d9b45a]/20 bg-black/25 p-5 text-center">
          <Sparkles size={26} className="mx-auto text-[#d9b45a]" />
          <p className="font-display mt-2 text-lg text-[#f2e0a8]">{cfg.customBannerTitle}</p>
          <p className="mt-1 text-xs text-[#a99b80]">{cfg.customBannerSubtitle}</p>
        </div>

        {cfg.proEnabled && onOpenSupport ? (
          <button
            onClick={() => {
              setOpen(false)
              onOpenSupport()
            }}
            className="btn-gold w-full py-2.5 text-xs"
          >
            اشترك في النسخة الداعمة لإزالة الإعلانات
          </button>
        ) : null}
      </div>
    </div>
  )
}

// 4. نافذة العضوية الداعمة (Pro) والتبرعات (صدقة جارية)
export function SupportModal({ open, onClose }) {
  const cfg = useMonetization()
  const [copied, setCopied] = useState(null)

  if (!open) return null

  const copyVal = async (label, val) => {
    if (!val) return
    try {
      await navigator.clipboard.writeText(val)
      setCopied(label)
      setTimeout(() => setCopied(null), 1600)
    } catch {
      /* ignore */
    }
  }

  const toggleProPreview = () => {
    saveMonetization({ ...cfg, isProUnlocked: !cfg.isProUnlocked })
  }

  return (
    <div dir="rtl" className="fixed inset-0 z-[72] grid place-items-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="panel-strong max-h-[88dvh] w-full max-w-md overflow-y-auto p-5">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl text-[#f2e0a8]">دعم تبيان والعضوية الداعمة</h2>
          <button
            onClick={onClose}
            aria-label="إغلاق"
            className="grid h-9 w-9 place-items-center rounded-full text-[#a99b80] hover:bg-white/10"
          >
            <X size={17} />
          </button>
        </div>

        {cfg.proEnabled ? (
          <div className="panel mt-4 p-4">
            <div className="flex items-center gap-2 text-[#d9b45a]">
              <Crown size={18} />
              <h3 className="text-sm font-bold text-[#f2e0a8]">باقة تبيان بلا إعلانات (Pro)</h3>
            </div>
            <p className="mt-1.5 text-xs text-[#b9ad93]">
              إزالة الإعلانات بالكامل ودعم استمرار المشروع: <strong className="text-[#f2e0a8]">{cfg.proPriceText}</strong>
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {cfg.proCheckoutUrl ? (
                <a
                  href={cfg.proCheckoutUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-gold inline-flex items-center gap-1.5 px-4 py-2 text-xs"
                >
                  اشترك الآن
                  <ExternalLink size={13} />
                </a>
              ) : null}
              <button
                onClick={toggleProPreview}
                className="btn-ghost-gold px-4 py-2 text-xs"
              >
                {cfg.isProUnlocked ? '✓ مفعّلة (اضغط لتعطيل التجربة)' : 'تفعيل وضع Pro (للتجربة)'}
              </button>
            </div>
          </div>
        ) : null}

        {cfg.donationsEnabled ? (
          <div className="panel mt-3 p-4">
            <div className="flex items-center gap-2 text-[#d9b45a]">
              <HeartHandshake size={18} />
              <h3 className="text-sm font-bold text-[#f2e0a8]">تبرّع / صدقة جارية</h3>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-[#b9ad93]">{cfg.donationNote}</p>

            <div className="mt-3 space-y-2 text-xs">
              {cfg.instapayHandle ? (
                <div className="flex items-center justify-between rounded-xl border border-[#d9b45a]/20 px-3 py-2">
                  <span>InstaPay: <strong>{cfg.instapayHandle}</strong></span>
                  <button onClick={() => copyVal('ip', cfg.instapayHandle)} className="text-[#d9b45a]">
                    {copied === 'ip' ? <Check size={14} /> : <Copy size={14} />}
                  </button>
                </div>
              ) : null}

              {cfg.vodafoneCash ? (
                <div className="flex items-center justify-between rounded-xl border border-[#d9b45a]/20 px-3 py-2">
                  <span>فودافون كاش: <strong>{cfg.vodafoneCash}</strong></span>
                  <button onClick={() => copyVal('vf', cfg.vodafoneCash)} className="text-[#d9b45a]">
                    {copied === 'vf' ? <Check size={14} /> : <Copy size={14} />}
                  </button>
                </div>
              ) : null}

              {cfg.paypalUrl ? (
                <a
                  href={cfg.paypalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-ghost-gold flex w-full items-center justify-center gap-1.5 py-2 text-xs"
                >
                  الدعم عبر PayPal
                  <ExternalLink size={13} />
                </a>
              ) : null}

              {!cfg.instapayHandle && !cfg.vodafoneCash && !cfg.paypalUrl ? (
                <p className="text-[11px] text-[#a99b80]">
                  يمكنك إضافة حساب InstaPay أو فودافون كاش أو PayPal من «إعدادات الربح» داخل الإعدادات.
                </p>
              ) : null}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  )
}
