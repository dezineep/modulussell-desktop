// 04b · Bill paid pop-up body (Figma 3233:37808, updated Dec); its parts are shared with 19o PO created: Paid card + customer left, bill summary right; details fade in
// (keyframes from get_motion_context, 2.5s timeline — played once here; see checkout.css).
import { Suspense, lazy, useEffect, useRef, useState, type CSSProperties, type ReactNode, type Ref } from 'react'
import Button from '../../../components/ui/Button'
import { Keys } from '../../../components/ui/Kbd'
import { StagePortal } from '../../../nav'
import { owedOn, useCustomersState } from '../../customers/customersState'
import PopupFooter from '../../../components/ui/PopupFooter'
import Toast from '../../../components/ui/Toast'
import MoreBelow from '../../../components/ui/MoreBelow'
import { bills, type SavedBill } from '../../../data/bills'
import { Line, ModalHeader } from './parts'
import { RoleChip, useStaff } from '../SelectCustomerModal'
import { HeldRow } from '../HeldOrdersModal'
import { paidAt } from '../../../data/orderNo'
import { NO_PAYMENT, PART_PAID, creditDue, splitLines, type SplitParts } from '../payments'
import { gstOf, gstRows } from '../gst'
import { byId, cutOf, fmtWeight, lineTotal, lineWas, type Cart } from '../data'
import type { BillCustomer } from '../SelectCustomerModal'

const img = {
  illus: "/figma/7ba48320-f0c8-4c5d-a7ce-a43e009dfe21.svg",
  check: "/figma/efe5b151-bec7-4ffa-9f09-1fbd7f5e5c64.svg",
  copy: "/figma/74b48bef-f9a8-4f64-9e89-7ce8d6422a5a.svg",
  user: "/figma/c698660a-ccd1-4f68-a725-5c9d6179c6d1.svg",
  line: "/figma/15b314d3-a3eb-4fd2-ac8e-96ea393d7d1e.svg",
}

/** 04b left column (Figma 5300:120935): white Paid card, illustration + amount + status, time, ID chip (click copies the ID).
 *  Shared by Bill paid, Order details and PO created. */
export function PaidCard({ amount, status, time, id, due }: { amount: string; status: string; time: string; id: string
  /** Pay later: status reads amber (money not in yet) */
  due?: boolean }) {
  const [copied, setCopied] = useState(false)
  const copy = () => {
    navigator.clipboard?.writeText(id.replace(/^.*:\s*/, '')).catch(() => undefined)
    setCopied(true)
  }
  useEffect(() => {
    if (!copied) return
    const t = setTimeout(() => setCopied(false), 1500)
    return () => clearTimeout(t)
  }, [copied])
  return (
    <div className="bg-surface border border-default flex flex-col items-center px-[16px] py-[24px] rounded-[20px] w-full">
      <div className="flex flex-col gap-[8px] items-center">
        <div className="h-[96px] relative w-[120px]">
          <img alt="" className="co-illus absolute block h-[96px] left-0 top-0 w-[120px]" src={img.illus} />
          <img alt="" className="co-check absolute block left-[66px] size-[40px] top-[48px]" src={img.check} />
        </div>
        <div className="co-fade flex flex-col font-semibold gap-[8px] items-center text-center">
          <p className="leading-none text-display-large text-ink tracking-[-1.2px]">{amount}</p>
          <p className={`leading-[1.2] text-body-large tracking-[-0.32px] ${due ? 'text-warning' : 'text-success'}`}>{status}</p>
        </div>
        <p className="co-fade font-medium leading-[1.2] text-neutral-470 text-body-small text-center tracking-[-0.24px] whitespace-nowrap">{time}</p>
        {/* click copies the ID; the chip says so for 1.5 s (green, tick) */}
        <button type="button" title="Copy" onClick={copy} aria-label={copied ? 'Copied' : `Copy ${id}`}
          className={`co-fade press transition-colors flex gap-[8px] items-center px-[8px] py-[4px] rounded-[40px] ${copied ? 'bg-success/10' : 'bg-brand/10 hover:bg-brand/16'}`}>
          <span aria-live="polite" className={`font-normal leading-[normal] text-body-small whitespace-nowrap ${copied ? 'text-success-610' : 'text-brand'}`}>{copied ? `${id.replace(/\s*:.*/, '')} copied` : id}</span>
          <img alt="" className="block size-[14px]" src={copied ? '/icons/tick.svg' : img.copy} />
        </button>
      </div>
    </div>
  )
}

