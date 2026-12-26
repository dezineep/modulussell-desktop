import DottedLine from '../../components/ui/DottedLine'
import { useCustomerWith } from '../customers/customersState'
import Expand from '../../components/ui/Expand'
import { createPortal } from 'react-dom'
// 03i / 03j / 03k / 03l · New bill · Quick bill (amount only) — Figma section 3465:62415.
// 03i number pad (tablet only) · 03j calculator keypad · 03k payment method dropdown open · 03l UPI QR.
import { useEffect, useRef, useState } from 'react'
import { TextField } from '../../components/ui/Field'
import Button from '../../components/ui/Button'
import { KBD_ENTER, KbdHint, Keys } from '../../components/ui/Kbd'
import { ICON } from './assets'
import { useKeys, HeaderPill } from './parts'
import AddUpiSheet from '../../components/AddUpiSheet'
import PickListModal from '../../components/ui/PickListModal'
import { isOther, canTake, needsWho, paidTitle, creditDue, dueOn, inr, payLabel, type PayId, type SplitParts } from './payments'
import SplitPayment, { SPLIT_BOX } from './SplitPayment'
import SelectCustomerModal, { AddBillCustomer, openBillCustomer, BilledByRow, CustomerRow, useStaff, type BillCustomer, type Staff } from './SelectCustomerModal'
import { saveBill } from './saveBill'
import type { PaidBill } from './checkout/BillPaid'
import { CheckoutPage, Modal } from './checkout/CheckoutFlow'
import OrderOptions from '../../components/ui/OrderOptions'
import type { ToastNote } from '../../components/ui/Toast'
import { amountLine, rupees, type Cart } from './data'
import { useTablet } from '../../components/device'
import { OPS, evaluate, round2, withCommas } from '../../lib/calc'
import { PaidBillSheet } from './checkout/BillPaid'
import { nextOrderNo } from '../../data/orderNo'
import Overlay from '../../components/ui/Overlay'
import UpiQr from '../../components/ui/UpiQr'
import { useStage } from '../../nav'
import { useSettingsState } from '../settings/settingsState'
import './checkout/checkout.css'
import './newbill.css'

// ── keypad ──────────────────────────────────────────────────────────────────────
type Tone = 'num' | 'num2' | 'red' | 'op' | 'eq'
type Key = { v: string; label?: string; icon?: string; tone?: Tone }

const TONE: Record<Tone, string> = {
  num: 'bg-neutral-100 text-neutral-740',
  num2: 'bg-neutral-100 text-neutral-740',
  red: 'bg-danger-500/10 text-danger-500',
  op: 'bg-brand/10',
  eq: 'bg-brand/10 border-2 border-brand',
}
const n = (v: string): Key => ({ v, label: v })
const BACK: Key = { v: '⌫', icon: ICON.backspace, tone: 'red' }
/** Columns, top to bottom (Figma builds the keypads column by column). */
const SIMPLE: Key[][] = [[n('7'), n('4'), n('1'), n('0')], [n('8'), n('5'), n('2'), n('.')], [n('9'), n('6'), n('3'), BACK]]
const CALC: Key[][] = [
  [{ v: 'AC', label: 'AC', tone: 'red' }, n('7'), n('4'), n('1'), n('0')],
  [{ v: '00', label: '00', tone: 'num2' }, n('8'), n('5'), n('2'), n('.')],
  [{ v: '%', icon: ICON.pct, tone: 'op' }, n('9'), n('6'), n('3'), BACK],
  // icon files: `sub` draws "+", `add` draws "−" (Figma layer names are swapped)
  [{ v: '÷', icon: ICON.div, tone: 'op' }, { v: '×', icon: ICON.mul, tone: 'op' }, { v: '+', icon: ICON.sub, tone: 'op' }, { v: '−', icon: ICON.add, tone: 'op' }, { v: '=', icon: ICON.eq, tone: 'eq' }],
]

function KeyButton({ k, fixed, onPress }: { k: Key; fixed: boolean; onPress: (v: string) => void }) {
  return (
    <button onClick={() => onPress(k.v)}
      className={`flex flex-col items-center justify-center px-[16px] rounded-[12px] w-full ${fixed ? 'h-[50px] shrink-0' : 'flex-[1_0_0] min-h-px'} ${TONE[k.tone ?? 'num']}`}>
      {k.icon
        ? <img alt={k.v} className={`block size-[24px] ${k.v === '⌫' ? '-scale-x-100' : ''}`} src={k.icon} />
        : <span className="font-medium leading-none text-heading-h1 tracking-[-0.24px] whitespace-nowrap">{k.label}</span>}
    </button>
  )
}

function Keypad({ cols, fixed, onPress }: { cols: Key[][]; fixed: boolean; onPress: (v: string) => void }) {
  return (
    <div className={`flex gap-[8px] items-center w-full ${fixed ? '' : 'flex-[1_0_0] min-h-px'}`}>
      {cols.map((c, i) => (
        <div key={i} className={`flex flex-[1_0_0] flex-col gap-[8px] items-start min-w-px ${fixed ? '' : 'h-full'}`}>
          {c.map(k => <KeyButton key={k.v} k={k} fixed={fixed} onPress={onPress} />)}
        </div>
      ))}
    </div>
  )
}

// ── calculator text ──────────────────────────────────────────────────
const fmt = (v: number) => String(round2(v))
const spaced = (expr: string) => expr.replace(/([+−×÷])/g, ' $1 ')

// ── modal ───────────────────────────────────────────────────────────────────────

