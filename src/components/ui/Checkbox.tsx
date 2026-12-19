// The one checkbox for the whole app — Figma Checkbox 3757:82523 (on) / 3757:82533 (off).
// 24×22 pill: off = white with 1px #d6d4d4 ring; on = navy fill with a white tick; mixed = navy with a white dash.
import type { MouseEvent } from 'react'

export type CheckValue = boolean | 'mixed'

export function CheckMark({ value, className = '' }: { value: CheckValue; className?: string }) {
  return (
    <span aria-hidden className={`flex h-[22px] w-[24px] shrink-0 items-center justify-center rounded-full border transition-colors duration-150 ${value ? 'border-[#261f8e] bg-[#261f8e]' : 'border-[#d6d4d4] bg-white'} ${className}`}>
      {value === 'mixed'
        ? <span className="check-in block h-[2px] w-[10px] rounded-full bg-white" />
        : value && <svg className="check-in" width="12" height="9" viewBox="0 0 12 9" fill="none"><path d="M1 4.5 4.3 7.8 11 1" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>}
    </span>
  )
}

/** `size` is kept for old callers; the mark is always the Figma 24×22. */
export default function Checkbox({ value, onChange }: { value: CheckValue; onChange?: () => void; size?: number }) {
  const click = (e: MouseEvent) => { e.stopPropagation(); onChange?.() }
  return (
    <button type="button" role="checkbox" aria-checked={value} onClick={click} className="flex shrink-0">
      <CheckMark value={value} />
    </button>
  )
}
