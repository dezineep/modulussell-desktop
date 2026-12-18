// Selection bar shown when table rows are ticked — Figma "Selection bar · 3 selected" 5337:117854.
export type BulkActionDef = { label: string; icon: string; danger?: boolean; onClick: () => void }

export function BulkAction({ label, icon, danger, onClick }: BulkActionDef) {
  return (
    <button type="button" onClick={onClick}
      className="press flex shrink-0 items-center gap-[4px] rounded-[20px] border border-[#e5e5e5] bg-white px-[16px] py-[8px] hover:border-[#261f8e]/40">
      <img alt="" className="block size-[16px]" src={icon} />
      <span className={`whitespace-nowrap text-[12px] font-medium leading-[normal] ${danger ? 'text-[#f20004]' : 'text-[#636363]'}`}>{label}</span>
    </button>
  )
}

/** `total` is the first line ("25 Products"), then "N selected". */
export default function BulkBar({ total, count, onClear, actions }: { total: string; count: number; onClear: () => void; actions: BulkActionDef[] }) {
  return (
    <div className="flex w-full shrink-0 items-center gap-[8px] animate-[fadeIn_160ms_ease-out]">
      <button type="button" onClick={onClear} aria-label="Clear selection"
        className="press flex shrink-0 items-center rounded-[50px] border border-[#e5e5e5] px-[16px] py-[8px] hover:border-[#261f8e]/40">
        <img alt="" className="block size-[18px]" src="/icons/close.svg" />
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
