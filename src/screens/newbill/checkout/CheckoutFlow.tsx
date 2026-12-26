// Checkout flow over the New bill Pick-items page (Figma section 3465:62416).
// 03c checkout (UPI default) → 03d cash/card → 03e split → 04 UPI QR inline: a full-screen page (sidebar + top bar with back,
// items/customer/discount column | payment column, keyboard hints at the bottom). 04b Bill paid → 04c Print bill: pop-ups
// over that page, each in a centred <FrameBox> at its Figma frame coordinates.
// `edit` = 06h Edit order (section 3465:62419): the same page over a paid bill; it collects or refunds only the difference.
import { useEffect, useRef, useState, type ReactNode } from 'react'
import Overlay from '../../../components/ui/Overlay'
import Button, { SheetButtons } from '../../../components/ui/Button'
import PopupFooter, { type FooterHint } from '../../../components/ui/PopupFooter'
import { KBD_ENTER } from '../../../components/ui/Kbd'
import { FrameBox } from '../../../nav'
import { phoneLinkOpen } from '../../../components/phoneScanner'
import TopBar from '../../../components/TopBar'
import { ModalHeader } from './parts'
import OrderOptions from '../../../components/ui/OrderOptions'
import type { ToastNote } from '../../../components/ui/Toast'
import { keyName } from '../parts'
import LeftColumn from './LeftColumn'
import { itemsShown } from './ItemCards'
import { BILL_DATE } from './BillDateRow'
import { isCalendarOpen } from '../../../components/ui/DateRangeModal'
import { type Charge } from './extras'
import { AddChargeModal, DiscountModal } from './ChargeDiscountModals'
import AllItemsModal from './AllItemsModal'
import SelectCustomerModal, { AddBillCustomer, openBillCustomer, useCustomerOf, useStaff, type BillCustomer, type Staff } from '../SelectCustomerModal'
import AddByAmountModal from '../AddByAmountModal'
import EditPriceModal from '../EditPriceModal'
import { LineWeight } from '../EnterQuantityModal'
import { gstOf } from '../gst'
import { PaymentPane } from '../QuickBillModal'
import { DEMO_CART, amountLine, nextItemName, lineTotal, rupees, withBulkPrices, withPrice, type Cart } from '../data'
import { NO_PAYMENT, canTake, isOther, paidTitle, payLabel, type PayId, type SplitParts } from '../payments'
import { SPLIT_BOX } from '../SplitPayment'
import { owedFor } from '../../customers/customersState'
import { paidLine } from '../payments'
import { billById } from '../../../data/bills'
import { editBill, saveBill } from '../saveBill'
import { PaidBillSheet, billFromCart } from './BillPaid'
import { nextOrderNo } from '../../../data/orderNo'
import PrintBillBody from './PrintBill'
import { OffDues, RefundPicker, type RefundBy } from '../../orders/refund'
import './checkout.css'

type Step = 'single' | 'paid' | 'print'

/** Pop-up frame position/size, straight from the Figma frames. */
const FRAME: Record<'paid' | 'print', { left: number; top: number; width: number }> = {
  paid: { left: 250, top: 149, width: 940 },   // 04b
  print: { left: 280, top: 127, width: 880 },  // 04c
}

const esc = (label: string): FooterHint => ({ k: 'Esc', label })
const enter = (label: string): FooterHint => ({ icon: KBD_ENTER, label })

export function Modal({ step, gap, children }: { step: 'paid' | 'print'; gap: number; children: ReactNode }) {
  return (
    <FrameBox>
      <div role="dialog" aria-modal className="co-root pop-card pop-in absolute bg-surface flex flex-col items-start overflow-clip p-[24px] rounded-[28px]" style={{ ...FRAME[step], gap }}>
        <SheetButtons>{children}</SheetButtons>
      </div>
    </FrameBox>
  )
}

/** Full-screen checkout page (Figma "Content" 290,16 · 1134 wide): top bar with back, two 538 columns split by a 1px
 *  divider (gap 28), keyboard hints pinned to the bottom. Covers the New Order pop-up and the page behind it. */
