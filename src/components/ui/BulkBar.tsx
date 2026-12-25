// Selection bar shown when table rows are ticked — Figma "Selection bar · 3 selected" 5337:117854.
// An action with `k` (one letter) also runs on that key, and Esc clears the selection — not while typing or over a pop-up.
import BuyImg from './BuyImg'
import { useEffect, useRef } from 'react'
import Kbd from './Kbd'
import Rolling from './Rolling'
import { Fade } from './SelectMotion'
import { macKeys } from '../platform'

export type BulkActionDef = { label: string; icon: string; danger?: boolean; /** the icon keeps its own colour (BUY) */ brand?: boolean; onClick: () => void; k?: string }

function BulkAction({ label, icon, danger, brand, onClick, k, caps }: BulkActionDef & { caps: string }) {
  return (
    <button type="button" onClick={onClick}
      className="press flex shrink-0 items-center gap-[4px] rounded-[20px] border border-[#c4c4c4] bg-white px-[16px] py-[8px] hover:border-[#261f8e]/40">
      <span className={`flex items-center gap-[4px] whitespace-nowrap @max-[900px]:[&>:first-child]:hidden text-[12px] font-medium leading-[normal] ${danger ? 'text-[#f20004]' : 'text-[#636363]'}`}>
        {brand ? <BuyImg className="block size-[16px]" src={icon} />
          : <span aria-hidden className="block size-[16px] shrink-0 bg-current" style={{ mask: `url("${icon}") center / contain no-repeat` }} />}
        {label}
      </span>
      {k && <span data-kbd className={`ml-[4px] flex ${caps}`}><Kbd>{k}</Kbd></span>}
    </button>
  )
}

/** Only what is ticked: "4 orders selected" (`noun` is singular: order, bill, product, customer).
 *  Pass `total` + `onSelectAll` to show "Select all N" (Ctrl A) beside the count; the screen owns the Ctrl A key. */
export default function BulkBar({ noun, count, onClear, actions, total, onSelectAll }: {
  noun: string; count: number; onClear: () => void; actions: BulkActionDef[]; total?: number; onSelectAll?: () => void
}) {
  const root = useRef<HTMLDivElement>(null)
  const caps = actions.length > 5 ? '@max-[1490px]:hidden' : '@max-[1300px]:hidden' // key caps show only where the row has room for them
  const ref = useRef({ onClear, actions })
  ref.current = { onClear, actions }
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (root.current?.closest('[inert]')) return // sliding away
      const el = e.target instanceof HTMLElement ? e.target : null
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || el?.closest('input, textarea') || document.querySelector('[aria-modal], [data-overlay]')) return
      if (e.key === 'Escape') { e.preventDefault(); ref.current.onClear(); return }
      const a = ref.current.actions.find(
        x => x.k && (x.k.toLowerCase() === e.key.toLowerCase() || (x.k === 'Delete' && e.key === 'Backspace')),
      )
      if (a) { e.preventDefault(); a.onClick() }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  return (
    <div ref={root} className="@container -mb-[7px] w-full shrink-0">{/* 7px taller than the filter chips it replaces: the list below stays where it is */}
      {/* no room: key caps go first, then icons, then the pills take a second line */}
      <div className="flex w-full flex-wrap items-center gap-[8px]">
      <button type="button" onClick={onClear} aria-label="Clear selection"
        className="press flex shrink-0 items-center rounded-[50px] border border-[#c4c4c4] px-[16px] py-[8px] hover:border-[#261f8e]/40">
        <img alt="" className="block size-[18px]" src="/icons/close.svg" />
        <span data-kbd className={`ml-[8px] flex ${caps}`}><Kbd>Esc</Kbd></span>
      </button>
      <div className="whitespace-nowrap text-[14px] font-medium leading-[normal] text-[#424242]">
        <Rolling>{`${count} ${noun}${count === 1 ? '' : 's'} selected`}</Rolling>
      </div>
      {onSelectAll && total != null && (
        <Fade show={count < total}><button type="button" onClick={onSelectAll}
          className="press flex shrink-0 items-center gap-[8px] rounded-[20px] px-[16px] py-[8px] text-[12px] font-medium leading-[normal] text-[#261f8e] hover:bg-[rgba(38,31,142,0.06)]">
          Select all {total}
          <span data-kbd className={`flex gap-[4px] ${caps}`}><Kbd>{macKeys('Ctrl')}</Kbd><Kbd>A</Kbd></span>
        </button></Fade>
      )}
      <div className="min-w-px flex-1" />
      {/* destructive actions always come first, left of the others */}
      {[...actions.filter(a => a.danger), ...actions.filter(a => !a.danger)].map(a => <BulkAction key={a.label} caps={caps} {...a} />)}
      </div>
    </div>
  )
}
