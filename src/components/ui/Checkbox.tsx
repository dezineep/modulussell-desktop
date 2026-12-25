// The one checkbox for the whole app — Figma Checkbox 3757:82523 (on) / 3757:82533 (off).
// 24×22 pill: off = white with 1px #d6d4d4 ring; on = navy fill with a white tick; mixed = navy with a white dash.
import type { MouseEvent } from 'react'

export type CheckValue = boolean | 'mixed'

function CheckMark({ value, className = '' }: { value: CheckValue; className?: string }) {
  return (
    <span aria-hidden className={`flex h-[22px] w-[24px] shrink-0 items-center justify-center rounded-full border transition-colors duration-150 group-focus-visible/check:border-brand ${value ? 'border-brand bg-brand group-focus-visible/check:shadow-[inset_0_0_0_1px_var(--color-white)]' : 'border-neutral-280 bg-surface group-focus-visible/check:shadow-[inset_0_0_0_1px_var(--color-brand)]'} ${className}`}>
      <svg width="12" height="9" viewBox="0 0 12 9" fill="none" stroke="var(--color-white)" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"
        className={`transition-[opacity,scale] duration-150 ease-out ${value ? '' : 'scale-50 opacity-0'}`}>
        <path d={value === 'mixed' ? 'M1.8 4.5 5 4.5 10.2 4.5' : 'M1 4.5 4.3 7.8 11 1'} className="transition-[d] duration-150" />
      </svg>
    </span>
  )
}

/** `size` is kept for old callers; the mark is always the Figma 24×22. */
export default function Checkbox({ value, onChange }: { value: CheckValue; onChange?: () => void; size?: number }) {
  const click = (e: MouseEvent) => { e.stopPropagation(); onChange?.() }
  // the focus ring is drawn inside the mark: an outline around it gets cut off at the edge of a scrolling list
  return (
    <button type="button" role="checkbox" aria-checked={value} onClick={click} className="group/check flex shrink-0 outline-none!">
      <CheckMark value={value} />
    </button>
  )
}
