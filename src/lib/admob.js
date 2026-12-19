// جسر تشغيل إعلانات Google AdMob داخل تطبيق الأندرويد (Capacitor)
// يعمل تلقائيًا داخل APK / AAB ولا يؤثر على بناء الويب في Vercel

let initialized = false
let bannerShown = false

export function isNativeAndroid() {
  try {
    return Boolean(
      typeof window !== 'undefined' &&
        window.Capacitor?.isNativePlatform?.() &&
        window.Capacitor?.Plugins?.AdMob
    )
  } catch {
    return false
  }
}

function getAdMob() {
  return window.Capacitor?.Plugins?.AdMob || null
}

export async function initAdMob() {
  if (!isNativeAndroid() || initialized) return false
  try {
    const admob = getAdMob()
    await admob.initialize({
      initializeForTesting: false,
    })
    initialized = true
    return true
  } catch {
    return false
  }
}

export async function showNativeBanner(adId, isTesting = false) {
  if (!isNativeAndroid() || !adId || bannerShown) return
  try {
    await initAdMob()
    const admob = getAdMob()
    await admob.showBanner({
      adId,
      adSize: 'ADAPTIVE_BANNER',
      position: 'BOTTOM_CENTER',
      margin: 0,
      isTesting: Boolean(isTesting),
    })
    bannerShown = true
    document.documentElement.style.setProperty('--admob-banner-h', '60px')
  } catch {
    /* ignore */
  }
}

export async function hideNativeBanner() {
  if (!isNativeAndroid() || !bannerShown) return
  try {
    const admob = getAdMob()
    await admob.hideBanner()
    bannerShown = false
    document.documentElement.style.setProperty('--admob-banner-h', '0px')
  } catch {
    /* ignore */
  }
}

export async function showNativeInterstitial(adId, isTesting = false) {
  if (!isNativeAndroid() || !adId) return false
  try {
    await initAdMob()
    const admob = getAdMob()
    await admob.prepareInterstitial({
      adId,
      isTesting: Boolean(isTesting),
    })
    await admob.showInterstitial()
    return true
  } catch {
    return false
  }
}
