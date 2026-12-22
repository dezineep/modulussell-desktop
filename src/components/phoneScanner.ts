// The "Modulus Scan Desktop" phone app sends each barcode here over the internet, straight into Sell: it is never
// typed, so nothing can land in a wrong box. ntfy.sh (free, no account) passes the messages on. They are encrypted
// with a secret only the QR code holds, so the relay cannot read them. Testing only: 250 messages a day per network.
//
// phone → relay: base64url(12-byte iv + AES-GCM) of a PhoneMessage. A phone with no internet: see phoneBluetooth.ts
import { useEffect, useRef, useSyncExternalStore } from 'react'

const RELAY = 'https://ntfy.sh/'
const KEY = 'sell.phoneScanner'
const TAB = 'sell.phoneScanner.tab'
/** seconds: a scan sent while Sell was closed or offline for longer is dropped, never added later by surprise */
const FRESH = 30

/** k = hello, scan or bye · n = phone name · c = code · i = id */
export type PhoneMessage = { k?: string; n?: string; c?: string; i?: string }
type Saved = { secret: string; phone: string; last?: string }
type Snapshot = { phone: string; online: boolean; qr: string }

const read = (): Saved | null => {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Saved | null
    return s?.secret && s.phone ? s : null
  } catch { return null }
}
const write = (s: Saved | null) => {
  try { if (s) localStorage.setItem(KEY, JSON.stringify(s)); else localStorage.removeItem(KEY) } catch { /* private mode */ }
}

/** encryption needs https (or localhost) */
export const phoneScanWorks = typeof crypto !== 'undefined' && !!crypto.subtle

const subs = new Set<() => void>()
let link: Saved | null = null
let online = false
let snap: Snapshot = { phone: '', online: false, qr: '' }
const changed = () => {
  snap = { phone: link?.phone ?? '', online, qr: link ? `SELLSCAN1:${link.secret}` : '' }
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
const bytes = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))
const hash = (s: string) => crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))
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

async function receive(body: string, key: CryptoKey, from: Saved) {
  let m: PhoneMessage
  try {
    const b = bytes(body)
    m = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, key, b.slice(12))))
  } catch { return } // not from the linked phone
  if (link !== from) return
  if (m.k === 'hello') { link.phone = String(m.n || 'Phone').slice(0, 40); write(link); changed() }
  else if (m.k === 'bye') unlinkPhone()
  else if (mine()) takeScan(m)
}

// ── connection ──
let source: EventSource | null = null
let retry = 0
let inbox = Promise.resolve() // unlocking takes a moment; this keeps the order

async function connect() {
  const from = link
  disconnect()
  if (!from || !phoneScanWorks) return
  const [t, k] = await Promise.all([hash(from.secret + ':topic'), hash(from.secret + ':key')])
  const key = await crypto.subtle.importKey('raw', k, 'AES-GCM', false, ['decrypt'])
  if (link !== from || source) return
  const topic = 'sellscan-' + [...new Uint8Array(t)].slice(0, 16).map(b => b.toString(16).padStart(2, '0')).join('')
  const es = source = new EventSource(`${RELAY}${topic}/sse${from.last ? `?since=${from.last}` : ''}`)
  let now = 0 // the relay's own clock, so a wrong computer clock doesn't matter
  es.addEventListener('open', e => {
    const data = (e as MessageEvent<string | undefined>).data
    if (data) now = JSON.parse(data).time - performance.now() / 1000
    if (!online) { online = true; changed() }
  })
  es.onmessage = e => {
    const m = JSON.parse(e.data) as { id: string; time: number; message?: string }
    from.last = m.id
    if (from.phone) write(from)
    if (now && now + performance.now() / 1000 - m.time > FRESH) return
    inbox = inbox.then(() => receive(m.message ?? '', key, from)).catch(() => {})
  }
  // reconnect here rather than by the browser, so scans sent during the gap are asked for
  es.onerror = () => { disconnect(); retry = window.setTimeout(connect, 2000) }
}
function disconnect() {
  clearTimeout(retry)
  source?.close()
  source = null
  if (online) { online = false; changed() }
}

/** The connect pop-up is open: have a QR code ready and listen for the phone. */
export function offerLink() {
  if (link || !phoneScanWorks) return
  const secret = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '')
  link = { secret, phone: '' }
  changed()
  connect()
}
/** The pop-up closed and no phone joined: stop listening. */
export const endOffer = () => { if (link && !link.phone) { link = null; disconnect(); changed() } }
export function unlinkPhone() { link = null; write(null); disconnect(); changed() }

const load = () => { link = read(); changed(); connect() }
load()
claim()
for (const used of ['focus', 'pointerdown', 'keydown']) window.addEventListener(used, () => { if (!mine()) claim() }, true)
window.addEventListener('online', () => { if (!source) connect() })
// linked or unlinked in another tab
window.addEventListener('storage', e => { if (e.key === KEY && (read()?.secret ?? '') !== (link?.phone ? link.secret : '')) load() })
