// Numbers that count smoothly to their new value instead of jumping (Home graph, Reports).
import { useEffect, useRef, useState } from 'react'

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/** Tween an array of numbers toward `target` (easeOutCubic, 550ms). */
export function useTween(target: number[], ms = 550) {
  const [v, setV] = useState(target)
  const from = useRef(target)
  const cur = useRef(target)
  useEffect(() => {
    // a different number of points (7 days → 30 days): stretch the old ones over the new count, so a curve glides too
    const old = cur.current
    from.current = old.length === target.length ? old : target.map((_, i) => old[Math.round((i / Math.max(1, target.length - 1)) * (old.length - 1))] ?? 0)
    const t0 = performance.now()
    let raf = 0
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / (calm() ? 1 : ms)), e = 1 - (1 - p) ** 3
      const next = target.map((x, i) => from.current[i] + (x - from.current[i]) * e)
      cur.current = next
      setV(next)
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [target.join()]) // eslint-disable-line react-hooks/exhaustive-deps
  return v
}

/** Text with one whole number in it ("₹25,480", "−₹15,438", "44"): when it changes, the number counts to the new one.
 *  Any other text is shown as it is. */
export default function Rolling({ children }: { children: string }) {
  const m = children.match(/^(−?)(\D*)([\d,]+)(\D*)$/)
  const [v] = useTween([m ? Number(m[3].replace(/,/g, '')) * (m[1] ? -1 : 1) : 0], 320)
  if (!m) return <>{children}</>
  const n = Math.round(v)
  return <span className="tabular-nums">{n < 0 ? '−' : ''}{m[2]}{Math.abs(n).toLocaleString('en-IN')}{m[4]}</span>
}
