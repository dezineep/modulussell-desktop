// "Discount per variant" card (Figma 2c collapsed, 2d open): override the common discount for one variant.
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
    <div className="bg-white border border-[#e4e4e4] flex flex-col px-[16px] py-[16px] rounded-[16px] w-full">
      <div className="flex gap-[12px] items-center w-full">
        <button type="button" onClick={onToggle} className="flex flex-1 flex-col gap-[2px] items-start leading-[normal] min-w-0 text-left">
          <p className="font-medium text-[#1a1a1a] text-[14px]">Discount per variant</p>
          <p className="font-normal text-[#737373] text-[12px]">{sub}</p>
        </button>
        {edited > 0 && (
          <button type="button" onClick={() => onChange({ variantDiscounts: {} })}
            className="row-in press font-medium text-[#261f8e] text-[13px] whitespace-nowrap hover:underline">
            Reset to {discLabel(common, unit)}
          </button>
        )}
        <button type="button" onClick={onToggle} aria-label={open ? 'Collapse' : 'Expand'} aria-expanded={open}
          className="press size-[16px] shrink-0 flex items-center justify-center">
          <img alt="" src={imgChevron}
            className={`size-[16px] transition-transform duration-300 ease-[cubic-bezier(.3,.7,.2,1)] ${open ? '-rotate-90' : 'rotate-90'}`} />
        </button>
      </div>

      {/* Smooth height expand: 0fr → 1fr grid row. */}
      <div className={`grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(.3,.7,.2,1)] ${open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}>
        <div className="overflow-hidden min-h-0">
          <div className="flex flex-col pt-[8px] w-full">
            <div className="flex gap-[16px] items-center pt-[8px] pb-[4px] font-normal leading-[normal] text-[#737373] text-[12px]">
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
                      {ed && <span className="row-in font-medium text-[#261f8e] text-[12px]">Edited</span>}
                    </div>
                    <p className="w-[90px] shrink-0 font-normal text-[#737373] text-[14px]">{mrp ? rupee(mrp) : '—'}</p>
                    <label className={`w-[150px] shrink-0 bg-white flex gap-[4px] h-[40px] items-center px-[12px] rounded-[12px] transition-colors ${
                      over ? 'border-[1.5px] border-[#d62929]' : ed ? 'border-[1.5px] border-[#261f8e]' : 'border-2 border-[#c4c4c4] focus-within:border-[#261f8e] focus-within:shadow-[0_0_0_1px_#261f8e]'
                    }`}>
                      {unit === '₹' && <span className="text-[#261f8e] text-[14px]">₹</span>}
                      <input value={discOf(v.id)} onChange={e => setDisc(v.id, e.target.value)}
                        className="flex-1 min-w-0 bg-transparent outline-none font-normal text-[#1a1a1a] text-[14px]" />
                      <span className="font-normal text-[#737373] text-[12px] whitespace-nowrap">{unit === '%' ? '% off' : 'off'}</span>
                    </label>
                    <p className="w-[110px] shrink-0 text-right font-medium text-[#1a1a1a] text-[14px]">
                      {mrp ? rupee(priceAfter(mrp, discOf(v.id), unit)) : '—'}
                    </p>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
