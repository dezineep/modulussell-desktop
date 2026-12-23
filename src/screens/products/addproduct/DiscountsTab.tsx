// Add product · Discounts step (Figma frames 2–2f). Regular discount on MRP, or bulk-order quantity ranges.
import { ScreenHeader, Segmented } from './parts/fields'
import type { AddProductDraft } from './addProductState'
import RegularDiscount from './discounts/RegularDiscount'
import BulkDiscount from './discounts/BulkDiscount'

export default function DiscountsTab({
  draft,
  onChange,
}: {
  draft: AddProductDraft
  onChange: (patch: Partial<AddProductDraft>) => void
}) {
  return (
    <div className="tab-in flex flex-col gap-[16px] flex-1 min-h-0 overflow-y-auto slim-scrollbar edge-bar pb-[8px]">
      <ScreenHeader
        title="Discounts"
        subtitle="Optional · on MRP or for bulk orders"
        right={
          <Segmented
            width={360}
            value={draft.discountMode}
            onChange={m => onChange({ discountMode: m })}
            options={[
              { value: 'regular', label: 'Regular Discount' },
              { value: 'bulk', label: 'Bulk Order Discount' },
            ]}
          />
        }
      />
      <div key={draft.discountMode} className="tab-in">
        {draft.discountMode === 'regular'
          ? <RegularDiscount draft={draft} onChange={onChange} />
          : <BulkDiscount draft={draft} onChange={onChange} />}
      </div>
    </div>
  )
}
