// Tab switcher (Figma 2575:15254) — lavender track #e7e6f1, r30, p4 gap4; selected tab is a white pill with navy text.
// The white pill slides between tabs. Pass `memory` when the switcher remounts on change (e.g. Orders tabs).
import type { ReactNode } from 'react'
import { SlidingPill, useSlidingPill } from './SlidingPill'

type Props<T extends string> = {
  tabs: readonly T[]
  value: T
  onChange: (t: T) => void
  /** optional display text per tab (defaults to the tab value) */
  label?: (t: T) => ReactNode
  className?: string
  /** remember the last tab across remounts so the pill still slides */
  memory?: string
}

export default function TabSwitcher<T extends string>({ tabs, value, onChange, label = t => t, className = 'w-full', memory }: Props<T>) {
  const { track, box, animate } = useSlidingPill(value, memory)
  return (
    <div ref={track} role="tablist" className={`relative bg-brand-soft flex gap-[4px] items-start p-[4px] rounded-[30px] shrink-0 ${className}`}>
      <SlidingPill box={box} animate={animate} className="bg-surface rounded-[30px]" />
      {tabs.map(t => {
        const on = t === value // outline-none: no browser focus ring, the white pill already shows the picked tab
        return (
          <button key={t} role="tab" aria-selected={on} data-pill={t} onClick={() => onChange(t)}
            onKeyDown={e => {
              // ← → on a focused tab move to the neighbour tab, like a native tablist
              const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
              const n = tabs[tabs.indexOf(t) + d]
              if (!d || n == null) return
              e.preventDefault(); onChange(n)
              ;(e.currentTarget.parentElement?.querySelector(`[data-pill="${n}"]`) as HTMLElement | null)?.focus()
            }}
            className={`relative outline-none flex flex-[1_0_0] h-[36px] items-center justify-center min-w-px px-[16px] rounded-[30px] transition-colors duration-200 ${on ? '' : 'hover:bg-white/50'}`}>
            <span className={`font-medium leading-[1.1] text-body-medium text-center tracking-[-0.16px] whitespace-nowrap transition-colors duration-200 ${on ? 'text-brand' : 'text-placeholder'}`}>{label(t)}</span>
          </button>
        )
      })}
    </div>
  )
}
