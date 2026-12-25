// Shared pricing pieces for every "add product" surface (main Add Product flow + onboarding first product),
// so MRP, unit, cost and stock always look and behave the same.
import { type ReactNode } from 'react'
import SelectMenu from '../../../../components/ui/SelectMenu'
import { UNITS, type Unit } from '../../../../data/units'
import { FieldLabel, TextField } from './fields'

export const PLACEHOLDER = 'placeholder:text-placeholder!'
const money = (v: string) => v.replace(/[^0-9.]/g, '')

export function Rupee({ filled, muted }: { filled?: boolean; muted?: boolean }) {
  return <span className={`font-normal leading-[1.2] text-body-large shrink-0 ${muted ? 'text-disabled' : filled ? 'text-brand' : 'text-placeholder'}`}>₹</span>
}

export function UnitSuffix({ unit, muted }: { unit: string; muted?: boolean }) {
  return <span className={`font-normal leading-[1.2] text-body-small-plus shrink-0 ${muted ? 'text-disabled' : 'text-muted'}`}>/{unit.toLowerCase()}</span>
}

export function Helper({ children, danger }: { children: ReactNode; danger?: boolean }) {
  return <p className={`fade font-normal leading-[normal] text-body-small ${danger ? 'text-danger' : 'text-secondary'}`}>{children}</p>
}

/** "Primary Unit" dropdown (124px) that sits beside MRP / Rate. */
export function UnitSelect({ value, onChange }: { value: string; onChange: (u: Unit) => void }) {
  return (
    <div className="flex flex-col gap-[4px] w-[124px] shrink-0">
      <FieldLabel required>Primary Unit</FieldLabel>
      <SelectMenu muted label="Primary Unit" prefix="/ " value={value as Unit} options={UNITS} onChange={onChange} />
    </div>
  )
}

/** MRP / Rate field + Primary Unit dropdown, side by side. */
export function MrpUnitRow({ mrp, unit, onMrp, onUnit }: { mrp: string; unit: string; onMrp: (v: string) => void; onUnit: (u: Unit) => void }) {
  return (
    <div className="flex gap-[8px] items-start w-full relative">
      <div className="flex flex-1 flex-col gap-[4px] min-w-0">
        <FieldLabel required>MRP / Rate</FieldLabel>
        <TextField value={mrp} onChange={v => onMrp(money(v))} prefix={<Rupee filled={!!mrp} />} placeholder="Enter MRP" inputClass={PLACEHOLDER} inputProps={{ inputMode: 'decimal', 'aria-label': 'MRP' }} />
      </div>
      <UnitSelect value={unit} onChange={onUnit} />
    </div>
  )
}

/** Purchase price with the "more than MRP" warning. */
export function CostField({ value, mrp, unit, onChange }: { value: string; mrp: string; unit: string; onChange: (v: string) => void }) {
  const over = Number(value) > 0 && Number(mrp) > 0 && Number(value) > Number(mrp)
  return (
    <div className="flex flex-1 flex-col gap-[4px] min-w-0">
      <FieldLabel>Purchase Price</FieldLabel>
      <TextField value={value} onChange={v => onChange(money(v))} prefix={<Rupee filled={!!value} />} placeholder="Enter cost" suffix={<UnitSuffix unit={unit} />}
        className={over ? 'border-[1.5px] border-danger!' : ''} inputClass={PLACEHOLDER} inputProps={{ inputMode: 'decimal', 'aria-label': 'Purchase price' }} />
      {over && <Helper danger>More than MRP (₹{Number(mrp).toLocaleString('en-IN')})</Helper>}
    </div>
  )
}
