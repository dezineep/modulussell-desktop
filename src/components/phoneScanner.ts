// The "Modulus Scan Desktop" phone app sends each barcode here over the internet, straight into Sell: it is never
// typed, so nothing can land in a wrong box. ntfy.sh (free, no account) passes the messages on. They are encrypted
// with a secret only the QR code holds, so the relay cannot read them. Testing only: 250 messages a day per network.
//
// phone → relay: a locked PhoneMessage (phoneSecret.ts), from the Android app or the iPhone page (screens/scan). A phone with no internet: see phoneBluetooth.ts
import { useEffect, useRef, useSyncExternalStore } from 'react'
import { answerOffer, hangUp } from './phoneDirect'
import { arriving, type PhoneMessage } from './phonePhotos'
import { canLock, channel, QR, relay, RELAY, scanLink, toText, unlock, unlockBytes } from './phoneSecret'

const KEY = 'sell.phoneScanner'
const TAB = 'sell.phoneScanner.tab'
/** seconds: a scan or photo sent while Sell was closed or offline for longer is dropped, never added later by surprise */
const FRESH = 30
const PHOTO_MAX = 2_100_000
/** ms: the relay says something every 45 seconds; quiet for longer, the line is dead even if the browser hasn't noticed */
const QUIET = 100_000

type Saved = { secret: string; phone: string; last?: string }
/** qr: for the Android app · page: for an iPhone's own camera */
type Snapshot = { phone: string; online: boolean; qr: string; page: string }

const read = (): Saved | null => {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Saved | null
    return s?.secret && s.phone ? s : null
  } catch { return null }
}
const write = (s: Saved | null) => {
  try { if (s) localStorage.setItem(KEY, JSON.stringify(s)); else localStorage.removeItem(KEY) } catch { /* private mode */ }
}

const subs = new Set<() => void>()
let link: Saved | null = null
let online = false
let snap: Snapshot = { phone: '', online: false, qr: '', page: '' }
const changed = () => {
  snap = { phone: link?.phone ?? '', online, qr: link ? QR + link.secret : '', page: link ? scanLink(link.secret) : '' }
  subs.forEach(f => f())
}
export const usePhoneLink = () => useSyncExternalStore(f => (subs.add(f), () => { subs.delete(f) }), () => snap)

// ── the Connect phone pop-up (components/PhoneLink) ──
let linkOpen = false
const openSubs = new Set<() => void>()
export const showPhoneLink = (v: boolean) => { if (linkOpen !== v) { linkOpen = v; openSubs.forEach(f => f()) } }
export const phoneLinkOpen = () => linkOpen
export const usePhoneLinkOpen = () => useSyncExternalStore(f => (openSubs.add(f), () => { openSubs.delete(f) }), phoneLinkOpen)

// ── who takes a scan ──
type Taker = { current: { on: boolean | (() => boolean); take: (code: string) => void } }
const takers: Taker[] = []
/** The open screen takes phone scans while `on` (a function is asked at each scan); the one opened last wins. */
export function usePhoneScan(on: boolean | (() => boolean), take: (code: string) => void) {
  const live = useRef({ on, take })
  live.current = { on, take }
  useEffect(() => {
    takers.push(live)
    return () => { takers.splice(takers.indexOf(live), 1) }
  }, [])
}
/** Hands a code to the screen that takes scans now; false when none does. */
export function giveScan(code: string) {
  const t = [...takers].reverse().find(({ current: { on } }) => (typeof on === 'function' ? on() : on))
  t?.current.take(code)
  return !!t
}
/** No open screen wants it: `open` starts a bill with it (false when it can't), `blocked` says it was not added. */
type Fallback = { open: (code: string) => boolean; blocked: () => void }
let fallback: Fallback | null = null
export const onPhoneScan = (f: Fallback) => { fallback = f; return () => { if (fallback === f) fallback = null } }

const wait = (ms: number) => new Promise(r => setTimeout(r, ms))
async function deliver(code: string) {
  showPhoneLink(false) // the first scan from a newly connected phone goes straight to work
  // a screen may still be opening after the previous scan, so try for a moment before giving up
  for (let i = 0; i < 10; i++) {
    if (giveScan(code) || fallback?.open(code)) return wait(50) // let the bill redraw before the next one
    await wait(200)
  }
  fallback?.blocked()
}

// ── messages ──
const seen = new Set<string>()
let queue: Promise<unknown> = Promise.resolve()
/** Adds a scan from the phone, in order. A repeated send of the same scan counts once. */
export function takeScan(m: PhoneMessage) {
  if (m.k !== 'scan' || !m.i || seen.has(m.i) || !/^[0-9A-Za-z-]{3,48}$/.test(m.c ?? '')) return
  seen.add(m.i)
  queue = queue.then(() => deliver(m.c!)).catch(() => {})
}
const me = Math.random().toString(36).slice(2)
/** Sell open in two tabs: only the one used last adds the scan. */
const claim = () => { try { localStorage.setItem(TAB, me) } catch { /* private mode */ } }
const mine = () => { try { return (localStorage.getItem(TAB) ?? me) === me } catch { return true } }

