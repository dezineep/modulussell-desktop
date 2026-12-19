// Selection bar shown when table rows are ticked — Figma "Selection bar · 3 selected" 5337:117854.
// An action with `k` (one letter) also runs on that key, and Esc clears the selection — not while typing or over a pop-up.
import { useEffect, useRef } from 'react'
import Kbd from './Kbd'

export type BulkActionDef = { label: string; icon: string; danger?: boolean; onClick: () => void; k?: string }

function BulkAction({ label, icon, danger, onClick, k }: BulkActionDef) {
  return (
    <button type="button" onClick={onClick}
      className="press flex shrink-0 items-center gap-[4px] rounded-[20px] border border-[#e5e5e5] bg-white px-[16px] py-[8px] hover:border-[#261f8e]/40">
      <img alt="" className="block size-[16px]" src={icon} />
      <span className={`whitespace-nowrap text-[12px] font-medium leading-[normal] ${danger ? 'text-[#f20004]' : 'text-[#636363]'}`}>{label}</span>
      {k && <span data-kbd className="ml-[4px] flex"><Kbd>{k}</Kbd></span>}
    </button>
  )
}

/** `total` is the first line ("25 Products"), then "N selected". */
export default function BulkBar({ total, count, onClear, actions }: { total: string; count: number; onClear: () => void; actions: BulkActionDef[] }) {
  const ref = useRef({ onClear, actions })
  ref.current = { onClear, actions }
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target instanceof HTMLElement ? e.target : null
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || el?.closest('input, textarea') || document.querySelector('[aria-modal], [data-overlay]')) return
      if (e.key === 'Escape') { e.preventDefault(); ref.current.onClear(); return }
      const a = ref.current.actions.find(x => x.k && x.k.toLowerCase() === e.key.toLowerCase())
      if (a) { e.preventDefault(); a.onClick() }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  return (
    <div className="flex w-full shrink-0 items-center gap-[8px] animate-[fadeIn_160ms_ease-out]">
      <button type="button" onClick={onClear} aria-label="Clear selection"
        className="press flex shrink-0 items-center rounded-[50px] border border-[#e5e5e5] px-[16px] py-[8px] hover:border-[#261f8e]/40">
        <img alt="" className="block size-[18px]" src="/icons/close.svg" />
        <span data-kbd className="ml-[8px] flex"><Kbd>Esc</Kbd></span>
      </button>
      <div className="whitespace-nowrap text-[12px] font-medium leading-[normal] text-[#424242]">
        <p>{total}</p>
        <p>{count} selected</p>
      </div>
      <div className="min-w-px flex-1" />
      {actions.map(a => <BulkAction key={a.label} {...a} />)}
    </div>
  )
}
