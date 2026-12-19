import { Bell, Lock, Moon, Sun, Type, Volume2, VolumeX, X } from 'lucide-react'
import { DHIKR_PRESETS, FONT_FAMILIES, usePrefs } from '../hooks/usePrefs'
import { triggerDhikrToast } from './DhikrToast'

const FONT_STEPS = [
  { label: 'صغير', value: 0.85 },
  { label: 'عادي', value: 1 },
  { label: 'كبير', value: 1.15 },
  { label: 'أكبر', value: 1.3 },
]

const INTERVAL_PRESETS = [1, 5, 10, 15, 30, 60]

export default function SettingsSheet({ open, onClose }) {
  const { prefs, updatePrefs, toggleTheme, stepFont, setFontFamily } = usePrefs()

  if (!open) return null

  const dr = prefs.dhikrReminder

  return (
    <div dir="rtl" className="fixed inset-0 z-[65] flex items-end justify-center bg-black/70 backdrop-blur-sm md:items-center md:p-4">
      <div className="panel-strong flex max-h-[90dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl md:rounded-3xl">
        {/* header */}
        <div className="flex items-center justify-between border-b border-[#d9b45a]/20 px-5 py-4">
          <h2 className="font-display text-xl text-[#f2e0a8]">إعدادات تبيان</h2>
          <button
            onClick={onClose}
            aria-label="إغلاق"
            className="grid h-9 w-9 place-items-center rounded-full text-[#a99b80] hover:bg-white/10"
          >
            <X size={18} />
          </button>
        </div>

        {/* body — جزء واحد فقط لإعدادات المستخدم */}
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {/* 1. المظهر (أسود / أبيض) */}
          <div className="panel p-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                {prefs.theme === 'dark' ? <Moon size={18} className="text-[#d9b45a]" /> : <Sun size={18} className="text-[#d9b45a]" />}
                <div>
                  <p className="text-sm font-medium text-[#f2e0a8]">لون الخلفية (المظهر)</p>
                  <p className="text-[11px] text-[#a99b80]">
                    {prefs.theme === 'dark' ? 'الوضع الداكن (أسود)' : 'الوضع الفاتح (أبيض)'}
                  </p>
                </div>
              </div>
              <button onClick={toggleTheme} className="btn-ghost-gold px-4 py-2 text-xs">
                {prefs.theme === 'dark' ? 'تحويل للأبيض' : 'تحويل للأسود'}
              </button>
            </div>
          </div>

          {/* 2. نوع الخط (نسخ / رقعة / كوفي / حديث) */}
          <div className="panel p-4">
            <div className="flex items-center gap-2">
              <Type size={18} className="text-[#d9b45a]" />
              <div>
                <p className="text-sm font-medium text-[#f2e0a8]">نوع خط البرنامج</p>
                <p className="text-[11px] text-[#a99b80]">اختر الخط المفضل للواجهة والقصص والأذكار</p>
              </div>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {FONT_FAMILIES.map((f) => (
                <button
                  key={f.id}
                  onClick={() => setFontFamily(f.id)}
                  style={{ fontFamily: f.css }}
                  className={`rounded-xl px-3 py-2.5 text-sm transition ${
                    (prefs.fontFamily || 'naskh') === f.id
                      ? 'btn-gold'
                      : 'border border-[#d9b45a]/25 text-[#b9ad93] hover:border-[#d9b45a]/50'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {/* 3. حجم الخط */}
          <div className="panel p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Type size={18} className="text-[#d9b45a]" />
                <p className="text-sm font-medium text-[#f2e0a8]">حجم الخط</p>
              </div>
              <div className="flex items-center gap-1.5">
                <button onClick={() => stepFont(-1)} className="btn-ghost-gold px-3 py-1 text-xs">أ-</button>
                <button onClick={() => stepFont(1)} className="btn-ghost-gold px-3 py-1 text-xs">أ+</button>
              </div>
            </div>
            <div className="mt-3 grid grid-cols-4 gap-2">
              {FONT_STEPS.map((s) => (
                <button
                  key={s.value}
                  onClick={() => updatePrefs({ fontScale: s.value })}
                  className={`rounded-xl py-2 text-xs transition ${
                    Math.abs(prefs.fontScale - s.value) < 0.05
                      ? 'btn-gold'
                      : 'border border-[#d9b45a]/25 text-[#b9ad93]'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          {/* 4. منبه الذكر الدوري */}
          <div className="panel p-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Bell size={18} className="text-[#d9b45a]" />
                <div>
                  <p className="text-sm font-medium text-[#f2e0a8]">تذكير بالذكر كل فترة</p>
                  <p className="text-[11px] text-[#a99b80]">رسالة لطيفة تذكّرك بذكر الله</p>
                </div>
              </div>
              <button
                onClick={() => {
                  const next = !dr.enabled
                  updatePrefs({ dhikrReminder: { enabled: next } })
                  if (next && typeof Notification !== 'undefined' && Notification.permission === 'default') {
                    Notification.requestPermission().catch(() => {})
                  }
                }}
                className={`rounded-full px-4 py-1.5 text-xs ${dr.enabled ? 'btn-gold' : 'btn-ghost-gold'}`}
              >
                {dr.enabled ? 'مفعّل' : 'مغلق'}
              </button>
            </div>

            <div className="mt-3 space-y-3">
              <div>
                <p className="mb-1.5 text-[11px] text-[#a99b80]">التكرار كل (بالدقائق):</p>
                <div className="flex flex-wrap gap-1.5">
                  {INTERVAL_PRESETS.map((m) => (
                    <button
                      key={m}
                      onClick={() => updatePrefs({ dhikrReminder: { intervalMinutes: m } })}
                      className={`rounded-xl px-3 py-1.5 text-xs ${
                        Number(dr.intervalMinutes) === m
                          ? 'btn-gold'
                          : 'border border-[#d9b45a]/25 text-[#b9ad93]'
                      }`}
                    >
                      {m} د
                    </button>
                  ))}
                  <input
                    type="number"
                    min={1}
                    max={240}
                    value={dr.intervalMinutes}
                    onChange={(e) => updatePrefs({ dhikrReminder: { intervalMinutes: Math.max(1, Number(e.target.value) || 5) } })}
                    className="w-16 rounded-xl border border-[#d9b45a]/25 bg-black/20 px-2 py-1 text-center text-xs text-[#f2e0a8] outline-none"
                  />
                </div>
              </div>

              <div>
                <p className="mb-1.5 text-[11px] text-[#a99b80]">الذكر الذي يظهر:</p>
                <div className="flex gap-2">
                  <button
                    onClick={() => updatePrefs({ dhikrReminder: { mode: 'rotate' } })}
                    className={`flex-1 rounded-xl py-1.5 text-xs ${
                      dr.mode === 'rotate' ? 'btn-gold' : 'border border-[#d9b45a]/25 text-[#b9ad93]'
                    }`}
                  >
                    تنويع تلقائي
                  </button>
                  <button
                    onClick={() => updatePrefs({ dhikrReminder: { mode: 'custom' } })}
                    className={`flex-1 rounded-xl py-1.5 text-xs ${
                      dr.mode === 'custom' ? 'btn-gold' : 'border border-[#d9b45a]/25 text-[#b9ad93]'
                    }`}
                  >
                    ذكر محدد
                  </button>
                </div>

                {dr.mode === 'custom' ? (
                  <div className="mt-2 space-y-2">
                    <select
                      value={DHIKR_PRESETS.includes(dr.text) ? dr.text : '__custom'}
                      onChange={(e) => {
                        if (e.target.value !== '__custom') {
                          updatePrefs({ dhikrReminder: { text: e.target.value } })
                        }
                      }}
                      className="w-full rounded-xl border border-[#d9b45a]/25 bg-[#11100d] px-3 py-2 text-xs text-[#f2e0a8] outline-none"
                    >
                      {DHIKR_PRESETS.map((p) => (
                        <option key={p} value={p}>{p}</option>
                      ))}
                      <option value="__custom">كتابة ذكر مخصص...</option>
                    </select>
                    <input
                      type="text"
                      value={dr.text}
                      onChange={(e) => updatePrefs({ dhikrReminder: { text: e.target.value } })}
                      placeholder="اكتب الذكر هنا (مثلاً: اذكر الله)"
                      className="w-full rounded-xl border border-[#d9b45a]/25 bg-black/20 px-3 py-2 text-xs text-[#f2e0a8] outline-none"
                    />
                  </div>
                ) : null}
              </div>

              <div className="flex items-center justify-between gap-2 pt-1">
                <button
                  onClick={() => updatePrefs({ dhikrReminder: { sound: !dr.sound } })}
                  className="inline-flex items-center gap-1.5 text-xs text-[#b9ad93]"
                >
                  {dr.sound ? <Volume2 size={14} className="text-[#d9b45a]" /> : <VolumeX size={14} />}
                  {dr.sound ? 'نغمة تنبيه هادئة مفعّلة' : 'بدون صوت'}
                </button>
                <button
                  onClick={() => triggerDhikrToast(dr.mode === 'custom' ? dr.text : undefined)}
                  className="btn-ghost-gold px-3 py-1.5 text-xs"
                >
                  جرّب التذكير الآن
                </button>
              </div>
            </div>
          </div>

          {/* 5. وضع قفل الصلاة */}
          <div className="panel p-4">
            <div className="flex items-center gap-2">
              <Lock size={18} className="text-[#d9b45a]" />
              <div>
                <p className="text-sm font-medium text-[#f2e0a8]">أسلوب قفل الصلاة</p>
                <p className="text-[11px] text-[#a99b80]">اختر الطريقة التي تفضلها عند دخول وقت الصلاة</p>
              </div>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button
                onClick={() => updatePrefs({ prayerLockMode: 'sakina' })}
                className={`rounded-xl px-3 py-2 text-xs ${
                  prefs.prayerLockMode === 'sakina' ? 'btn-gold' : 'border border-[#d9b45a]/25 text-[#b9ad93]'
                }`}
              >
                وضع السكينة وختمة (خشوع وتأكيد)
              </button>
              <button
                onClick={() => updatePrefs({ prayerLockMode: 'camera' })}
                className={`rounded-xl px-3 py-2 text-xs ${
                  prefs.prayerLockMode === 'camera' ? 'btn-gold' : 'border border-[#d9b45a]/25 text-[#b9ad93]'
                }`}
              >
                تحدي الكاميرا (تصوير السجادة)
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
