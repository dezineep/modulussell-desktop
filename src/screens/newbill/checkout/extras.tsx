// Discount and extra charges of a bill or a purchase order: the rows above its total, and the two buttons that add them.
import { Keys } from '../../../components/ui/Kbd'
import { rupees } from '../data'

export type Charge = { name: string; amount: number }
export type Extras = { discount?: number; charges?: Charge[] }

const chargesOf = (x: Extras) => (x.charges ?? []).reduce((t, c) => t + c.amount, 0)
/** items total → what is paid: the discount can't be more than the items, charges come on top */
export const withExtras = (items: number, x: Extras) => Math.max(0, items - (x.discount ?? 0)) + chargesOf(x)
export const hasExtras = (x: Extras) => !!x.discount || !!x.charges?.length

export const ACTION = 'press flex flex-1 items-center justify-center gap-[8px] rounded-[30px] border border-strong bg-surface px-[16px] py-[8px] text-body-medium leading-[1.2] text-brand whitespace-nowrap transition-colors hover:border-brand'
// Figma 03c icon hg-icon/add-01, 16px
export const Plus = () => <img alt="" className="block size-[16px]" src="/icons/add-16.svg" />

export const SumRow = ({ label, value, cls = 'text-tertiary' }: { label: string; value: string; cls?: string }) => (
  <div className={`flex w-full justify-between text-body-medium leading-[1.2] ${cls}`}><span>{label}</span><span>{value}</span></div>
)

/** `cut`: what the items' own discounts already took off, so a sale bill starts at MRP like New Order's.
 *  Items total (Gross Amount on a sale bill) · Product discount · Discount · each charge (with Remove while it can still be changed) */
export function ExtraRows({ items, cut = 0, discount = 0, charges = [], label = 'Items total', onRemoveCharge }: Extras & { items: number; cut?: number; label?: string; onRemoveCharge?: (i: number) => void }) {
  return (
    <>
      <SumRow label={label} value={rupees(items + cut)} />
      {cut > 0 && <SumRow label="Product discount" value={`– ${rupees(cut)}`} cls="text-success" />}
      {discount > 0 && <SumRow label="Discount" value={`– ${rupees(discount)}`} cls="text-success" />}
      {charges.map((c, i) => (
        <div key={i} className="flex w-full justify-between text-body-medium leading-[1.2] text-tertiary">
          <span className="flex items-center gap-[8px]">{c.name}{onRemoveCharge && <button type="button" aria-label={`Remove ${c.name}`} onClick={() => onRemoveCharge(i)} className="press text-body-small text-danger-650 hover:underline">Remove</button>}</span>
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
    <button type="button" className={ACTION} onClick={onDiscount}><span className="text-body-medium">%</span>{discount ? 'Edit discount' : 'Add discount'}<Keys k={['Alt', 'K']} /></button>
  </div>
)
