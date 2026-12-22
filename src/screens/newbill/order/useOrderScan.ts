// New Order: a USB / Bluetooth scanner "types" the code as a fast burst, often ending in Enter. The app-wide detector
// (components/barcodeScanner) leaves New Order alone because the search box always has focus here, so this catches it.
//
// Digits (and whatever follows them in the same burst) are held back for a moment, so a scan never shows in the search
// box. Letters that start a burst are not held, so typing a product name has no delay; if the burst turns out to be a
// code ("P40") they are taken out of the box again. A burst is a scan when it is:
//   · a barcode saved on a product, a batch label (8901262150019-B1187), or MIN_LEN+ digits
//   · letters + digits that match no product name, sent faster than anyone types, or ending in a quick Enter
// Anything else (a person typing "2" or "500 g") is put back where it was typed.
import { useEffect, useRef } from 'react'
import { MIN_LEN, SCAN_GAP, SCAN_IDLE } from '../../../components/barcodeScanner'
import { parseBatchLabel } from '../data'
import { isKnownCode } from '../scanLookup'

/** ms between keys that no person keeps up: a letter code without Enter must arrive at least this fast */
const MACHINE_GAP = 50
/** shortest letters + digits code */
const MIN_MIXED = 3

const replayed = new WeakSet<Event>()

/** Set a React-controlled input's text, as if it had been typed. */
function setBox(el: HTMLInputElement, value: string, caret = value.length) {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(el, value)
  el.dispatchEvent(new Event('input', { bubbles: true }))
  el.setSelectionRange(caret, caret)
}
function insert(el: HTMLInputElement, text: string) {
  const at = el.selectionStart ?? el.value.length
  setBox(el, el.value.slice(0, at) + text + el.value.slice(el.selectionEnd ?? at), at + text.length)
}

/** `noMatch`: no product name fits this text (so letters + digits are a code, not a search). */
export default function useOrderScan(input: React.RefObject<HTMLInputElement | null>, enabled: boolean, noMatch: (text: string) => boolean, onScan: (code: string) => void) {
  const live = useRef({ enabled, noMatch, onScan })
  live.current = { enabled, noMatch, onScan }

  useEffect(() => {
    let lead = '' // letters at the start of the burst, already in the box
    let before = '' // the box's text before them
    let held: KeyboardEvent[] = []
    let slowest = 0
    let last = 0
    let timer = 0

    const isScan = (code: string, enter: boolean) => {
      if (!/\d/.test(code)) return false
      if (/^\d+$/.test(code)) return code.length >= MIN_LEN
      return isKnownCode(code) || !!parseBatchLabel(code)
        || (code.length >= MIN_MIXED && (enter || slowest <= MACHINE_GAP) && live.current.noMatch(code))
    }

    /** End of a burst: a scan, or give the held keys back. */
    const finish = (enter = false) => {
      clearTimeout(timer)
      const list = held, code = lead + list.map(e => e.key).join(''), box = input.current, hadLead = !!lead
      const scan = isScan(code, enter)
      held = []; lead = ''; slowest = 0
      if (scan) {
        if (hadLead && box) setBox(box, before)
        live.current.onScan(code)
        return true
      }
      if (!list.length) return false
      if (box && list[0].target === box && box.isConnected) insert(box, list.map(e => e.key).join(''))
      else list.forEach(e => {
        const copy = new KeyboardEvent('keydown', { key: e.key, code: e.code, shiftKey: e.shiftKey, bubbles: true, cancelable: true })
        replayed.add(copy)
        ;(e.target instanceof Node && e.target.isConnected ? e.target : window).dispatchEvent(copy)
      })
      return false
    }

    const onKey = (e: KeyboardEvent) => {
      if (replayed.has(e) || e.key === 'Shift' || e.key === 'CapsLock') return // a scanner sends Shift before a capital
      const el = e.target as HTMLElement | null
      const box = input.current
      const otherField = el !== box && !!el?.closest?.('input, textarea, select, [contenteditable="true"]')
      const blocked = !live.current.enabled || otherField || e.ctrlKey || e.metaKey || e.altKey || e.repeat
        || !!document.querySelector('[aria-modal], [data-overlay]')
      const running = !!lead || held.length > 0
      if (blocked) { if (running) finish(); return }
      const now = performance.now()
      const gap = now - last
      const fast = running && gap < SCAN_GAP
      if (e.key === 'Enter') {
        // the scanner's Enter: the code is handled here, so Enter must not also add the highlighted row
        let done = running && finish(fast)
        // a saved letter code typed by hand (or by a very slow scanner), then Enter
        const text = box?.value.trim() ?? ''
        if (!done && box && el === box && /[a-z]/i.test(text) && /\d/.test(text) && isKnownCode(text)) { setBox(box, ''); live.current.onScan(text); done = true }
        if (done) { e.preventDefault(); e.stopImmediatePropagation() }
        return
      }
      const digit = /^[0-9]$/.test(e.key)
      if (!digit && !/^[A-Za-z-]$/.test(e.key)) { if (running) finish(); return }
      if (running && !fast) finish() // a slow key: the earlier ones were typed by a person
      else if (fast) slowest = Math.max(slowest, gap)
      if (!digit && !held.length) {
        if (!lead && e.key === '-') return // − on a row lowers its qty
        if (!lead) before = box?.value ?? ''
        lead += e.key
        last = now
        return
      }
      held.push(e)
      last = now
      e.preventDefault(); e.stopImmediatePropagation()
      clearTimeout(timer)
      timer = window.setTimeout(finish, SCAN_IDLE)
    }
    window.addEventListener('keydown', onKey, true)
    return () => { clearTimeout(timer); window.removeEventListener('keydown', onKey, true) }
  }, [input])
}
