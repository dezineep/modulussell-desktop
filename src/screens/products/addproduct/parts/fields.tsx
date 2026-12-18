// Shared Add-product form pieces (AP/Field, AP/Segmented, ₹/% switch, PG/Screen Header, table separator, chips).
// Owned by the Products agent; the stock/finish tabs import these too.
import Button from '../../../../components/ui/Button'
export { TextField, SelectField, UnitField, InlineInput } from '../../../../components/ui/Field'
import SharedCheckbox from '../../../../components/ui/Checkbox'
import type { ReactNode } from 'react'
import TabSwitcher from '../../../../components/ui/TabSwitcher'
import { SlidingPill, useSlidingPill } from '../../../../components/ui/SlidingPill'

export { imgArrowDown } from '../../../../components/ui/Field'

/** Row divider: dotted #E4E4E4, dash 8/8 (house rule, Figma 2499:15827). */
export function TableSeparator() {
  return <div className="h-px w-full shrink-0 bg-[repeating-linear-gradient(90deg,#e4e4e4_0_8px,transparent_8px_16px)]" />
}

/** PG/Screen Header — 20px title + 12px subtitle (tab titles). */
export function ScreenHeader({ title, subtitle, right }: { title: ReactNode; subtitle?: ReactNode; right?: ReactNode }) {
  return (
    <div className="flex gap-[24px] items-center w-full shrink-0">
      <div className="flex flex-1 flex-col gap-[4px] leading-[1.1] min-w-0">
        <p className="font-medium text-[20px] text-black tracking-[-0.4px]">{title}</p>
        {subtitle && <p className="font-normal text-[#777] text-[12px] tracking-[-0.24px]">{subtitle}</p>}
      </div>
      {right}
    </div>
  )
}

/** Field label: "Product Name *", "Category (Optional)". */
export function FieldLabel({ children, required, optional, hint }: { children: ReactNode; required?: boolean; optional?: boolean; hint?: ReactNode }) {
  return (
    <div className="flex gap-[4px] items-center leading-[1.2] whitespace-nowrap w-full">
      <p className="font-medium text-[#646464] text-[14px] tracking-[-0.24px]">
        {children}{required && <> <span className="text-[#e20013]">*</span></>}
      </p>
      {optional && <p className="font-normal text-[#aaa] text-[11px]">(Optional)</p>}
      {hint}
    </div>
  )
}




/** Segmented control — now the shared Tab switcher (Figma 2575:15254); kept for its options/width API. */
export function Segmented<T extends string>({ options, value, onChange, width }: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void; width: number }) {
  const labels = Object.fromEntries(options.map(o => [o.value, o.label])) as Record<T, string>
  return (
    <div className="shrink-0" style={{ width }}>
      <TabSwitcher tabs={options.map(o => o.value)} value={value} onChange={onChange} label={v => labels[v]} />
    </div>
  )
}

/** ₹ / % mini switch (pill track #efeef7, 36px knobs); the white knob slides. */
export function UnitSwitch({ value, onChange, h = 28 }: { value: '₹' | '%'; onChange: (v: '₹' | '%') => void; h?: number }) {
  const { track, box, animate } = useSlidingPill(value)
  return (
    <div ref={track} className="relative bg-[#efeef7] flex items-start p-[2px] rounded-[999px] shrink-0">
      <SlidingPill box={box} animate={animate} className="bg-white rounded-[999px] drop-shadow-[0px_1px_1.5px_rgba(38,31,142,0.18)]" />
      {(['₹', '%'] as const).map(u => (
        <button key={u} data-pill={u} onClick={() => onChange(u)} style={{ height: h }}
          className={`relative flex items-center justify-center rounded-[999px] w-[36px] font-medium leading-[1.2] text-[14px] transition-colors duration-200 ${u === value ? 'text-[#261f8e]' : 'text-[#8a8989]'}`}>
          {u}
        </button>
      ))}
    </div>
  )
}

/** Small rounded-8 chip ("up to 5 kg", "& above", "6% off"). */
export function MiniChip({ children, tone, lh = 'leading-[1.2]' }: { children: ReactNode; tone: 'navy' | 'green'; lh?: string }) {
  return (
    <div className={`flex items-start overflow-clip px-[8px] py-[4px] rounded-[8px] shrink-0 ${tone === 'navy' ? 'bg-[rgba(38,31,142,0.1)] text-[#261f8e]' : 'bg-[rgba(0,189,16,0.1)] text-[#01ae0f]'}`}>
      <p className={`font-medium ${lh} text-[12px] whitespace-nowrap`}>{children}</p>
    </div>
  )
}

/** Table header cell text (12px medium grey). */
export const HeadCell = ({ children, className = '' }: { children?: ReactNode; className?: string }) =>
  <p className={`font-medium text-[#8b8b8b] text-[12px] whitespace-nowrap ${className}`}>{children}</p>

const imgCbOff = '/figma/46e8aa6a-86aa-41c4-baec-94146b6e5793.svg'
const imgCbTick = '/figma/4c9491b2-18c3-4429-8ac4-064a04772ca4.svg'
const imgCbMinus = '/figma/7934e445-a7d8-4b4d-a4bf-af243e543ffb.svg'

/** Checkbox 18px (component scaled from 22: r≈4.9, mark ≈13px). */
export function Checkbox({ value, onChange }: { value: boolean | 'mixed'; onChange?: () => void }) {
  return <SharedCheckbox value={value} onChange={onChange} />
}

/** AP/Chip — h34 pill: default (white, #e4e4e4), selected (navy 10%), dashed ("+ Custom"). */
export function Chip({ children, selected, dashed, onClick }: { children: ReactNode; selected?: boolean; dashed?: boolean; onClick?: () => void }) {
  return (
    <button onClick={onClick}
      className={`press flex h-[34px] items-center px-[12px] py-[8px] rounded-[30px] shrink-0 font-medium leading-[1.1] text-[14px] whitespace-nowrap ${selected ? 'bg-[rgba(38,31,142,0.1)] text-[#261f8e]' : `bg-white border border-[#e4e4e4] text-[#424242] ${dashed ? 'border-dashed' : ''}`}`}>
      {children}
    </button>
  )
}

/** Small PG/Button (px20 py10, 14px) used in section headers. */
export function SmallButton({ children, variant = 'primary', onClick }: { children: ReactNode; variant?: 'primary' | 'secondary'; onClick?: () => void }) {
  return <Button size="md" variant={variant} onClick={onClick}>{children}</Button>
}

const imgTrash = '/icons/trash.svg'

/** ap-icon/trash (red by default; group inset 5.21% / 9.38%). Renders a button when clickable. */
export function TrashIcon({ size, src = imgTrash, onClick }: { size: number; src?: string; onClick?: () => void }) {
  const inner = <span className="absolute inset-[5.21%_9.38%]"><img alt="Delete" className="block size-full" src={src} /></span>
  return onClick
    ? <button onClick={onClick} className="relative shrink-0" style={{ width: size, height: size }}>{inner}</button>
    : <span className="relative shrink-0 block" style={{ width: size, height: size }}>{inner}</span>
}
