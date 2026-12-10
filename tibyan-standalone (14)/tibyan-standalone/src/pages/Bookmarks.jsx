import { Link } from 'react-router-dom'
import { BookMarked, Trash2 } from 'lucide-react'
import { toArabicDigits } from '../data/surahs'
import { removeBookmark, useBookmarks } from '../hooks/useTibyan'
import { Ornament, PageHeader } from '../components/Ornaments'

export default function Bookmarks() {
  const { bookmarks, loading } = useBookmarks()

  const remove = async (bm) => {
    try {
      await removeBookmark(bm.surah, bm.ayah)
    } catch {
      /* keep the row on screen if the write failed */
    }
  }

  return (
    <div className="h-full overflow-y-auto pb-nav">
      <PageHeader title="علاماتي المرجعية" subtitle={`${bookmarks.length} علامة محفوظة`} />

      <div className="mx-auto w-full max-w-4xl px-4 py-5 md:px-8">
        {loading ? (
          <div className="space-y-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="panel h-24 animate-pulse bg-white/[0.02]" />
            ))}
          </div>
        ) : bookmarks.length === 0 ? (
          <div className="panel px-6 py-14 text-center">
            <Ornament className="mx-auto w-40 opacity-50" />
            <p className="mt-4 text-sm text-[#a99b80]">لا توجد علامات بعد</p>
            <p className="mx-auto mt-1 max-w-xs text-xs leading-relaxed text-[#7d735f]">
              أثناء القراءة اضغط على أي آية ثم «علامة مرجعية» لتحفظ موضعها هنا
            </p>
            <Link to="/surahs" className="btn-gold mt-6 inline-block px-6 py-2.5 text-sm">
              ابدأ القراءة
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {bookmarks.map((bm, i) => (
              <div
                key={`${bm.surah}-${bm.ayah}`}
                className="anim-up panel p-4"
                style={{ animationDelay: `${Math.min(i, 10) * 30}ms` }}
              >
                <div className="flex items-center justify-between gap-3">
                  <Link
                    to={`/surah/${bm.surah}?ayah=${bm.ayah}`}
                    className="flex min-w-0 items-center gap-2 text-[11px] text-[#d9b45a] hover:underline"
                  >
                    <BookMarked size={13} />
                    سورة {bm.surahName} · آية {toArabicDigits(bm.ayah)}
                  </Link>
                  <button
                    onClick={() => remove(bm)}
                    aria-label="حذف العلامة"
                    className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-[#8d8168] transition hover:bg-red-500/10 hover:text-red-300"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
                <Link to={`/surah/${bm.surah}?ayah=${bm.ayah}`} className="mt-2 block">
                  <p className="font-quran line-clamp-3 text-[1.05rem] leading-loose text-[#e9dfc9]">{bm.text}</p>
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
