// 03c left column (Figma 3209:34137, new style): item list with steppers, '+N more · View all' line, Add items / Scan & add / By amount,
// Customer, totals card with Add charge / Add discount, Billed By. Shared by 03c / 03d / 03d2 / 04.
import { ProductRow } from '../parts'
import { gstOf, gstRows } from '../gst'
import { byId, lineTotal, rupees, type Cart } from '../data'
import { BilledByRow, CustomerRow, type BillCustomer, type Staff } from '../SelectCustomerModal'
import { Keys } from '../../../components/ui/Kbd'
import { ACTION, ExtraButtons, ExtraRows, Plus, SumRow, type Charge } from './extras'
import DottedLine from '../../../components/ui/DottedLine'

const LABEL = 'text-body-medium font-medium leading-[1.2] text-secondary'
/** Add items (Alt M) and Scan & add (Alt S): under the bill's items and in All items. */
export const AddItemButtons = ({ onItems, onScan }: { onItems?: () => void; onScan?: () => void }) => (
  <>
    <button type="button" className={ACTION} onClick={onItems}><Plus />Add items<Keys k={['Alt', 'M']} /></button>
    <button type="button" className={ACTION} onClick={onScan}>
      <img alt="" className="block size-[16px]" src="/icons/barcode-16.svg" />Scan &amp; add<Keys k={['Alt', 'S']} />
    </button>
  </>
)

export default function LeftColumn({ cart, onInc, onDec, onItems, discount = 0, charges = [], onCharge, onDiscount, onRemoveCharge, onShowAll, customer = null, onCustomer, onAddCustomer, onPickCustomer, by, onBy, onScan, onByAmount, onCancel, paid, hi = -1 }: {
  cart: Cart; onInc: (id: string) => void; onDec: (id: string) => void; onItems?: () => void
  discount?: number; charges?: Charge[]; onCharge?: () => void; onDiscount?: () => void; onRemoveCharge?: (i: number) => void; onShowAll?: () => void
  customer?: BillCustomer | null; onCustomer: () => void; onAddCustomer: (typed: string) => void; onPickCustomer: (c: BillCustomer) => void; onScan?: () => void; onByAmount?: () => void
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
  const extra = charges.reduce((t, c) => t + c.amount, 0) - discount, gst = gstOf(cart, extra)
  const newTotal = Math.max(0, total + extra) + gst.added
  return (
    <div className="flex w-full flex-col gap-[16px]">
      <div className="flex w-full flex-col gap-[8px]">
        <div className="flex items-center justify-between"><span className="flex items-center gap-[16px]"><p className={LABEL}>Items · {ids.length}</p>
          <span data-kbd className="flex items-center gap-[8px] text-body-small text-placeholder"><Keys k={['↑', '↓']} />Select<Keys k={['+', '−']} />Qty</span></span>
          {onCancel && <button type="button" onClick={onCancel} className="press flex items-center gap-[8px] text-body-small-plus font-medium text-danger hover:underline">Cancel bill<Keys k={['Alt', 'X']} /></button>}
        </div>
        <div className="flex w-full flex-col">
          {shown.map((id, i) => (
            <div key={id} className={`py-[8px] transition-colors ${i === hi ? 'rounded-[12px] bg-brand-tint px-[8px]' : i ? 'border-t border-dashed border-default' : ''}`}>
              <ProductRow inCart p={byId[id]} line={cart[id]} onAdd={() => onInc(id)} onInc={() => onInc(id)} onDec={() => onDec(id)} />
            </div>
          ))}
          {/* the rest of the list continues here, not as a 4th button (that row broke with long bills) */}
          {ids.length > 3 && (
            <button type="button" onClick={onShowAll}
              className="press flex w-full items-center justify-between border-t border-dashed border-default py-[8px] text-body-medium leading-[1.2] text-secondary hover:text-brand">
              <span className="flex items-center gap-[8px]"><Plus />{ids.length - 3} more item{ids.length - 3 === 1 ? '' : 's'}</span>
              <span className="flex items-center gap-[8px] text-brand">View all {ids.length}<Keys k={['Alt', 'I']} /></span>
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

      <CustomerRow customer={customer} onPick={onPickCustomer} onAdd={onAddCustomer} onChange={onCustomer} />

      <div className="flex w-full flex-col gap-[8px] rounded-[16px] border border-default p-[16px]">
        <ExtraRows items={total} discount={discount} charges={charges} onRemoveCharge={onRemoveCharge ?? (() => {})} />
        {gstRows(gst).map(g => <SumRow key={g.label} label={g.label} value={g.value} cls="text-placeholder" />)}
        <DottedLine />
        <div className="flex w-full items-center justify-between">
          <span className="text-body-large font-medium text-ink">{paid ? 'New total' : 'To collect'}</span>
          <span className="text-heading-h3 font-semibold text-ink">{rupees(newTotal)}</span>
        </div>
        {paid && <>
          <SumRow label={`Paid earlier · ${paid.by}`} value={`– ${rupees(paid.amount)}`} />
          {newTotal >= paid.amount
            ? <SumRow label="Collect from customer" value={rupees(newTotal - paid.amount)} cls="font-medium text-brand" />
            : <SumRow label="Refund to customer" value={rupees(paid.amount - newTotal)} cls="font-medium text-success" />}
        </>}
        <div className="pt-[8px]"><ExtraButtons discount={discount} onCharge={onCharge} onDiscount={onDiscount} /></div>
      </div>

      {!paid && <BilledByRow by={by} onChange={onBy} />}
    </div>
  )
}
