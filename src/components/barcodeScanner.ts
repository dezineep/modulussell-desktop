// A USB / Bluetooth barcode scanner acts as a keyboard: it "types" the code in a fast burst, with or without an
// Enter at the end (depends on how the scanner is set up). This listens on every screen (outside text fields and
// pop-ups) and hands each complete code to `onBarcode`, so scanning on Home, Products… opens Scan item with that
// product already on the bill.
//
// Keys are held back while a burst may be under way: a burst of MIN_LEN+ characters ending in Enter or a short
// pause is a scan; anything else (a person pressing 3 to open Products) is replayed as normal, a moment later.
// Registered at import time, before any React effect, so it runs ahead of every other window keydown listener.

import { useSyncExternalStore } from 'react'

/** ms between keys: scanners on a slow setting (common for Bluetooth / wireless) send one every 60–140 ms, so this
 *  leaves room for jitter; a person typing 8+ characters this fast outside a text box is rare, and MIN_LEN guards the rest */
export const SCAN_GAP = 160
/** ms of quiet that ends a burst when the scanner sends no Enter. A single shortcut key (B, X, 3…) waits this long
 *  before it acts, so keep it just above SCAN_GAP */
export const SCAN_IDLE = 180
/** shortest code treated as a barcode (EAN-8 is the shortest retail code) */
export const MIN_LEN = 8
/** the shop's own codes, made by Add from Excel: PQ001, PQ002 … (shorter than any printed barcode) */
export const OWN_CODE = /^PQ\d{3,}$/i
/** long enough to be a scan, not a few keys pressed quickly */
export const isCode = (code: string) => code.length >= MIN_LEN || OWN_CODE.test(code)

// A browser can't see a USB / Bluetooth scanner (to it, it is a keyboard), so one counts as connected from its first scan
let seen = false
const seenSubs = new Set<() => void>()
export const scannerSeen = () => { if (!seen) { seen = true; seenSubs.forEach(f => f()) } }
export const useScannerSeen = () => useSyncExternalStore(f => (seenSubs.add(f), () => { seenSubs.delete(f) }), () => seen)

let handler: ((code: string) => void) | null = null
/** Register the code handler; returns an unregister function. */
export const onBarcode = (fn: (code: string) => void) => { handler = fn; return () => { if (handler === fn) handler = null } }

const replayed = new WeakSet<Event>()
let held: KeyboardEvent[] = []
let last = 0
let timer = 0

const busy = (e: KeyboardEvent) =>
  !!(e.target as HTMLElement | null)?.closest?.('input, textarea, select, [contenteditable="true"]') ||
  !!document.querySelector('[aria-modal], [data-overlay]') || location.hash.startsWith('#/newbill')

const replay = (list: KeyboardEvent[]) => list.forEach(e => {
  const copy = new KeyboardEvent('keydown', { key: e.key, code: e.code, bubbles: true, cancelable: true, shiftKey: e.shiftKey })
  replayed.add(copy)
  ;(e.target instanceof Node && e.target.isConnected ? e.target : window).dispatchEvent(copy)
})

/** End of a burst: a scan if long enough, otherwise give the keys back. */
const finish = () => {
  clearTimeout(timer)
  const list = held
  held = []
  const code = list.map(e => e.key).join('')
  if (isCode(code) && handler) { scannerSeen(); handler(code); return true }
  replay(list)
  return false
}

const onKey = (e: KeyboardEvent) => {
  if (replayed.has(e) || !handler || e.key === 'Shift' || e.key === 'CapsLock') return // a scanner sends Shift before a capital
  if (e.ctrlKey || e.metaKey || e.altKey || busy(e)) { if (held.length) finish(); return }
  const now = performance.now()
  const burst = held.length > 0 && now - last < SCAN_GAP
  if (e.key === 'Enter' && burst) {
    if (finish()) { e.preventDefault(); e.stopImmediatePropagation() }
    return
  }
  if (e.key.length !== 1 || !/[0-9A-Za-z-]/.test(e.key)) { if (held.length) finish(); return }
  if (held.length && !burst) finish() // a slow key: the earlier ones were typed, not scanned
  held.push(e)
  last = now
  e.preventDefault(); e.stopImmediatePropagation()
  clearTimeout(timer)
  timer = window.setTimeout(finish, SCAN_IDLE)
}
// one listener only: a hot reload of this file swaps the old listener out instead of stacking a second one
const w = window as unknown as { __sellBarcodeKey?: (e: KeyboardEvent) => void }
if (w.__sellBarcodeKey) window.removeEventListener('keydown', w.__sellBarcodeKey, true)
w.__sellBarcodeKey = onKey
window.addEventListener('keydown', onKey, true)
