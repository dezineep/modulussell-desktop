// Shared Add-product form pieces (AP/Field, AP/Segmented, ₹/% switch, PG/Screen Header, table separator, chips).
// Owned by the Products agent; the stock/finish tabs import these too.
export { TextField, SelectField, UnitField } from '../../../../components/ui/Field'
import SharedCheckbox from '../../../../components/ui/Checkbox'
import type { ReactNode } from 'react'
import TabSwitcher from '../../../../components/ui/TabSwitcher'
import { SlidingPill, useSlidingPill } from '../../../../components/ui/SlidingPill'
import DottedLine from '../../../../components/ui/DottedLine'

/** Row divider: dotted #E4E4E4, dash 8/8 (house rule, Figma 2499:15827). */
export function TableSeparator() {
  return <DottedLine />
}

/** PG/Screen Header — 20px title + 12px subtitle (tab titles). */
export function ScreenHeader({ title, subtitle, right }: { title: ReactNode; subtitle?: ReactNode; right?: ReactNode }) {
  return (
    <div className="flex gap-[24px] items-center w-full shrink-0">
      <div className="flex flex-1 flex-col gap-[4px] leading-[1.1] min-w-0">
        <p className="font-medium text-heading-h2 text-ink tracking-[-0.4px]">{title}</p>
        {subtitle && <p className="font-normal text-tertiary text-body-small tracking-[-0.24px]">{subtitle}</p>}
      </div>
      {right}
    </div>
  )
}

/** Field label: "Product Name *", "Category (Optional)". */
export function FieldLabel({ children, required, optional, hint }: { children: ReactNode; required?: boolean; optional?: boolean; hint?: ReactNode }) {
  return (
    <div className="flex gap-[4px] items-center leading-[1.2] whitespace-nowrap w-full">
      <p className="font-medium text-secondary text-body-medium tracking-[-0.24px]">
        {children}{required && <> <span className="text-danger">*</span></>}
      </p>
      {optional && <p className="font-normal text-disabled text-caption-plus">(Optional)</p>}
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

/** Unit mini switch (pill track #efeef7, 36px knobs); the white knob slides. ₹ / % by default. */
export function UnitSwitch<T extends string = '₹' | '%'>({ value, onChange, h = 28, options = ['₹', '%'] as unknown as readonly T[], label }: {
  value: T; onChange: (v: T) => void; h?: number; options?: readonly T[]; label?: string
}) {
  const { track, box, animate } = useSlidingPill(value)
  return (
    <div ref={track} role="radiogroup" aria-label={label} className="relative bg-primary-70 flex items-start p-[2px] rounded-[999px] shrink-0">
      <SlidingPill box={box} animate={animate} className="bg-surface rounded-[999px] drop-shadow-[0px_1px_1.5px_--alpha(var(--color-brand)/18%)]" />
      {options.map(u => (
        <button key={u} type="button" role="radio" aria-checked={u === value} data-pill={u} onClick={() => onChange(u)} style={{ height: h }}
          className={`relative flex items-center justify-center rounded-[999px] w-[36px] font-medium leading-[1.2] text-body-medium transition-colors duration-200 ${u === value ? 'text-brand' : 'text-muted'}`}>
          {u}
        </button>
      ))}
    </div>
  )
}

/** Checkbox 18px (component scaled from 22: r≈4.9, mark ≈13px). */
export function Checkbox({ value, onChange }: { value: boolean | 'mixed'; onChange?: () => void }) {
  return <SharedCheckbox value={value} onChange={onChange} />
}

/** AP/Chip — h34 pill: default (white, #e4e4e4), selected (navy 10%), dashed ("+ Custom"). */
export function Chip({ children, selected, dashed, onClick }: { children: ReactNode; selected?: boolean; dashed?: boolean; onClick?: () => void }) {
  return (
    <button onClick={onClick}
      className={`press flex h-[34px] items-center px-[16px] py-[8px] rounded-[30px] shrink-0 font-medium leading-[1.1] text-body-medium whitespace-nowrap ${selected ? 'bg-brand/10 text-brand' : `bg-surface border border-default text-label ${dashed ? 'border-dashed' : ''}`}`}>
      {children}
    </button>
  )
}


