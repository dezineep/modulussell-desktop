// The one filter-chip row for the whole app — Figma 3948:88673 (All · With Discount).
// Selected: navy fill, white Medium 12px. Others: navy 5% fill, navy Regular 12px. No border, radius 15, gap 4.
export type ChipOption<F extends string> = F | { id: F; label: string }

export default function FilterChips<F extends string>({ options, value, onChange }: {
  options: readonly ChipOption<F>[]; value: F; onChange: (f: F) => void
}) {
  return (
    <div className="flex shrink-0 items-center gap-[4px]">
      {options.map(o => {
        const id = typeof o === 'string' ? o : o.id
        const label = typeof o === 'string' ? o : o.label
        const on = id === value
        return (
          <button key={id} type="button" aria-pressed={on} onClick={() => onChange(id)}
            className={`press flex shrink-0 items-center justify-center rounded-[15px] px-[16px] py-[8px] text-[12px] leading-[1.1] tracking-[-0.12px] whitespace-nowrap transition-colors duration-150 ${
              on ? 'bg-[#261f8e] font-medium text-white' : 'bg-[rgba(38,31,142,0.05)] font-normal text-[#261f8e] hover:bg-[rgba(38,31,142,0.1)]'}`}>
            {label}
          </button>
        )
      })}
    </div>
  )
}
