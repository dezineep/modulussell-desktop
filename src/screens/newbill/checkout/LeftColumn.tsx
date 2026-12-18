// 03c left column (Figma 3209:34137, new style): item list with steppers, Show all / Add more / Scan & add,
// Customer, totals card with Add charge / Add discount, Billed By. Shared by 03c / 03d / 03d2 / 04.
import { useState } from 'react'
import { ProductRow } from '../parts'
import { byId, lineTotal, rupees, type Cart } from '../data'

const ACTION = 'press flex flex-1 items-center justify-center gap-[8px] rounded-[30px] border border-[#e4e4e4] bg-white px-[16px] py-[8px] text-[14px] leading-[1.2] text-[#261f8e] transition-colors hover:border-[#261f8e]'
const LABEL = 'text-[14px] font-medium leading-[1.2] text-[#646464]'
const Plus = () => <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg>

export const DISCOUNT = 15
export type Charge = { name: string; amount: number }

export default function LeftColumn({ cart, onInc, onDec, onItems, discount = DISCOUNT, charges = [], onCharge, onDiscount, onRemoveCharge }: {
  cart: Cart; onInc: (id: string) => void; onDec: (id: string) => void; onItems?: () => void
  discount?: number; charges?: Charge[]; onCharge?: () => void; onDiscount?: () => void; onRemoveCharge?: (i: number) => void
}) {
  const [all, setAll] = useState(false)
  const ids = Object.keys(cart)
  const shown = all ? ids : ids.slice(0, 4)
  const total = ids.reduce((s, id) => s + lineTotal(cart[id]), 0)
  const row = (k: string, v: string, cls = 'text-[#767676]') => (
    <div className={`flex w-full justify-between text-[14px] leading-[1.2] ${cls}`}><span>{k}</span><span>{v}</span></div>
  )
  return (
    <div className="flex w-full flex-col gap-[16px]">
      <div className="flex w-full flex-col gap-[8px]">
        <div className="flex justify-between"><p className={LABEL}>Items · {ids.length}</p><p className="text-[12px] text-[#8c8c8c]">Change qty or weight</p></div>
        <div className="flex w-full flex-col">
          {shown.map((id, i) => (
            <div key={id} className={`py-[8px] ${i ? 'border-t border-dashed border-[#e4e4e4]' : ''}`}>
              <ProductRow inCart p={byId[id]} line={cart[id]} onAdd={() => onInc(id)} onInc={() => onInc(id)} onDec={() => onDec(id)} />
            </div>
          ))}
        </div>
        <div className="flex w-full gap-[8px]">
          {ids.length > 4 && (
            <button type="button" className={ACTION} onClick={() => setAll(a => !a)}>
              {all ? 'Show less' : `Show all ${ids.length} items`}
              <svg aria-hidden width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className={`transition-transform ${all ? '-rotate-90' : ''}`}><path d="m9 6 6 6-6 6" /></svg>
            </button>
          )}
          <button type="button" className={ACTION} onClick={onItems}><Plus />Add more items</button>
          <button type="button" className={ACTION} onClick={onItems}>
            <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M4 8V5h3M17 5h3v3M20 16v3h-3M7 19H4v-3M8 9v6M11 9v6M14 9v6M17 9v6" /></svg>Scan &amp; add
          </button>
        </div>
      </div>

      <div className="flex w-full flex-col gap-[8px]">
        <div className="flex justify-between"><p className={LABEL}>Customer</p><p className="text-[12px] text-[#8c8c8c]">Optional</p></div>
        <div className="flex w-full items-center gap-[16px] rounded-[16px] border border-[#e4e4e4] px-[16px] py-[8px]">
          <svg aria-hidden width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#261f8e" strokeWidth="1.6"><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" /></svg>
          <div className="flex flex-1 flex-col gap-[4px]"><p className="text-[14px] font-medium leading-[1.2] text-[#261f8e]">Rahul Kumar</p><p className="text-[11px] text-[#8c8c8c]">+91 98450 12345</p></div>
          <button type="button" className="press text-[12px] font-medium text-[#261f8e] hover:underline">Change ›</button>
        </div>
      </div>

      <div className="flex w-full flex-col gap-[8px] rounded-[16px] border border-[#e4e4e4] p-[16px]">
        {row('Items total', rupees(total))}
        {discount > 0 && row('Discount', `– ${rupees(discount)}`, 'text-[#01ae0f]')}
        {charges.map((c, i) => (
          <div key={i} className="flex w-full justify-between text-[14px] leading-[1.2] text-[#767676]">
            <span className="flex items-center gap-[8px]">{c.name}<button type="button" aria-label={`Remove ${c.name}`} onClick={() => onRemoveCharge?.(i)} className="press text-[12px] text-[#c62828] hover:underline">Remove</button></span>
            <span>+ {rupees(c.amount)}</span>
          </div>
        ))}
        {row('GST included', '₹6.21', 'text-[#8c8c8c]')}
        <div className="h-px w-full border-t border-dashed border-[#e4e4e4]" />
        <div className="flex w-full items-center justify-between">
          <span className="text-[16px] font-medium text-black">To collect</span>
          <span className="text-[18px] font-semibold text-black">{rupees(Math.max(0, total - discount + charges.reduce((t, c) => t + c.amount, 0)))}</span>
        </div>
        <div className="flex w-full gap-[8px] pt-[8px]">
          <button type="button" className={ACTION} onClick={onCharge}><Plus />Add charge</button>
          <button type="button" className={ACTION} onClick={onDiscount}><span className="text-[14px]">%</span>{discount ? 'Edit discount' : 'Add discount'}</button>
        </div>
      </div>

      <div className="flex w-full flex-col gap-[8px]">
        <p className={LABEL}>Billed By</p>
        <div className="flex w-full items-center gap-[8px] rounded-[16px] border-2 border-[#c4c4c4] px-[16px] py-[12px]">
          <span className="text-[14px] text-[#2b2b2b]">Souradeep Debnath (You)</span>
          <span className="rounded-[30px] bg-[#f3f3f3] px-[8px] py-[4px] text-[10px] font-medium text-[#646464]">Owner</span>
          <span className="flex-1" />
          <svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#646464" strokeWidth="1.8" strokeLinecap="round"><path d="m6 9 6 6 6-6" /></svg>
        </div>
      </div>
    </div>
  )
}