/** Customer (bill) or Vendor (PO) under the Paid card. */
/** true when a menu or another pop-up layer sits above `el` (a layer that contains `el` is the one it lives in) */
const coveredFrom = (el: Element | null) => !!document.querySelector('[role="menu"]') || [...document.querySelectorAll('[data-popup]')].some(p => !p.contains(el))

const CustomerDetails = lazy(() => import('../../customers/CustomerDetails'))

/** Customer (bill) or Vendor (PO) under the Paid card. With `onOpen` the card is a button: arrow + key cap open the profile. */
export function ContactBlock({ label, name, phone, onOpen, keys }: { label: string; name: string; phone?: string; onOpen?: () => void; keys?: string[] }) {
  const Card = onOpen ? 'button' : 'div'
  return (
    <div className="flex flex-col gap-[4px] items-start w-full">
      <p className="font-medium leading-[1.1] text-default text-body-medium tracking-[-0.14px] w-full">{label}</p>
      <Card {...(onOpen ? { type: 'button' as const, onClick: onOpen, 'aria-label': `Open ${name}'s profile` } : {})}
        className={`border border-neutral-240 flex items-center justify-between p-[8px] pr-[16px] rounded-[20px] w-full text-left ${onOpen ? 'press transition-colors hover:border-brand' : ''}`}>
        <div className="flex gap-[4px] items-center">
          <img alt="" className="block size-[30px] m-[4px]" src={img.user} />
          <div className="flex flex-col gap-[4px] items-start leading-[1.2] whitespace-nowrap">
            <p className="font-medium text-brand text-body-large tracking-[-0.16px]">{name}</p>
            {phone && <p className="font-normal text-neutral-440 text-body-small tracking-[-0.12px]">{phone}</p>}
          </div>
        </div>
        {onOpen && (
          <span className="flex items-center gap-[8px]">
            {keys && <Keys k={keys} />}
            <img alt="" className="block size-[16px]" src="/figma/ap-chevron-right.svg" />
          </span>
        )}
      </Card>
    </div>
  )
}

/** Who made the bill, under the Customer card (read-only on a paid bill). */
function BilledByBlock(by: { name?: string; role?: string }) {
  const owner = useStaff()[0]
  const name = by.name ?? owner.name, role = by.role ?? owner.role
  return (
    <div className="flex flex-col gap-[8px] items-start w-full">
      <p className="font-medium leading-[1.1] text-default text-body-medium tracking-[-0.14px] w-full">Billed By</p>
      <div className="border border-neutral-240 flex gap-[8px] items-center px-[16px] py-[12px] rounded-[20px] w-full">
        <span className="text-body-medium leading-[1.2] text-default whitespace-nowrap">{name}</span>
        <RoleChip role={role} />
      </div>
    </div>
  )
}

type ReceiptLine = { chip: string; name: string; rate?: string; price?: string; was?: string }
type ReceiptRow = { label: string; value: string; green?: boolean }

/** The Paid card side stays in place while a long receipt scrolls beside it (↑ ↓ scroll it). Bill paid, Order details and PO created. */
/** The left column sets the height, so a pop-up is the same size for a bill of 2 items or 200: the receipt's items scroll. */
export function PaidColumns({ box, left, children }: { box?: Ref<HTMLDivElement>; left: ReactNode; children: ReactNode }) {
  return (
    <div ref={box} className="flex gap-[24px] w-full min-h-0 max-h-[600px]">
      <div className="flex flex-col gap-[24px] shrink-0 w-[340px] overflow-y-auto no-scrollbar">{left}</div>
      <div className="relative flex-1 min-w-0"><div className="absolute inset-0">{children}</div></div>
    </div>
  )
}

