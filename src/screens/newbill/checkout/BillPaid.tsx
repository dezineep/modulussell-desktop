// 04b · Bill paid pop-up body (Figma 3233:37808, updated Dec); its parts are shared with 19o PO created: Paid card + customer left, bill summary right; details fade in
// (keyframes from get_motion_context, 2.5s timeline — played once here; see checkout.css).
import { Suspense, lazy, useEffect, useRef, useState } from 'react'
import Button from '../../../components/ui/Button'
import { Keys } from '../../../components/ui/Kbd'
import { StagePortal } from '../../../nav'
import { CUSTOMERS } from '../../customers/data'
import { SAMPLE_BILL } from '../../orders/data'
import { Line } from './parts'
import { HeldRow } from '../HeldOrdersModal'

const img = {
  illus: "/figma/7ba48320-f0c8-4c5d-a7ce-a43e009dfe21.svg",
  check: "/figma/efe5b151-bec7-4ffa-9f09-1fbd7f5e5c64.svg",
  copy: "/figma/74b48bef-f9a8-4f64-9e89-7ce8d6422a5a.svg",
  user: "/figma/c698660a-ccd1-4f68-a725-5c9d6179c6d1.svg",
  line: "/figma/15b314d3-a3eb-4fd2-ac8e-96ea393d7d1e.svg",
}

const { items: ITEMS, totals: TOTALS } = SAMPLE_BILL

/** 04b left column (Figma 5300:120935): white Paid card, illustration + amount + status, time, ID chip. Shared with PO created. */
export function PaidCard({ amount, status, time, id }: { amount: string; status: string; time: string; id: string }) {
  return (
    <div className="bg-white border border-[#e4e4e4] flex flex-col items-center px-[16px] py-[24px] rounded-[20px] w-full">
      <div className="flex flex-col gap-[8px] items-center">
        <div className="h-[96px] relative w-[120px]">
          <img alt="" className="co-illus absolute block h-[96px] left-0 top-0 w-[120px]" src={img.illus} />
          <img alt="" className="co-check absolute block left-[66px] size-[40px] top-[48px]" src={img.check} />
        </div>
        <div className="co-fade flex flex-col font-semibold gap-[8px] items-center text-center">
          <p className="leading-none text-[40px] text-black tracking-[-1.2px]">{amount}</p>
          <p className="leading-[1.2] text-[#01ae0f] text-[16px] tracking-[-0.32px]">{status}</p>
        </div>
        <p className="co-fade font-medium leading-[1.2] text-[#939393] text-[12px] text-center tracking-[-0.24px] whitespace-nowrap">{time}</p>
        <div className="co-fade bg-[rgba(38,31,142,0.1)] flex gap-[8px] items-center px-[8px] py-[4px] rounded-[40px]">
          <p className="font-normal leading-[normal] text-[#261f8e] text-[12px] whitespace-nowrap">{id}</p>
          <img alt="" className="block size-[14px]" src={img.copy} />
        </div>
      </div>
    </div>
  )
}

/** Customer (bill) or Vendor (PO) under the Paid card. */
/** true when a menu or another pop-up layer sits above `el` (a layer that contains `el` is the one it lives in) */
const coveredFrom = (el: Element | null) => !!document.querySelector('[role="menu"]') || [...document.querySelectorAll('[data-popup]')].some(p => !p.contains(el))

const CustomerDetails = lazy(() => import('../../customers/CustomerDetails'))

