// Add product: every scan goes to a barcode and nowhere else, whichever field or pop-up the cursor is in.
// A USB / Bluetooth scanner "types" the code in a fast burst, often ending in Enter. The burst is caught here, its
// characters are kept out of (or taken back out of) the box they landed in, and the code goes to the open barcode
// pop-up or the product (`giveScan`, the same path as phone scans).
//   · On a button, or in a box marked `data-scan-hold` (Product name, where the cursor starts), digits are held back for
//     a moment, so a scan never shows there. Digits typed by a person are put back.
//   · In any other box digits appear at once, so typing a price has no delay; at machine speed they vanish after four.
import { useEffect } from 'react'
import { MIN_LEN, SCAN_GAP, SCAN_IDLE, scannerSeen } from './barcodeScanner'
import { giveScan } from './phoneScanner'
import { insertText, setBox } from './typeInto'

/** ms between keys that no person keeps up */
const MACHINE_GAP = 50
/** UPC-A (EAN-13 is one longer): digits this long are a barcode even from a slow scanner */
const LONG = 12

type Box = HTMLInputElement | HTMLTextAreaElement
const replayed = new WeakSet<Event>()

export default function useFormScan() {
  useEffect(() => {
    let keys: KeyboardEvent[] = []
    let box: Box | null = null
    let held = false
    let before = '' // the box's text before the burst
    let caret = 0
    let slowest = 0
    let last = 0
    let timer = 0

    const isScan = (code: string, enter: boolean) => {
      const machine = slowest <= MACHINE_GAP
      if (!/^\d+$/.test(code)) return machine && /\d/.test(code) && code.length >= MIN_LEN
      // an HSN code has 8 digits too, so there a quick Enter proves nothing (`data-scan-strict`)
      return code.length >= (held || machine || (enter && !box?.hasAttribute('data-scan-strict')) ? MIN_LEN : LONG)
    }

    /** End of a burst: a scan, or give the held keys back. */
    const finish = (enter = false) => {
      clearTimeout(timer)
      const list = keys, code = list.map(e => e.key).join('')
      keys = []
      if (!list.length) return false
      if (isScan(code, enter)) {
        if (!held && box?.isConnected) setBox(box, before, caret)
        scannerSeen()
        giveScan(code)
        return true
      }
      if (!held) return false
      if (box) { if (box.isConnected) insertText(box, code) }
      else list.forEach(e => {
        const copy = new KeyboardEvent('keydown', { key: e.key, code: e.code, shiftKey: e.shiftKey, bubbles: true, cancelable: true })
        replayed.add(copy)
        ;(e.target instanceof Node && e.target.isConnected ? e.target : window).dispatchEvent(copy)
      })
      return false
    }

    const onKey = (e: KeyboardEvent) => {
      if (replayed.has(e) || e.key === 'Shift' || e.key === 'CapsLock') return // a scanner sends Shift before a capital
      const now = performance.now(), gap = now - last
      const fast = keys.length > 0 && gap < SCAN_GAP && (box ?? keys[0].target) === e.target
      if (e.key === 'Enter' && fast) {
        if (finish(true)) { e.preventDefault(); e.stopImmediatePropagation() }
        return
      }
      if (!/^[0-9A-Za-z-]$/.test(e.key) || e.ctrlKey || e.metaKey || e.altKey || e.repeat) { finish(); return }
      if (!fast) {
        finish() // a slow key: the earlier ones were typed by a person
        const el = e.target
        box = el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement ? el : null
        held = /\d/.test(e.key) && (!box || box.hasAttribute('data-scan-hold'))
        before = box?.value ?? ''
        caret = box?.selectionStart ?? before.length
        slowest = 0
      } else slowest = Math.max(slowest, gap)
      if (box && !held && keys.length >= 4 && slowest <= MACHINE_GAP) { setBox(box, before, caret); held = true }
      keys.push(e)
      last = now
      if (held) { e.preventDefault(); e.stopImmediatePropagation() }
      clearTimeout(timer)
      timer = window.setTimeout(() => finish(), SCAN_IDLE)
    }
    const onPress = () => { finish() } // held digits go back before a click acts (Save must see them)
    window.addEventListener('keydown', onKey, true)
    window.addEventListener('pointerdown', onPress, true)
    return () => { clearTimeout(timer); window.removeEventListener('keydown', onKey, true); window.removeEventListener('pointerdown', onPress, true) }
  }, [])
}