const Lines = ({ lines, back }: { lines: ReceiptLine[]; back?: boolean }) => <>{lines.map((it, i) => (
  <div key={`${it.name}-${i}`} className="col-span-3 grid grid-cols-subgrid items-center py-[4px]">
    <span className="bg-surface-muted flex flex-col items-center px-[8px] py-[4px] rounded-[16px] justify-self-start min-w-[34px] font-medium leading-[normal] text-neutral-590 text-body-small whitespace-nowrap">{it.chip}</span>
    <div className="flex flex-col gap-[4px] leading-[normal] min-w-0">
      <p className={`truncate font-medium text-body-small-plus ${back ? 'text-muted' : 'text-default'}`}>{it.name}</p>
      {it.rate && <p className="font-normal text-muted text-body-small">{it.rate}</p>}
    </div>
    <div className="flex flex-col gap-[4px] items-end leading-[normal] shrink-0 whitespace-nowrap">
      {it.was && !back && <p className="font-normal line-through text-muted text-caption-plus">{it.was}</p>}
      {it.price && <p className={`font-medium text-body-small-plus ${back ? 'line-through text-muted' : it.was ? 'text-success-610' : 'text-default'}`}>{it.price}</p>}
    </div>
  </div>
))}</>

/** Receipt card right of the Paid card: header, item lines (they scroll, the money below stays), what was returned, extra rows,
 *  total + "Paid by", or a line for each way (`ways`). Bill, Quick bill and PO share it. */
export function Receipt({ title, lines = [], back, note, rows = [], totalLabel = 'Net Amount', total, paidBy, ways = [] }: {
  title: string; lines?: ReceiptLine[]; /** returned items, under their own heading */ back?: { title: string; lines: ReceiptLine[] }
  note?: string; rows?: ReceiptRow[]; totalLabel?: string; total: string; paidBy: string
  /** `due`: still to be paid */ ways?: { label: string; value: string; due?: boolean }[]
}) {
  // opened with more than fits: ↓ scrolls it straight away
  const list = useRef<HTMLDivElement>(null)
  useEffect(() => { const el = list.current; if (el && el.scrollHeight > el.clientHeight) el.focus({ preventScroll: true }) }, [])
  const heading = 'font-medium leading-[normal] text-default text-body-medium tracking-[-0.35px]'
  return (
    <div className="co-details flex max-h-full w-full flex-col">
      <div className="bg-surface border border-subtle flex min-h-0 flex-col gap-[8px] items-start overflow-clip px-[16px] py-[16px] rounded-[15px] w-full [&>*]:shrink-0">
        {(lines.length > 0 || !back) && <p className={`${heading} w-full`}>{title}</p>}
        {note && <p className="font-normal leading-[1.3] text-muted text-body-small-plus w-full">Note: {note}</p>}
        {/* one column for the quantities, so every name starts on the same line */}
        {(lines.length > 0 || back) && (
          <div className="flex min-h-0 w-full flex-1 flex-col !shrink">
            <MoreBelow list={list} arrow of={back ?? lines.length} className="grid content-start grid-cols-[auto_minmax(0,1fr)_auto] gap-x-[8px] gap-y-[8px]">
              <Lines lines={lines} />
              {back && <p data-head className={`${heading} col-span-3 ${lines.length ? 'pt-[8px]' : ''}`}>{back.title}</p>}
              {back && <Lines back lines={back.lines} />}
            </MoreBelow>
          </div>
        )}
        {rows.length > 0 && <Line src={img.line} />}
        {rows.map(r => (
          <div key={r.label} className={`flex font-normal gap-[8px] items-start leading-[normal] text-body-small-plus w-full ${r.green ? 'text-success-610' : ''}`}>
            <p className={`flex-[1_0_0] min-w-px tracking-[-0.325px] ${r.green ? '' : 'text-muted'}`}>{r.label}</p>
            <p className={`shrink-0 whitespace-nowrap ${r.green ? '' : 'text-default'}`}>{r.value}</p>
          </div>
        ))}
        <Line src={img.line} />
        <div className="flex flex-col gap-[8px] items-start leading-[normal] w-full">
          <div className="flex font-semibold gap-[8px] items-start text-default text-body-large w-full">
            <p className="flex-[1_0_0] min-w-px">{totalLabel}</p>
            <p className="shrink-0 whitespace-nowrap">{total}</p>
          </div>
          {ways.length ? ways.map(w => (
            <div key={w.label} className={`flex w-full justify-between gap-[8px] text-body-small-plus ${w.due ? 'font-medium text-warning' : 'text-muted'}`}><p>{w.label}</p><p className={w.due ? '' : 'text-default'}>{w.value}</p></div>
          )) : <p className="font-normal text-muted text-body-small tracking-[-0.3px] whitespace-nowrap">{paidBy}</p>}
        </div>
      </div>
    </div>
  )
}

