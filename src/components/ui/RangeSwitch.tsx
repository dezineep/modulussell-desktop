// Range switch "Today · 1 Week · 1 Month" (Figma "Date Range Container"): white pill, #eae9f4 border, the lavender
// selection pill slides between options. The options share any spare width, so short words in another language leave no empty end. Used by Home's earnings card and the Expenses summary.
import { SlidingPill, useSlidingPill } from './SlidingPill'

export default function RangeSwitch<T extends string>({ options, value, onChange, className = '' }: {
  options: readonly T[]; value: T; onChange: (v: T) => void; className?: string
}) {
  const pill = useSlidingPill(value)
  return (
    <div ref={pill.track} className={`relative bg-white border border-[#eae9f4] border-solid flex items-center rounded-[31px] shrink-0 ${className}`}>
      <SlidingPill box={pill.box} animate={pill.animate} className="bg-[rgba(38,31,142,0.1)] rounded-[30px]" />
      {options.map(r => (
        <button key={r} data-pill={r} onClick={() => onChange(r)} className="relative flex flex-auto items-center justify-center px-[12px] py-[4px] rounded-[30px]">
          <p className={`font-medium leading-[normal] text-[12px] tracking-[-0.12px] whitespace-nowrap transition-colors duration-200 ${r === value ? 'text-[#261f8e]' : 'text-[#8d8d8d]'}`}>{r}</p>
        </button>
      ))}
    </div>
  )
}
