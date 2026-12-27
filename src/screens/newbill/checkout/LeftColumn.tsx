// 03c left column (Figma 3209:34137, new style): Customer on top, small item cards 2 × 3 (the items were just picked, this is only a last check) with '+N more · View all' as the last card, Add items / Scan & add / By amount,
// totals card with Add charge / Add discount, Bill Date, Billed By. Shared by 03c / 03d / 03d2 / 04.
import { gstOf, gstRows } from '../gst'
import { cutOf, lineTotal, rupees, type Cart } from '../data'
import { BilledByRow, CustomerRow, type BillCustomer, type Staff } from '../SelectCustomerModal'
import { Keys } from '../../../components/ui/Kbd'
import { ACTION, ExtraButtons, ExtraRows, Plus, SumRow, type Charge } from './extras'
import BillDateRow from './BillDateRow'
import ItemCards, { CARD, itemsShown, PriceHint } from './ItemCards'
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

export default function LeftColumn({ cart, onInc, onDec, onPrice, onWeight, onItems, discount = 0, charges = [], onCharge, onDiscount, onRemoveCharge, onShowAll, customer = null, onCustomer, onAddCustomer, onPickCustomer, by, onBy, date, onDate, onScan, onByAmount, paid, hi = -1 }: {
  cart: Cart; onInc: (id: string) => void; onDec: (id: string) => void; onPrice: (id: string) => void; /** a loose item's weight */ onWeight: (id: string) => void; onItems?: () => void
  discount?: number; charges?: Charge[]; onCharge?: () => void; onDiscount?: () => void; onRemoveCharge?: (i: number) => void; onShowAll?: () => void
  customer?: BillCustomer | null; onCustomer: () => void; onAddCustomer: (typed: string) => void; onPickCustomer: (c: BillCustomer) => void; onScan?: () => void; onByAmount?: () => void
  by: Staff; onBy: (s: Staff) => void
  /** bill date, null = today */ date: Date | null; onDate: (d: Date | null) => void
  /** 06h Edit order: what the customer already paid; the card then ends Net Amount · Paid earlier · Collect / Refund */
  paid?: { amount: number; by: string; /** of it, still on the customer's dues */ owed: number }
  /** line picked with ↑ ↓ (−1: none) */
  hi?: number
}) {
  const ids = Object.keys(cart).reverse() // newest line on top, like the New Order bill
  const shown = ids.slice(0, itemsShown(ids.length)), more = ids.length - shown.length
  const total = ids.reduce((s, id) => s + lineTotal(cart[id]), 0)
  const extra = charges.reduce((t, c) => t + c.amount, 0) - discount, gst = gstOf(cart, extra)
  const newTotal = Math.max(0, total + extra) + gst.added
  const less = Math.max(0, (paid?.amount ?? 0) - newTotal), offDues = Math.min(paid?.owed ?? 0, less)
  return (
    <div data-item-keys className="flex w-full flex-col gap-[16px]">
      <CustomerRow customer={customer} onPick={onPickCustomer} onAdd={onAddCustomer} onChange={onCustomer} />
      <div className="flex w-full flex-col gap-[8px]">
        <div className="flex items-center gap-[16px]"><p className={LABEL}>Items · {ids.length}</p>
          {ids.length > 0 && <span className="ml-auto"><PriceHint /></span>}
        </div>
        {ids.length > 0 && (
          <ItemCards ids={shown} cart={cart} hi={hi} onInc={onInc} onDec={onDec} onPrice={onPrice} onWeight={onWeight}>
            {more > 0 && (
              <button type="button" onClick={onShowAll} className={`press ${CARD} justify-between border-default bg-surface px-[16px] text-body-medium font-medium leading-[1.2] text-brand hover:border-brand`}>
                <span className="flex items-center gap-[8px]"><Plus />{more} more items</span>
                <span className="flex items-center gap-[8px]">View all {ids.length}<Keys k={['Alt', 'I']} /></span>
              </button>
            )}
          </ItemCards>
        )}
        <div className="flex w-full gap-[8px]">
          <AddItemButtons onItems={onItems} onScan={onScan ?? onItems} />
          {onByAmount && (
            <button type="button" className={ACTION} onClick={onByAmount}>
              <img alt="" className="block size-[16px]" src="/figma/nb-rupee-add.svg" />By amount<Keys k={['Alt', 'A']} />
            </button>
          )}
        </div>
      </div>

      <div className="flex w-full flex-col gap-[8px] rounded-[16px] border border-default p-[16px]">
        <ExtraRows label="Gross Amount" items={total} cut={cutOf(cart)} discount={discount} charges={charges} onRemoveCharge={onRemoveCharge ?? (() => {})} />
        {gstRows(gst).map(g => <SumRow key={g.label} label={g.label} value={g.value} cls="text-placeholder" />)}
        <DottedLine />
        <div className="flex w-full items-center justify-between">
          <span className="text-body-large font-medium text-ink">Net Amount</span>
          <span className="text-heading-h3 font-semibold text-ink">{rupees(newTotal)}</span>
        </div>
        {paid && <>
          <SumRow label={paid.owed ? 'Bill before' : `Paid earlier · ${paid.by}`} value={`– ${rupees(paid.amount)}`} />
          {newTotal >= paid.amount
            ? <SumRow label="Collect from customer" value={rupees(newTotal - paid.amount)} cls="font-medium text-brand" />
            : <>
              {offDues > 0 && <SumRow label="Off their dues" value={rupees(offDues)} cls="font-medium text-success" />}
              {less > offDues && <SumRow label="Refund to customer" value={rupees(less - offDues)} cls="font-medium text-success" />}
            </>}
        </>}
        <div className="pt-[8px]"><ExtraButtons discount={discount} onCharge={onCharge} onDiscount={onDiscount} /></div>
      </div>

      {/* side by side, in line with the two item columns; under each other in a narrow window */}
      {!paid && (
        <div className="@container">
          <div className="grid grid-cols-[minmax(0,1fr)] gap-x-[8px] gap-y-[16px] @[600px]:grid-cols-2">
            <BillDateRow date={date} onChange={onDate} />
            <BilledByRow by={by} onChange={onBy} />
          </div>
        </div>
      )}
    </div>
  )
}
