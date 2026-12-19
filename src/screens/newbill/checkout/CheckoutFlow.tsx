// Checkout flow over the New bill Pick-items page (Figma section 3465:62416).
// 03c checkout (UPI default) → 03d cash/card → 03e split → 04 UPI QR inline: a full-screen page (sidebar + top bar with back,
// items/customer/discount column | payment column, keyboard hints at the bottom). 04b Bill paid → 04c Print bill: pop-ups
// over that page, each in a centred <FrameBox> at its Figma frame coordinates.
import { useEffect, useRef, useState, type ReactNode } from 'react'
import Overlay from '../../../components/ui/Overlay'
import Button from '../../../components/ui/Button'
import PopupFooter, { type FooterHint } from '../../../components/ui/PopupFooter'
import { KBD_ENTER } from '../../../components/ui/Kbd'
import { FrameBox } from '../../../nav'
import TopBar from '../../../components/TopBar'
import { ModalHeader } from './parts'
import OrderOptions from '../../../components/ui/OrderOptions'
import { keyName } from '../parts'
import LeftColumn, { DISCOUNT, type Charge } from './LeftColumn'
import { AddChargeModal, DiscountModal } from './ChargeDiscountModals'
import AllItemsModal from './AllItemsModal'
import SelectCustomerModal, { BILL_CUSTOMERS, type BillCustomer } from '../SelectCustomerModal'
import AddByAmountModal from '../AddByAmountModal'
import { PaymentPane } from '../QuickBillModal'
import { DEMO_CART, byId, lineTotal, rupees, type Cart } from '../data'
import { ICON } from '../assets'
import type { PayId } from '../SelectPaymentModal'
import BillPaidBody, { PAID_ICONS } from './BillPaid'
import PrintBillBody from './PrintBill'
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
      <div role="dialog" aria-modal className="co-root pop-in absolute bg-white flex flex-col items-start overflow-clip p-[24px] rounded-[28px]" style={{ ...FRAME[step], gap }}>
        {children}
      </div>
    </FrameBox>
  )
}

/** Full-screen checkout page (Figma "Content" 290,16 · 1134 wide): top bar with back, two 538 columns split by a 1px
 *  divider (gap 28), keyboard hints pinned to the bottom. Covers the New Order pop-up and the page behind it. */
export function CheckoutPage({ onBack, left, right, hints, title = 'Checkout', subtitle = 'Bill #B-2043 · 8 items · 12 qty' }: { onBack: () => void; left: ReactNode; right: ReactNode; hints: FooterHint[]; title?: string; subtitle?: string }) {
  return (
    <div className="absolute inset-0 bg-white animate-[fadeIn_200ms_ease-out]">
      <main className="co-root absolute inset-x-[24px] top-[24px] bottom-[16px] flex flex-col gap-[24px]">
        <TopBar title={title} subtitle={subtitle} onBack={onBack} />
        <div className="flex flex-1 flex-col gap-[16px] min-h-0 pt-[8px] w-full">
          <div className="flex flex-1 gap-[24px] items-stretch min-h-0 w-full">
            <div className="flex-1 min-w-0 overflow-y-auto no-scrollbar">{left}</div>
            <div className="w-px shrink-0 bg-[#e4e4e4]" />
            <div className="flex-1 min-w-0 overflow-y-auto no-scrollbar">{right}</div>
          </div>
          <PopupFooter divider={false} hints={hints} />
        </div>
      </main>
    </div>
  )
}

