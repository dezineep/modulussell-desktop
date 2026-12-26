// Shared bits for the 06 · Orders · Online pop-ups (05b / 05d / 05e).
import { useEffect, useRef, type ReactNode } from 'react'
import { FrameBox } from '../../../nav'
import '../../newbill/checkout/checkout.css' // .co-root line-height rounding (matches Figma text boxes)
import './online.css'

/** White pop-up card at its Figma frame position (inside a centred 1440 × frame-height FrameBox). */
export function OnlineModal({ left, top, width, label, children }: { left: number; top: number; width: number; label: string; children: ReactNode }) {
  return (
    <FrameBox>
      <div role="dialog" aria-modal="true" aria-label={label} style={{ left, top, width }}
        className="co-root pop-card pop-in absolute bg-surface flex flex-col gap-[24px] items-start overflow-clip p-[24px] rounded-[28px]">
        {children}
      </div>
    </FrameBox>
  )
}

/** Window keydown listener that always sees the latest handler. */
export function useKeys(handler: (e: KeyboardEvent) => void) {
  const ref = useRef(handler)
  ref.current = handler
  useEffect(() => {
    const h = (e: KeyboardEvent) => ref.current(e)
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [])
}

/** Figma "Separator" line under the pop-up header (1px #E4E4E4, zero layout height). */
export function Divider() {
  return <div className="relative h-0 w-full shrink-0"><div className="absolute inset-x-0 top-[-1px] h-px bg-neutral-200" /></div>
}
