// 06k · Return items (Figma 4852:112981): full page like Checkout. Left: the bill's items, each with how many come back
// (weighed items in 100 g steps). Right: Reason, Refund ₹X by, the summary and Return & refund.
import { useState } from 'react'
import Button from '../../components/ui/Button'
import { KBD_ENTER } from '../../components/ui/Kbd'
import { CheckoutPage } from '../newbill/checkout/CheckoutFlow'
import { ProductRow, useKeys } from '../newbill/parts'
import { byId, fmtWeight, rupees, type Cart } from '../newbill/data'
import { gstOf } from '../newbill/gst'
import { ReasonChips, RefundPicker, SectionLabel, cycle, refundName, type RefundBy } from './refund'
import type { ReturnNote } from '../../data/bills'
import DottedLine from '../../components/ui/DottedLine'

const REASONS = ['Damaged', 'Expired', 'Wrong item', 'Changed mind']
const SHOWN = 4 // Figma shows 4, the rest behind "N more items"
const LABEL = 'text-body-small font-medium leading-[normal] text-ink'

export default function ReturnItemsPage({ cart, paid, owed, subtitle, onClose, onDone }: {
  cart: Cart; /** what these items cost the customer */ paid: number; /** of it, not paid yet */ owed: number; subtitle: string; onClose: () => void
  /** toast text, e.g. "2 items · refund ₹113 by UPI", and what came back */
  onDone: (detail: string, items: Cart, worth: number, note: ReturnNote) => void
}) {
  const ids = Object.keys(cart)
  const [back, setBack] = useState<Record<string, number>>({}) // qty (or grams) coming back, per line
  const [hi, setHi] = useState(0)
  const [all, setAll] = useState(false)
  const [reason, setReason] = useState(REASONS[0])
  const [by, setBy] = useState<RefundBy>('upi')
  const shown = all ? ids : ids.slice(0, SHOWN)

  const max = (id: string) => cart[id].grams ?? cart[id].qty
  const step = (id: string, d: number) => setBack(b => {
    const s = cart[id].grams != null ? 100 : 1
    return { ...b, [id]: Math.min(max(id), Math.max(0, (b[id] ?? 0) + d * s)) }
  })
  const worth = (id: string) => { const n = back[id] ?? 0, l = cart[id]; return l.grams != null ? Math.round((n / 1000) * l.unit) : n * l.unit }
  const returning = ids.filter(id => back[id])
  const qty = returning.reduce((t, id) => t + (cart[id].grams != null ? 1 : back[id]), 0)
  const items: Cart = Object.fromEntries(returning.map(id => [id, cart[id].grams != null ? { ...cart[id], grams: back[id] } : { ...cart[id], qty: back[id] }]))
  const value = Math.min(paid, returning.reduce((t, id) => t + worth(id), 0) + gstOf(items).added) // never more than the bill (it had a discount)
  // first off what is still due, only the rest is given back
  const offDues = Math.min(owed, value), refund = value - offDues
  const amount = rupees(refund)
  const noun = (n: number) => `${n} ${n === 1 ? 'item' : 'items'}`
  const done = () => { if (value) onDone([noun(returning.length), refund && `refund ${amount} by ${refundName(by)}`, offDues && `${rupees(offDues)} off their dues`].filter(Boolean).join(' · '), items, value, { reason, by: refundName(by), refund, off: offDues }) }

  const go = (f: () => void) => (e: KeyboardEvent) => { e.preventDefault(); e.stopPropagation(); f() }
  const row = shown[hi]
  useKeys({
    Escape: go(onClose), Enter: go(done),
    ArrowUp: go(() => setHi(h => Math.max(0, h - 1))), ArrowDown: go(() => setHi(h => Math.min(shown.length - 1, h + 1))),
    ArrowLeft: go(() => step(row, -1)), ArrowRight: go(() => step(row, 1)), '-': go(() => step(row, -1)), '+': go(() => step(row, 1)),
    'Alt+r': go(() => setReason(r => cycle(REASONS, r, 1))),
    'Alt+1': go(() => setBy('upi')), 'Alt+2': go(() => setBy('cash')), 'Alt+i': go(() => setAll(a => !a)),
  })

  const left = (
    <div className="flex w-full flex-col gap-[8px]">
      <div className="flex items-center justify-between leading-[normal]">
        <p className={LABEL}>Pick items to return</p>
        <p className="text-body-small text-neutral-470">Set the qty coming back</p>
      </div>
      <div className="flex w-full flex-col">
        {shown.map((id, i) => {
          const l = cart[id], n = back[id] ?? 0, loose = l.grams != null
          return (
            <div key={id} onMouseEnter={() => setHi(i)}
              className={`rounded-[12px] px-[8px] py-[8px] transition-colors ${i === hi ? 'bg-brand-tint' : ''} ${i ? 'border-t border-dashed border-default' : ''}`}>
              <ProductRow inCart p={byId[id]} line={{ ...l, qty: n, grams: loose ? n : undefined }}
                onAdd={() => (loose && n >= max(id) ? setBack(b => ({ ...b, [id]: 0 })) : step(id, 1))} onInc={() => step(id, 1)} onDec={() => step(id, -1)}
                note={n
                  ? <span className="px-[8px] text-caption-plus font-semibold text-brand whitespace-nowrap">{loose ? `${fmtWeight(n)} of ${fmtWeight(l.grams!)}` : `${n} of ${l.qty}`} · {rupees(worth(id))}</span>
                  : <span className="px-[8px] text-caption-plus text-neutral-480 whitespace-nowrap">Not returning</span>} />
            </div>
          )
        })}
      </div>
      {ids.length > SHOWN && (
        <button type="button" onClick={() => setAll(a => !a)} className="press self-start rounded-[30px] border border-strong px-[8px] py-[4px] text-body-small text-neutral-590">
          {all ? 'Show less' : `${ids.length - SHOWN} more items`}
        </button>
      )}
    </div>
  )

  const right = (
    <div className="flex w-full flex-col gap-[16px]">
      <div className="flex flex-col gap-[4px] w-full">
        <SectionLabel title="Reason" hint="Shown in order history" keys={['Alt', 'R']} />
        <ReasonChips reasons={REASONS} value={reason} onChange={setReason} />
      </div>
      {(refund > 0 || !owed) && <RefundPicker amount={amount} value={by} onChange={setBy} keys={['Alt', '1', '2']} />}
      <div className="flex w-full flex-col gap-[8px] rounded-[16px] border border-default p-[16px]">
        <div className="flex w-full justify-between text-body-medium leading-[1.2] text-tertiary">
          <span>Items returning</span><span>{returning.length ? `${noun(returning.length)} · ${qty} qty` : 'None yet'}</span>
        </div>
        <DottedLine />
        {owed > 0 && <div className="flex w-full justify-between text-body-medium leading-[1.2] text-tertiary"><span>Off their dues</span><span>{rupees(offDues)}</span></div>}
        <div className="flex w-full items-center justify-between">
          <span className="text-body-large font-medium text-ink">Refund to customer</span>
          <span className="text-heading-h3 font-semibold text-ink">{amount}</span>
        </div>
      </div>
      <Button className="w-full" disabled={!value} onClick={done}>{refund ? `Return ${noun(returning.length)} & refund ${amount}` : value ? `Return ${noun(returning.length)}` : 'Pick items to return'}</Button>
    </div>
  )

  return (
    <CheckoutPage title="Return items" subtitle={subtitle} onBack={onClose} left={left} right={right}
      hints={[{ k: 'Esc', label: 'Back to bill' }, { k: ['↑', '↓'], label: 'Item' }, { k: ['←', '→'], label: 'Qty' }, { icon: KBD_ENTER, label: 'Return' }]} />
  )
}
