import { useCallback, useEffect, useState } from 'react'
import { db } from '../lib/db'

const listeners = new Set()
function emit() {
  listeners.forEach((fn) => {
    try {
      fn()
    } catch {
      /* ignore */
    }
  })
}

function subscribe(fn) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

const EMPTY = { readSurahs: [], last: null, reciter: 'alafasy' }

// ── الختمة + آخر موضع قراءة + القارئ ──────────────────────────────
export function useProgress() {
  const [progress, setProgress] = useState(EMPTY)
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    try {
      const row = await db.get('progress', 'me')
      setProgress({
        readSurahs: Array.isArray(row?.readSurahs) ? row.readSurahs : [],
        last: row?.last || null,
        reciter: row?.reciter || 'alafasy',
      })
    } catch {
      /* offline — keep what we have */
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    load()
    return subscribe(load)
  }, [load])

  return { ...progress, loading }
}

export async function updateProgress(patch) {
  await db.upsert('progress', patch, 'me')
  emit()
}

export async function toggleSurahRead(n) {
  const row = await db.get('progress', 'me')
  const read = Array.isArray(row?.readSurahs) ? row.readSurahs : []
  const next = read.includes(n) ? read.filter((x) => x !== n) : [...read, n].sort((a, b) => a - b)
  await db.upsert('progress', { readSurahs: next }, 'me')
  emit()
  return next
}

export async function resetKhatm() {
  await db.upsert('progress', { readSurahs: [] }, 'me')
  emit()
}

export async function saveLastRead(last) {
  await db.upsert('progress', { last }, 'me')
  emit()
}

export async function saveReciter(reciter) {
  await db.upsert('progress', { reciter }, 'me')
  emit()
}

// ── العلامات المرجعية ────────────────────────────────────────────
export function bookmarkId(surah, ayah) {
  return `${surah}:${ayah}`
}

export function useBookmarks() {
  const [bookmarks, setBookmarks] = useState([])
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    try {
      const rows = await db.select('bookmarks', {}, { order: '-createdAt' })
      setBookmarks(Array.isArray(rows) ? rows : [])
    } catch {
      /* offline */
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    load()
    return subscribe(load)
  }, [load])

  return { bookmarks, loading }
}

export async function addBookmark(bm) {
  await db.upsert(
    'bookmarks',
    {
      surah: bm.surah,
      ayah: bm.ayah,
      surahName: bm.surahName,
      text: bm.text,
      addedAt: new Date().toISOString(),
    },
    bookmarkId(bm.surah, bm.ayah),
  )
  emit()
}

export async function removeBookmark(surah, ayah) {
  await db.delete('bookmarks', bookmarkId(surah, ayah))
  emit()
}
