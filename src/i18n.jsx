import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'

const STORAGE_KEY = 'tibyan.lang'

export const LANGS = [
  { id: 'ar', name: 'العربية', short: 'AR', rtl: true },
  { id: 'en', name: 'English', short: 'EN' },
  { id: 'fr', name: 'Français', short: 'FR' },
  { id: 'tr', name: 'Türkçe', short: 'TR' },
  { id: 'id', name: 'Bahasa Indonesia', short: 'ID' },
  { id: 'ur', name: 'اردو', short: 'UR', rtl: true },
]

const DICT = {
  ar: {
    appName: 'تبيان',
    tagline: 'مصحف مزخرف',
    lockNow: 'قفل الآن',
    footer: 'النص بالرسم العثماني · مواقيت الصلاة · القبلة',
    language: 'اللغة',
    langHint: 'اختر لغة الواجهة',

    'nav.home': 'الرئيسية',
    'nav.surahs': 'السور',
    'nav.ask': 'اسأل',
    'nav.adhkar': 'الأدعية',
    'nav.prayer': 'الصلاة',
    'nav.tasbih': 'السبحة',
    'nav.test': 'اختبر حفظك',
    'nav.testShort': 'اختبر',
    'nav.stories': 'القصص',
    'nav.hadiths': 'الأحاديث',
    'nav.companions': 'الصحابة',
    'nav.khatm': 'الختمة',
    'nav.bookmarks': 'علاماتي',

    searchPh: 'ابحث عن أي شيء في الدين…',
    askBtn: 'اسأل',
    nextPrayer: 'الصلاة القادمة',
    prayerEnableTitle: 'مواقيت الصلاة والقبلة',
    prayerEnableHint: 'فعّلها لتضبط المواقيت ويُقفل تبيان عند الأذان',
    heroTag: 'مصحف مزخرف',
    heroDesc:
      'تلاوة صوتية بخلفية داكنة، فهرس السور، وعلامات مرجعية لتتبع ختمتك — بصوت نخبة من القرّاء ومنهم الشيخ ياسر الدوسري',
    lastRead: 'آخر موضع قراءة',
    startJourney: 'ابدأ رحلتك مع المصحف',
    ayah: 'آية',
    surahWord: 'سورة',
    continueReading: 'متابعة القراءة',
    startReading: 'ابدأ القراءة',
    sectionsTitle: 'أقسام تبيان',
    open: 'افتح',
    khatmProgress: 'تقدّم الختمة',
    khatmOf: '{a} من {b} سورة',
    khatmHint0: 'علّم السور التي أتممت قراءتها من صفحة الختمة لتتابع تقدّمك',
    khatmHintMid: 'واصل — كل سورة تقرّبك من ختمة كاملة',
    khatmHintDone: 'أتممت ختمة كاملة، تقبّل الله',
    khatmBtn: 'الختمة',
    bmUnit: 'علامة مرجعية',
    surahsUnit: 'سورة في الفهرس',
    recentBm: 'علاماتي الأخيرة',
    all: 'الكل',
    emptyBm: 'لا توجد علامات بعد — اضغط على أي آية أثناء القراءة لحفظها هنا',
    offlineTitle: 'قراءة بدون إنترنت',
    offlineAll: 'كل السور محفوظة على جهازك — تقدر تقرا النص بلا اتصال (الصوت يحتاج إنترنت).',
    offlinePartial: '{a} من {b} سورة محفوظة على جهازك. حمّل الباقي لتقرأ بلا إنترنت.',
    downloadAll: 'تحميل الكل',
    saved: 'محفوظة',
    homeFooter: 'النص القرآني بالرسم العثماني · التلاوات من أشهر القرّاء',

    testBannerT: 'اختبر حفظك',
    testBannerD: 'سمّع الآيات بصوتك، ويقيس التطبيق دقتها ويُظهر الكلمات الناقصة',
    testBannerB: 'ابدأ التسميع',

    secAskT: 'اسأل تبيان',
    secAskD: 'أي سؤال في الدين بإجابة مبسّطة',
    secPrayerT: 'الصلاة والقبلة',
    secPrayerD: 'فعّل المواقيت والقبلة',
    secPrayerDOn: 'مواقيت اليوم وبوصلة القبلة',
    secAdhkarT: 'الأدعية والأذكار',
    secAdhkarD: 'دعاء التوبة وختم القرآن وأكثر من ستين دعاءً',
    secTasbihT: 'السبحة',
    secTasbihD: 'عدّاد تسبيح يُحفظ تلقائيًا',
    secTestT: 'اختبر حفظك',
    secTestD: 'سمّع الآيات ويقيس دقتها',
    secStoriesT: 'قصص الأنبياء',
    secStoriesD: '{n} نبيًّا في قصص موسّعة',
    secHadithsT: 'الأربعون النووية والأحاديث',
    secHadithsD: '{n} حديثًا صحيحًا مع التفسير',
    secCompanionsT: 'قصص الصحابة',
    secCompanionsD: '{n} صحابيًّا · كل سيرة في ٥ صفحات',
    secLockT: 'قفل الصلاة',
    secLockD: 'يُقفل تبيان حتى تصوّر سجادتك',
    secLockDOn: 'يقفل تلقائيًا عند الأذان',
    secBookmarksT: 'علاماتي',
    secBookmarksD: '{n} علامة محفوظة',
  },

  en: {
    appName: 'Tibyan',
    tagline: 'Illuminated Mushaf',
    lockNow: 'Lock now',
    footer: 'Uthmani script · Prayer times · Qibla',
    language: 'Language',
    langHint: 'Choose the interface language',

    'nav.home': 'Home',
    'nav.surahs': 'Surahs',
    'nav.ask': 'Ask',
    'nav.adhkar': 'Duas',
    'nav.prayer': 'Prayer',
    'nav.tasbih': 'Tasbih',
    'nav.test': 'Recitation test',
    'nav.testShort': 'Recite',
    'nav.stories': 'Stories',
    'nav.hadiths': 'Hadiths',
    'nav.companions': 'Companions',
    'nav.khatm': 'Khatm',
    'nav.bookmarks': 'Bookmarks',

    searchPh: 'Ask anything about the religion…',
    askBtn: 'Ask',
    nextPrayer: 'Next prayer',
    prayerEnableTitle: 'Prayer times & Qibla',
    prayerEnableHint: 'Enable it to set the times and lock Tibyan at the adhan',
    heroTag: 'Illuminated Mushaf',
    heroDesc:
      'Recitation on a dark background, a surah index, and bookmarks to follow your khatm — in the voices of leading reciters, including Sheikh Yasser Al-Dosari',
    lastRead: 'Last position',
    startJourney: 'Begin your journey with the Mushaf',
    ayah: 'Ayah',
    surahWord: 'Surah',
    continueReading: 'Continue reading',
    startReading: 'Start reading',
    sectionsTitle: 'Sections',
    open: 'Open',
    khatmProgress: 'Khatm progress',
    khatmOf: '{a} of {b} surahs',
    khatmHint0: 'Mark the surahs you have finished on the Khatm page to track your progress',
    khatmHintMid: 'Keep going — every surah brings you closer to a full khatm',
    khatmHintDone: 'You have completed a full khatm. May Allah accept it',
    khatmBtn: 'Khatm',
    bmUnit: 'bookmarks',
    surahsUnit: 'surahs indexed',
    recentBm: 'Recent bookmarks',
    all: 'All',
    emptyBm: 'No bookmarks yet — tap any ayah while reading to save it here',
    offlineTitle: 'Reading offline',
    offlineAll:
      'All surahs are saved on your device — read the text without a connection (audio needs internet).',
    offlinePartial: '{a} of {b} surahs saved on your device. Download the rest to read offline.',
    downloadAll: 'Download all',
    saved: 'Saved',
    homeFooter: 'Uthmani script · Recitations from leading reciters',

    testBannerT: 'Test your memorisation',
    testBannerD: 'Recite the ayahs aloud; the app measures accuracy and highlights the missing words',
    testBannerB: 'Start reciting',

    secAskT: 'Ask Tibyan',
    secAskD: 'Any religious question, answered simply',
    secPrayerT: 'Prayer & Qibla',
    secPrayerD: 'Enable times and Qibla',
    secPrayerDOn: "Today's times and the Qibla compass",
    secAdhkarT: 'Duas & Dhikr',
    secAdhkarD: 'Repentance dua, khatm dua, and more than sixty duas',
    secTasbihT: 'Tasbih counter',
    secTasbihD: 'A dhikr counter saved automatically',
    secTestT: 'Recitation test',
    secTestD: 'Recite aloud and measure your accuracy',
    secHadithsT: '40 Nawawi & Hadiths',
    secHadithsD: '{n} authentic hadiths with explanation',
    secCompanionsT: 'Stories of the Companions',
    secCompanionsD: '{n} companions · 5-page full biographies',
    secStoriesT: 'Stories of the Prophets',
    secStoriesD: '{n} prophets in short stories',
    secLockT: 'Prayer lock',
    secLockD: 'Locks Tibyan until you photograph your prayer mat',
    secLockDOn: 'Locks automatically at the adhan',
    secBookmarksT: 'Bookmarks',
    secBookmarksD: '{n} saved bookmarks',
  },

  fr: {
    appName: 'Tibyan',
    tagline: 'Coran enluminé',
    lockNow: 'Verrouiller',
    footer: 'Écriture othmanienne · Horaires de prière · Qibla',
    language: 'Langue',
    langHint: "Choisissez la langue de l'interface",

    'nav.home': 'Accueil',
    'nav.surahs': 'Sourates',
    'nav.ask': 'Demander',
    'nav.adhkar': 'Invocations',
    'nav.prayer': 'Prière',
    'nav.tasbih': 'Tasbih',
    'nav.test': 'Test de mémorisation',
    'nav.testShort': 'Réciter',
    'nav.stories': 'Récits',
    'nav.khatm': 'Khatm',
    'nav.bookmarks': 'Signets',

    searchPh: 'Posez une question sur la religion…',
    askBtn: 'Demander',
    nextPrayer: 'Prochaine prière',
    prayerEnableTitle: 'Horaires de prière et Qibla',
    prayerEnableHint: "Activez-les pour fixer les horaires et verrouiller Tibyan à l'adhan",
    heroTag: 'Coran enluminé',
    heroDesc:
      'Récitation sur fond sombre, index des sourates et signets pour suivre votre khatm — avec la voix des grands récitateurs, dont Cheikh Yasser Al-Dosari',
    lastRead: 'Dernière position',
    startJourney: 'Commencez votre parcours avec le Mushaf',
    ayah: 'Verset',
    surahWord: 'Sourate',
    continueReading: 'Continuer la lecture',
    startReading: 'Commencer la lecture',
    sectionsTitle: 'Sections',
    open: 'Ouvrir',
    khatmProgress: 'Progression du khatm',
    khatmOf: '{a} sur {b} sourates',
    khatmHint0: 'Marquez les sourates terminées sur la page Khatm pour suivre votre progression',
    khatmHintMid: 'Continuez — chaque sourate vous rapproche du khatm complet',
    khatmHintDone: 'Vous avez achevé un khatm complet. Qu’Allah l’accepte',
    khatmBtn: 'Khatm',
    bmUnit: 'signets',
    surahsUnit: 'sourates indexées',
    recentBm: 'Signets récents',
    all: 'Tout',
    emptyBm: 'Aucun signet — touchez un verset pendant la lecture pour l’enregistrer ici',
    offlineTitle: 'Lecture hors ligne',
    offlineAll:
      'Toutes les sourates sont enregistrées sur votre appareil — lisez le texte sans connexion (audio : internet requis).',
    offlinePartial:
      '{a} sur {b} sourates enregistrées sur votre appareil. Téléchargez le reste pour lire hors ligne.',
    downloadAll: 'Tout télécharger',
    saved: 'Enregistré',
    homeFooter: 'Écriture othmanienne · Récitations des grands récitateurs',

    testBannerT: 'Testez votre mémorisation',
    testBannerD:
      'Récitez les versets à voix haute ; l’app mesure la précision et signale les mots manquants',
    testBannerB: 'Commencer la récitation',

    secAskT: 'Demander à Tibyan',
    secAskD: 'Toute question religieuse, expliquée simplement',
    secPrayerT: 'Prière et Qibla',
    secPrayerD: 'Activez les horaires et la Qibla',
    secPrayerDOn: 'Horaires du jour et boussole de la Qibla',
    secAdhkarT: 'Invocations et dhikr',
    secAdhkarD: 'Invocation du repentir, du khatm et plus de soixante invocations',
    secTasbihT: 'Chapelet',
    secTasbihD: 'Un compteur de dhikr enregistré automatiquement',
    secTestT: 'Test de mémorisation',
    secTestD: 'Récitez et mesurez votre précision',
    secStoriesT: 'Récits des prophètes',
    secStoriesD: '{n} prophètes en récits courts',
    secLockT: 'Verrou de prière',
    secLockD: 'Verrouille Tibyan jusqu’à la photo de votre tapis',
    secLockDOn: 'Se verrouille automatiquement à l’adhan',
    secBookmarksT: 'Signets',
    secBookmarksD: '{n} signets enregistrés',
  },

  tr: {
    appName: 'Tibyan',
    tagline: 'Tezhipli Mushaf',
    lockNow: 'Şimdi kilitle',
    footer: 'Osmanî hat · Namaz vakitleri · Kıble',
    language: 'Dil',
    langHint: 'Arayüz dilini seçin',

    'nav.home': 'Ana Sayfa',
    'nav.surahs': 'Sureler',
    'nav.ask': 'Sor',
    'nav.adhkar': 'Dualar',
    'nav.prayer': 'Namaz',
    'nav.tasbih': 'Tesbih',
    'nav.test': 'Ezber testi',
    'nav.testShort': 'Oku',
    'nav.stories': 'Kıssalar',
    'nav.khatm': 'Hatim',
    'nav.bookmarks': 'Yer imleri',

    searchPh: 'Din hakkında her şeyi sorun…',
    askBtn: 'Sor',
    nextPrayer: 'Sonraki namaz',
    prayerEnableTitle: 'Namaz vakitleri ve kıble',
    prayerEnableHint: 'Vakitleri ayarlamak ve ezanda Tibyan’ı kilitlemek için açın',
    heroTag: 'Tezhipli Mushaf',
    heroDesc:
      'Koyu zeminde tilavet, sure dizini ve hatminizi takip için yer imleri — aralarında Şeyh Yasir El-Dusari’nin de bulunduğu önde gelen kârilerin sesiyle',
    lastRead: 'Son konum',
    startJourney: 'Mushaf yolculuğunuza başlayın',
    ayah: 'Ayet',
    surahWord: 'Sure',
    continueReading: 'Okumaya devam',
    startReading: 'Okumaya başla',
    sectionsTitle: 'Bölümler',
    open: 'Aç',
    khatmProgress: 'Hatim ilerlemesi',
    khatmOf: '{b} sureden {a}',
    khatmHint0: 'İlerlemenizi takip etmek için Hatim sayfasında bitirdiğiniz sureleri işaretleyin',
    khatmHintMid: 'Devam edin — her sure tam bir hatme yaklaştırır',
    khatmHintDone: 'Tam bir hatmi tamamladınız. Allah kabul etsin',
    khatmBtn: 'Hatim',
    bmUnit: 'yer imi',
    surahsUnit: 'sure dizinde',
    recentBm: 'Son yer imleri',
    all: 'Tümü',
    emptyBm: 'Henüz yer imi yok — okurken bir ayete dokunarak buraya kaydedin',
    offlineTitle: 'İnternetsiz okuma',
    offlineAll:
      'Tüm sureler cihazınıza kaydedildi — metni bağlantı olmadan okuyun (ses için internet gerekir).',
    offlinePartial: '{b} sureden {a} tanesi cihazınızda kayıtlı. Kalanını indirin.',
    downloadAll: 'Tümünü indir',
    saved: 'Kayıtlı',
    homeFooter: 'Osmanî hat · Önde gelen kârilerin tilaveti',

    testBannerT: 'Ezberinizi test edin',
    testBannerD: 'Ayetleri sesli okuyun; uygulama doğruluğu ölçer ve eksik kelimeleri gösterir',
    testBannerB: 'Okumaya başla',

    secAskT: 'Tibyan’a sor',
    secAskD: 'Her dinî soruya sade bir cevap',
    secPrayerT: 'Namaz ve kıble',
    secPrayerD: 'Vakitleri ve kıbleyi açın',
    secPrayerDOn: 'Bugünün vakitleri ve kıble pusulası',
    secAdhkarT: 'Dualar ve zikirler',
    secAdhkarD: 'Tövbe duası, hatim duası ve altmıştan fazla dua',
    secTasbihT: 'Tesbih',
    secTasbihD: 'Otomatik kaydedilen zikir sayacı',
    secTestT: 'Ezber testi',
    secTestD: 'Sesli okuyun ve doğruluğunuzu ölçün',
    secStoriesT: 'Peygamberlerin kıssaları',
    secStoriesD: '{n} peygamber, kısa kıssalarla',
    secLockT: 'Namaz kilidi',
    secLockD: 'Seccadenizi fotoğraflayana kadar Tibyan kilitli kalır',
    secLockDOn: 'Ezan vaktinde otomatik kilitlenir',
    secBookmarksT: 'Yer imleri',
    secBookmarksD: '{n} kayıtlı yer imi',
  },

  id: {
    appName: 'Tibyan',
    tagline: 'Mushaf Berhias',
    lockNow: 'Kunci sekarang',
    footer: 'Khat Utsmani · Waktu salat · Kiblat',
    language: 'Bahasa',
    langHint: 'Pilih bahasa antarmuka',

    'nav.home': 'Beranda',
    'nav.surahs': 'Surah',
    'nav.ask': 'Tanya',
    'nav.adhkar': 'Doa',
    'nav.prayer': 'Salat',
    'nav.tasbih': 'Tasbih',
    'nav.test': 'Uji hafalan',
    'nav.testShort': 'Uji',
    'nav.stories': 'Kisah',
    'nav.khatm': 'Khatam',
    'nav.bookmarks': 'Markah',

    searchPh: 'Tanyakan apa saja tentang agama…',
    askBtn: 'Tanya',
    nextPrayer: 'Salat berikutnya',
    prayerEnableTitle: 'Waktu salat & kiblat',
    prayerEnableHint: 'Aktifkan untuk mengatur waktu dan mengunci Tibyan saat azan',
    heroTag: 'Mushaf Berhias',
    heroDesc:
      'Tilawah dengan latar gelap, indeks surah, dan markah untuk mengikuti khatam Anda — dengan suara para qari terkemuka, termasuk Syekh Yasser Al-Dosari',
    lastRead: 'Posisi terakhir',
    startJourney: 'Mulailah perjalanan Anda dengan Mushaf',
    ayah: 'Ayat',
    surahWord: 'Surah',
    continueReading: 'Lanjut membaca',
    startReading: 'Mulai membaca',
    sectionsTitle: 'Bagian',
    open: 'Buka',
    khatmProgress: 'Kemajuan khatam',
    khatmOf: '{a} dari {b} surah',
    khatmHint0: 'Tandai surah yang sudah selesai di halaman Khatam untuk mengikuti kemajuan Anda',
    khatmHintMid: 'Teruskan — setiap surah mendekatkan Anda pada khatam penuh',
    khatmHintDone: 'Anda menyelesaikan khatam penuh. Semoga Allah menerimanya',
    khatmBtn: 'Khatam',
    bmUnit: 'markah',
    surahsUnit: 'surah dalam indeks',
    recentBm: 'Markah terakhir',
    all: 'Semua',
    emptyBm: 'Belum ada markah — ketuk ayat mana pun saat membaca untuk menyimpannya di sini',
    offlineTitle: 'Membaca tanpa internet',
    offlineAll:
      'Semua surah tersimpan di perangkat Anda — baca teksnya tanpa koneksi (audio butuh internet).',
    offlinePartial: '{a} dari {b} surah tersimpan di perangkat. Unduh sisanya.',
    downloadAll: 'Unduh semua',
    saved: 'Tersimpan',
    homeFooter: 'Khat Utsmani · Tilawah dari para qari terkemuka',

    testBannerT: 'Uji hafalan Anda',
    testBannerD: 'Bacakan ayat dengan suara; aplikasi mengukur ketepatan dan menandai kata yang terlewat',
    testBannerB: 'Mulai membaca',

    secAskT: 'Tanya Tibyan',
    secAskD: 'Pertanyaan agama apa pun, dijawab dengan sederhana',
    secPrayerT: 'Salat & kiblat',
    secPrayerD: 'Aktifkan waktu dan kiblat',
    secPrayerDOn: 'Waktu hari ini dan kompas kiblat',
    secAdhkarT: 'Doa & zikir',
    secAdhkarD: 'Doa tobat, doa khatam, dan lebih dari enam puluh doa',
    secTasbihT: 'Tasbih',
    secTasbihD: 'Penghitung zikir tersimpan otomatis',
    secTestT: 'Uji hafalan',
    secTestD: 'Bacakan dan ukur ketepatan Anda',
    secStoriesT: 'Kisah para nabi',
    secStoriesD: '{n} nabi dalam kisah singkat',
    secLockT: 'Kunci salat',
    secLockD: 'Mengunci Tibyan sampai Anda memotret sajadah',
    secLockDOn: 'Terkunci otomatis saat azan',
    secBookmarksT: 'Markah',
    secBookmarksD: '{n} markah tersimpan',
  },

  ur: {
    appName: 'تبیان',
    tagline: 'مزخرف مصحف',
    lockNow: 'ابھی قفل کریں',
    footer: 'عثمانی رسم الخط · نماز کے اوقات · قبلہ',
    language: 'زبان',
    langHint: 'انٹرفیس کی زبان منتخب کریں',

    'nav.home': 'ہوم',
    'nav.surahs': 'سورتیں',
    'nav.ask': 'پوچھیں',
    'nav.adhkar': 'دعائیں',
    'nav.prayer': 'نماز',
    'nav.tasbih': 'تسبیح',
    'nav.test': 'حفظ ٹیسٹ',
    'nav.testShort': 'ٹیسٹ',
    'nav.stories': 'قصے',
    'nav.khatm': 'ختم',
    'nav.bookmarks': 'نشانیاں',

    searchPh: 'دین کے بارے میں کچھ بھی پوچھیں…',
    askBtn: 'پوچھیں',
    nextPrayer: 'اگلی نماز',
    prayerEnableTitle: 'نماز کے اوقات اور قبلہ',
    prayerEnableHint: 'اوقات مقرر کرنے اور اذان پر تبیان قفل کرنے کے لیے فعال کریں',
    heroTag: 'مزخرف مصحف',
    heroDesc:
      'گہرے پس منظر میں تلاوت، سورتوں کی فہرست اور ختم پیچھا کرنے کے لیے نشانیاں — معروف قاریوں کی آواز میں، جن میں شیخ یاسر الدوسری بھی شامل ہیں',
    lastRead: 'آخری مقام',
    startJourney: 'مصحف کے ساتھ اپنا سفر شروع کریں',
    ayah: 'آیت',
    surahWord: 'سورۃ',
    continueReading: 'پڑھنا جاری رکھیں',
    startReading: 'پڑھنا شروع کریں',
    sectionsTitle: 'تبیان کے حصے',
    open: 'کھولیں',
    khatmProgress: 'ختم کی پیش رفت',
    khatmOf: '{b} سورتوں میں سے {a}',
    khatmHint0: 'پیش رفت دیکھنے کے لیے ختم صفحے پر مکمل کی گئی سورتیں نشان زد کریں',
    khatmHintMid: 'جاری رکھیں — ہر سورت آپ کو مکمل ختم کے قریب لاتی ہے',
    khatmHintDone: 'آپ نے مکمل ختم کیا، اللہ قبول فرمائے',
    khatmBtn: 'ختم',
    bmUnit: 'نشانیاں',
    surahsUnit: 'سورتیں فہرست میں',
    recentBm: 'حالیہ نشانیاں',
    all: 'سب',
    emptyBm: 'ابھی کوئی نشانی نہیں — پڑھتے وقت کسی آیت پر ٹیپ کر کے یہاں محفوظ کریں',
    offlineTitle: 'انٹرنیٹ کے بغیر پڑھنا',
    offlineAll: 'تمام سورتیں آپ کے آلے پر محفوظ ہیں — بغیر کنکشن متن پڑھیں (آواز کے لیے انٹرنیٹ ضروری ہے)۔',
    offlinePartial: '{b} میں سے {a} سورتیں آلے پر محفوظ ہیں۔ باقی ڈاؤن لوڈ کریں۔',
    downloadAll: 'سب ڈاؤن لوڈ کریں',
    saved: 'محفوظ',
    homeFooter: 'عثمانی رسم الخط · معروف قاریوں کی تلاوت',

    testBannerT: 'اپنا حفظ جانچیں',
    testBannerD: 'آیات بلند آواز سے سنائیں؛ ایپ درستگی ناپتی ہے اور چھوٹے الفاظ دکھاتی ہے',
    testBannerB: 'سنانا شروع کریں',

    secAskT: 'تبیان سے پوچھیں',
    secAskD: 'دین کا کوئی بھی سوال، آسان جواب کے ساتھ',
    secPrayerT: 'نماز اور قبلہ',
    secPrayerD: 'اوقات اور قبلہ فعال کریں',
    secPrayerDOn: 'آج کے اوقات اور قبلہ قطب نما',
    secAdhkarT: 'دعائیں اور اذکار',
    secAdhkarD: 'توبہ کی دعا، ختم کی دعا اور ساٹھ سے زیادہ دعائیں',
    secTasbihT: 'تسبیح',
    secTasbihD: 'خودکار محفوظ ہونے والا ذکر کاؤنٹر',
    secTestT: 'حفظ ٹیسٹ',
    secTestD: 'سنائیں اور اپنی درستگی ناپیں',
    secStoriesT: 'انبیاء کے قصے',
    secStoriesD: '{n} نبی، مختصر قصوں میں',
    secLockT: 'نماز قفل',
    secLockD: 'جب تک آپ سجدہ گاہ کی تصویر نہ لیں تبیان قفل رہے گا',
    secLockDOn: 'اذان پر خودکار قفل ہو جاتا ہے',
    secBookmarksT: 'نشانیاں',
    secBookmarksD: '{n} محفوظ نشانیاں',
  },
}

