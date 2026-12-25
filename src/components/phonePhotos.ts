// Photos taken or picked on the linked phone. They wait here, in this tab's memory only, until a screen uses them (ui/usePhotoPick).
import { useEffect, useRef, useSyncExternalStore } from 'react'
import { openPhoto } from '../data/photo'
import { beepFailed, successSound } from './sound'

/** What the phone sends. k = hello, scan, photo, part, offer, answer, no (Sell could not use the photo) or bye · i = id · n = phone name, or which photo · c = code
 *  · t = photos in this go · s = size in bytes, or setup text · d = piece of a photo (Bluetooth) */
export type PhoneMessage = { k?: string; i?: string; n?: string | number; c?: string; t?: number; s?: number | string; d?: string }
type PhonePhoto = { id: string; file: File; url: string; square: boolean }
/** now: the photo on its way, `part` of it here (0 to 1) */
type Snapshot = { photos: PhonePhoto[]; now: { n: number; of: number; part: number } | null; failed: boolean }

const STUCK = 30_000
const subs = new Set<() => void>()
let snap: Snapshot = { photos: [], now: null, failed: false }
const set = (next: Partial<Snapshot>) => { snap = { ...snap, ...next }; subs.forEach(f => f()) }
export const usePhonePhotos = () => useSyncExternalStore(f => (subs.add(f), () => { subs.delete(f) }), () => snap)

export function dropPhoto(id: string) {
  const gone = snap.photos.find(p => p.id === id)
  if (gone) { URL.revokeObjectURL(gone.url); set({ photos: snap.photos.filter(p => p !== gone) }) }
}
/** Hands over every waiting photo and empties the tray. */
export function takePhotos() {
  const all = snap.photos
  all.forEach(p => URL.revokeObjectURL(p.url))
  set({ photos: [], failed: false })
  return all
}

// ── who gets them ──
type Taker = { current: { on: boolean; take: () => void } }
const takers: Taker[] = []
/** While `on`, this screen gets the photos: `take` runs as each one lands. The screen opened last wins. */
export function useTakePhotos(on: boolean, take: () => void) {
  const live = useRef({ on, take })
  live.current = { on, take }
  useEffect(() => {
    takers.push(live)
    if (snap.photos.length) land() // it came while this screen was still opening
    return () => { takers.splice(takers.indexOf(live), 1) }
  }, [])
}
const taker = () => [...takers].reverse().find(t => t.current.on)
const land = () => taker()?.current.take()
/** No open screen takes photos: `open` opens one that does (false when it can't), `refused` says it was not added, `taken` that this one is. */
type Fallback = { open: () => boolean; refused: () => void; taken: () => void }
let fallback: Fallback | null = null
export const onPhonePhoto = (f: Fallback) => { fallback = f; return () => { if (fallback === f) fallback = null } }
const wanted = () => !!taker() || !!fallback?.open()

const seen = new Set<string>()
let timer = 0, refusedAt = 0
const broken = () => { set({ now: null, failed: true }); beepFailed() }
function refuse() {
  fallback?.refused()
  if (Date.now() - refusedAt > 3000) beepFailed() // once for several photos in a row
  refusedAt = Date.now()
}
/** A photo is on its way. Report how much is here, then the picture (null: it broke off). null: it came before. 'refused': nothing open can use it. */
export function arriving(m: PhoneMessage) {
  if (!m.i || seen.has(m.i)) return null
  if (!wanted()) { refuse(); return 'refused' as const }
  fallback?.taken()
  const id = m.i, of = Math.min(50, Math.max(1, Number(m.t) || 1)), n = Math.min(of, Math.max(1, Number(m.n) || 1))
  const got = (part: number) => {
    set({ now: { n, of, part }, failed: false })
    clearTimeout(timer)
    timer = window.setTimeout(broken, STUCK)
  }
  got(0)
  return {
    got,
    async done(file: Blob | null) {
      const img = file && await openPhoto(file).catch(() => null)
      clearTimeout(timer)
      if (!file || !img) { broken(); return false }
      if (!wanted()) { set({ now: null }); refuse(); return false } // the screen was closed meanwhile
      seen.add(id)
      const photo = { id, file: new File([file], 'photo.jpg', { type: 'image/jpeg' }), url: URL.createObjectURL(file), square: Math.abs(img.naturalWidth / img.naturalHeight - 1) < 0.01 }
      set({ photos: [...snap.photos, photo], now: n < of ? { n: n + 1, of, part: 0 } : null })
      if (n < of) timer = window.setTimeout(() => set({ now: null }), STUCK)
      if (n === of) successSound() // once for the whole go
      land()
      return true
    },
  }
}
