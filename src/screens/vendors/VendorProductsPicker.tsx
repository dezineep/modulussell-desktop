// Products bought from a vendor: New vendor's Products row and Vendor details · Add products. The same Choose products sheet as Offers,
// with this vendor's purchase price in place of the selling price. Variants have a price each, so theirs opens Edit prices.
import { useMemo, useState } from 'react'
import { useModalLayer } from '../../components/ui/ModalShell'
import { StagePortal } from '../../nav'
import { PRODUCTS } from '../newbill/data'
import { productOf } from '../newbill/gst'
import type { RowCost } from '../newbill/order/Results'
import ChooseProductsModal from '../offers/ChooseProductsModal'
import type { Product } from '../products/data'
import EditPricesModal from '../products/EditPricesModal'
import { applyPrices, priceError, priceLines, priceSpan } from '../products/prices'
import { lastCost } from '../products/stock'
import { products } from '../products/store'
import type { Supply } from './vendorsState'

export default function VendorProductsPicker({ value, onClose, onSave }: {
  value: Supply[]; onClose: () => void; /** a price only where one was typed */ onSave: (list: Supply[]) => void
}) {
  useModalLayer()
  products.use()
  const [typed, setTyped] = useState<Record<string, string>>({})
  const [pricing, setPricing] = useState<Product | null>(null)
  // the sheet lists New Order's rows, which can have their own id for the same product
  const rowOf = useMemo(() => {
    const rows = new Map<string, string>()
    for (const row of PRODUCTS) { const id = productOf(row.id).p?.id; if (id && !rows.has(id)) rows.set(id, row.id) }
    return rows
  }, [])
  const only = useMemo(() => new Set(rowOf.values()), [rowOf])
  const now = useMemo(() => new Map(value.map(s => [s.id, s.price])), [value])
  const cost = (row: string): RowCost => {
    const p = productOf(row).p
    if (!p) return { name: '', value: '', per: '' }
    const about = { name: p.name, per: `/${p.unit}` }
    if (p.variants?.length) return { ...about, value: priceSpan(priceLines(p, 'cost')), onOpen: () => setPricing(p) }
    const text = typed[p.id]
    return {
      ...about, value: text ?? String(now.get(p.id) || lastCost(p) || ''), onChange: v => setTyped(t => ({ ...t, [p.id]: v })),
      error: text ? priceError(p, { key: '', kind: 'cost', value: null }, Number(text)) : undefined,
    }
  }
  return (
    <StagePortal>
      <div className="absolute inset-0 z-[60]">
        <ChooseProductsModal subtitle="Products you buy from this vendor" only={only} allowNone cost={cost} paused={!!pricing} value={value.flatMap(s => rowOf.get(s.id) ?? [])}
          onClose={onClose} onSave={rows => onSave(rows.flatMap(row => { const id = productOf(row).p?.id; return id ? [{ id, price: Number(typed[id]) || undefined }] : [] }))} />
        {pricing && <EditPricesModal products={[pricing]} kind="cost" onClose={() => setPricing(null)}
          onSave={edits => products.set(list => list.map(p => { const e = edits.get(p.id); return e ? applyPrices(p, e) : p }))} />}
      </div>
    </StagePortal>
  )
}