const LangCtx = createContext(null)

function readStored() {
  try {
    const v = localStorage.getItem(STORAGE_KEY)
    if (v && DICT[v]) return v
  } catch {
    /* التخزين غير متاح */
  }
  return 'ar'
}

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState(readStored)

  const meta = useMemo(() => LANGS.find((l) => l.id === lang) || LANGS[0], [lang])

  useEffect(() => {
    document.documentElement.lang = lang
    document.documentElement.dir = meta.rtl ? 'rtl' : 'ltr'
    try {
      localStorage.setItem(STORAGE_KEY, lang)
    } catch {
      /* ignore */
    }
  }, [lang, meta.rtl])

  const t = useCallback(
    (key, vars) => {
      const dict = DICT[lang] || DICT.ar
      let s = dict[key]
      if (s == null) s = DICT.ar[key]
      if (s == null) return key
      if (vars) {
        Object.keys(vars).forEach((k) => {
          s = s.split(`{${k}}`).join(String(vars[k]))
        })
      }
      return s
    },
    [lang],
  )

  // الأرقام: عربية-هندية للعربية فقط
  const num = useCallback(
    (n) => {
      const s = String(n)
      if (lang !== 'ar') return s
      const map = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩']
      return s.replace(/[0-9]/g, (d) => map[Number(d)])
    },
    [lang],
  )

  const value = useMemo(
    () => ({ lang, setLang, t, num, rtl: !!meta.rtl, meta }),
    [lang, t, num, meta],
  )

  return <LangCtx.Provider value={value}>{children}</LangCtx.Provider>
}

export function useLang() {
  const ctx = useContext(LangCtx)
  if (!ctx) {
    return {
      lang: 'ar',
      setLang: () => {},
      t: (k) => DICT.ar[k] || k,
      num: (n) => String(n),
      rtl: true,
      meta: LANGS[0],
    }
  }
  return ctx
}
