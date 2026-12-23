// The one motion for ticking rows (every list): the filter row and the selection bar trade places, and what only one of them needs fades.
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'

const EASE = 'cubic-bezier(.3,.7,.2,1)', MS = 260

/** `children` is the row for this moment: the selection bar while `on`, the filters otherwise. The old row slides out as the new one
 *  slides in, and the height glides between the two, so the list under it never jumps. */
export function SelectSwap({ on, children }: { on: boolean; children: ReactNode }) {
  const now = on ? 'selection' : 'filters'
  const [shown, setShown] = useState([now])
  const rows = useRef<Record<string, ReactNode>>({}) // the leaving row stays as it last looked
  rows.current[now] = children
  const box = useRef<HTMLDivElement>(null), height = useRef(0), was = useRef(now)
  const layers = [...new Set([now, ...shown])]
  useLayoutEffect(() => {
    const el = box.current!, to = el.offsetHeight
    if (was.current !== now && height.current !== to && !matchMedia('(prefers-reduced-motion: reduce)').matches)
      el.animate([{ height: `${height.current}px` }, { height: `${to}px` }], { duration: MS, easing: EASE })
    was.current = now
    height.current = to
  })
  useEffect(() => {
    const t = setTimeout(() => setShown([now]), MS)
    return () => clearTimeout(t)
  }, [now])
  return (
    <div ref={box} className="relative w-full shrink-0">
      {layers.map(k => (
        <div key={k} ref={el => { if (el) el.inert = k !== now }}
          className={`w-full ${k !== now ? 'swap-out absolute inset-x-0 top-0' : layers.length > 1 ? 'swap-in' : ''}`}>{rows.current[k]}</div>
      ))}
    </div>
  )
}

/** Fades in place and keeps its room, so nothing beside it moves. Hidden, it can't be clicked or reached with the keyboard. */
export function Fade({ show, children, className = '' }: { show: boolean; children: ReactNode; className?: string }) {
  return (
    <span ref={el => { if (el) el.inert = !show }}
      className={`flex transition-[opacity,scale] duration-200 ease-out motion-reduce:transition-none ${show ? '' : 'scale-90 opacity-0'} ${className}`}>{children}</span>
  )
}

/** A tick-box column that slides open and shut (`gap` = the row's gap, given back while shut). */
export function TickColumn({ open, gap, children }: { open: boolean; gap: number; children: ReactNode }) {
  return (
    <span ref={el => { if (el) el.inert = !open }} style={open ? undefined : { marginRight: -gap }}
      className={`grid shrink-0 transition-[grid-template-columns,margin,opacity] duration-300 ease-[cubic-bezier(.3,.7,.2,1)] motion-reduce:transition-none ${open ? 'grid-cols-[1fr]' : 'grid-cols-[0fr] opacity-0'}`}>
      <span className="flex min-w-0 overflow-hidden">{children}</span>
    </span>
  )
}