/** Everything one paid bill shows — Checkout and Quick bill build it from the bill just paid, Orders from the saved order. */
export type PaidBill = {
  id: string; amount: number; method: string; at: Date
  /** how much each way, when it was split */ split?: SplitParts
  /** cheque or bank reference number */ payRef?: string
  /** Order details: it was on credit and the customer has paid since */ settled?: boolean
  /** null = walk-in (no profile to open) */
  customer: { name: string; phone?: string } | null
  billedBy?: { name: string; role: string }
  /** every item line. Quick bill has none and shows `note`. */
  lines: ReceiptLine[]; items: number; qty: number
  rows: ReceiptRow[]; note?: string; quick?: boolean
  /** after a return: what came back and why, and how the money went back. The rest of the bill is what is left. */
  back?: { lines: ReceiptLine[]; why: string; amount: number; all: boolean; refunds: { label: string; value: string }[] }
  /** as given on Checkout, for Edit order (`rows` shows them) */
  discount?: number; charges?: { name: string; amount: number }[]
}

const rupee = (n: number) => `₹${n.toLocaleString('en-IN')}`
const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`

const linesOf = (cart: Cart): ReceiptLine[] => Object.keys(cart).map(k => {
  const l = cart[k], p = byId[k], was = lineWas(p, l.unit)
  return {
    chip: l.grams != null ? fmtWeight(l.grams) : `${l.qty}x`,
    name: [p?.name ?? 'Item', l.label].filter(Boolean).join(' · '),
    rate: `${rupee(l.unit)}${l.grams != null ? ' / kg' : ''}`,
    price: rupee(lineTotal(l)),
    was: was ? rupee(lineTotal({ ...l, unit: was })) : undefined,
  }
})
const qtyOf = (cart: Cart) => Object.values(cart).reduce((t, l) => t + (l.grams != null ? 1 : l.qty), 0)
const worthOf = (cart: Cart) => Object.values(cart).reduce((t, l) => t + lineTotal(l), 0)
const CUT = 'Product discount'
/** The first rows of a bill, as on Checkout: the items at MRP, then what their own discounts take off. */
const itemRows = (worth: number, cut: number): ReceiptRow[] => [
  { label: 'Gross Amount', value: rupee(worth + cut) },
  ...(cut ? [{ label: CUT, value: `−${rupee(cut)}`, green: true }] : []),
]

/** A saved bill as it stands now: its receipt, less what came back since. */
export function billNow(b: SavedBill): PaidBill {
  const settled = !!b.pay.later && !owedOn(b), { amount: gone, cart: came, log } = b.returned
  if (!log.length) return { ...b.receipt, settled }
  const net = b.amount - gone, kept = worthOf(b.cart), off = log.reduce((t, r) => t + r.off, 0)
  const gst = gstOf(b.cart, net - gstOf(b.cart).added - kept)
  const refunds = (['UPI', 'Cash'] as const).flatMap(by => { const n = log.reduce((t, r) => t + (r.by === by ? r.refund : 0), 0); return n ? [{ label: `Refunded by ${by}`, value: `−${rupee(n)}` }] : [] })
  return {
    ...b.receipt, settled, amount: net, lines: linesOf(b.cart), items: Object.keys(b.cart).length, qty: qtyOf(b.cart), quick: false, note: undefined,
    split: b.receipt.split && { ...b.receipt.split, later: Math.max(0, b.receipt.split.later - off) },
    rows: [
      // (an online order lists its items at the price the customer saw)
      ...b.receipt.rows.filter(r => !r.label.includes('GST') && r.label !== CUT)
        .flatMap(r => (r.label === 'Gross Amount' ? itemRows(kept + worthOf(came), b.by.online ? 0 : cutOf(b.cart) + cutOf(came)) : [r])),
      { label: 'Returned', value: `−${rupee(gone)}` },
      ...(net ? gstRows(gst) : []),
    ],
    back: {
      lines: linesOf(came), why: [...new Set(log.map(r => r.reason))].join(', '), amount: gone, all: !Object.keys(b.cart).length,
      // the full amount came in first, so the two lines add up to the Net Amount
      refunds: refunds.length && !b.receipt.split && b.receipt.method !== 'Pay later' ? [{ label: `Paid by ${b.receipt.method}`, value: rupee(b.amount) }, ...refunds] : refunds,
    },
  }
}

/** The bill just paid on Checkout, from its cart: every line listed, discount and charges as rows. */
export function billFromCart(cart: Cart, { id, method, customer, discount, charges, amount, billedBy }: {
  id: string; method: string; customer: BillCustomer | null; discount: number; charges: { name: string; amount: number }[]; amount: number; billedBy?: PaidBill['billedBy']
}): PaidBill {
  return {
    id, amount, method, billedBy, discount, charges, at: new Date(),
    customer: customer && { name: customer.name, phone: customer.phone },
    lines: linesOf(cart), items: Object.keys(cart).length, qty: qtyOf(cart),
    rows: [
      ...itemRows(worthOf(cart), cutOf(cart)),
      ...(discount ? [{ label: 'Discount', value: `−${rupee(discount)}`, green: true }] : []),
      ...charges.map(c => ({ label: c.name, value: rupee(c.amount) })),
      ...gstRows(gstOf(cart, charges.reduce((t, c) => t + c.amount, 0) - discount)),
    ],
  }
}

/** Bill paid body, also Order details (06b). `onHeld`: the orders-on-hold row under the receipt (mobile O12r), shown only when bills are on hold. */
export default function BillPaidBody({ bill, onHeld }: { bill: PaidBill; onHeld?: () => void }) {
  // C opens the customer's profile; it sits in a data-popup so the Bill paid keys (Enter, Esc, S, D, P) wait behind it.
  // A walk-in (or unknown) customer has no profile, so the card is not a button then.
  const { customers } = useCustomersState()
  const profileOf = bill.customer && customers.find(c => c.name === bill.customer?.name)
  const [profile, setProfile] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (!profileOf || e.code !== 'KeyC' || e.ctrlKey || e.metaKey || e.altKey || e.target instanceof HTMLInputElement || coveredFrom(root.current)) return
      e.preventDefault(); setProfile(true)
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [profileOf])
  const total = rupee(bill.amount)
  // Pay later: nothing was paid, the amount went on the customer's dues
  const credit = bill.method === 'Pay later' && !bill.settled
  const { back } = bill, ways = [...splitLines(bill.split, bill.at, bill.settled), ...(back?.refunds ?? [])]
  const partDue = bill.method === PART_PAID && bill.split?.later && !bill.settled ? `${rupee(bill.split.later)} due ${creditDue(bill.at)}` : ''
  const status = back ? `${back.all ? 'All items returned' : 'Part returned'} · ${rupee(back.amount)}` : partDue ? `Part paid · ${partDue}` : credit ? `On credit · due ${creditDue(bill.at)}` : bill.settled ? 'Bill paid' : bill.amount ? `Bill paid · ${bill.method}` : 'Nothing to pay'
  const paidBy = credit ? `Added to dues · due ${creditDue(bill.at)}` : bill.settled ? 'Dues paid' : bill.amount ? `Paid by ${bill.method}${bill.payRef ? ` · ${bill.payRef}` : ''}` : NO_PAYMENT
  return (
    <PaidColumns box={root} left={<>
        <PaidCard amount={total} status={status} due={credit || !!partDue} time={paidAt(bill.at)} id={`Order ID : ${bill.id}`} />
        {onHeld && <HeldRow onOpen={onHeld} />}
        <ContactBlock label="Customer" name={bill.customer?.name ?? 'Walk-in Customer'} phone={profileOf?.phone ?? bill.customer?.phone}
          {...(profileOf ? { onOpen: () => setProfile(true), keys: ['C'] } : {})} />
        <BilledByBlock {...bill.billedBy} />
        {profile && profileOf && (
          <StagePortal>
            {/* a white full-window page: Checkout / Quick bill sit on a see-through stage, so without it both screens show at once */}
            <div data-popup className="whole-page z-[70]" style={{ '--content-left': '16px' } as CSSProperties}>
              {/* reminder sent / payment recorded from the profile: same toast as the Customers page */}
              <Suspense fallback={null}><CustomerDetails customer={profileOf} onClose={() => { setProfile(false); setToast(null) }} onToast={setToast} /></Suspense>
              {toast && <Toast key={toast} title={toast} onClose={() => setToast(null)} />}
            </div>
          </StagePortal>
        )}
      </>}>
      {bill.quick
        ? <Receipt title="Quick bill · no items" note={bill.note} total={total} paidBy={paidBy} ways={ways} />
        : <Receipt title={`${plural(bill.items, 'item')} · ${bill.qty} qty`} lines={bill.lines} rows={bill.rows} total={total} paidBy={paidBy} ways={ways}
            back={back && { title: `Returned · ${plural(back.lines.length, 'item')} · ${back.why}`, lines: back.lines }} />}
    </PaidColumns>
  )
}

export const PAID_ICONS = {
  download: "/figma/2c8d78db-0ad8-4394-b980-94b66243b957.svg",
  print: "/figma/525712ba-e818-421a-beef-e1ea7f743366.svg",
}

/** Bill paid footer actions, shared by Checkout, Quick bill and Order details. Each shows its key: S share · D download · P print · Enter new order (not on Order details). */
function BillPaidActions({ onPrint, onShare, onNewOrder }: { onPrint?: () => void; onShare?: () => void; onNewOrder?: () => void }) {
  const wrap = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.target instanceof HTMLInputElement || coveredFrom(wrap.current)) return
      const i = ({ KeyS: 0, KeyD: 1, KeyP: 2 } as Record<string, number | undefined>)[e.code]
      const b = i == null ? null : wrap.current?.querySelectorAll('button')[i]
      if (b) { e.preventDefault(); b.click() }
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [])
  return (
    <span ref={wrap} className="contents">
      <Button variant="secondary" keys="S" onClick={onShare}>Share bill</Button>
      <Button variant="secondary" icon={PAID_ICONS.download} keys="D" aria-label="Download bill" />
      <Button variant="secondary" icon={PAID_ICONS.print} keys="P" aria-label="Print bill" onClick={onPrint} />
      {onNewOrder && <Button icon="/figma/cust-add.svg" keys="Enter" onClick={onNewOrder}>New order</Button>}
    </span>
  )
}

/** The paid-bill pop-up content shared by Checkout (04b Bill paid), Quick bill and Orders (06b Order details):
 *  header with Options + Close, Paid card / Customer / Billed By + Receipt, and the S · D · P (· Enter) footer.
 *  The caller only supplies the frame it sits in. */
export function PaidBillSheet({ title, subtitle, options, onClose, bill: made, onHeld, onPrint, onShare, onNewOrder }: {
  title: string; subtitle: string; options: ReactNode; onClose: () => void
  bill: PaidBill; onHeld?: () => void
  onPrint?: () => void; onShare?: () => void; onNewOrder?: () => void
}) {
  // returned or edited while it is open: the bill as it stands now
  const saved = bills.use().find(b => b.id === made.id), bill = saved ? billNow(saved) : made
  return (
    <>
      <ModalHeader title={title} subtitle={subtitle} onClose={onClose} action={options} />
      <BillPaidBody bill={bill} onHeld={onHeld} />
      <PopupFooter hints={[{ k: 'Esc', label: 'Close' }]} actions={<BillPaidActions onPrint={onPrint} onShare={onShare} onNewOrder={onNewOrder} />} />
    </>
  )
}
