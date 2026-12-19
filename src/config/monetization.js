// Ø¥Ø¹Ø¯Ø§Ø¯Ø§Øª Ø§Ù„Ø¥Ø¹Ù„Ø§Ù†Ø§Øª ÙˆØ§Ù„Ø¯ÙØ¹ Ø§Ù„Ø­Ù‚ÙŠÙ‚ÙŠØ© Ù„ØªØ·Ø¨ÙŠÙ‚ ØªØ¨ÙŠØ§Ù† (Ù„Ù„Ù…Ø§Ù„Ùƒ ÙÙ‚Ø· â€” Ù„Ø§ ØªØ¸Ù‡Ø± Ø¯Ø§Ø®Ù„ Ø¥Ø¹Ø¯Ø§Ø¯Ø§Øª Ø§Ù„Ù…Ø³ØªØ®Ø¯Ù…)

const PRO_STORAGE_KEY = 'tibyan.pro.unlocked.v1'

export const MONETIZATION_CONFIG = {
  // 1) Ø¥Ø¹Ù„Ø§Ù†Ø§Øª ØªØ·Ø¨ÙŠÙ‚ Ø§Ù„Ø£Ù†Ø¯Ø±ÙˆÙŠØ¯ (Google AdMob â€” Ù„Ù„Ù†Ø³Ø®Ø© APK Ùˆ AAB Ø¹Ù„Ù‰ Google Play)
  // Ø§Ù†Ø³Ø® Ù‡Ø°Ù‡ Ø§Ù„Ø£Ø±Ù‚Ø§Ù… Ù…Ù† Ø­Ø³Ø§Ø¨Ùƒ ÙÙŠ Google AdMob (Apps -> Ad units)
  admobAppId: 'ca-app-pub-8173089792387114~3628597584',
  admobBannerId: 'ca-app-pub-8173089792387114/2640104496',
  admobInterstitialId: 'ca-app-pub-8173089792387114/4558535877',
  // Ø§Ø¬Ø¹Ù„Ù‡Ø§ true Ø£Ø«Ù†Ø§Ø¡ ØªØ¬Ø±Ø¨Ø© Ø§Ù„Ù€ APK Ø¹Ù„Ù‰ Ù…ÙˆØ¨Ø§ÙŠÙ„ÙƒØŒ Ø«Ù… false Ù‚Ø¨Ù„ Ø±ÙØ¹ Ø§Ù„Ù€ AAB Ø¹Ù„Ù‰ Google Play
  admobTesting: false,

  // 2) Ø¥Ø¹Ù„Ø§Ù†Ø§Øª Ø§Ù„Ù…ÙˆÙ‚Ø¹ (Google AdSense â€” Ù„Ù†Ø³Ø®Ø© Ø§Ù„ÙˆÙŠØ¨ Ø¹Ù„Ù‰ Vercel)
  bannerEnabled: false,
  adsenseClient: '', // Ù…Ø«Ø§Ù„: 'ca-pub-1234567890123456'
  adsenseSlot: '', // Ù…Ø«Ø§Ù„: '9876543210'

  // 3) Ø§Ù„Ø¥Ø¹Ù„Ø§Ù† Ø§Ù„Ø¨ÙŠÙ†ÙŠ (Interstitial)
  interstitialEnabled: true,
  interstitialEveryN: 6, // ÙŠØ¸Ù‡Ø± ÙƒÙ„ 6 ØªÙ†Ù‚Ù„Ø§Øª

  // 4) Ø¥Ø²Ø§Ù„Ø© Ø§Ù„Ø¥Ø¹Ù„Ø§Ù†Ø§Øª Ù…Ù‚Ø§Ø¨Ù„ 15$ (Ø¯ÙØ¹Ø© ÙˆØ§Ø­Ø¯Ø© Ù…Ø¯Ù‰ Ø§Ù„Ø­ÙŠØ§Ø©)
  proEnabled: false,
  proPriceText: '15$ (Ø¯ÙØ¹Ø© ÙˆØ§Ø­Ø¯Ø© Ù…Ø¯Ù‰ Ø§Ù„Ø­ÙŠØ§Ø©)',
  proCheckoutUrl: '', // Ø±Ø§Ø¨Ø· Stripe / Paymob / LemonSqueezy
  activationCodes: ['TIBYAN-PRO-15'],

  // 5) Ø§Ù„ØªØ³ÙˆÙŠÙ‚ Ø¨Ø§Ù„Ø¹Ù…ÙˆÙ„Ø© (ÙŠØ¸Ù‡Ø± ÙÙ‚Ø· Ø¥Ø°Ø§ ÙˆØ¶Ø¹Øª Ø±Ø§Ø¨Ø·Ù‹Ø§ Ø­Ù‚ÙŠÙ‚ÙŠÙ‹Ø§)
  affiliateEnabled: false,
  affiliateTitle: 'Ù…ØµØ­Ù Ø§Ù„ØªØ¨ÙŠØ§Ù† Ø§Ù„ÙˆØ±Ù‚ÙŠ ÙˆØ§Ù„Ù…Ø±Ø§Ø¬Ø¹ Ø§Ù„Ù…ÙˆØ«ÙˆÙ‚Ø©',
  affiliateSubtitle: 'Ù…Ø±Ø§Ø¬Ø¹ ÙˆÙƒØªØ¨ Ø¥Ø³Ù„Ø§Ù…ÙŠØ© Ù…Ø®ØªØ§Ø±Ø©',
  affiliateUrl: '',
}

export function isProUnlocked() {
  try {
    return localStorage.getItem(PRO_STORAGE_KEY) === '1'
  } catch {
    return false
  }
}

export function unlockPro() {
  try {
    localStorage.setItem(PRO_STORAGE_KEY, '1')
    window.dispatchEvent(new Event('tibyan:monetization'))
  } catch {
    /* ignore */
  }
}

export function verifyActivationCode(code) {
  const clean = String(code || '').trim().toUpperCase()
  if (!clean) return false
  const valid = MONETIZATION_CONFIG.activationCodes.map((c) => c.toUpperCase())
  if (valid.includes(clean)) {
    unlockPro()
    return true
  }
  return false
}