export default function CheckoutFlow({ onClose, onDone, onHeld, cart: cartIn, setCart: setCartIn, onHold, onAddMore, onScan, onCancel }: {
  onClose: () => void; onDone: () => void
  /** Bill paid's orders-on-hold row / Alt O: start a new order with Orders on hold open */
  onHeld?: () => void
  /** Alt X: cancel the whole bill (asks first, 03x) */
  onCancel?: () => void
  /** "Add more items": back to the picker in add-more mode (defaults to onClose) */
  onAddMore?: () => void
  onScan?: () => void
  /** 03t: park the bill as an order on hold */
  onHold?: (total: number) => void
  /** the bill being checked out (falls back to the Figma demo cart in previews) */
  cart?: Cart; setCart?: (fn: (c: Cart) => Cart) => void
}) {
  const [step, setStep] = useState<Step>('single')
  const [method, setMethod] = useState<PayId>('upi1')
  const upi = method === 'upi1' || method === 'upi2'
  const [ownCart, setOwnCart] = useState<Cart>(DEMO_CART)
  const cart = cartIn ?? ownCart
  const setCart = setCartIn ?? setOwnCart
  const ids = Object.keys(cart)
  const [discount, setDiscount] = useState(DISCOUNT)
  const [charges, setCharges] = useState<Charge[]>([])
  const [sheet, setSheet] = useState<'charge' | 'discount' | 'all' | 'amount' | 'customer' | null>(null)
  const [customer, setCustomer] = useState<BillCustomer | null>(BILL_CUSTOMERS[0])
  const itemsTotal = ids.reduce((t, id) => t + lineTotal(cart[id]), 0)
  const toCollect = Math.max(0, itemsTotal - discount + charges.reduce((t, c) => t + c.amount, 0))
  const qty = ids.reduce((t, id) => t + cart[id].qty, 0)
  const inc = (id: string) => setCart(c => (c[id] && c[id].grams == null ? { ...c, [id]: { ...c[id], qty: c[id].qty + 1 } } : c))
  const dec = (id: string) => setCart(c => { const n = { ...c }; const l = n[id]; if (!l) return c; if (l.qty > 1 && l.grams == null) n[id] = { ...l, qty: l.qty - 1 }; else delete n[id]; return n })
  const paidBy = method === 'split' ? 'Split' : upi ? 'UPI' : method === 'cash' ? 'Cash' : 'Card'

  // new style: the UPI QR is already on screen, so collecting just marks the bill received
  const collect = () => setStep('paid')

  // keyboard: Esc / Enter / P / Ctrl+Enter as hinted in each footer
  const keys = useRef<(e: KeyboardEvent) => void>(() => {})
  keys.current = (e: KeyboardEvent) => {
    // a pop-up on top (charge, discount, Select payment method…) handles its own keys
    if (sheet || document.querySelector('[data-popup]')) return
    if (e.defaultPrevented) return // already handled (the payment pane's F9 / Ctrl Enter): don't press Enter again on Bill paid
    const enterKey = e.key === 'Enter' && !e.repeat // a held Enter (that opened Checkout) never marks the bill received
    const k = keyName(e) // physical key, so Mac Option (which types ø, π…) matches too
    if (e.key === 'Escape') {
      ({ single: onClose, paid: onDone, print: () => setStep('paid') })[step]()
    } else if (enterKey && !(e.target instanceof HTMLInputElement)) {
      if (step === 'single') collect()
      else if (step === 'paid') onDone()
      else if (step === 'print' && (e.ctrlKey || e.metaKey)) setStep('paid')
    } else if (step === 'paid' && k === 'p') setStep('print')
    else if (step === 'paid' && k === 'Alt+o' && onHeld) { e.preventDefault(); onHeld() }
    else if (step === 'single') {
      // 03c Alt keys (Alt 1–4 / Alt H / F9 live in the payment pane)
      const map: Record<string, (() => void) | undefined> = {
        'Alt+x': onCancel, 'Alt+i': () => setSheet('all'), 'Alt+m': onAddMore ?? onClose, F4: onScan,
        'Alt+r': () => setSheet('charge'), 'Alt+k': () => setSheet('discount'), 'Alt+u': () => setSheet('customer'),
        'Alt+s': () => document.getElementById('billed-by')?.focus(),
      }
      const f = map[k]
      if (!f) return
      f()
    }
    else return
    e.preventDefault()
  }
  useEffect(() => {
    // New Order's search box sits behind this page and would keep the cursor, so Enter would type into it instead of collecting
    ;(document.activeElement as HTMLElement | null)?.blur()
    const h = (e: KeyboardEvent) => keys.current(e)
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [])

  const hints: FooterHint[] = [esc('Back to items'), enter(upi ? 'Collect payment' : 'Mark received'), { k: ['Alt', 'X'], label: 'Cancel bill' }]

  const page = (
    <CheckoutPage onBack={onClose} hints={hints} subtitle={`Bill #B-2043 · ${ids.length} items · ${qty} qty`}
      left={<LeftColumn onCancel={onCancel} cart={cart} onInc={inc} onDec={dec} onItems={onAddMore ?? onClose} onScan={onScan ?? onAddMore ?? onClose} discount={discount} charges={charges}
        onCharge={() => setSheet('charge')} onDiscount={() => setSheet('discount')} onRemoveCharge={i => setCharges(c => c.filter((_, j) => j !== i))} onShowAll={() => setSheet('all')} customer={customer} onCustomer={() => setSheet('customer')} />}
      right={
        <PaymentPane keysOn={!sheet && step === 'single'} value={toCollect} method={method} setMethod={setMethod} onHold={() => (onHold ? onHold(toCollect) : onClose())} onReceived={collect} />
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
          <ModalHeader title="Bill paid" subtitle="Bill #B-2043 · 8 items · 12 qty" onClose={onDone} action={<OrderOptions amount="₹1,700" />} />
          <BillPaidBody method={paidBy} onHeld={onHeld} />
          <PopupFooter
            hints={[enter('New order'), { k: 'P', label: 'Print bill' }, { k: 'O', label: 'Options' }, esc('Close')]}
            actions={<>
              <Button variant="secondary">Share bill</Button>
              <Button variant="secondary" icon={PAID_ICONS.download} aria-label="Download bill" />
              <Button variant="secondary" icon={PAID_ICONS.print} aria-label="Print bill" onClick={() => setStep('print')} />
              <Button icon="/figma/cust-add.svg" onClick={onDone}>New order</Button>
            </>}
          />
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
          <ModalHeader size="sm" title="Print bill" subtitle="Bill #B-2043 · Rahul Kumar · ₹1,700" onClose={() => setStep('paid')} />
          <PrintBillBody />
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

  if (!sheet) return page
  return (
    <>
      {page}
      <div className="absolute inset-0 z-[60]">
        {sheet === 'charge' && <AddChargeModal onClose={() => setSheet(null)} onAdd={(name, amount) => { setCharges(c => [...c, { name, amount }]); setSheet(null) }} />}
        {sheet === 'customer' && <SelectCustomerModal current={customer} onClose={() => setSheet(null)} onPick={c => { setCustomer(c); setSheet(null) }} />}
        {sheet === 'all' && <AllItemsModal cart={cart} onInc={inc} onDec={dec} onByAmount={() => setSheet('amount')} onClose={() => setSheet(null)} />}
        {sheet === 'amount' && <AddByAmountModal onClose={() => setSheet('all')} onAdd={(amount, qty, name) => {
          const id = `amt-${Date.now()}`
          byId[id] = { id, name: name || 'Item', img: ICON.quickBill, tags: [['By amount', 'navy']], price: rupees(amount), kind: 'single', unit: amount }
          setCart(c => ({ ...c, [id]: { qty, unit: amount } }))
          setSheet('all')
        }} />}
        {sheet === 'discount' && <DiscountModal itemsTotal={itemsTotal} current={discount} onClose={() => setSheet(null)} onApply={d => { setDiscount(d); setSheet(null) }} />}
      </div>
    </>
  )
}
