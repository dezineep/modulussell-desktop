// Regular discount (Figma 2a, 2c, 2d, 2e): one discount on MRP, a price-after box, and the per-variant table.
import { useState } from 'react'
import { FieldLabel, TextField, UnitSwitch } from '../parts/fields'
import type { AddProductDraft } from '../addProductState'
import { getMrps, pctRange, priceAfter, rupee, rupeeRange, savingPct } from './shared'
import VariantDiscountCard from './VariantDiscountCard'

export default function RegularDiscount({ draft, onChange }: {
  draft: AddProductDraft
  onChange: (patch: Partial<AddProductDraft>) => void
}) {
  const [open, setOpen] = useState(false)
  const { hasVariants, hasMrp, minMrp, lowestVar, mrpOf } = getMrps(draft)
  const unit = draft.regularUnit
  const val = Number(draft.regularDiscount) || 0
  const error = (unit === '₹' && hasMrp && val > minMrp) || (unit === '%' && val > 100)

  // Each variant's own discount (an override, or the common one).
  const discOf = (id: string) => draft.variantDiscounts[id] ?? draft.regularDiscount
  const priced = hasVariants ? draft.variants.filter(v => mrpOf(v) > 0) : []
  const after = hasVariants
    ? priced.map(v => priceAfter(mrpOf(v), discOf(v.id), unit))
    : [priceAfter(minMrp, draft.regularDiscount, unit)]
  const saves = hasVariants
    ? priced.map(v => savingPct(mrpOf(v), discOf(v.id), unit))
    : [savingPct(minMrp, draft.regularDiscount, unit)]

  return (
    <div className="flex flex-col gap-[16px] w-full">
      <div className="flex flex-wrap gap-x-[8px] gap-y-[4px] font-normal leading-[1.2] text-muted text-body-small">
        <p>
          {!hasVariants
            ? 'Same discount for every customer, whatever quantity they buy.'
            : `Applies to all ${draft.variants.length} variants. ${open ? 'Change any variant below.' : 'To give a variant a different discount, open Discount per variant.'}`}
        </p>
        <p>Leave empty to sell at MRP.</p>
      </div>

      {/* Figma gap 20 → 24 (spacing scale) */}
      <div className="flex gap-[24px] items-end w-full">
        <div className="flex flex-1 flex-col gap-[4px] min-w-0">
          <FieldLabel>Discount</FieldLabel>
          <TextField
            value={draft.regularDiscount}
            onChange={v => onChange({ regularDiscount: v.replace(/[^0-9.]/g, '') })}
            prefix={unit === '₹' ? '₹' : undefined}
            className={`border-[1.5px]! pl-[16px]! pr-[8px]! py-[8px]! transition-colors ${
              error ? 'border-danger-590! focus-within:border-danger-590!' : ''
            }`}
            suffix={
              <div className="flex gap-[8px] items-center shrink-0">
                <span className="font-normal leading-[1.2] text-muted text-body-small-plus whitespace-nowrap">{unit === '%' ? '% off' : 'off'}</span>
                <UnitSwitch value={unit} h={30} onChange={u => onChange({ regularUnit: u })} />
              </div>
            }
          />
          {error && (
            <p className="row-in font-normal text-danger-590 text-body-small whitespace-nowrap">
              {hasVariants && lowestVar
                ? `More than lowest MRP (${rupee(minMrp)} · ${lowestVar.attrs.join(' / ')})`
                : unit === '%' ? 'Discount can’t be more than 100%' : `More than MRP (${rupee(minMrp)})`}
            </p>
          )}
        </div>

        {!error && hasMrp && (
          <div className="row-in bg-success/6 flex gap-[8px] items-center leading-[1.2] p-[16px] rounded-[20px] shrink-0 whitespace-nowrap">
            <p className="font-normal text-secondary text-body-medium">Price after discount</p>
            <div className="flex gap-[6px] items-baseline">
              <p className="font-semibold text-heading-h2 text-ink">{rupeeRange(Math.min(...after), Math.max(...after))}</p>
              {val > 0 && <p className="font-medium text-success text-body-small">{pctRange(Math.min(...saves), Math.max(...saves))}</p>}
            </div>
          </div>
        )}
      </div>

      {hasVariants && !error && <VariantDiscountCard draft={draft} onChange={onChange} open={open} onToggle={() => setOpen(o => !o)} />}
    </div>
  )
}