/** Right column shared by Quick bill and Checkout (Figma 03i / 03c): UPI · Cash · Card · Split · Pay later · Others pills (Alt 1–6), UPI QR inline,
 *  cash "Customer gave" with change, card note, split amounts with a QR for the UPI part, Hold + Generate Bill. Change opens the shop's UPI IDs; Pay later asks who, if no one is on the bill; Others is a bank transfer or a cheque. */
/** Pay later: what this bill adds, what the customer owed before, and a warning when it goes over their limit */
function CreditCard({ phone, amount, billDate }: { phone: string; amount: number; billDate?: Date }) {
  const c = useCustomerWith(phone), owed = c?.due?.amount ?? 0, total = owed + amount, limit = c?.credit?.limit, over = limit ? total - limit : 0
  return (
    <div className="flex w-full flex-col gap-[8px] rounded-[16px] border border-default p-[16px]">
      <p className="text-body-small text-tertiary">Added to dues</p>
      <p className="text-heading-h1 font-medium leading-[1.25] text-primary">{inr(amount)}</p>
      <p className="text-body-small text-tertiary">Due {creditDue(billDate, c?.credit?.settleDay)}{c?.credit?.whatsappReminder !== false && dueOn(billDate, c?.credit?.settleDay) > new Date() && ' · WhatsApp reminder 2 days before'}</p>
      {owed > 0 && <>
        <DottedLine className="my-[8px]" />
        <div className="flex items-center justify-between gap-[16px] text-body-medium">
          <p className="flex items-center gap-[8px] text-tertiary"><span>Already due</span>{c?.due?.overdue && <span className="text-body-small text-danger">{c.due.note}</span>}</p>
          <p className="text-primary">{inr(owed)}</p>
        </div>
        <div className="flex items-center justify-between gap-[16px] text-body-medium font-medium text-primary"><p>Total due</p><p>{inr(total)}</p></div>
      </>}
      {over > 0 && <p className="text-body-small font-medium text-danger">{inr(over)} over the {inr(limit!)} credit limit</p>}
    </div>
  )
}