/** Customer (bill) or Vendor (PO) under the Paid card. With `onOpen` the card is a button: arrow + key cap open the profile. */
export function ContactBlock({ label, name, phone, onOpen, keys }: { label: string; name: string; phone: string; onOpen?: () => void; keys?: string[] }) {
  const Card = onOpen ? 'button' : 'div'
  return (
    <div className="flex flex-col gap-[8px] items-start w-full">
      <p className="font-medium leading-[1.1] text-[#2c2c2c] text-[14px] tracking-[-0.14px] w-full">{label}</p>
      <Card {...(onOpen ? { type: 'button' as const, onClick: onOpen, 'aria-label': `Open ${name}'s profile` } : {})}
        className={`border border-[#dbdbdb] flex items-center justify-between p-[8px] pr-[16px] rounded-[20px] w-full text-left ${onOpen ? 'press transition-colors hover:border-[#261f8e]' : ''}`}>
        <div className="flex gap-[4px] items-center">
          <img alt="" className="block size-[30px] m-[4px]" src={img.user} />
          <div className="flex flex-col gap-[4px] items-start leading-[1.2] whitespace-nowrap">
            <p className="font-medium text-[#261f8e] text-[16px] tracking-[-0.16px]">{name}</p>
            <p className="font-normal text-[#9f9f9f] text-[12px] tracking-[-0.12px]">{phone}</p>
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

export type ReceiptLine = { chip: string; name: string; rate: string; price: string; was?: string }
export type ReceiptRow = { label: string; value: string; green?: boolean }

/** Receipt card right of the Paid card: header, item lines, extra rows, total + "Paid by". Bill, Quick bill and PO share it. */
export function Receipt({ title, lines = [], more, note, rows = [], totalLabel = 'Total paid', total, paidBy }: {
  title: string; lines?: ReceiptLine[]; more?: string; note?: string; rows?: ReceiptRow[]; totalLabel?: string; total: string; paidBy: string
}) {
  return (
    <div className="co-details flex flex-[1_0_0] flex-col gap-[16px] items-center min-w-px">
      <div className="bg-white border border-[#ececec] flex flex-col gap-[8px] items-start overflow-clip px-[16px] py-[16px] rounded-[15px] w-full">
        <p className="font-medium leading-[normal] text-[#2c2c2c] text-[14px] tracking-[-0.35px] w-full">{title}</p>
        {note && <p className="font-normal leading-[1.3] text-[#8a8989] text-[13px] w-full">Note: {note}</p>}
        {lines.map(it => (
          <div key={it.name} className="flex gap-[8px] items-center overflow-clip py-[4px] w-full">
            <span className="bg-[#edecec] flex flex-col items-center px-[8px] py-[4px] rounded-[16px] shrink-0 min-w-[34px] font-medium leading-[normal] text-[#7a7a7a] text-[12px] whitespace-nowrap">{it.chip}</span>
            <div className="flex flex-[1_0_0] flex-col gap-[4px] items-start leading-[normal] min-w-px whitespace-nowrap">
              <p className="font-medium text-[#2c2c2c] text-[13px]">{it.name}</p>
              <p className="font-normal text-[#8a8989] text-[12px]">{it.rate}</p>
            </div>
            <div className="flex flex-col gap-[4px] items-end leading-[normal] shrink-0 whitespace-nowrap">
              {it.was && <p className="font-normal line-through text-[#8a8989] text-[11px]">{it.was}</p>}
              <p className={`font-medium text-[13px] ${it.was ? 'text-[#01960f]' : 'text-[#2c2c2c]'}`}>{it.price}</p>
            </div>
          </div>
        ))}
        {more && <p className="font-normal leading-[normal] text-[#8a8989] text-[12px] whitespace-nowrap">{more}</p>}
        {rows.length > 0 && <Line src={img.line} />}
        {rows.map(r => (
          <div key={r.label} className={`flex font-normal gap-[8px] items-start leading-[normal] text-[13px] w-full ${r.green ? 'text-[#01960f]' : ''}`}>
            <p className={`flex-[1_0_0] min-w-px tracking-[-0.325px] ${r.green ? '' : 'text-[#8a8989]'}`}>{r.label}</p>
            <p className={`shrink-0 whitespace-nowrap ${r.green ? '' : 'text-[#2c2c2c]'}`}>{r.value}</p>
          </div>
        ))}
        <Line src={img.line} />
        <div className="flex flex-col gap-[8px] items-start leading-[normal] w-full">
          <div className="flex font-semibold gap-[8px] items-start text-[#2c2c2c] text-[16px] w-full">
            <p className="flex-[1_0_0] min-w-px">{totalLabel}</p>
            <p className="shrink-0 whitespace-nowrap">{total}</p>
          </div>
          <p className="font-normal text-[#8a8989] text-[12px] tracking-[-0.3px] whitespace-nowrap">{paidBy}</p>
        </div>
      </div>
    </div>
  )
}

/** Quick bill (amount only, no items): same pop-up, the receipt shows the amount and note instead of item lines. */
type QuickPaid = { amount: string; note?: string }

/** Bill paid body. `onHeld`: the orders-on-hold row under the receipt (mobile O12r), shown only when bills are on hold. */
export default function BillPaidBody({ method, quick, onHeld }: { method: string; quick?: QuickPaid; onHeld?: () => void }) {
  // C opens the customer's profile; it sits in a data-popup so the Bill paid keys (Enter, Esc, S, D, P) wait behind it
  const customer = CUSTOMERS.find(c => c.name === 'Rahul Kumar') ?? CUSTOMERS[0]
  const [profile, setProfile] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.code !== 'KeyC' || e.ctrlKey || e.metaKey || e.altKey || e.target instanceof HTMLInputElement || coveredFrom(root.current)) return
      e.preventDefault(); setProfile(true)
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [])
  return (
    <div ref={root} className="flex gap-[24px] items-start overflow-clip w-full">
      <div className="flex flex-col gap-[24px] shrink-0 w-[340px]">
        <PaidCard amount={quick?.amount ?? '₹1,700'} status={`Bill paid · ${method}`} time="11 Nov at 10:42 AM" id="Order ID : 2026072700001" />
        {onHeld && <HeldRow onOpen={onHeld} />}
        <ContactBlock label="Customer" name={customer.name} phone={customer.phone} onOpen={() => setProfile(true)} keys={['C']} />
        {profile && (
          <StagePortal>
            <div data-popup className="absolute inset-0 z-[70]">
              <Suspense fallback={null}><CustomerDetails customer={customer} onClose={() => setProfile(false)} /></Suspense>
            </div>
          </StagePortal>
        )}
      </div>
      {quick
        ? <Receipt title="Quick bill · no items" note={quick.note} total={quick.amount} paidBy={`Paid by ${method}`} />
        : <Receipt title="8 items · 12 qty" lines={ITEMS.map(i => ({ ...i, chip: `${i.qty}x` }))} more="+ 5 more items" rows={TOTALS} total="₹1,700" paidBy={`Paid by ${method}`} />}
    </div>
  )
}

export const PAID_ICONS = {
  download: "/figma/2c8d78db-0ad8-4394-b980-94b66243b957.svg",
  print: "/figma/525712ba-e818-421a-beef-e1ea7f743366.svg",
}

/** Bill paid footer actions, shared by Checkout and Quick bill. Each shows its key: S share · D download · P print · Enter new order. */
export function BillPaidActions({ onPrint, onNewOrder }: { onPrint?: () => void; onNewOrder: () => void }) {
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
      <Button variant="secondary" keys="S">Share bill</Button>
      <Button variant="secondary" icon={PAID_ICONS.download} keys="D" aria-label="Download bill" />
      <Button variant="secondary" icon={PAID_ICONS.print} keys="P" aria-label="Print bill" onClick={onPrint} />
      <Button icon="/figma/cust-add.svg" keys="Enter" onClick={onNewOrder}>New order</Button>
    </span>
  )
}
