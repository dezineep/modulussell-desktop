// A scanner typing into a text box (no Enter at the end): a fast burst of MIN_LEN+ characters followed by a short
// pause counts as a scan. Call the returned `typed(value)` from the box's onChange; `cancel()` when the code was
// already handled (e.g. by Enter) so the pause doesn't handle it twice. Slow typing never triggers it.
import { useEffect, useRef } from 'react'
import { MIN_LEN, SCAN_GAP, SCAN_IDLE } from './barcodeScanner'

export default function useScanBurst(onScan: (code: string) => void) {
  const b = useRef({ last: 0, fast: 0, timer: 0 })
  const cb = useRef(onScan)
  cb.current = onScan
  useEffect(() => () => clearTimeout(b.current.timer), [])
  const cancel = () => clearTimeout(b.current.timer)
  const typed = (v: string) => {
    const s = b.current, now = performance.now()
    s.fast = now - s.last < SCAN_GAP ? s.fast + 1 : 0 // keys in a row arriving faster than a person types
    s.last = now
    clearTimeout(s.timer)
    const code = v.trim()
    if (s.fast + 1 >= MIN_LEN && code.length >= MIN_LEN) s.timer = window.setTimeout(() => { s.fast = 0; cb.current(code) }, SCAN_IDLE)
  }
  return { typed, cancel }
}