export function PaymentPane({ value, method, setMethod, split, setSplit, customer, setCustomer, payRef, setPayRef, onHold, onReceived, free, billDate, keysOn = true, title = 'Payment method', action = 'Generate Bill' }: {
  value: number; method: PayId; setMethod: (id: PayId) => void; onHold: () => void; onReceived: () => void
  /** Others: cheque or bank reference number */ payRef: string; setPayRef: (v: string) => void
  /** Split payment: how much each way */
  split: SplitParts | null; setSplit: (p: SplitParts) => void
  /** who is on the bill (null = walk-in): Pay later needs someone */
  customer: BillCustomer | null; setCustomer: (c: BillCustomer) => void
  /** items on the bill but ₹0 to pay (a full discount): saved without a payment */
  free?: boolean
  /** the day the bill is for, when it is not today: dues are counted from it */
  billDate?: Date
  /** 06h Edit order: "Collect ₹98 by" */
  title?: string
  /** the pay button: "Generate Bill", or "Received" in Edit order, where the bill is already made */
  action?: string
  /** off while a pop-up on top owns the keyboard */
  keysOn?: boolean
}) {
  const { storeDetails } = useSettingsState()
  const [picked, setPicked] = useState<string | null>(null) // another UPI ID chosen for this bill
  const upiId = picked ?? storeDetails.upiId
  const upis = [{ id: storeDetails.upiId, bank: storeDetails.upiBank }, ...storeDetails.otherUpis].filter(u => u.id)
  // the QR takes the height the rest of the column leaves free
  const qrSize = Math.max(240, Math.min(420, useStage().height - 456))
  const group = isOther(method) ? 'other' : method
  const due = Math.round(value * 100) / 100, money = rupees(due)
  const label = 'text-body-medium font-medium leading-[1.2] text-secondary'
  const [given, setGiven] = useState('')
  const [counting, setCounting] = useState(false) // note counter, collapsed by default
  const [notes, setNotes] = useState<Record<number, number>>({})
  const [picker, setPicker] = useState<'upi' | 'later' | 'part' | null>(null) // pop-up: another UPI ID, or who pays the bill (or a part of it) later
  const [adding, setAdding] = useState(false) // Add UPI ID, while the shop has none
  const givenRef = useRef<HTMLInputElement>(null)
  const payer = useCustomerWith(customer?.phone ?? ''), owed = payer?.due?.amount, overLimit = !!payer?.credit?.limit && (owed ?? 0) + due > payer.credit.limit
  const ready = !!value || !!free, who = needsWho(method, split, due, customer), take = ready && canTake(method, split, due, customer)
  const inHand = method === 'split' && split ? due - split.later : due // money in hand now: the later part is not
  const received = () => { if (who) setPicker('part'); else if (take) onReceived() }
  // customer taken off the bill: Pay later has no one to bill, so go back to UPI
  useEffect(() => { if (method === 'later' && !customer) setMethod('upi') }, [method, customer, setMethod])
  const tab = (t: 'cash' | 'upi' | 'card') => setMethod(t)
  const other = (m: 'bank' | 'cheque') => { if (m !== method) setPayRef(''); setMethod(m) }
  // the way already picked, pressed again, changes its details: another UPI ID, the first split amount, another customer, bank transfer or cheque
  const pills: { id: typeof group; label: string; pick: () => void }[] = [
    { id: 'upi', label: 'UPI', pick: () => (group === 'upi' && upiId ? setPicker('upi') : tab('upi')) },
    { id: 'cash', label: 'Cash', pick: () => tab('cash') },
    { id: 'card', label: 'Card', pick: () => tab('card') },
    { id: 'split', label: 'Split', pick: () => (group === 'split' ? document.querySelector<HTMLInputElement>(`[name=${SPLIT_BOX}]`)?.focus() : setMethod('split')) },
    { id: 'later', label: 'Pay later', pick: () => (customer && group !== 'later' ? setMethod('later') : setPicker('later')) },
    { id: 'other', label: 'Others', pick: () => other(method === 'bank' ? 'cheque' : 'bank') },
  ]
  // Alt 1–6 payment pills · G Customer gave · Alt T Count notes · Alt H hold · F9 / Ctrl Enter received (03c, 03i)
  const go = (f: () => void) => (e: KeyboardEvent) => { e.preventDefault(); e.stopPropagation(); f() }
  // G: switch to Cash, then wait for the box to render before focusing. A plain letter (Alt keys don't always reach the page), so not while typing
  const toGiven = (e: KeyboardEvent) => {
    if ((e.target instanceof HTMLInputElement && e.target !== givenRef.current) || e.target instanceof HTMLTextAreaElement) return
    go(() => {
      tab('cash')
      let tries = 0
      const focus = () => { const el = givenRef.current; if (el) { el.focus(); el.select() } else if (tries++ < 10) requestAnimationFrame(focus) }
      requestAnimationFrame(focus)
    })(e)
  }
  useKeys(keysOn && !picker && !adding ? {
    ...(group === 'upi' && !upiId && { n: go(() => setAdding(true)), N: go(() => setAdding(true)) }),
    ...(!free && {
      ...Object.fromEntries(pills.map((p, i) => [`Alt+${i + 1}`, go(p.pick)])),
      g: toGiven, G: toGiven,
      'Alt+t': go(() => {
        if (group !== 'cash') { tab('cash'); setCounting(true) }
        else setCounting(c => !c)
      }),
    }),
    // Enter: the page's own key collects; here it asks who pays the later part (Enter in the customer box stays there)
    Enter: e => { if (who && (!(e.target instanceof HTMLInputElement) || e.target.name === SPLIT_BOX)) go(received)(e) },
    'Alt+h': go(() => { if (ready) onHold() }), F9: go(received), 'Ctrl+Enter': go(received),
  } : {})
  const notesSum = Object.entries(notes).reduce((s, [d, c]) => s + Number(d) * c, 0)
  const got = parseFloat(given) || 0
  // counting notes fills the amount; typing or a chip takes over from the count
  const setNote = (d: number, v: number | ((c: number) => number)) => setNotes(n => { const m = { ...n, [d]: Math.max(0, typeof v === 'function' ? v(n[d] ?? 0) : v) }; setGiven(String(Object.entries(m).reduce((t, [k, c]) => t + Number(k) * c, 0) || '')); return m })
  const noteCount = Object.values(notes).reduce((s, c) => s + c, 0)
  // Count notes by keyboard: opens with the cursor in ₹500; arrows move over the 2-column grid, Tab / Enter go to the
  // next box (₹10 wraps to ₹500), + − change one note, Esc closes the counter (not the bill)
  const noteGrid = useRef<HTMLDivElement>(null)
  const noteBox = (i: number) => noteGrid.current?.querySelector<HTMLInputElement>(`[data-note="${(i + NOTE_VALUES.length) % NOTE_VALUES.length}"]`)
  useEffect(() => {
    if (counting) { const id = setTimeout(() => noteBox(0)?.focus(), 220); return () => clearTimeout(id) }
    // closed: a hidden note box must not keep the cursor (Enter would type into it instead of collecting)
    if ((document.activeElement as HTMLElement | null)?.dataset?.note != null) (document.activeElement as HTMLElement).blur()
  }, [counting])
  const noteKeys = (e: React.KeyboardEvent) => {
    const el = e.target as HTMLElement
    const i = Number(el.dataset.note)
    if (Number.isNaN(i)) return
    const d = NOTE_VALUES[i]
    const to = (j: number) => noteBox(j)?.focus()
    const k = e.key
    if (k === 'Tab') to(e.shiftKey ? i - 1 : i + 1)
    else if (k === 'ArrowRight') to(i + 1)
    else if (k === 'ArrowLeft') to(i - 1)
    else if (k === 'ArrowDown') to(i + 2)
    else if (k === 'ArrowUp') to(i - 2)
    else if (k === '+' || k === '=') setNote(d, c => c + 1)
    else if (k === '-') setNote(d, c => c - 1)
    else if (k === 'Enter' && !e.ctrlKey && !e.metaKey) { if (i === NOTE_VALUES.length - 1) setCounting(false); else to(i + 1) }
    else if (k === 'Escape') setCounting(false)
    else return
    e.preventDefault(); e.stopPropagation() // keep Esc / Enter from closing or paying the bill
  }
  const change = Math.round((got - value) * 100) / 100
  const chip = (on: boolean) => `press rounded-[30px] border px-[16px] py-[8px] text-body-medium leading-[1.2] transition-colors ${on ? 'border-transparent bg-brand/10 text-brand font-medium' : 'border-strong bg-surface text-default hover:border-brand'}`
  // stays pinned to the bottom of the scrolling payment column, so Count notes never hides it; 8px under what is above
  const actions = (
    <div className="sticky bottom-0 z-[1] flex w-full items-center gap-[8px] bg-surface -mt-[16px] pt-[8px]">
      {/* Hold (outlined) and Generate Bill sit side by side; Generate Bill fills the rest of the row */}
      <Button variant="secondary" keys="Alt H" disabled={!ready} onClick={onHold}>Hold</Button>
      <Button fill disabled={!take && !who} keys="Ctrl Enter" onClick={received}>{who ? 'Choose customer' : free ? 'Save bill' : method === 'later' ? (overLimit ? `Save anyway · ${money}` : `Save on credit · ${money}`) : method === 'cash' && change > 0 ? `${action} · give back ${inr(change)}` : inHand > 0 || method !== 'split' ? `${action} · ${rupees(inHand)}` : `Save on credit · ${money}`}</Button>
    </div>
  )

  if (free) return (
    <div className="flex w-full flex-col gap-[16px]">
      <p className="text-body-large font-medium leading-[1.2] text-ink">Nothing to pay</p>
      <p className="w-full rounded-[16px] bg-brand/5 p-[8px] text-body-small leading-[1.4] text-brand">This bill is ₹0, so no payment is needed. Save it to print or share.</p>
      {actions}
    </div>
  )

  const qr = (amount: number, size: number) => (
    <div className="flex flex-col items-center gap-[8px]">
      {upiId ? <UpiQr upiId={upiId} amount={amount} size={size} /> : (
        <div className="flex flex-col items-center justify-center gap-[16px] rounded-[16px] border border-default bg-surface p-[24px] text-center" style={{ width: Math.max(240, size), height: Math.max(240, size) }}>
          <img alt="" className="block size-[48px]" src={ICON.qr} />
          <p className="text-body-medium leading-[1.4] text-secondary">Add your UPI ID to show customers a QR here</p>
          <Button size="md" keys={group === 'upi' ? 'N' : undefined} onClick={() => setAdding(true)}>Add UPI ID</Button>
        </div>
      )}
      <p className="text-caption-plus text-neutral-650">GPay · PhonePe · Paytm · any UPI app</p>
    </div>
  )

  const right = (
    <div className="flex flex-col gap-[16px] w-full">
      <div className="flex w-full flex-col gap-[8px]">
        <div className="label-row flex w-full items-center justify-between"><p className="text-body-large font-medium leading-[1.2] text-ink">{title}</p><KbdHint k={['Alt', '1–6']} label="Choose" /></div>
        <div className="flex w-full flex-wrap gap-[8px]">
          {pills.map(p => <button key={p.id} type="button" aria-pressed={group === p.id} className={chip(group === p.id)} onClick={p.pick}>{p.label}</button>)}
        </div>
      </div>
      {adding && createPortal(
        <div className="absolute inset-0 z-[60]"><AddUpiSheet onClose={() => setAdding(false)} onAdded={id => { setPicked(id); setAdding(false) }} /></div>,
        document.querySelector('[data-co-page]') ?? document.body,
      )}
      {picker === 'upi' && <PickListModal title="Choose UPI ID" subtitle="This bill is paid to it" items={upis} value={upis.find(u => u.id === upiId) ?? upis[0]} onClose={() => setPicker(null)}
        onPick={u => { setPicked(u.id); setPicker(null) }} add={{ label: 'Add another UPI ID', onAdd: () => { setPicker(null); setAdding(true) } }}
        row={u => (
          <span className="flex min-w-0 flex-1 flex-col gap-[4px]">
            <span className="flex items-center gap-[8px]"><span className="truncate text-body-large leading-[1.2] text-default">{u.id}</span>
              {upis.length > 1 && u.id === storeDetails.upiId && <span className="rounded-[30px] bg-brand/8 px-[8px] py-[4px] text-caption-plus font-medium leading-none text-brand">Default</span>}
            </span>
            {u.bank && <span className="truncate text-body-small text-placeholder">{u.bank}</span>}
          </span>
        )} />}
      {(picker === 'later' || picker === 'part') && createPortal(
        // mounted on the full Checkout page (not the padded column), so the overlay covers the whole window
        <div className="absolute inset-0 z-[60]">
          <SelectCustomerModal forDues current={customer} onClose={() => setPicker(null)} onPick={c => { if (!c) return; setCustomer(c); if (picker === 'later') setMethod('later'); setPicker(null) }} />
        </div>,
        document.querySelector('[data-co-page]') ?? document.body,
      )}
      {group === 'split' && (
        <div key="split" className="flex w-full flex-col gap-[16px] animate-[fadeIn_200ms_ease-out]">
          <SplitPayment billDate={billDate} total={due} split={split} setSplit={setSplit} customer={customer?.name} owed={owed} qr={amount => qr(amount, Math.max(200, qrSize - 120))} />
          <p className="w-full rounded-[16px] bg-brand/5 p-[8px] text-body-small leading-[1.4] text-brand">Check each part: the UPI amount in your UPI app, the card slip, and the cash in hand. Then generate the bill.</p>
          {actions}
        </div>
      )}
      {group === 'upi' && (
        <div key="upi" className="flex flex-col gap-[16px] w-full animate-[fadeIn_200ms_ease-out]">
          {upiId && <p className="flex items-center gap-[8px] text-body-small text-placeholder"><span>Money goes to {upiId}</span><button type="button" onClick={() => setPicker('upi')} className="flex items-center gap-[8px] font-medium text-brand"><span className="underline">Change</span><Keys k={['Alt', '1']} /></button></p>}
          {qr(value, qrSize)}
          <p className="w-full rounded-[16px] bg-brand/5 p-[8px] text-body-small leading-[1.4] text-brand">{upiId ? <>This QR can’t confirm on its own. Generate the bill only after you see {money} in your UPI app or SMS.</> : <>Generate the bill only after you see {money} in your UPI app or SMS.</>}</p>
          {actions}
        </div>
      )}
      {group === 'cash' && (
        <div key="cash" className="flex flex-col gap-[16px] w-full animate-[fadeIn_200ms_ease-out]">
          <div className="flex w-full flex-col gap-[4px]">
            <p className={`${label} label-row flex items-center gap-[8px]`}><span>Customer gave <span className="text-body-small font-normal text-placeholder">(optional)</span></span><Keys k={['G']} /></p>
            <TextField inputRef={givenRef} inputProps={{ inputMode: 'decimal', 'aria-label': 'Customer gave' }} value={given} onChange={v => { setNotes({}); setGiven(v.replace(/[^0-9.]/g, '')) }} placeholder="Enter amount to see change" />
          </div>
          <div className="flex flex-wrap gap-[8px]">
            {[value, ...cashSuggestions(value)].map((v, i) => (
              <button key={i} type="button" onClick={() => { setNotes({}); setGiven(String(v)) }} className="press rounded-[30px] border border-strong px-[16px] py-[8px] text-body-small text-default hover:border-brand">{i === 0 ? `Exact ${inr(v)}` : inr(v)}</button>
            ))}
          </div>
          {/* note counter: one collapsible row under the amount (Figma 03d) */}
          <div className="flex w-full flex-col rounded-[16px] border border-default">
            <button type="button" aria-expanded={counting} onClick={() => setCounting(c => !c)} className="press flex w-full items-center gap-[8px] px-[16px] py-[16px] text-left">
              <span className="flex-1 text-body-medium font-medium leading-[1.2] text-brand">Count notes</span>
              {noteCount > 0 && <span className="text-body-small text-tertiary">{noteCount} {noteCount === 1 ? 'note' : 'notes'} · {inr(notesSum)}</span>}
              <Keys k={['Alt', 'T']} />
              <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--color-brand)" strokeWidth="2" strokeLinecap="round" className={`transition-transform duration-200 ${counting ? 'rotate-180' : ''}`}><path d="m6 9 6 6 6-6" /></svg>
            </button>
            <Expand open={counting}>
              <div className="flex flex-col gap-[8px] px-[16px] pb-[16px]">
                <div ref={noteGrid} onKeyDown={noteKeys} className="grid w-full grid-cols-2 gap-[8px]">
                  {NOTE_VALUES.map((d, i) => <NoteRow key={d} i={i} d={d} count={notes[d] ?? 0} onSet={v => setNote(d, v)} />)}
                </div>
                <span data-kbd className="flex flex-wrap items-center gap-[16px]">
                  <KbdHint k={['↑', '↓', '←', '→']} label="Move" /><KbdHint k={['+', '−']} label="One note" />
                  <KbdHint k="Enter" label="Next" /><KbdHint k="Esc" label="Done" />
                </span>
                <div className="flex items-center justify-between">
                  {notesSum > 0 ? <button type="button" onClick={() => { setNotes({}); setGiven('') }} className="press text-body-small font-medium text-brand">Clear</button> : <span />}
                  <p className="text-body-medium font-medium text-primary">Total {inr(notesSum)}</p>
                </div>
              </div>
            </Expand>
          </div>
          {got > 0 && value > 0 && (got >= value ? (
            // Figma "Change to give back": green panel, amount left, sum + which notes to use right
            <div className="flex items-center justify-between gap-[16px] rounded-[16px] bg-success-660/8 p-[16px]">
              <div className="flex flex-col gap-[4px]">
                <p className="text-body-small text-tertiary">Give back to customer</p>
                <p className="text-heading-h1 font-medium leading-[1.25] text-success-660">{inr(change)}</p>
              </div>
              <div className="flex flex-col items-end gap-[4px] text-right">
                <p className="text-body-small text-tertiary">{inr(got)} given − {inr(value)} bill</p>
                {change > 0 && <p className="text-body-small font-medium text-primary">Use {changeNotes(change)}</p>}
              </div>
            </div>
          ) : (
            <p className="rounded-[16px] bg-danger/6 p-[16px] text-body-medium font-medium text-danger">{inr(Math.round((value - got) * 100) / 100)} short</p>
          ))}
          <p className="text-body-small text-placeholder">Skip this if you got the exact amount. Open Count notes to add up notes instead.</p>
          {actions}
        </div>
      )}
      {group === 'later' && customer && (
        <div key="later" className="flex w-full flex-col gap-[16px] animate-[fadeIn_200ms_ease-out]">
          <p className="flex items-center gap-[8px] text-body-small text-placeholder"><span>On {customer.name}'s credit</span><button type="button" onClick={() => setPicker('later')} className="flex items-center gap-[8px] font-medium text-brand"><span className="underline">Change</span><Keys k={['Alt', '5']} /></button></p>
          <CreditCard billDate={billDate} phone={customer.phone} amount={due} />
          <p className="w-full rounded-[16px] bg-brand/5 p-[8px] text-body-small leading-[1.4] text-brand">{payer?.credit?.enabled ? `No money is collected now. Record the payment from ${customer.name}'s profile when they pay.` : `No money is collected now. Saving this turns on Sell on credit for ${customer.name}.`}</p>
          {actions}
        </div>
      )}
      {isOther(method) && (
        <div key="other" className="flex w-full flex-col gap-[16px] animate-[fadeIn_200ms_ease-out]">
          <div className="flex w-full flex-wrap items-center gap-[8px]">
            {(['bank', 'cheque'] as const).map(m => <button key={m} type="button" aria-pressed={method === m} className={chip(method === m)} onClick={() => other(m)}>{payLabel(m)}</button>)}
            <Keys k={['Alt', '6']} />
          </div>
          <div className="flex w-full flex-col gap-[4px]">
            <p className={label}>{method === 'bank' ? 'Reference number' : 'Cheque number'} <span className="text-body-small font-normal text-placeholder">(optional)</span></p>
            <TextField key={method} value={payRef} onChange={v => setPayRef(v.toUpperCase().replace(/[^A-Z0-9/-]/g, '').slice(0, 24))} placeholder={method === 'bank' ? 'From the customer’s bank app' : 'Printed at the bottom of the cheque'} inputProps={{ 'aria-label': method === 'bank' ? 'Reference number' : 'Cheque number', autoComplete: 'off' }} />
          </div>
          <p className="w-full rounded-[16px] bg-brand/5 p-[8px] text-body-small leading-[1.4] text-brand">{method === 'bank' ? `Check that ${money} is in your bank account, then generate the bill.` : `Check the name, date and ${money} on the cheque, then generate the bill.`}</p>
          {actions}
        </div>
      )}
      {group === 'card' && (
        <div key="card" className="flex flex-col gap-[16px] w-full animate-[fadeIn_200ms_ease-out]">
          <p className="w-full rounded-[16px] bg-brand/5 p-[8px] text-body-small leading-[1.4] text-brand">Swipe {money} on your own card machine, then generate the bill.</p>
          {actions}
        </div>
      )}
    </div>
  )

  return right
}


