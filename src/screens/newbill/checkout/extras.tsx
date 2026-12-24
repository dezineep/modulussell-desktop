// Discount and extra charges of a bill or a purchase order: the rows above its total, and the two buttons that add them.
import { Keys } from '../../../components/ui/Kbd'
import { rupees } from '../data'

export type Charge = { name: string; amount: number }
export type Extras = { discount?: number; charges?: Charge[] }

const chargesOf = (x: Extras) => (x.charges ?? []).reduce((t, c) => t + c.amount, 0)
/** items total → what is paid: the discount can't be more than the items, charges come on top */
export const withExtras = (items: number, x: Extras) => Math.max(0, items - (x.discount ?? 0)) + chargesOf(x)
export const hasExtras = (x: Extras) => !!x.discount || !!x.charges?.length

export const ACTION = 'press flex flex-1 items-center justify-center gap-[8px] rounded-[30px] border border-[#c4c4c4] bg-white px-[16px] py-[8px] text-[14px] leading-[1.2] text-[#261f8e] whitespace-nowrap transition-colors hover:border-[#261f8e]'
// Figma 03c icon hg-icon/add-01, 16px
export const Plus = () => <img alt="" className="block size-[16px]" src="/icons/add-16.svg" />

export const SumRow = ({ label, value, cls = 'text-[#767676]' }: { label: string; value: string; cls?: string }) => (
  <div className={`flex w-full justify-between text-[14px] leading-[1.2] ${cls}`}><span>{label}</span><span>{value}</span></div>
)

/** Items total · Discount · each charge (with Remove while it can still be changed) */
export function ExtraRows({ items, discount = 0, charges = [], onRemoveCharge }: Extras & { items: number; onRemoveCharge?: (i: number) => void }) {
  return (
    <>
      <SumRow label="Items total" value={rupees(items)} />
      {discount > 0 && <SumRow label="Discount" value={`– ${rupees(discount)}`} cls="text-[#01ae0f]" />}
      {charges.map((c, i) => (
        <div key={i} className="flex w-full justify-between text-[14px] leading-[1.2] text-[#767676]">
          <span className="flex items-center gap-[8px]">{c.name}{onRemoveCharge && <button type="button" aria-label={`Remove ${c.name}`} onClick={() => onRemoveCharge(i)} className="press text-[12px] text-[#c62828] hover:underline">Remove</button>}</span>
          <span>+ {rupees(c.amount)}</span>
        </div>
      ))}
    </>
  )
}

/** Add charge (Alt R) · Add discount (Alt K) */
export const ExtraButtons = ({ discount, onCharge, onDiscount }: { discount?: number; onCharge?: () => void; onDiscount?: () => void }) => (
  <div className="flex w-full gap-[8px]">
    <button type="button" className={ACTION} onClick={onCharge}><Plus />Add charge<Keys k={['Alt', 'R']} /></button>
    <button type="button" className={ACTION} onClick={onDiscount}><span className="text-[14px]">%</span>{discount ? 'Edit discount' : 'Add discount'}<Keys k={['Alt', 'K']} /></button>
  </div>
)
