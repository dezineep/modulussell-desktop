import { useRef } from 'react'
// Bulk order discount (Figma 2, 2b, 2f): quantity ranges with a bigger discount the more a customer buys.
import { UnitField, UnitSwitch } from '../parts/fields'
import type { AddProductDraft } from '../addProductState'
import { getUnitShort } from '../../../../data/units'
import { rangeFilled } from '../addProductState'
import {
  Chip, DottedDivider, getMrps, imgAdd, imgArrow, imgTrash, imgView, imgViewOff, pctRange, priceAfter, rupeeRange, savingPct,
} from './shared'

export default function BulkDiscount({ draft, onChange }: {
  draft: AddProductDraft
  onChange: (patch: Partial<AddProductDraft>) => void
}) {
  const { hasVariants, hasMrp, minMrp, maxMrp } = getMrps(draft)
  const unit = draft.bulkUnit
  // Variants are counted in pieces (2f); a single product uses its own unit (2: kg).
  const short = hasVariants ? 'pc' : getUnitShort(draft.unit)
  const qtyUnit = short === 'pc' ? 'pcs' : short
  // Customer pays / Saving need an MRP; with none, or with the eye off, they hide (2b).
  const showPrices = hasMrp && draft.showBulkSavings
  const buysW = hasVariants ? 250 : 300
  const ranges = draft.bulkRanges
  // Rows added after the step opened slide in (row-in); the first paint stays still.
  const firstCount = useRef(ranges.length).current

  const updateRange = (i: number, k: 'qty' | 'disc', val: string) =>
    onChange({ bulkRanges: ranges.map((r, j) => (j === i ? { ...r, [k]: val.replace(/[^0-9.]/g, '') } : r)) })

  // each new range starts empty; the next one opens only once this one is filled
  const last = ranges[ranges.length - 1]
  const canAdd = !last || rangeFilled(last)
  const addRange = () => canAdd && onChange({ bulkRanges: [...ranges, { qty: '', disc: '' }] })

  return (
    // Figma gap 20 → 16 (spacing scale)
    <div className="flex flex-col gap-[16px] w-full">
      <p className="font-normal leading-[1.2] text-muted text-body-small">
        Buy more, pay less — set a bigger discount for customers who buy more.
      </p>

      <div className="flex flex-col gap-[8px] w-full">
        <div className="flex gap-[8px] items-center w-full">
          <p className="flex-1 min-w-0 font-medium leading-[1.2] text-default text-body-medium-plus">Quantity ranges</p>
          <button type="button" disabled={!hasMrp}
            onClick={() => onChange({ showBulkSavings: !draft.showBulkSavings })}
            title={!hasMrp ? 'Add an MRP to see what customers pay' : showPrices ? 'Hide customer price' : 'Show customer price'}
            className="press bg-surface border border-default flex items-center justify-center rounded-[16px] shrink-0 size-[32px] hover:border-brand transition-colors disabled:hover:border-default">
            <img key={showPrices ? 'on' : 'off'} alt="" className="row-in size-[18px]" src={showPrices ? imgView : imgViewOff} />
          </button>
          <UnitSwitch value={unit} h={28} onChange={u => onChange({ bulkUnit: u })} />
        </div>

        {hasVariants && <VariantsInfo draft={draft} />}

        <div className="flex flex-col w-full">
          <div className="flex gap-[16px] items-center py-[12px] font-medium leading-[normal] text-muted text-body-small whitespace-nowrap">
            <p className="shrink-0" style={{ width: buysW }}>Customer buys</p>
            <p className="w-[150px] shrink-0">Discount</p>
            {showPrices && (
              <>
                <p className="flex-1 min-w-0">Customer pays</p>
                <p className="w-[110px] shrink-0 text-right">Saving</p>
              </>
            )}
            <span className="w-[32px] shrink-0" />
          </div>
          <DottedDivider />

          {ranges.map((r, i) => {
            const next = ranges[i + 1]?.qty
            const payLo = priceAfter(minMrp, r.disc, unit)
            const payHi = priceAfter(maxMrp, r.disc, unit)
            // ₹ off is a smaller share of a bigger MRP, so the lowest saving sits on the highest MRP.
            const saveLo = savingPct(maxMrp, r.disc, unit)
            const saveHi = savingPct(minMrp, r.disc, unit)
            return (
              <div key={i} className={i >= firstCount ? 'row-in' : ''}>
                <div className="flex gap-[16px] items-center py-[12px]">
                  <div className="flex gap-[8px] items-center shrink-0" style={{ width: buysW }}>
                    <UnitField value={r.qty} placeholder={i ? 'More' : 'Min'} unit={qtyUnit} width={120} onChange={v => updateRange(i, 'qty', v)} />
                    <img alt="" className="size-[22px] shrink-0" src={imgArrow} />
                    {next ? <Chip>up to {next} {qtyUnit}</Chip> : <Chip tone="green">&amp; above</Chip>}
                  </div>

                  <UnitField value={r.disc} placeholder="0" unit={`${unit} off / ${short}`} width={150} onChange={v => updateRange(i, 'disc', v)} />

                  {showPrices && (
                    <>
                      <div className="flex flex-1 flex-col gap-[2px] leading-[normal] min-w-0 whitespace-nowrap">
                        <div className="flex gap-[6px] items-baseline">
                          <p className="font-medium text-body-large text-ink">{rupeeRange(payLo, payHi)}</p>
                          <p className="font-normal text-muted text-body-small">/ {short}</p>
                        </div>
                        <p className="font-normal line-through text-muted text-body-small">{rupeeRange(minMrp, maxMrp)}</p>
                      </div>
                      <div className="w-[110px] shrink-0 flex justify-end">
                        <Chip tone="green">{pctRange(saveLo, saveHi)}</Chip>
                      </div>
                    </>
                  )}

                  <div className="w-[32px] shrink-0 flex justify-end">
                    <button type="button" aria-label="Remove range"
                      onClick={() => onChange({ bulkRanges: ranges.filter((_, j) => j !== i) })}
                      className="press size-[20px] flex items-center justify-center rounded-[4px] hover:opacity-70">
                      <img alt="" className="size-[20px]" src={imgTrash} />
                    </button>
                  </div>
                </div>
                <DottedDivider />
              </div>
            )
          })}
        </div>

        <button type="button" onClick={addRange} disabled={!canAdd} title={canAdd ? undefined : 'Fill this range first'}
          className="press disabled:opacity-40 disabled:pointer-events-none self-start bg-surface border border-strong hover:border-brand transition-colors flex gap-[8px] items-center px-[16px] py-[8px] rounded-[30px] font-medium leading-[1.2] text-brand text-body-small-plus whitespace-nowrap">
          <img alt="" className="size-[16px]" src={imgAdd} />
          Add another range
        </button>
      </div>
    </div>
  )
}

/** 2f info line: all variants count together towards a range. Worked example uses the shop's own variants and ranges. */
function VariantsInfo({ draft }: { draft: AddProductDraft }) {
  const [a, b = a] = draft.variants
  const qtys = draft.bulkRanges.map(r => Number(r.qty) || 0)
  const idx = qtys.reduce((hit, q, i) => (q <= 5 ? i : hit), -1)
  const lo = idx >= 0 ? qtys[idx] : null
  const hi = idx >= 0 ? qtys[idx + 1] : null
  const range = lo === null ? null : hi ? `${lo} – ${hi} pcs` : `${lo} pcs & above`
  return (
    <div className="bg-neutral-60 px-[16px] py-[12px] rounded-[12px] w-full">
      <p className="font-normal leading-[normal] text-neutral-760 text-body-small">
        All {draft.variants.length} variants count together. 2 {a.attrs.join(' / ')} + 3 {b.attrs.join(' / ')} = 5 pcs
        {range ? `, so the ${range} price applies to all 5.` : '.'}
      </p>
    </div>
  )
}
