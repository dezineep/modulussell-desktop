// Same rules as the Android app's ScanGate. The camera reads a barcode many times a second and sometimes misreads it
// (a blurred code can give a wrong number whose check digit still fits). Each barcode goes through once, and only the real one.
// The same code counts again after it has been out of view for AWAY ms, so two equal packs are two scans.
const AWAY = 1200, GAP = 600
/** equal reads in a row a barcode needs; a number much like the one just scanned needs ALIKE of them */
const READS = 3, ALIKE = 10

/** Same length with at least half of the characters the same: more likely a misread than another product. */
const alike = (a: string, b: string) => a.length === b.length && [...a].filter((c, i) => c === b[i]).length * 2 >= a.length

export default function scanGate() {
  const seen = new Map<string, number>() // accepted codes still in view, and when they were last read
  let candidate = '', at = 0, reads = 0
  /** `sure`: the format corrects its own errors (QR, Data Matrix), so one read is enough */
  return (code: string, sure: boolean, now: number) => {
    seen.forEach((t, c) => { if (now - t >= AWAY) seen.delete(c) })
    if (seen.has(code)) { seen.set(code, now); candidate = ''; return false } // the real one is still there: anything in between was a misread
    reads = code === candidate && now - at < GAP ? reads + 1 : 1
    candidate = code; at = now
    if (!sure && reads < ([...seen.keys()].some(s => alike(s, code)) ? ALIKE : READS)) return false
    candidate = ''
    seen.set(code, now)
    return true
  }
}