export function CheckoutPage({ onBack, left, right, hints, title = 'Checkout', subtitle, action }: { onBack: () => void; left: ReactNode; right: ReactNode; hints: FooterHint[]; title?: string; subtitle?: string; /** header button, before Help */ action?: ReactNode }) {
  return (
    <div data-co-page className="whole-page animate-[fadeIn_200ms_ease-out]">
      <main className="co-root absolute inset-x-[24px] top-[24px] bottom-[16px] flex flex-col gap-[16px]">
        <TopBar title={title} subtitle={subtitle} onBack={onBack} backKey="Esc" right={action && <span className="mr-[8px] flex">{action}</span>} />
        <div className="flex flex-1 flex-col gap-[16px] min-h-0 w-full">
          <div className="flex flex-1 gap-[24px] items-stretch min-h-0 w-full">
            <div className="flex-1 min-w-0 overflow-y-auto slim-scrollbar edge-bar">{left}</div>
            <div className="w-px shrink-0 bg-neutral-200" />
            <div className="flex-1 min-w-0 overflow-y-auto slim-scrollbar edge-bar">{right}</div>
          </div>
          <PopupFooter divider={false} hints={hints} />
        </div>
      </main>
    </div>
  )
}

export default function CheckoutFlow({ onClose, onDone, onHeld, cart: cartIn, setCart: setCartIn, onHold, onAddMore, onScan, onByAmount, onCancel, edit, onNewOrder, billNo: billNoIn }: {
  onClose: () => void; onDone: () => void
  /** this bill's Order ID (New bill passes its own; previews get a fresh one) */
  billNo?: string
  /** Bill paid › Options: an edited or cancelled bill starts a new order with this toast */
  onNewOrder?: (note: ToastNote) => void
  /** Bill paid's orders-on-hold row / Alt O: start a new order with Orders on hold open */
  onHeld?: () => void
  /** Alt X: cancel the whole bill (asks first, 03x) */
  onCancel?: () => void
  /** "Add more items": back to the picker in add-more mode (defaults to onClose) */
  onAddMore?: () => void
  onScan?: () => void
  /** Alt A: add an item by amount, then come back here */
  onByAmount?: () => void
  /** 03t: park the bill as an order on hold */
  onHold?: (total: number) => void
  /** the bill being checked out (falls back to the Figma demo cart in previews) */
  cart?: Cart; setCart?: (fn: (c: Cart) => Cart) => void
  /** 06h Edit order of a paid bill: Esc goes back to it, saving calls onSaved with the toast text */
  edit?: { orderNo: string; by: string; onSaved: (detail: string) => void }
}) {
  const [step, setStep] = useState<Step>('single')
  // more on a bill that is all on credit goes on credit too, unless another way is picked
  const [method, setMethod] = useState<PayId>(edit?.by === 'Pay later' ? 'later' : 'upi')
  const upi = method === 'upi'
  const [ownCart, setOwnCart] = useState<Cart>(DEMO_CART)
  const cart = cartIn ?? ownCart
  const setCart = (fn: (c: Cart) => Cart) => (setCartIn ?? setOwnCart)(c => withBulkPrices(fn(c)))
  const ids = Object.keys(cart)
  // Edit order starts from the bill as it was paid; a new bill from nothing
  const [was] = useState(() => (edit ? billById(edit.orderNo)?.receipt : undefined))
  const [discount, setDiscount] = useState(was?.discount ?? 0)
  const [charges, setCharges] = useState<Charge[]>(was?.charges ?? [])
  const [sheet, setSheet] = useState<'charge' | 'discount' | 'all' | 'amount' | 'customer' | { newCustomer: string } | null>(null)
  const [pricing, setPricing] = useState<string | null>(null) // Edit price of this item, also over All items
  const [weighing, setWeighing] = useState<string | null>(null) // weight of this loose item, also over All items
  const [itemHi, setItemHi] = useState(-1) // ↑ ↓ pick a bill line in the left column, ← → (or − +) change its qty
  const [customer, setCustomer] = useState<BillCustomer | null>(useCustomerOf(was?.customer))
  const staff = useStaff()
  const [by, setBy] = useState<Staff>(staff[0])
  const [date, setDate] = useState<Date | null>(null) // Bill Date: null = today
  const [split, setSplit] = useState<SplitParts | null>(null)
  const [payRef, setPayRef] = useState('') // cheque or bank reference number
  const [billNo] = useState(() => billNoIn ?? nextOrderNo())
  const itemsTotal = ids.reduce((t, id) => t + lineTotal(cart[id]), 0)
  const extra = charges.reduce((t, c) => t + c.amount, 0) - discount
  const toCollect = Math.max(0, itemsTotal + extra) + gstOf(cart, extra).added
  const qty = ids.reduce((t, id) => t + cart[id].qty, 0)
  // 06h: what the customer paid when the edit began; only the difference is collected or refunded
  const [paidEarlier] = useState(toCollect)
  const diff = toCollect - paidEarlier
  // less than before: first off what is still due, only the rest is given back
  const [owed] = useState(edit ? owedFor(edit.orderNo) : 0)
  const offDues = Math.min(owed, Math.max(0, -diff)), giveBack = Math.max(0, -diff) - offDues
  const [refundBy, setRefundBy] = useState<RefundBy>('upi')
  const inc = (id: string) => setCart(c => (c[id] && c[id].grams == null ? { ...c, [id]: { ...c[id], qty: c[id].qty + 1 } } : c))
  const dec = (id: string) => setCart(c => { const n = { ...c }; const l = n[id]; if (!l) return c; if (l.qty > 1 && l.grams == null) n[id] = { ...l, qty: l.qty - 1 }; else delete n[id]; return n })
  // a full discount: the bill is saved with no payment
  const free = !edit && ids.length > 0 && toCollect === 0
  const paidBy = !toCollect ? NO_PAYMENT : payLabel(method, split)

  // new style: the UPI QR is already on screen, so collecting just marks the bill received
  const receipt = (amount: number, at = date ?? new Date()) => ({ ...billFromCart(cart, { id: billNo, method: paidBy, customer, discount, charges, amount, billedBy: by }), at, ...(method === 'split' && split && { split }), ...(isOther(method) && payRef && { payRef }) })
  const [paidBill, setPaidBill] = useState(() => receipt(toCollect))
  const collect = () => {
    const due = edit ? diff : toCollect
    if (due > 0 && !canTake(method, split, due, customer)) return
    if (!edit) {
      if (!ids.length) return
      const bill = receipt(toCollect)
      saveBill({ receipt: bill, cart, method: free ? 'upi' : method, split, customer, by })
      setPaidBill(bill)
      return setStep('paid')
    }
    if (diff < 0) editBill(edit.orderNo, cart, diff, refundBy, receipt)
    else editBill(edit.orderNo, cart, diff, method, receipt, split)
    edit.onSaved(diff > 0 ? `Collected ${rupees(diff)} by ${paidBy}` : diff < 0 ? [giveBack && `Refund ${rupees(giveBack)} by ${refundBy === 'upi' ? 'UPI' : 'Cash'}`, offDues && `${rupees(offDues)} off their dues`].filter(Boolean).join(' · ') : 'No change in the amount')
  }

  const picked = Object.keys(cart).reverse()[itemHi] as string | undefined
  const pickItem = (d: 1 | -1) => {
    (document.activeElement as HTMLElement | null)?.blur() // the keys now belong to the item, not to a box
    setItemHi(h => Math.max(-1, Math.min(itemsShown(ids.length) - 1, h + d)))
  }

  // keyboard: Esc / Enter / P / Ctrl+Enter as hinted in each footer
  const keys = useRef<(e: KeyboardEvent) => void>(() => {})
  keys.current = (e: KeyboardEvent) => {
    // a pop-up on top (charge, discount, Select payment method…) handles its own keys
    if (sheet || pricing || weighing || isCalendarOpen() || document.querySelectorAll('[data-popup]').length > popupsAtStart.current) return
    if (e.defaultPrevented) return // already handled (the payment pane's F9 / Ctrl Enter): don't press Enter again on Bill paid
    const enterKey = e.key === 'Enter' && !e.repeat // a held Enter (that opened Checkout) never marks the bill received
    const k = keyName(e) // physical key, so Mac Option (which types ø, π…) matches too
    if (e.key === 'Escape') {
      ({ single: onClose, paid: onDone, print: () => setStep('paid') })[step]()
    } else if (enterKey && (!(e.target instanceof HTMLInputElement) || e.target.name === SPLIT_BOX)) {
      if (step === 'single') collect()
      else if (step === 'paid') onDone()
      else if (step === 'print' && (e.ctrlKey || e.metaKey)) setStep('paid')
    } else if (step === 'paid' && k === 'Alt+o' && onHeld) { e.preventDefault(); onHeld() }
    else if (step === 'single') {
      // 03c Alt keys (Alt 1–5 / Alt H / F9 live in the payment pane)
      const map: Record<string, (() => void) | undefined> = {
        'Alt+x': onCancel, 'Alt+i': () => setSheet('all'), 'Alt+m': onAddMore ?? onClose, 'Alt+a': onByAmount, F4: onScan, 'Alt+s': onScan,
        'Alt+r': () => setSheet('charge'), 'Alt+k': () => setSheet('discount'), 'Alt+u': openBillCustomer,
        'Alt+y': () => document.getElementById('billed-by')?.click(), 'Alt+c': () => document.getElementById(BILL_DATE)?.click(),
        ArrowDown: () => pickItem(1), ArrowUp: () => pickItem(-1),
        ...(ids.length && !(e.target instanceof HTMLInputElement) && { [e.key === 'E' ? 'E' : 'e']: () => setPricing(picked ?? [...ids].reverse()[0]) }),
        // not while typing (← → move the cursor there), and a loose item has no − + buttons
        ...(picked && cart[picked].grams == null && !(e.target instanceof HTMLInputElement) && {
          ArrowRight: () => inc(picked), '+': () => inc(picked), '=': () => inc(picked), ArrowLeft: () => dec(picked), '-': () => dec(picked),
        }),
        ...(edit && giveBack > 0 && { 'Alt+1': () => setRefundBy('upi'), 'Alt+2': () => setRefundBy('cash') }), // 06h refund by
      }
      const f = map[k]
      if (!f) return
      f()
    }
    else return
    e.preventDefault()
  }
  // pop-ups already open when this page opened (Edit order sits in one) are not on top of it
  const popupsAtStart = useRef(0)
  useEffect(() => {
    popupsAtStart.current = document.querySelectorAll('[data-popup]').length
    // New Order's search box sits behind this page and would keep the cursor, so Enter would type into it instead of collecting
    ;(document.activeElement as HTMLElement | null)?.blur()
    const h = (e: KeyboardEvent) => { if (!phoneLinkOpen()) keys.current(e) }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [])

  const hints: FooterHint[] = edit
    ? [esc('Back to bill'), enter(diff > 0 ? (upi ? 'Collect payment' : 'Mark received') : giveBack > 0 ? 'Save & refund' : 'Save changes')]
    : [esc('Back to items'), enter(free ? 'Save bill' : method === 'later' ? 'Save on credit' : 'Generate Bill'), { k: ['Alt', 'X'], label: 'Cancel bill' }]

  if (ids.length) hints.push({ k: ['↑', '↓'], label: 'Select' }, { k: ['←', '→'], label: 'Qty' })

  // 06h right column when nothing is left to collect: refund the difference, or just save
  const refundPane = (
    <div className="flex w-full flex-col gap-[16px]">
      {diff < 0 ? <>
        {offDues > 0 && <OffDues amount={offDues} />}
        {giveBack > 0 && <RefundPicker amount={rupees(giveBack)} value={refundBy} onChange={setRefundBy} keys={['Alt', '1', '2']} />}
      </> : <p className="w-full rounded-[16px] bg-brand/5 p-[8px] text-body-small leading-[1.4] text-brand">Change qty, weight, customer or discount. What to collect or refund shows here.</p>}
      <Button className="w-full" onClick={collect}>{giveBack > 0 ? `Save & refund ${rupees(giveBack)}` : 'Save changes'}</Button>
    </div>
  )

  const page = (
    <CheckoutPage onBack={onClose} hints={hints}
      title={edit ? 'Edit order' : undefined}
      action={onCancel && !edit && <Button size="md" variant="stop" className="h-[42px]" icon="/figma/opt-cancel.svg" keys="Alt X" onClick={onCancel}>Cancel bill</Button>}
      subtitle={edit ? paidLine(edit.orderNo, paidEarlier, edit.by, owed) : `Bill ${billNo} · ${ids.length} items · ${qty} qty`}
      left={<LeftColumn hi={step === 'single' ? itemHi : -1} paid={edit && { amount: paidEarlier, by: edit.by, owed }} cart={cart} onInc={inc} onDec={dec} onPrice={setPricing} onWeight={setWeighing} onItems={onAddMore ?? onClose} onScan={onScan ?? onAddMore ?? onClose} onByAmount={onByAmount} discount={discount} charges={charges}
        onCharge={() => setSheet('charge')} onDiscount={() => setSheet('discount')} onRemoveCharge={i => setCharges(c => c.filter((_, j) => j !== i))} onShowAll={() => setSheet('all')} customer={customer} onCustomer={() => setSheet('customer')} onPickCustomer={setCustomer} onAddCustomer={newCustomer => setSheet({ newCustomer })} by={by} onBy={setBy} date={date} onDate={setDate} />}
      right={
        edit && diff <= 0 ? refundPane
          : <PaymentPane billDate={date ?? undefined} free={free} keysOn={!sheet && !pricing && !weighing && step === 'single'} customer={customer} setCustomer={setCustomer} value={edit ? diff : toCollect} title={edit ? `Collect ${rupees(diff)} by` : undefined} action={edit ? 'Received' : undefined} method={method} setMethod={setMethod} split={split} setSplit={setSplit} payRef={payRef} setPayRef={setPayRef} onHold={() => (onHold ? onHold(toCollect) : onClose())} onReceived={collect} />
      } />
  )

  if (step === 'paid') {
    return (
      <>
        {page}
        {/* above the page's sidebar */}
        <div className="absolute inset-0 z-[60]">
        <Overlay />
        <Modal step="paid" gap={24}>
          <PaidBillSheet title={free ? 'Bill saved' : paidTitle(paidBy)} subtitle={`Bill ${billNo} · ${customer?.name ?? 'Walk-in Customer'}`} onClose={onDone}
            options={<OrderOptions amount={toCollect} orderNo={billNo} paidBy={paidBy} cart={cart} onNewOrder={onNewOrder} />}
            bill={paidBill}
            onHeld={onHeld} onPrint={() => setStep('print')} onNewOrder={onDone} />
        </Modal>
        </div>
      </>
    )
  }

  if (step === 'print') {
    return (
      <>
        {page}
        {/* above the page's sidebar */}
        <div className="absolute inset-0 z-[60]">
        <Overlay />
        <Modal step="print" gap={24}>
          <ModalHeader size="sm" title="Print bill" subtitle={`Bill ${billNo} · ${customer?.name ?? 'Walk-in Customer'} · ${rupees(toCollect)}`} onClose={() => setStep('paid')} />
          <PrintBillBody bill={paidBill} />
          <PopupFooter
            hints={[esc('Cancel'), { k: ['↑', '↓'], label: 'Choose' }, { k: 'Ctrl', icon: KBD_ENTER, label: 'Save and print' }]}
            actions={<>
              <Button variant="secondary" onClick={() => setStep('paid')}>Cancel</Button>
              <Button onClick={() => setStep('paid')}>Save and print</Button>
            </>}
          />
        </Modal>
        </div>
      </>
    )
  }

  if (!sheet && !pricing && !weighing) return page
  return (
    <>
      {page}
      <div className="absolute inset-0 z-[60]">
        {sheet === 'charge' && <AddChargeModal onClose={() => setSheet(null)} onAdd={(name, amount) => { setCharges(c => [...c, { name, amount }]); setSheet(null) }} />}
        {sheet === 'customer' && <SelectCustomerModal current={customer} onClose={() => setSheet(null)} onPick={c => { setCustomer(c); setSheet(null) }} />}
        {typeof sheet === 'object' && sheet && <AddBillCustomer typed={sheet.newCustomer} onClose={() => setSheet(null)} onPick={c => { setCustomer(c); setSheet(null) }} />}
        {sheet === 'all' && <AllItemsModal cart={cart} paused={!!pricing || !!weighing} onInc={inc} onDec={dec} onPrice={setPricing} onWeight={setWeighing} onByAmount={() => setSheet('amount')}
          onItems={() => { setSheet(null); (onAddMore ?? onClose)() }} onScan={() => { setSheet(null); (onScan ?? onAddMore ?? onClose)() }} onClose={() => setSheet(null)} />}
        {sheet === 'amount' && <AddByAmountModal onClose={() => setSheet('all')} onAdd={(amount, qty, name) => {
          const id = amountLine(amount, name || nextItemName(cart))
          setCart(c => ({ ...c, [id]: { qty, unit: amount } }))
          setSheet('all')
        }} />}
        {sheet === 'discount' && <DiscountModal itemsTotal={itemsTotal} current={discount} onClose={() => setSheet(null)} onApply={d => { setDiscount(d); setSheet(null) }} />}
        {weighing && cart[weighing] && <LineWeight id={weighing} line={cart[weighing]} onClose={() => setWeighing(null)} onSave={grams => { setCart(c => ({ ...c, [weighing]: { ...c[weighing], grams } })); setWeighing(null) }} />}
        {pricing && cart[pricing] && <EditPriceModal cart={cart} id={pricing} onClose={() => setPricing(null)} onSave={v => { setCart(c => withPrice(c, pricing, v)); setPricing(null) }} />}
      </div>
    </>
  )
}
