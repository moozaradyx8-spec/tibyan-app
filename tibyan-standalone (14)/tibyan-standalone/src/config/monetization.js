// إعدادات أنظمة الربح والدعم لتطبيق تبيان
// يمكنك تعديل القيم الافتراضية هنا أو من داخل "إعدادات الربح" في التطبيق

const MONETIZATION_KEY = 'tibyan.monetization.v1'

export const DEFAULT_MONETIZATION = {
  // 1) إعلانات البانر (Google AdSense / AdMob / إعلان مخصص)
  bannerEnabled: true,
  adsenseClient: '', // مثال: ca-pub-XXXXXXXXXXXXXXXX
  adsenseSlot: '',   // مثال: 1234567890
  customBannerTitle: 'مساحة إعلانية / راعي التطبيق',
  customBannerSubtitle: 'يمكنك ربط Google AdSense أو AdMob أو وضع إعلانك الخاص من الإعدادات',
  customBannerUrl: '',

  // 2) الإعلان البيني (Interstitial)
  interstitialEnabled: true,
  interstitialEveryN: 6, // يظهر كل 6 تنقلات تقريباً

  // 3) باقة العضوية الداعمة / إزالة الإعلانات (Pro / Ad-Free)
  proEnabled: true,
  proPriceText: '٤٩ ج.م / شهرياً أو ٢٩٩ ج.م مدى الحياة',
  proCheckoutUrl: '', // رابط الدفع (Paymob / Stripe / LemonSqueezy)
  isProUnlocked: false,

  // 4) التبرعات والصدقة الجارية
  donationsEnabled: true,
  instapayHandle: '',     // مثال: tibyan@instapay
  vodafoneCash: '',       // مثال: 010XXXXXXXX
  paypalUrl: '',          // مثال: https://paypal.me/yourname
  donationNote: 'مساهمتك تساعد في استمرار تطوير تطبيق تبيان مجاناً بدون إعلانات مزعجة.',

  // 5) التسويق بالعمولة / ترشيحات الكتب والمصاحف
  affiliateEnabled: true,
  affiliateTitle: 'مصحف التبيان الورقي والمراجع الموثوقة',
  affiliateSubtitle: 'روابط ترشيح وكتب إسلامية مختارة (يمكنك وضع روابط التسويق بالعمولة هنا)',
  affiliateUrl: '',
}

export function loadMonetization() {
  try {
    const raw = localStorage.getItem(MONETIZATION_KEY)
    if (!raw) return DEFAULT_MONETIZATION
    return { ...DEFAULT_MONETIZATION, ...JSON.parse(raw) }
  } catch {
    return DEFAULT_MONETIZATION
  }
}

export function saveMonetization(cfg) {
  try {
    localStorage.setItem(MONETIZATION_KEY, JSON.stringify(cfg))
    window.dispatchEvent(new Event('tibyan:monetization'))
  } catch {
    /* ignore */
  }
}
