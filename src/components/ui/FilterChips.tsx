// The one filter-chip row for the whole app — Figma 3948:88673 (All · With Discount).
// Selected: navy fill, white Medium 12px. Others: navy 5% fill, navy Regular 12px. No border, radius 15, gap 8 (owner, 22 Dec).
import { useEffect, useRef } from 'react'
import { melt } from './fade'

type ChipOption<F extends string> = F | { id: F; label: string }

export default function FilterChips<F extends string>({ options, value, onChange, onPoint, wrap, still, after }: {
  options: readonly ChipOption<F>[]
  /** one id, or a list when several can be on (multi-select) */ value: F | readonly F[]; onChange: (f: F) => void
  /** the mouse is over a chip: get what it needs ready */ onPoint?: (f: F) => void
  /** wrap onto more lines instead of scrolling sideways */ wrap?: boolean
  /** the chips fill in a value: no list behind them changes, so nothing needs to melt over */ still?: boolean
  /** extra chip-sized control after the options (e.g. Add detail) */ after?: React.ReactNode
}) {
  // a chip picked by keyboard (Alt [ ]) scrolls into view inside a sideways-scrolling row
  const row = useRef<HTMLDivElement>(null)
  useEffect(() => { row.current?.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' }) }, [value])
  return (
    <div ref={row} className={`flex shrink-0 items-center gap-[8px] ${wrap ? 'flex-wrap' : ''}`}>
      {options.map(o => {
        const id = typeof o === 'string' ? o : o.id
        const label = typeof o === 'string' ? o : o.label
        const on = Array.isArray(value) ? value.includes(id) : id === value
        return (
          <button key={id} type="button" aria-pressed={on} onClick={() => (still ? onChange(id) : melt(() => onChange(id)))} onPointerEnter={onPoint && (() => onPoint(id))}
            className={`press flex shrink-0 items-center justify-center rounded-[15px] px-[16px] py-[8px] text-[12px] leading-[1.1] tracking-[-0.12px] whitespace-nowrap transition-colors duration-150 ${
              on ? 'bg-[#261f8e] font-medium text-white' : 'bg-[rgba(38,31,142,0.05)] font-normal text-[#261f8e] hover:bg-[rgba(38,31,142,0.1)]'}`}>
            {label}
          </button>
        )
      })}
      {after}
    </div>
  )
}
