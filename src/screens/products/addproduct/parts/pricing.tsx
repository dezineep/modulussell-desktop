// Shared pricing pieces for every "add product" surface (main Add Product flow + onboarding first product),
// so MRP, unit, cost and stock always look and behave the same.
import { useState, type ReactNode } from 'react'
import { FieldLabel, SelectField, TextField } from './fields'

export const UNITS = ['Piece', 'Kg', 'Litre', 'Pack'] as const
export type Unit = (typeof UNITS)[number]
export const PLACEHOLDER = 'placeholder:text-[#8c8c8c]!'
const money = (v: string) => v.replace(/[^0-9.]/g, '')

export function Rupee({ filled, muted }: { filled?: boolean; muted?: boolean }) {
  return <span className={`font-normal leading-[1.2] text-[16px] shrink-0 ${muted ? 'text-[#aaa]' : filled ? 'text-[#261f8e]' : 'text-[#8c8c8c]'}`}>₹</span>
}

export function UnitSuffix({ unit, muted }: { unit: string; muted?: boolean }) {
  return <span className={`font-normal leading-[1.2] text-[13px] shrink-0 ${muted ? 'text-[#aaa]' : 'text-[#8a8989]'}`}>/{unit.toLowerCase()}</span>
}

export function Helper({ children, danger }: { children: ReactNode; danger?: boolean }) {
  return <p className={`fade font-normal leading-[normal] text-[12px] ${danger ? 'text-[#e20013]' : 'text-[#646464]'}`}>{children}</p>
}

/** "Primary Unit" dropdown (124px) that sits beside MRP / Rate. */
export function UnitSelect({ value, onChange }: { value: string; onChange: (u: Unit) => void }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="flex flex-col gap-[4px] w-[124px] shrink-0 relative">
      <FieldLabel required>Primary Unit</FieldLabel>
      <SelectField value={`/ ${value}`} muted onClick={() => setOpen(o => !o)} />
      {open && (
        <>
          <div className="fixed inset-0 z-20" onClick={() => setOpen(false)} />
          <div className="pop-in absolute right-0 top-[calc(100%+4px)] z-30 bg-white border border-[#e4e4e4] rounded-[16px] p-[4px] w-full drop-shadow-[0_6px_18px_rgba(0,0,0,0.08)]">
            {UNITS.map(u => (
              <button key={u} type="button" onClick={() => { onChange(u); setOpen(false) }}
                className={`w-full text-left px-[16px] py-[8px] rounded-[12px] text-[14px] leading-[1.2] ${value === u ? 'bg-[rgba(38,31,142,0.08)] text-[#261f8e]' : 'text-[#2b2b2b] hover:bg-[rgba(38,31,142,0.04)]'}`}>
                / {u}
              </button>
            ))}
          </div>
        </>
      )}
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
        className={over ? 'border-[1.5px] border-[#e20013] focus-within:border-[#e20013]' : ''} inputClass={PLACEHOLDER} inputProps={{ inputMode: 'decimal', 'aria-label': 'Purchase price' }} />
      {over && <Helper danger>More than MRP (₹{Number(mrp).toLocaleString('en-IN')})</Helper>}
    </div>
  )
}