/** A photo from the Android app waits, locked, on the relay for up to 3 hours: fetch it, then open it with the secret. */
async function fetchPhoto(m: PhoneMessage, url: string, size: number, key: CryptoKey, secret: string) {
  if (!url.startsWith(`${RELAY}file/`) || !(size > 0 && size <= PHOTO_MAX)) return
  const photo = arriving(m)
  if (photo === 'refused') refused = true
  if (refused && m.n === m.t) { refused = false; void relay(secret, { k: 'no', i: m.i }) } // once for the whole go: the phone asks after its last photo
  if (!photo || photo === 'refused') return
  try {
    const reader = (await fetch(url)).body!.getReader(), all = new Uint8Array(size)
    for (let got = 0; ;) {
      const { value, done } = await reader.read()
      if (done) break
      all.set(value, got)
      photo.got((got += value.length) / size)
    }
    await photo.done(new Blob([await unlockBytes(all, key)], { type: 'image/jpeg' }))
  } catch { void photo.done(null) }
}
let refused = false
let photos: Promise<unknown> = Promise.resolve() // one at a time, without holding up scans

type Attachment = { url: string; size: number }
async function receive(body: string, key: CryptoKey, from: Saved, file?: Attachment) {
  let m: PhoneMessage
  try { m = JSON.parse(await unlock(body, key)) } catch { return } // not from the linked phone
  if (link !== from) return
  if (m.k === 'hello') { link.phone = String(m.n || 'Phone').slice(0, 40); write(link); changed() }
  else if (m.k === 'bye') unlinkPhone()
  else if (!mine()) return
  else if (m.k === 'photo' && file) photos = photos.then(() => fetchPhoto(m, file.url, file.size, key, from.secret))
  else if (m.k === 'offer') void answerOffer(m, from.secret)
  else takeScan(m)
}

// ── connection ──
let source: EventSource | null = null
let retry = 0, quiet = 0
let inbox = Promise.resolve() // unlocking takes a moment; this keeps the order

async function connect() {
  const from = link
  disconnect()
  if (!from || !canLock) return
  const { topic, key } = await channel(from.secret)
  if (link !== from || source) return
  const es = source = new EventSource(`${RELAY}${topic}/sse${from.last ? `?since=${from.last}` : ''}`)
  const heard = () => { clearTimeout(quiet); quiet = window.setTimeout(connect, QUIET) }
  heard()
  es.addEventListener('keepalive', heard)
  let now = 0 // the relay's own clock, so a wrong computer clock doesn't matter
  es.addEventListener('open', e => {
    heard()
    const data = (e as MessageEvent<string | undefined>).data
    if (data) now = JSON.parse(data).time - performance.now() / 1000
    if (!online) { online = true; changed() }
  })
  es.onmessage = e => {
    heard()
    const m = JSON.parse(e.data) as { id: string; time: number; message?: string; attachment?: Attachment }
    from.last = m.id
    if (from.phone) write(from)
    if (now && now + performance.now() / 1000 - m.time > FRESH) return
    inbox = inbox.then(() => receive(m.message ?? '', key, from, m.attachment)).catch(() => {})
  }
  // reconnect here rather than by the browser, so scans sent during the gap are asked for
  es.onerror = () => { disconnect(); retry = window.setTimeout(connect, 2000) }
}
function disconnect() {
  clearTimeout(retry)
  clearTimeout(quiet)
  source?.close()
  source = null
  if (online) { online = false; changed() }
}

/** The connect pop-up is open: have a QR code ready and listen for the phone. */
export function offerLink() {
  if (link || !canLock) return
  const secret = toText(crypto.getRandomValues(new Uint8Array(32)))
  link = { secret, phone: '' }
  changed()
  connect()
}
/** The pop-up closed and no phone joined: stop listening. */
export const endOffer = () => { if (link && !link.phone) { link = null; disconnect(); changed() } }
export function unlinkPhone() { hangUp(); link = null; write(null); disconnect(); changed() }

const load = () => { link = read(); changed(); connect() }
load()
claim()
for (const used of ['focus', 'pointerdown', 'keydown']) window.addEventListener(used, () => { if (!mine()) claim() }, true)
window.addEventListener('online', () => { if (!source) connect() })
// linked or unlinked in another tab
window.addEventListener('storage', e => { if (e.key === KEY && (read()?.secret ?? '') !== (link?.phone ? link.secret : '')) load() })
