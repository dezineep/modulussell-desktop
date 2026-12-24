// A scanner typing into a text box (no Enter at the end): a fast burst as long as a code (`isCode`) followed by a short
// pause counts as a scan. Call the returned `typed(value)` from the box's onChange; `cancel()` when the code was
// already handled (e.g. by Enter) so the pause doesn't handle it twice. Slow typing never triggers it.
// Text already in the box is left out of the code, so scanning twice in a row gives the second code, not both joined.
import { useEffect, useRef } from 'react'
import { MIN_LEN, SCAN_GAP, SCAN_IDLE, isCode, scannerSeen } from './barcodeScanner'

export default function useScanBurst(onScan: (code: string) => void) {
  const b = useRef({ last: 0, fast: 0, timer: 0, before: 0 })
  const cb = useRef(onScan)
  cb.current = onScan
  useEffect(() => () => clearTimeout(b.current.timer), [])
  const cancel = () => clearTimeout(b.current.timer)
  /** `prev` = the box's text before this key */
  const typed = (v: string, prev = '') => {
    const s = b.current, now = performance.now()
    s.fast = now - s.last < SCAN_GAP ? s.fast + 1 : 0 // keys in a row arriving faster than a person types
    if (!s.fast) s.before = v.length === prev.length + 1 && v.startsWith(prev) ? prev.length : 0
    s.last = now
    clearTimeout(s.timer)
    const code = v.slice(s.before).trim()
    if (s.fast + 1 < Math.min(code.length, MIN_LEN) || !isCode(code)) return
    scannerSeen()
    s.timer = window.setTimeout(() => { s.fast = 0; cb.current(code) }, SCAN_IDLE)
  }
  return { typed, cancel }
}
