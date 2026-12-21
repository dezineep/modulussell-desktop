// New Order: a USB / Bluetooth scanner "types" the barcode as a fast burst of digits, usually ending in Enter.
// The app-wide detector (components/barcodeScanner) leaves New Order alone because the search box always has focus
// here, so this catches it instead: digits are held back for a moment; a fast run of MIN_LEN+ digits is a scan and
// never reaches the search box. Anything slower (a person typing "2" or "500") is put back where it was typed.
// Letters are never held, so typing a product name has no delay.
import { useEffect, useRef } from 'react'
import { MIN_LEN, SCAN_GAP, SCAN_IDLE } from '../../../components/barcodeScanner'

const replayed = new WeakSet<Event>()

/** Put typed text into a React-controlled input at its caret, as if it had been typed. */
function insert(el: HTMLInputElement, text: string) {
  const at = el.selectionStart ?? el.value.length
  const end = el.selectionEnd ?? at
  const v = el.value.slice(0, at) + text + el.value.slice(end)
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(el, v)
  el.dispatchEvent(new Event('input', { bubbles: true }))
  el.setSelectionRange(at + text.length, at + text.length)
}

export default function useOrderScan(input: React.RefObject<HTMLInputElement | null>, enabled: boolean, onScan: (code: string) => void) {
  const live = useRef({ enabled, onScan })
  live.current = { enabled, onScan }

  useEffect(() => {
    let held: KeyboardEvent[] = []
    let last = 0
    let timer = 0

    /** End of a run: a scan if long enough, otherwise give the digits back. */
    const finish = () => {
      clearTimeout(timer)
      const list = held
      held = []
      if (!list.length) return false
      const code = list.map(e => e.key).join('')
      if (code.length >= MIN_LEN) { live.current.onScan(code); return true }
      const box = input.current
      if (box && list[0].target === box && box.isConnected) insert(box, code)
      else list.forEach(e => {
        const copy = new KeyboardEvent('keydown', { key: e.key, code: e.code, bubbles: true, cancelable: true })
        replayed.add(copy)
        ;(e.target instanceof Node && e.target.isConnected ? e.target : window).dispatchEvent(copy)
      })
      return false
    }

    const onKey = (e: KeyboardEvent) => {
      if (replayed.has(e)) return
      const el = e.target as HTMLElement | null
      const otherField = el !== input.current && !!el?.closest?.('input, textarea, select, [contenteditable="true"]')
      const blocked = !live.current.enabled || otherField || e.ctrlKey || e.metaKey || e.altKey || e.repeat
        || !!document.querySelector('[aria-modal], [data-overlay]')
      if (blocked) { if (held.length) finish(); return }
      const now = performance.now()
      const fast = held.length > 0 && now - last < SCAN_GAP
      if (e.key === 'Enter' && held.length) {
        // the scanner's Enter: the code is handled here, so Enter must not also add the highlighted row
        if (fast && finish()) { e.preventDefault(); e.stopImmediatePropagation() } else finish()
        return
      }
      if (!/^[0-9]$/.test(e.key)) { if (held.length) finish(); return }
      if (held.length && !fast) finish() // a slow digit: the earlier ones were typed by a person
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
