// 4f Purchase price (3366:52059) + 4g Add stock (3366:52312) pop-ups for the selected variants.
// AddStockPopup is THE shared "Add stock · N selected variants" pop-up (the Variants step imports it too).
import { useState } from 'react'
import { Button, Field, Popup, useKeys } from './parts'

const plural = (n: number) => `${n} variant${n === 1 ? '' : 's'}`

export function PurchasePricePopup({ count, onClose, onApply }: { count: number; onClose: () => void; onApply: (price: string) => void }) {
  const [price, setPrice] = useState('180')
  const apply = () => onApply(price)
  useKeys(true, { esc: onClose, ctrlEnter: apply })
  return (
    <Popup x={480} y={355} w={480} title="Purchase price" subtitle={`One purchase price for the ${count} selected ${count === 1 ? 'variant' : 'variants'}`}
      onClose={onClose} hints={[{ k: 'Esc', label: 'Cancel' }]}
      actions={<>
        <Button variant="secondary" onClick={onClose}>Cancel</Button>
        <Button onClick={apply}>Apply to {plural(count)}</Button>
      </>}>
      <div className="flex w-full flex-col gap-[16px]">
        <Field label="Purchase Price" prefix="₹" suffix="/pc" value={price} onChange={setPrice} autoFocus />
        <p className="text-[12px] leading-[1.2] text-[#8a8989]">Change any one later by typing on its row.</p>
      </div>
    </Popup>
  )
}

export function AddStockPopup({ count, onClose, onApply }: {
  count: number; onClose: () => void; onApply: (r: { stock: string; price: string; low: string }) => void
}) {
  const [f, setF] = useState({ stock: '10', price: '180', low: '2' })
  const set = (k: keyof typeof f) => (v: string) => setF(s => ({ ...s, [k]: v }))
  const apply = () => onApply(f)
  useKeys(true, { esc: onClose, ctrlEnter: apply })
  return (
    // Figma 4g has no divider above this footer
    <Popup x={420} y={278} w={600} title="Add stock" subtitle={`For the ${count} selected ${count === 1 ? 'variant' : 'variants'}`}
      onClose={onClose} divider={false} hints={[{ k: 'Esc', label: 'Cancel' }]}
      actions={<>
        <Button variant="secondary" onClick={onClose}>Cancel</Button>
        <Button onClick={apply}>Apply to {plural(count)}</Button>
      </>}>
      <div className="flex w-full flex-col gap-[16px]">
        <p className="text-[12px] leading-[1.2] text-[#8a8989]">One stock number for each selected variant.</p>
        <div className="flex w-full gap-[16px]">
          <Field label="Stock each" suffix="pcs" value={f.stock} onChange={set('stock')} className="min-w-px flex-1" autoFocus />
          <Field label="Purchase Price" prefix="₹" suffix="/pc" value={f.price} onChange={set('price')} className="min-w-px flex-1" />
        </div>
        <Field label="Low Stock Alert" suffix="pcs" value={f.low} onChange={set('low')} />
        <p className="text-[12px] leading-[1.2] text-[#8a8989]">We’ll remind you when any variant falls below this.</p>
      </div>
    </Popup>
  )
}
