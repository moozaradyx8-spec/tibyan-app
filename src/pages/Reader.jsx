import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import {
  AlertTriangle,
  BookOpenText,
  Bookmark,
  BookmarkCheck,
  Check,
  ChevronRight,
  ListMusic,
  Loader2,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Square,
  X,
} from 'lucide-react'
import { audio } from '../lib/audio'
import { getSurah, toArabicDigits } from '../data/surahs'
import { errorMessage, loadSurah, loadSurahTafsir } from '../hooks/useQuran'
import {
  addBookmark,
  bookmarkId,
  removeBookmark,
  saveLastRead,
  saveReciter,
  toggleSurahRead,
  useBookmarks,
  useProgress,
} from '../hooks/useTibyan'
import ReciterSheet from '../components/ReciterSheet'
import { buildSurahAudio, isFullSurahReciter, reciterName } from '../data/reciters'
import { Bismala, Ornament } from '../components/Ornaments'

export default function Reader() {
  const params = useParams()
  const [searchParams] = useSearchParams()
  const surahNum = Math.min(114, Math.max(1, Number(params.id) || 1))
  const surah = getSurah(surahNum)
  const targetAyah = Number(searchParams.get('ayah')) || 0

  const { reciter, readSurahs } = useProgress()
  const { bookmarks } = useBookmarks()

  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [err, setErr] = useState(null)
  const [selected, setSelected] = useState(null)
  const [sheetOpen, setSheetOpen] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [current, setCurrent] = useState(null)
  const [audioErr, setAudioErr] = useState(null)

  // التفسير الميسّر بجانب الآيات
  const [showTafsir, setShowTafsir] = useState(false)
  const [tafsirMap, setTafsirMap] = useState(null)
  const [tafsirLoading, setTafsirLoading] = useState(false)
  const [tafsirErr, setTafsirErr] = useState(null)
  const [ayahTafsirOpen, setAyahTafsirOpen] = useState(false)

  const playerRef = useRef(null)
  const scrollerRef = useRef(null)
  const savedRef = useRef(null)

  const isRead = readSurahs.includes(surahNum)
  const fullOnly = isFullSurahReciter(reciter)
  const bmIds = useMemo(() => new Set(bookmarks.map((b) => bookmarkId(b.surah, b.ayah))), [bookmarks])
  const isSelectedBookmarked = selected ? bmIds.has(bookmarkId(surahNum, selected.n)) : false

  const stopAudio = useCallback(() => {
    try {
      playerRef.current?.stop()
    } catch {
      /* already stopped */
    }
    playerRef.current = null
    setPlaying(false)
    setCurrent(null)
  }, [])

  const scrollToAyah = useCallback((n) => {
    const el = document.getElementById(`ayah-${n}`)
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }, [])

  // ── load the surah text ───────────────────────────────────────
  const fetchText = useCallback(async () => {
    setLoading(true)
    setErr(null)
    try {
      const res = await loadSurah(surahNum)
      setData(res)
    } catch (e) {
      setErr(errorMessage(e))
      setData(null)
    }
    setLoading(false)
  }, [surahNum])

  const ensureTafsir = useCallback(async () => {
    if (tafsirMap || tafsirLoading) return
    setTafsirLoading(true)
    setTafsirErr(null)
    try {
      const map = await loadSurahTafsir(surahNum)
      setTafsirMap(map)
    } catch {
      setTafsirErr('تعذّر تحميل التفسير الميسّر، تحقّق من الاتصال بالإنترنت.')
    } finally {
      setTafsirLoading(false)
    }
  }, [surahNum, tafsirMap, tafsirLoading])

  useEffect(() => {
    setSelected(null)
    setAyahTafsirOpen(false)
    setTafsirMap(null)
    setTafsirErr(null)
    stopAudio()
    setAudioErr(null)
    fetchText()
  }, [surahNum, fetchText, stopAudio])

  useEffect(() => {
    if (showTafsir || ayahTafsirOpen) {
      ensureTafsir()
    }
  }, [showTafsir, ayahTafsirOpen, ensureTafsir])

  // stop playback when leaving the screen
  useEffect(() => {
    return () => {
      try {
        playerRef.current?.stop()
      } catch {
        /* noop */
      }
    }
  }, [])

  // jump to the requested ayah once the text is on screen
  useEffect(() => {
    if (!data || !targetAyah) return
    const t = setTimeout(() => scrollToAyah(targetAyah), 220)
    return () => clearTimeout(t)
  }, [data, targetAyah, scrollToAyah])

  // remember where the reader stopped
  useEffect(() => {
    if (!data) return
    const mark = `${surahNum}:${targetAyah || 1}`
    if (savedRef.current === mark) return
    savedRef.current = mark
    saveLastRead({ surah: surahNum, ayah: targetAyah || 1, name: surah.name }).catch(() => {})
  }, [data, surahNum, surah.name, targetAyah])

  // ── playback ─────────────────────────────────────────────────
  const startFrom = useCallback(
    (ayahNo) => {
      try {
        playerRef.current?.stop()
      } catch {
        /* noop */
      }
      playerRef.current = null

      let built
      try {
        built = buildSurahAudio(surahNum, reciter)
      } catch {
        setAudioErr('تعذّر تجهيز التلاوة لهذه السورة')
        return
      }
      const { urls, perAyah } = built
      const idx = perAyah ? Math.max(0, Math.min(urls.length - 1, (Number(ayahNo) || 1) - 1)) : 0

      const attempt = (i) => {
        const list = perAyah ? urls : [urls[Math.min(i, urls.length - 1)]]
        const player = audio.play(list, {
          title: `سورة ${surah.name}`,
          artist: reciterName(reciter),
          startAt: perAyah ? idx : 0,
          onItem: perAyah
            ? (n) => {
                setCurrent(n + 1)
                scrollToAyah(n + 1)
              }
            : undefined,
          onEnd: () => {
            setPlaying(false)
            setCurrent(null)
          },
          onError: () => {
            if (!perAyah && i + 1 < urls.length) {
              attempt(i + 1)
              return
            }
            playerRef.current = null
            setPlaying(false)
            setAudioErr('تعذّر تشغيل التلاوة، تحقّق من الاتصال بالإنترنت')
          },
        })
        playerRef.current = player
      }

      attempt(0)
      setPlaying(true)
      setCurrent(perAyah ? idx + 1 : null)
      setAudioErr(null)
    },
    [surahNum, reciter, surah.name, scrollToAyah],
  )

  const togglePlay = () => {
    if (!playerRef.current) {
      startFrom(current || 1)
      return
    }
    if (playing) {
      try {
        playerRef.current.pause()
      } catch {
        /* noop */
      }
      setPlaying(false)
    } else {
      Promise.resolve(playerRef.current.resume())
        .then(() => setPlaying(true))
        .catch(() => startFrom(current || 1))
    }
  }

  const playAyah = (n) => {
    if (fullOnly) {
      startFrom(n)
      return
    }
    const p = playerRef.current
    if (p && typeof p.playAt === 'function') {
      try {
        p.playAt(n - 1)
        setPlaying(true)
        setCurrent(n)
        scrollToAyah(n)
        return
      } catch {
        /* fall through to a fresh series */
      }
    }
    startFrom(n)
  }

  const step = (delta) => {
    if (fullOnly) return
    const base = current || 1
    const next = Math.max(1, Math.min(surah.ayahs, base + delta))
    playAyah(next)
  }

  const changeReciter = async (id) => {
    setSheetOpen(false)
    stopAudio()
    setAudioErr(null)
    try {
      await saveReciter(id)
    } catch {
      /* the choice still applies to this session */
    }
  }

  const toggleBm = async () => {
    if (!selected) return
    try {
      if (isSelectedBookmarked) await removeBookmark(surahNum, selected.n)
      else
        await addBookmark({
          surah: surahNum,
          ayah: selected.n,
          surahName: surah.name,
          text: selected.text,
        })
    } catch {
      setAudioErr('تعذّر حفظ العلامة، تحقّق من الاتصال')
    }
  }

  const markRead = async () => {
    try {
      await toggleSurahRead(surahNum)
    } catch {
      setAudioErr('تعذّر حفظ التقدّم، تحقّق من الاتصال')
    }
  }

  return (
    <div className="flex h-full flex-col">
      {/* ── header ───────────────────────────────────────────── */}
      <header className="shrink-0 border-b border-[#d9b45a]/15 bg-[#0a0908]/95 backdrop-blur">
        <div className="mx-auto flex w-full max-w-4xl items-center gap-2 px-3 pb-2.5 pt-[calc(0.6rem+env(safe-area-inset-top,0px))]">
          <Link
            to="/surahs"
            aria-label="رجوع إلى الفهرس"
            className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-[#d9b45a]/25 text-[#d9b45a]"
          >
            <ChevronRight size={20} />
          </Link>
          <div className="min-w-0 flex-1 text-center">
            <h1 className="font-display truncate text-lg text-[#f2e0a8]">سورة {surah.name}</h1>
            <p className="text-[10px] text-[#a99b80]">
              {surah.type} · {surah.ayahs} آية
              {isRead ? ' · مقروءة' : ''}
            </p>
          </div>
          <button
            onClick={() => setShowTafsir((v) => !v)}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-2 text-[11px] transition ${
              showTafsir ? 'btn-gold' : 'btn-ghost-gold'
            }`}
          >
            <BookOpenText size={14} />
            <span>التفسير</span>
          </button>
          <button
            onClick={togglePlay}
            aria-label={playing ? 'إيقاف مؤقت' : 'تشغيل التلاوة'}
            className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-[#d9b45a]/40 bg-[#d9b45a]/12 text-[#f2e0a8]"
          >
            {playing ? <Pause size={18} /> : <Play size={18} />}
          </button>
        </div>
      </header>

      {/* ── text ─────────────────────────────────────────────── */}
      <div ref={scrollerRef} className="min-h-0 flex-1 overflow-y-auto">
        <div className={`mx-auto w-full ${showTafsir ? 'max-w-5xl' : 'max-w-3xl'} px-4 pb-audio pt-5`}>
          {loading ? (
            <div className="mushaf-frame grid place-items-center px-6 py-24">
              <Loader2 size={26} className="animate-spin text-[#d9b45a]" />
              <p className="mt-3 text-xs text-[#a99b80]">جارٍ تحميل النص القرآني…</p>
            </div>
          ) : err ? (
            <div className="mushaf-frame px-6 py-16 text-center">
              <AlertTriangle size={26} className="mx-auto text-[#d9b45a]" />
              <p className="mt-3 text-sm leading-relaxed text-[#d9b45a]">{err}</p>
              <button onClick={fetchText} className="btn-ghost-gold mt-5 px-5 py-2.5 text-xs">
                إعادة المحاولة
              </button>
            </div>
          ) : data ? (
            <>
              <div className="mushaf-frame px-4 pb-6 pt-3 md:px-8">
                {surahNum !== 1 && surahNum !== 9 ? <Bismala /> : <Ornament className="mx-auto mb-2 mt-4 w-40 opacity-70" />}

                {showTafsir ? (
                  <div className="mt-3 space-y-3" dir="rtl">
                    {tafsirLoading ? (
                      <div className="flex items-center justify-center gap-2 py-8 text-xs text-[#a99b80]">
                        <Loader2 size={16} className="animate-spin text-[#d9b45a]" />
                        جارٍ تحميل التفسير الميسّر…
                      </div>
                    ) : tafsirErr ? (
                      <p className="rounded-xl border border-red-400/25 bg-red-500/10 p-3 text-center text-xs text-red-200">
                        {tafsirErr}
                      </p>
                    ) : null}

                    {data.ayahs.map((a) => {
                      const isSel = selected && selected.n === a.n
                      const isPlay = current === a.n
                      return (
                        <div
                          key={a.n}
                          id={`ayah-${a.n}`}
                          onClick={() => setSelected(a)}
                          className={`grid cursor-pointer grid-cols-1 gap-3 rounded-2xl border p-4 transition md:grid-cols-2 ${
                            isPlay
                              ? 'border-[#d9b45a]/60 bg-[#d9b45a]/15'
                              : isSel
                                ? 'border-[#d9b45a]/45 bg-[#d9b45a]/10'
                                : 'border-[#d9b45a]/20 bg-white/[0.02] hover:border-[#d9b45a]/40'
                          }`}
                        >
                          <div className="font-quran text-[1.25rem] leading-[2.2] text-[#efe6d2]">
                            {a.text}
                            <span className="ayah-star">{toArabicDigits(a.n)}</span>
                          </div>
                          <div className="rounded-xl border border-[#d9b45a]/15 bg-black/20 p-3">
                            <p className="mb-1 text-[10.5px] font-bold text-[#d9b45a]">
                              التفسير الميسّر · آية {toArabicDigits(a.n)}
                            </p>
                            <p className="text-[13px] leading-relaxed text-[#d4c8ae]">
                              {tafsirMap?.[a.n] || 'جارٍ التحميل…'}
                            </p>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                ) : (
                  <div className="ayah-flow" dir="rtl">
                    {data.ayahs.map((a) => {
                      const classes = [
                        'ayah-chunk',
                        selected && selected.n === a.n ? 'is-selected' : '',
                        current === a.n ? 'is-playing' : '',
                      ]
                        .filter(Boolean)
                        .join(' ')
                      return (
                        <span key={a.n} id={`ayah-${a.n}`} className={classes} onClick={() => setSelected(a)}>
                          {a.text}
                          <span className="ayah-star">{toArabicDigits(a.n)}</span>{' '}
                        </span>
                      )
                    })}
                  </div>
                )}
              </div>

              <div className="panel mt-4 flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] text-[#a99b80]">نهاية السورة</p>
                  <p className="font-display text-sm text-[#f2e0a8]">
                    {isRead ? 'سورة معلّمة كمقروءة' : 'هل أتممت قراءة السورة؟'}
                  </p>
                </div>
                <button
                  onClick={markRead}
                  className={`flex items-center justify-center gap-2 px-5 py-2.5 text-xs ${
                    isRead ? 'btn-ghost-gold' : 'btn-gold'
                  }`}
                >
                  <Check size={15} />
                  {isRead ? 'إلغاء التعليم' : 'علّمها كمقروءة'}
                </button>
              </div>
            </>
          ) : null}
        </div>
      </div>

      {/* ── selected ayah actions & inline tafsir ──────────────── */}
      {selected ? (
        <div
          className="fixed inset-x-0 z-30 px-3 md:ms-60"
          style={{ bottom: 'calc(4.9rem + env(safe-area-inset-bottom, 0px))' }}
        >
          <div className="mx-auto max-w-3xl space-y-2">
            {ayahTafsirOpen ? (
              <div className="rounded-2xl border border-[#d9b45a]/35 bg-[#141210]/97 p-3.5 shadow-xl backdrop-blur">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold text-[#d9b45a]">
                    التفسير الميسّر — آية {toArabicDigits(selected.n)}
                  </p>
                  <button
                    onClick={() => setAyahTafsirOpen(false)}
                    className="text-[#a99b80] hover:text-[#f2e0a8]"
                  >
                    <X size={14} />
                  </button>
                </div>
                <p className="mt-1.5 text-[12.5px] leading-relaxed text-[#e6dcc6]">
                  {tafsirLoading
                    ? 'جارٍ تحميل التفسير…'
                    : tafsirErr
                      ? tafsirErr
                      : tafsirMap?.[selected.n] || 'لا يتوفر تفسير لهذه الآية.'}
                </p>
              </div>
            ) : null}

            <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-[#d9b45a]/35 bg-[#141210]/97 p-2 shadow-lg backdrop-blur">
              <span className="shrink-0 px-2 text-[11px] text-[#d9b45a]">آية {toArabicDigits(selected.n)}</span>
              <button onClick={() => playAyah(selected.n)} className="btn-gold flex items-center gap-1.5 px-3 py-2 text-[11px]">
                <Play size={13} />
                استماع
              </button>
              <button
                onClick={() => setAyahTafsirOpen((v) => !v)}
                className={`flex items-center gap-1.5 px-3 py-2 text-[11px] ${
                  ayahTafsirOpen ? 'btn-gold' : 'btn-ghost-gold'
                }`}
              >
                <BookOpenText size={13} />
                التفسير
              </button>
              <button
                onClick={toggleBm}
                className={`flex items-center gap-1.5 px-3 py-2 text-[11px] ${
                  isSelectedBookmarked ? 'btn-gold' : 'btn-ghost-gold'
                }`}
              >
                {isSelectedBookmarked ? <BookmarkCheck size={13} /> : <Bookmark size={13} />}
                {isSelectedBookmarked ? 'إزالة العلامة' : 'علامة مرجعية'}
              </button>
              <button
                onClick={() => {
                  setSelected(null)
                  setAyahTafsirOpen(false)
                }}
                aria-label="إغلاق"
                className="ms-auto grid h-8 w-8 shrink-0 place-items-center rounded-full text-[#a99b80]"
              >
                <X size={15} />
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* ── audio bar ────────────────────────────────────────── */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[#d9b45a]/20 bg-[#0c0a08]/97 pb-[env(safe-area-inset-bottom,0px)] backdrop-blur md:ms-60">
        <div className="mx-auto flex w-full max-w-3xl items-center gap-1.5 px-3 py-2">
          <button
            onClick={togglePlay}
            aria-label={playing ? 'إيقاف مؤقت' : 'تشغيل'}
            className="btn-gold grid h-11 w-11 shrink-0 place-items-center"
          >
            {playing ? <Pause size={18} /> : <Play size={18} />}
          </button>
          <div className={`flex shrink-0 flex-col ${fullOnly ? 'hidden' : ''}`}>
            <button
              onClick={() => step(-1)}
              aria-label="الآية السابقة"
              className="grid h-6 w-7 place-items-center text-[#a99b80] hover:text-[#d9b45a]"
            >
              <SkipForward size={15} />
            </button>
            <button
              onClick={() => step(1)}
              aria-label="الآية التالية"
              className="grid h-6 w-7 place-items-center text-[#a99b80] hover:text-[#d9b45a]"
            >
              <SkipBack size={15} />
            </button>
          </div>
          <div className="min-w-0 flex-1 px-1">
            <p className="truncate text-[12px] text-[#efe6d2]">
              سورة {surah.name} {current ? `· آية ${toArabicDigits(current)}` : ''}
            </p>
            <p className="truncate text-[10px] text-[#a99b80]">
              {playing ? 'يتلو' : 'القارئ'}: {reciterName(reciter)}
              {fullOnly ? ' · السورة كاملة' : ''}
            </p>
          </div>
          <button
            onClick={() => setSheetOpen(true)}
            aria-label="تغيير القارئ"
            className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-[#d9b45a]/25 text-[#d9b45a]"
          >
            <ListMusic size={17} />
          </button>
          {playing ? (
            <button
              onClick={stopAudio}
              aria-label="إيقاف"
              className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-[#a99b80] hover:text-red-300"
            >
              <Square size={14} />
            </button>
          ) : null}
        </div>
        {audioErr ? (
          <p className="px-4 pb-2 text-center text-[10px] text-red-300">{audioErr}</p>
        ) : null}
      </div>

      {sheetOpen ? (
        <ReciterSheet value={reciter} onSelect={changeReciter} onClose={() => setSheetOpen(false)} />
      ) : null}
    </div>
  )
}
