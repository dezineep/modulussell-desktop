// Sliding selection pill shared by every switcher (TabSwitcher, list/grid view, unit switches) and the Sidebar.
// Mark each option with data-pill="<value>"; the pill measures the selected option and glides to it.
// `memory` remembers the last value across remounts (a route change remounts the Sidebar, an Orders tab change
// remounts its toolbar), so the pill slides from where it was instead of appearing in place.
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'

type Box = { x: number; y: number; w: number; h: number }
const lastValue = new Map<string, string>()
const EASE = 'cubic-bezier(.3,.7,.2,1)'
const PILL_MS = 280

export function useSlidingPill<E extends HTMLElement = HTMLDivElement>(value: string, memory?: string) {
  const track = useRef<E>(null)
  const [box, setBox] = useState<Box | null>(null)
  const [animate, setAnimate] = useState(false)
  const current = useRef(value)
  current.current = value
  const ready = useRef(false)
  // read once at first render — effects may run twice (StrictMode), after this instance already saved its value
  const [prev] = useState(() => (memory ? lastValue.get(memory) : undefined))

  /** Box of option `v`, in the track's own (unscaled) coordinates — works inside the scaled Stage / FrameBox. */
  const boxOf = (v: string): Box | null => {
    const t = track.current
    const el = t?.querySelector<HTMLElement>(`[data-pill="${CSS.escape(v)}"]`)
    if (!t || !el) return null
    const tr = t.getBoundingClientRect(), r = el.getBoundingClientRect()
    // offsetWidth/Height are whole numbers: scale by the longer side, or the pill drifts further off with every row of a long list
    const s = (t.offsetHeight > t.offsetWidth ? tr.height / t.offsetHeight : tr.width / t.offsetWidth) || 1
    return { x: (r.left - tr.left) / s - t.clientLeft, y: (r.top - tr.top) / s - t.clientTop, w: r.width / s, h: r.height / s }
  }

  // mount: start at the remembered option, then glide to the current one
  useLayoutEffect(() => {
    const from = prev !== undefined && prev !== value && boxOf(prev) ? prev : value
    setBox(boxOf(from))
    let r2 = 0
    const r1 = requestAnimationFrame(() => {
      r2 = requestAnimationFrame(() => { ready.current = true; setAnimate(true); setBox(boxOf(current.current)) })
    })
    const remeasure = () => { if (ready.current) setBox(boxOf(current.current)) }
    const ro = new ResizeObserver(remeasure)
    const t = track.current
    if (t) ro.observe(t)
    t?.querySelectorAll('[data-pill]').forEach(el => ro.observe(el)) // a word of another length (language, font) moves its neighbours
    t?.addEventListener('scroll', remeasure, true)
    return () => { cancelAnimationFrame(r1); cancelAnimationFrame(r2); ro.disconnect(); t?.removeEventListener('scroll', remeasure, true) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useLayoutEffect(() => { if (ready.current) setBox(boxOf(value)) }, [value]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (memory) lastValue.set(memory, value) }, [memory, value])

  return { track, box, animate }
}

/** The pill itself — put it first inside the (position: relative) track; options need `relative` to sit above it. */
export function SlidingPill({ box, animate, className = '', style }: { box: Box | null; animate: boolean; className?: string; style?: CSSProperties }) {
  return (
    <span aria-hidden className={`absolute left-0 top-0 pointer-events-none ${className}`}
      style={{
        ...style,
        width: box?.w ?? 0, height: box?.h ?? 0, opacity: box ? 1 : 0,
        transform: box ? `translate(${box.x}px, ${box.y}px)` : undefined,
        transition: animate
          ? `transform ${PILL_MS}ms ${EASE}, width ${PILL_MS}ms ${EASE}, height ${PILL_MS}ms ${EASE}, background-color 200ms ease`
          : 'none',
      }} />
  )
}
