// 03c left column (Figma 3209:34137, new style): item list with steppers, '+N more · View all' line, Add items / Scan & add / By amount,
// Customer, totals card with Add charge / Add discount, Billed By. Shared by 03c / 03d / 03d2 / 04.
import { ProductRow } from '../parts'
import { byId, lineTotal, rupees, type Cart } from '../data'
import { BilledByRow, CustomerRow, type BillCustomer, type Staff } from '../SelectCustomerModal'
import { Keys } from '../../../components/ui/Kbd'
import DottedLine from '../../../components/ui/DottedLine'

const ACTION = 'press flex flex-1 items-center justify-center gap-[8px] rounded-[30px] border border-[#e4e4e4] bg-white px-[16px] py-[8px] text-[14px] leading-[1.2] text-[#261f8e] whitespace-nowrap transition-colors hover:border-[#261f8e]'
const LABEL = 'text-[14px] font-medium leading-[1.2] text-[#646464]'
// Figma 03c icons: hg-icon/add-01 and ap-icon/barcode, 16px
const Plus = () => <img alt="" className="block size-[16px]" src="/icons/add-16.svg" />

/** Add items (Alt M) and Scan & add (Alt S): under the bill's items and in All items. */
export const AddItemButtons = ({ onItems, onScan }: { onItems?: () => void; onScan?: () => void }) => (
  <>
    <button type="button" className={ACTION} onClick={onItems}><Plus />Add items<Keys k={['Alt', 'M']} /></button>
    <button type="button" className={ACTION} onClick={onScan}>
      <img alt="" className="block size-[16px]" src="/icons/barcode-16.svg" />Scan &amp; add<Keys k={['Alt', 'S']} />
    </button>
  </>
)

export const DISCOUNT = 15
export type Charge = { name: string; amount: number }

export default function LeftColumn({ cart, onInc, onDec, onItems, discount = DISCOUNT, charges = [], onCharge, onDiscount, onRemoveCharge, onShowAll, customer = null, onCustomer, by, onBy, onScan, onByAmount, onCancel, paid, hi = -1 }: {
  cart: Cart; onInc: (id: string) => void; onDec: (id: string) => void; onItems?: () => void
  discount?: number; charges?: Charge[]; onCharge?: () => void; onDiscount?: () => void; onRemoveCharge?: (i: number) => void; onShowAll?: () => void
  customer?: BillCustomer | null; onCustomer?: () => void; onScan?: () => void; onByAmount?: () => void
  by: Staff; onBy: (s: Staff) => void
  /** 03c Cancel bill (Alt X) */
  onCancel?: () => void
  /** 06h Edit order: what the customer already paid; the card then ends New total · Paid earlier · Collect / Refund */
  paid?: { amount: number; by: string }
  /** line picked with ↑ ↓ (−1: none) */
  hi?: number
}) {
  const ids = Object.keys(cart).reverse() // newest line on top, like the New Order bill
  const shown = ids.slice(0, 3) // Figma 03c shows 3; the rest open in All items (Alt I)
  const total = ids.reduce((s, id) => s + lineTotal(cart[id]), 0)
  const newTotal = Math.max(0, total - discount + charges.reduce((t, c) => t + c.amount, 0))
  const row = (k: string, v: string, cls = 'text-[#767676]') => (
    <div className={`flex w-full justify-between text-[14px] leading-[1.2] ${cls}`}><span>{k}</span><span>{v}</span></div>
  )
  return (
    <div className="flex w-full flex-col gap-[16px]">
      <div className="flex w-full flex-col gap-[8px]">
        <div className="flex items-center justify-between"><span className="flex items-center gap-[16px]"><p className={LABEL}>Items · {ids.length}</p>
          <span data-kbd className="flex items-center gap-[8px] text-[12px] text-[#8c8c8c]"><Keys k={['↑', '↓']} />Select<Keys k={['+', '−']} />Qty</span></span>
          {onCancel && <button type="button" onClick={onCancel} className="press flex items-center gap-[8px] text-[13px] font-medium text-[#e20013] hover:underline">Cancel bill<Keys k={['Alt', 'X']} /></button>}
        </div>
        <div className="flex w-full flex-col">
          {shown.map((id, i) => (
            <div key={id} className={`py-[8px] transition-colors ${i === hi ? 'rounded-[12px] bg-[#eeedfb] px-[8px]' : i ? 'border-t border-dashed border-[#e4e4e4]' : ''}`}>
              <ProductRow inCart p={byId[id]} line={cart[id]} onAdd={() => onInc(id)} onInc={() => onInc(id)} onDec={() => onDec(id)} />
            </div>
          ))}
          {/* the rest of the list continues here, not as a 4th button (that row broke with long bills) */}
          {ids.length > 3 && (
            <button type="button" onClick={onShowAll}
              className="press flex w-full items-center justify-between border-t border-dashed border-[#e4e4e4] py-[8px] text-[14px] leading-[1.2] text-[#646464] hover:text-[#261f8e]">
              <span className="flex items-center gap-[8px]"><Plus />{ids.length - 3} more item{ids.length - 3 === 1 ? '' : 's'}</span>
              <span className="flex items-center gap-[8px] text-[#261f8e]">View all {ids.length}<Keys k={['Alt', 'I']} /></span>
            </button>
          )}
        </div>
        <div className="flex w-full gap-[8px]">
          <AddItemButtons onItems={onItems} onScan={onScan ?? onItems} />
          {onByAmount && (
            <button type="button" className={ACTION} onClick={onByAmount}>
              <img alt="" className="block size-[16px]" src="/figma/nb-rupee-add.svg" />By amount<Keys k={['Alt', 'A']} />
            </button>
          )}
        </div>
      </div>

      <CustomerRow customer={customer} onOpen={onCustomer ?? (() => {})} keys={['Alt', 'U']} />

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
        <DottedLine />
        <div className="flex w-full items-center justify-between">
          <span className="text-[16px] font-medium text-black">{paid ? 'New total' : 'To collect'}</span>
          <span className="text-[18px] font-semibold text-black">{rupees(newTotal)}</span>
        </div>
        {paid && <>
          {row(`Paid earlier · ${paid.by}`, `– ${rupees(paid.amount)}`)}
          {newTotal >= paid.amount
            ? row('Collect from customer', rupees(newTotal - paid.amount), 'font-medium text-[#261f8e]')
            : row('Refund to customer', rupees(paid.amount - newTotal), 'font-medium text-[#01ae0f]')}
        </>}
        <div className="flex w-full gap-[8px] pt-[8px]">
          <button type="button" className={ACTION} onClick={onCharge}><Plus />Add charge<Keys k={['Alt', 'R']} /></button>
          <button type="button" className={ACTION} onClick={onDiscount}><span className="text-[14px]">%</span>{discount ? 'Edit discount' : 'Add discount'}<Keys k={['Alt', 'K']} /></button>
        </div>
      </div>

      {!paid && <BilledByRow by={by} onChange={onBy} />}
    </div>
  )
}
