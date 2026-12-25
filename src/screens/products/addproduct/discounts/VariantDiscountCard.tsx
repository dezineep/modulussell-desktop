// "Discount per variant" card (Figma 2c collapsed, 2d open): override the common discount for one variant.
import Expand from '../../../../components/ui/Expand'
import type { AddProductDraft } from '../addProductState'
import { Chip, DottedDivider, discLabel, getMrps, imgChevron, priceAfter, rupee, rupeeRange } from './shared'

export default function VariantDiscountCard({ draft, onChange, open, onToggle }: {
  draft: AddProductDraft
  onChange: (patch: Partial<AddProductDraft>) => void
  open: boolean
  onToggle: () => void
}) {
  const { mrpOf } = getMrps(draft)
  const unit = draft.regularUnit
  const common = draft.regularDiscount
  const discOf = (id: string) => draft.variantDiscounts[id] ?? common
  const isEdited = (id: string) => draft.variantDiscounts[id] !== undefined && draft.variantDiscounts[id] !== common
  const edited = draft.variants.filter(v => isEdited(v.id)).length
  const total = draft.variants.length
  const pays = draft.variants.filter(v => mrpOf(v) > 0).map(v => priceAfter(mrpOf(v), discOf(v.id), unit))
  const range = pays.length ? rupeeRange(Math.min(...pays), Math.max(...pays)) : ''

  const sub = edited
    ? `${discLabel(common, unit)} on ${total - edited} variant${total - edited === 1 ? '' : 's'} · ${edited} changed`
    : `${discLabel(common, unit)} on all ${total} variants${range ? ` · ${range}` : ''}`

  const setDisc = (id: string, raw: string) => {
    const next = { ...draft.variantDiscounts, [id]: raw.replace(/[^0-9.]/g, '') }
    if (next[id] === common) delete next[id]
    onChange({ variantDiscounts: next })
  }

  return (
    // Figma px20 → 16 (spacing scale)
    <div className="bg-surface border border-default flex flex-col px-[16px] py-[16px] rounded-[16px] w-full">
      <div className="flex gap-[12px] items-center w-full">
        <button type="button" onClick={onToggle} className="flex flex-1 flex-col gap-[2px] items-start leading-[normal] min-w-0 text-left">
          <p className="font-medium text-neutral-930 text-body-medium">Discount per variant</p>
          <p className="font-normal text-tertiary text-body-small">{sub}</p>
        </button>
        {edited > 0 && (
          <button type="button" onClick={() => onChange({ variantDiscounts: {} })}
            className="row-in press font-medium text-brand text-body-small-plus whitespace-nowrap hover:underline">
            Reset to {discLabel(common, unit)}
          </button>
        )}
        <button type="button" onClick={onToggle} aria-label={open ? 'Collapse' : 'Expand'} aria-expanded={open}
          className="press size-[16px] shrink-0 flex items-center justify-center">
          <img alt="" src={imgChevron}
            className={`size-[16px] transition-transform duration-300 ease-[cubic-bezier(.3,.7,.2,1)] ${open ? '-rotate-90' : 'rotate-90'}`} />
        </button>
      </div>

      <Expand open={open}>
          <div className="flex flex-col pt-[8px] w-full">
            <div className="flex gap-[16px] items-center pt-[8px] pb-[4px] font-normal leading-[normal] text-tertiary text-body-small">
              <p className="flex-1 min-w-0">Variant</p>
              <p className="w-[90px] shrink-0">MRP</p>
              <p className="w-[150px] shrink-0">Discount</p>
              <p className="w-[110px] shrink-0 text-right">Customer pays</p>
            </div>
            {draft.variants.map(v => {
              const ed = isEdited(v.id)
              const mrp = mrpOf(v)
              const over = unit === '₹' ? (Number(discOf(v.id)) || 0) > mrp && mrp > 0 : (Number(discOf(v.id)) || 0) > 100
              return (
                <div key={v.id} className="flex flex-col">
                  <DottedDivider />
                  <div className="flex gap-[16px] items-center py-[8px]">
                    <div className="flex flex-1 gap-[8px] items-center min-w-0">
                      <div className="flex gap-[6px] items-center">
                        {v.attrs.map(a => <Chip key={a}>{a}</Chip>)}
                      </div>
                      {ed && <span className="row-in font-medium text-brand text-body-small">Edited</span>}
                    </div>
                    <p className="w-[90px] shrink-0 font-normal text-tertiary text-body-medium">{mrp ? rupee(mrp) : '—'}</p>
                    <label className={`w-[150px] shrink-0 bg-surface flex gap-[4px] h-[40px] items-center px-[12px] rounded-[12px] transition-colors ${
                      over ? 'border-[1.5px] border-danger-590' : ed ? 'border-[1.5px] border-brand' : 'border-2 border-strong focus-within:border-brand'
                    }`}>
                      {unit === '₹' && <span className="text-brand text-body-medium">₹</span>}
                      <input value={discOf(v.id)} onChange={e => setDisc(v.id, e.target.value)}
                        className="flex-1 min-w-0 bg-transparent outline-none font-normal text-neutral-930 text-body-medium" />
                      <span className="font-normal text-tertiary text-body-small whitespace-nowrap">{unit === '%' ? '% off' : 'off'}</span>
                    </label>
                    <p className="w-[110px] shrink-0 text-right font-medium text-neutral-930 text-body-medium">
                      {mrp ? rupee(priceAfter(mrp, discOf(v.id), unit)) : '—'}
                    </p>
                  </div>
                </div>
              )
            })}
          </div>
      </Expand>
    </div>
  )
}