const NOTE_VALUES = [500, 200, 100, 50, 20, 10]
const CHANGE_UNITS = [500, 200, 100, 50, 20, 10, 5, 2, 1]
/** Fewest notes/coins for the change: ₹300 → "1 × ₹200 + 1 × ₹100". */
function changeNotes(amount: number) {
  let left = Math.round(amount)
  const parts: string[] = []
  for (const u of CHANGE_UNITS) { const k = Math.floor(left / u); if (k) { parts.push(`${k} × ₹${u}`); left -= k * u } }
  return parts.join(' + ')
}

/** One note row (Figma "Note · ₹500"): value + "= ₹1,000" when counted, flat − [count box] +. */
function NoteRow({ i, d, count, onSet }: { i: number; d: number; count: number; onSet: (n: number) => void }) {
  const [focus, setFocus] = useState(false)
  return (
    <div className="flex items-center justify-between gap-[8px] rounded-[16px] border border-subtle py-[8px] pl-[16px] pr-[8px]">
      <div className="flex min-w-0 flex-col">
        <p className="text-body-large font-medium leading-[20px] text-primary">₹{d.toLocaleString('en-IN')}</p>
        {count > 0 && <p className="text-body-small leading-[15px] text-tertiary">= ₹{(d * count).toLocaleString('en-IN')}</p>}
      </div>
      <div className="flex shrink-0 items-center gap-[4px]">
        <button type="button" tabIndex={-1} aria-label={`One less ₹${d} note`} disabled={!count} onClick={() => onSet(count - 1)} className="press flex h-[32px] w-[24px] items-center justify-center rounded-[16px] disabled:opacity-30">
          <img alt="" className="block size-[16px]" src={ICON.minus} />
        </button>
        <input data-note={i} value={String(count)} inputMode="numeric" aria-label={`Number of ₹${d} notes`}
          onFocus={e => { setFocus(true); e.currentTarget.select() }} onBlur={() => setFocus(false)}
          onChange={e => onSet(Number(e.target.value.replace(/\D/g, '').slice(0, 3) || 0))}
          className={`h-[32px] w-[48px] rounded-[8px] bg-surface text-center text-body-large font-medium outline-none ${focus ? 'border-2 border-brand' : 'border-[1.5px] border-strong'} ${count ? 'text-primary' : 'text-placeholder'}`} />
        <button type="button" tabIndex={-1} aria-label={`One more ₹${d} note`} onClick={() => onSet(count + 1)} className="press flex h-[32px] w-[24px] items-center justify-center rounded-[16px]">
          <img alt="" className="block size-[16px]" src={ICON.plus} />
        </button>
      </div>
    </div>
  )
}

/** Notes a customer is likely to hand over: the amount rounded up to the next 10, 50, 100, 500 and 2000 (₹45 → ₹50, ₹100, ₹500). */
function cashSuggestions(amount: number, count = 3): number[] {
  if (!(amount > 0)) return [500, 1000, 2000]
  const ups = [10, 50, 100, 500, 2000].map(step => Math.ceil(amount / step) * step).filter(v => v > amount)
  return [...new Set(ups)].sort((a, b) => a - b).slice(0, count)
}

export default function QuickBillModal({ startInCalc = false, startAmount, onClose, onPaid, onHeld, onHold, onNewOrder, onAddProducts }: {
  startInCalc?: boolean; /** already worked out in Home's Calculator */ startAmount?: number | null; onClose: () => void; onPaid: () => void; onHeld?: () => void
  /** Hold this bill: the amount as one line (named by the note), parked with the New Order bills on hold */
  onHold?: (cart: Cart, total: number) => void
  /** Continue with products (Alt M): on to New Order; an amount already typed goes along as one line */
  onAddProducts?: (line: Cart) => void
  /** Bill paid › Options: an edited or cancelled bill starts a new order with this toast */
  onNewOrder?: (note: ToastNote) => void
}) {
  const tablet = useTablet()
  const [calc, setCalc] = useState(startInCalc)
  const [amount, setAmount] = useState(startAmount ? String(startAmount) : '') // number-pad value
  const [expr, setExpr] = useState('') // calculator expression
  const [note, setNote] = useState('')
  const [method, setMethod] = useState<PayId>('upi')
  const [customer, setCustomer] = useState<BillCustomer | null>(null)
  const [billNo] = useState(nextOrderNo)
  const [pickCustomer, setPickCustomer] = useState<true | { newCustomer: string } | null>(null)
  const staff = useStaff()
  const [by, setBy] = useState<Staff>(staff[0])
  const [split, setSplit] = useState<SplitParts | null>(null)
  const [payRef, setPayRef] = useState('') // cheque or bank reference number
  /** the saved bill, once paid */
  const [bill, setBill] = useState<PaidBill | null>(null)
  const [quickCart, setQuickCart] = useState<Cart>({}) // the bill as one line, so Edit order / Return items have something to show
  const paid = !!bill
  // the Amount box is a drawn field: it shows focus only while no real input (e.g. Customer gave) has the cursor
  const [otherFocus, setOtherFocus] = useState(false)
  useEffect(() => {
    const h = () => setOtherFocus(document.activeElement instanceof HTMLInputElement || document.activeElement instanceof HTMLTextAreaElement)
    const out = () => setTimeout(h)
    document.addEventListener('focusin', h); document.addEventListener('focusout', out)
    return () => { document.removeEventListener('focusin', h); document.removeEventListener('focusout', out) }
  }, [])

  const value = calc ? evaluate(expr) || 0 : parseFloat(amount) || 0
  const shown = calc ? (expr ? fmt(value) : '') : amount
  const money = rupees(Math.round(value * 100) / 100)
  /** "120 + 30 = ₹150" under the amount; it stays readable while it slides away */
  const sum = calc && /[+−×÷%]/.test(expr) ? `${spaced(withCommas(expr).join(''))} = ${money}` : ''
  const lastSum = useRef('')
  if (sum) lastSum.current = sum
  // the typed amount as one bill line (Hold, Continue with products)
  const asLine = (total: number, name = 'Quick bill', tag = name): Cart => ({ [amountLine(total, note.trim() || name, tag)]: { qty: 1, unit: total } })
  const addProducts = () => onAddProducts?.(value ? asLine(Math.round(value * 100) / 100, 'Amount', 'By amount') : {})
  const hold = () => {
    if (!value) return
    const total = Math.round(value * 100) / 100
    if (onHold) onHold(asLine(total), total)
    else onClose()
  }

  const press = (v: string) => {
    if (!calc) {
      if (v === '⌫') return setAmount(a => a.slice(0, -1))
      if (v === '.' && amount.includes('.')) return
      if (/^\d*\.\d\d$/.test(amount)) return
      return setAmount(a => (a === '0' && v !== '.' ? v : a + v).slice(0, 9))
    }
    if (v === 'AC') return setExpr('')
    if (v === '⌫') return setExpr(e => e.slice(0, -1))
    if (v === '=') return setExpr(e => (e ? fmt(evaluate(e) || 0) : e))
    if (v === '%') return setExpr(e => (/\d$/.test(e) ? e + '%' : e))
    if (OPS.includes(v)) return setExpr(e => (!e ? e : OPS.includes(e.slice(-1)) ? e.slice(0, -1) + v : e + v))
    if (v === '.' && /\d*\.\d*$/.test(expr.split(/[+−×÷]/).pop() ?? '')) return
    setExpr(e => e + v)
  }
  const toggleCalc = () => {
    if (calc) setAmount(expr ? fmt(evaluate(expr) || 0) : '')
    else setExpr(amount)
    setCalc(c => !c)
  }
  const paidBy = payLabel(method, split)
  const proceed = () => {
    const amount = Math.round(value * 100) / 100, cart = asLine(amount)
    if (!value || paid || !canTake(method, split, amount, customer)) return
    const receipt: PaidBill = { id: billNo, amount, method: paidBy, at: new Date(), customer, billedBy: by, lines: [], items: 0, qty: 0, rows: [], quick: true, note: note.trim() || undefined, ...(method === 'split' && split && { split }), ...(isOther(method) && payRef && { payRef }) }
    saveBill({ receipt, cart, method, split, customer, by })
    setQuickCart(cart)
    setBill(receipt)
  }
  const keyMap: Record<string, (e: KeyboardEvent) => void> = {
    Escape: onClose,
    Enter: () => (calc ? press('=') : proceed()),
    'Alt+u': e => { e.preventDefault(); openBillCustomer() },
    'Alt+n': e => { e.preventDefault(); document.getElementById('qb-note')?.focus() },
    'Alt+y': e => { e.preventDefault(); document.getElementById('billed-by')?.click() },
    Backspace: e => { if (!(e.target instanceof HTMLInputElement)) press('⌫') },
    'Alt+c': toggleCalc,
    'Alt+m': e => { e.preventDefault(); addProducts() },
  }
  const keys: Record<string, string> = { '*': '×', '/': '÷', '-': '−', '+': '+', '%': '%' }
  for (const k of '0123456789.') keyMap[k] = e => { if (!(e.target instanceof HTMLInputElement)) press(k) }
  for (const [k, v] of Object.entries(keys)) keyMap[k] = e => { if (calc && !(e.target instanceof HTMLInputElement)) press(v) }
  // a pop-up on top (Select payment method, the Options menu and its pages) owns the keyboard
  const guard = (m: typeof keyMap) => Object.fromEntries(Object.entries(m).map(([k, f]) => [k, (e: KeyboardEvent) => { if (!document.querySelector('[data-popup]')) f(e) }]))
  useKeys(pickCustomer ? {} : guard(paid ? { Escape: onPaid, Enter: onPaid, 'Alt+o': e => { if (onHeld) { e.preventDefault(); onHeld() } } } : keyMap))

  const label = 'text-body-medium font-medium leading-[1.2] text-secondary'

  const left = (
    <div className="flex flex-col gap-[16px] w-full">
      <div className="flex flex-col gap-[4px] w-full">
        <p className={label}>Amount <span className="text-danger">*</span></p>
        <div onMouseDown={() => (document.activeElement as HTMLElement | null)?.blur()} className={`flex w-full cursor-text items-center gap-[8px] rounded-[20px] border-2 bg-surface py-[8px] pl-[16px] pr-[8px] ${otherFocus ? 'border-strong' : 'border-brand'}`}>
          <span className="text-heading-h1 font-medium leading-none text-placeholder">₹</span>
          <span className="flex items-center">
            <span className="whitespace-nowrap text-display-small font-semibold leading-none tracking-[-0.84px] text-ink">{withCommas(shown).join('')}</span>
            {!otherFocus && <span className="h-[30px] w-[2px] shrink-0 rounded-[10px] bg-brand animate-[caret_1s_steps(1)_infinite]" />}
          </span>
          <span className="flex-1" />
          <Keys k={['Alt', 'C']} />
          <button onClick={toggleCalc} aria-label={!calc ? 'Calculator' : tablet ? 'Number pad' : 'Close calculator'} aria-pressed={calc} className={`press flex size-[40px] shrink-0 items-center justify-center rounded-[12px] ${calc && !tablet ? 'bg-brand/14' : 'bg-brand/7'}`}>
            <img alt="" className="block size-[24px]" src={calc && tablet ? ICON.keyboard : ICON.calc} />
          </button>
        </div>
        <Expand open={!!sum} className={sum ? '' : '-mt-[4px]'}><p className="text-body-small-plus text-slate-510">{sum || lastSum.current}</p></Expand>
      </div>
      {/* a computer has its own number keys: only a tablet shows the number pad. The calculator is for both */}
      {tablet && <Expand open={!calc} className={calc ? '-mt-[16px]' : ''}><div className="flex h-[312px]"><Keypad cols={SIMPLE} fixed={false} onPress={press} /></div></Expand>}
      <Expand open={calc} className={calc ? '' : '-mt-[16px]'}><Keypad cols={CALC} fixed onPress={press} /></Expand>
      <CustomerRow customer={customer} onPick={setCustomer} onAdd={newCustomer => setPickCustomer({ newCustomer })} onChange={() => setPickCustomer(true)} />
      <label className="flex flex-col gap-[4px] w-full">
        <span className="label-row flex items-center justify-between"><span className={label}>Note on the bill</span><Keys k={['Alt', 'N']} /></span>
        <TextField inputProps={{ id: 'qb-note' }} value={note} onChange={setNote} placeholder="e.g. Loose vegetables" />
        <span className="text-body-small text-neutral-480">Optional · printed in place of item names</span>
      </label>
      <BilledByRow by={by} onChange={setBy} />
    </div>
  )

  return (
    <div className="absolute inset-0 z-30">
      <CheckoutPage title="Quick bill" subtitle="No items needed · just enter the amount" onBack={onClose}
        action={onAddProducts && <HeaderPill icon="/figma/prod-package.svg" label="Continue with products" title="Make this bill with products instead" keys={['Alt', 'M']} onClick={addProducts} />}
        left={left} right={<PaymentPane value={value} method={method} setMethod={setMethod} split={split} setSplit={setSplit} payRef={payRef} setPayRef={setPayRef} customer={customer} setCustomer={setCustomer} onHold={hold} onReceived={proceed} keysOn={!pickCustomer && !paid} />}
        hints={[{ k: 'Esc', label: 'Cancel' }, { icon: KBD_ENTER, label: method === 'later' ? 'Save on credit' : 'Generate Bill' }, { k: ['Alt', 'C'], label: 'Calculator' }, { k: ['Alt', 'U'], label: 'Customer' }, { k: ['Alt', 'N'], label: 'Note' }]} />
      {pickCustomer && (
        <div className="absolute inset-0 z-[60]">
          {pickCustomer === true
            ? <SelectCustomerModal current={customer} onClose={() => setPickCustomer(null)} onPick={c => { setCustomer(c); setPickCustomer(null) }} />
            : <AddBillCustomer typed={pickCustomer.newCustomer} onClose={() => setPickCustomer(null)} onPick={c => { setCustomer(c); setPickCustomer(null) }} />}
        </div>
      )}
      {bill && (
        // 04b Bill paid (Figma 3233:37808), reused for Quick bill: no items, just the amount
        <div className="absolute inset-0 z-[60]">
          <Overlay />
          <Modal step="paid" gap={24}>
            <PaidBillSheet title={paidTitle(paidBy)} subtitle={`Quick bill · ${money}`} onClose={onPaid}
              options={<OrderOptions amount={value} orderNo={billNo} paidBy={paidBy} cart={quickCart} onNewOrder={onNewOrder} />}
              bill={bill}
              onHeld={onHeld} onNewOrder={onPaid} />
          </Modal>
        </div>
      )}
    </div>
  )
}
