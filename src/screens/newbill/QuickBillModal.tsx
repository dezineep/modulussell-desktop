// 03i / 03j / 03k / 03l · New bill · Quick bill (amount only) — Figma section 3465:62415.
// 03i number pad · 03j calculator keypad · 03k payment method dropdown open · 03l UPI QR.
import { useEffect, useState, type ReactNode } from 'react'
import { TextField } from '../../components/ui/Field'
import Button from '../../components/ui/Button'
import { KBD_ENTER } from '../../components/ui/Kbd'
import { ICON } from './assets'
import { Radio, Stepper, useKeys } from './parts'
import SelectCustomerModal, { BILL_CUSTOMERS, CustomerRow, type BillCustomer } from './SelectCustomerModal'
import { CheckoutPage, Modal } from './checkout/CheckoutFlow'
import { ModalHeader } from './checkout/parts'
import BillPaidBody, { PAID_ICONS } from './checkout/BillPaid'
import Overlay from '../../components/ui/Overlay'
import PopupFooter from '../../components/ui/PopupFooter'
import './checkout/checkout.css'
import './newbill.css'

// ── keypad ──────────────────────────────────────────────────────────────────────
type Tone = 'num' | 'num2' | 'red' | 'op' | 'eq'
type Key = { v: string; label?: string; icon?: string; tone?: Tone }

const TONE: Record<Tone, string> = {
  num: 'bg-[#efefef] text-[#535354]',
  num2: 'bg-[#f0f0f0] text-[#535354]',
  red: 'bg-[rgba(242,0,4,0.1)] text-[#f20004]',
  op: 'bg-[rgba(38,31,142,0.1)]',
  eq: 'bg-[rgba(38,31,142,0.1)] border-2 border-[#261f8e]',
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
        : <span className="font-medium leading-none text-[24px] tracking-[-0.24px] whitespace-nowrap">{k.label}</span>}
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

// ── calculator maths (no eval) ──────────────────────────────────────────────────
const OPS = '+−×÷'
function evaluate(expr: string): number {
  const toks = expr.match(/(\d*\.?\d+%?|\d+\.|[+−×÷])/g) ?? []
  const nums: number[] = []
  const ops: string[] = []
  for (const t of toks) {
    if (OPS.includes(t)) ops.push(t)
    else nums.push(t.endsWith('%') ? parseFloat(t) / 100 : parseFloat(t))
  }
  if (nums.length === 0) return 0
  // × ÷ first, then + −
  const n2 = [nums[0]], o2: string[] = []
  ops.slice(0, nums.length - 1).forEach((o, i) => {
    const b = nums[i + 1]
    if (o === '×') n2.push(n2.pop()! * b)
    else if (o === '÷') n2.push(b ? n2.pop()! / b : 0)
    else { o2.push(o); n2.push(b) }
  })
  return o2.reduce((acc, o, i) => (o === '+' ? acc + n2[i + 1] : acc - n2[i + 1]), n2[0])
}
const fmt = (v: number) => String(Math.round(v * 100) / 100)
const spaced = (expr: string) => expr.replace(/([+−×÷])/g, ' $1 ')

// ── payment methods ─────────────────────────────────────────────────────────────
type Method = { id: string; title: string; sub: string; icon: string; group: 'upi' | 'record'; badge?: string }
const METHODS: Method[] = [
  { id: 'upi1', title: '7578145126@ybl', sub: 'PhonePe · personal UPI', icon: ICON.qr, group: 'upi', badge: 'Default' },
  { id: 'upi2', title: 'rahulstores@okhdfcbank', sub: 'Google Pay · business UPI', icon: ICON.qr, group: 'upi' },
  { id: 'cash', title: 'Cash', sub: 'We show the change to return', icon: ICON.cash, group: 'record' },
  { id: 'card', title: 'Card', sub: 'Swipe on your own card machine', icon: ICON.card, group: 'record' },
]

function MethodText({ title, sub, badge }: { title: string; sub: string; badge?: string }) {
  return (
    <span className="flex flex-[1_0_0] flex-col gap-[2px] items-start min-w-px leading-[normal] whitespace-nowrap">
      <span className="flex gap-[6px] items-center">
        <span className="font-medium text-[#4d4d4d] text-[14px]">{title}</span>
        {badge && <span className="bg-[rgba(38,31,142,0.1)] font-medium px-[6px] py-[2px] rounded-[6px] text-[#261f8e] text-[10px]">{badge}</span>}
      </span>
      <span className="font-normal text-[#939292] text-[12px]">{sub}</span>
    </span>
  )
}

const GroupLabel = ({ children }: { children: string }) => (
  <p className="font-normal leading-[normal] pb-[4px] pl-[4px] pt-[8px] text-[#939292] text-[12px] whitespace-nowrap w-full">{children}</p>
)

function MethodDropdown({ value, onPick }: { value: string; onPick: (id: string) => void }) {
  const row = (m: Method) => (
    <button key={m.id} onClick={() => onPick(m.id)}
      className={`flex gap-[12px] items-center px-[8px] py-[10px] rounded-[12px] w-full text-left ${m.id === value ? 'bg-[rgba(38,31,142,0.06)]' : 'hover:bg-[rgba(38,31,142,0.03)]'}`}>
      <img alt="" className="block shrink-0 size-[32px]" src={m.icon} />
      <MethodText title={m.title} sub={m.sub} badge={m.badge} />
      <Radio on={m.id === value} />
    </button>
  )
  return (
    <div className="absolute left-[432px] top-[312px] w-[420px] z-10 bg-white border border-[#e4e4e4] flex flex-col gap-[4px] items-start p-[12px] rounded-[15px] shadow-[0px_8px_24px_0px_rgba(0,0,0,0.08)] pop-in">
      <GroupLabel>UPI · paid to you directly</GroupLabel>
      {METHODS.filter(m => m.group === 'upi').map(row)}
      <button className="flex gap-[8px] items-center pl-[14px] py-[10px] w-full">
        <img alt="" className="block size-[16px]" src={ICON.plusSmall} />
        <span className="font-medium leading-[normal] text-[#261f8e] text-[14px] whitespace-nowrap">Add another UPI ID</span>
      </button>
      <div className="bg-[#e4e4e4] h-px w-full" />
      <GroupLabel>Record payment · you collect, Sell records it</GroupLabel>
      {METHODS.filter(m => m.group === 'record').map(row)}
    </div>
  )
}

// ── UPI QR (03l) ────────────────────────────────────────────────────────────────
const QR_ROWS = [
  '111111101000001111111', '100000111001101000001', '101110100101001011101', '101110101100101011101', '101110101100101011101',
  '100000101001001000001', '111111101010011111111', '011000000111000010000', '100111111110000011010', '010010110011000111101',
  '000011100000000010001', '000000101011100010000', '010011100110110110011', '111110011101100110001', '111111110100100100001',
  '100000101011010001100', '101110100000001011000', '101110100011010001001', '101110111011000011100', '100000100111101011100',
  '111111111001111100001',
]
const QR_CELLS = QR_ROWS.flatMap((r, y) => [...r].flatMap((b, x) => (b === '1' ? [[x, y]] : [])))

function UpiQrPane({ amount, payee }: { amount: string; payee: string }) {
  return (
    <div className="flex flex-col h-[418px] justify-center shrink-0 w-[380px]">
      <div className="flex flex-col gap-[16px] items-start w-full">
        <div className="flex flex-col gap-[2px] items-start leading-[normal] whitespace-nowrap">
          <p className="font-medium text-[14px] text-black">Scan to pay {amount}</p>
          <p className="font-normal text-[#8b8b8b] text-[12px]">Paying to {payee}</p>
        </div>
        <div className="flex flex-col gap-[10px] items-center p-[16px] rounded-[20px] w-full">
          <div className="bg-white relative shrink-0 size-[180px]" aria-label="UPI QR">
            {QR_CELLS.map(([x, y]) => <div key={`${x}-${y}`} className="absolute bg-[#111] size-[8.2px]" style={{ left: 4 + x * 8.4, top: 4 + y * 8.4 }} />)}
          </div>
          <p className="font-normal leading-[1.2] text-[#6b6b6b] text-[11px] tracking-[-0.22px] whitespace-nowrap">GPay · PhonePe · Paytm · any UPI app</p>
          <p className="bg-[rgba(38,31,142,0.06)] font-medium leading-[1.2] px-[12px] py-[8px] rounded-[30px] text-[#261f8e] text-[12px] tracking-[-0.24px] whitespace-nowrap">Check your UPI app before confirming</p>
        </div>
        <p className="bg-[rgba(38,31,142,0.05)] font-normal leading-[1.4] p-[8px] rounded-[15px] text-[#261f8e] text-[12px] tracking-[-0.3px] w-full">
          This QR can’t confirm on its own. Mark it paid only after you see {amount} in your UPI app or SMS.
        </p>
      </div>
    </div>
  )
}

// ── modal ───────────────────────────────────────────────────────────────────────

/** Right column shared by Quick bill and Checkout (Figma 03i / 03c): Cash · UPI · Card · More chips, UPI QR inline,
 *  cash "Customer gave" with change, card note, Hold + Received. `extraMore` adds rows to the More list (e.g. Split payment). */
export function PaymentPane({ value, method, setMethod, onHold, onReceived, extraMore }: {
  value: number; method: string; setMethod: (id: string) => void; onHold: () => void; onReceived: () => void; extraMore?: ReactNode
}) {
  const m = METHODS.find(x => x.id === method) ?? METHODS[0]
  const group = m.group === 'upi' ? 'upi' : method
  const money = '₹' + fmt(value).replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  const label = 'text-[14px] font-medium leading-[1.2] text-[#646464]'
  const [given, setGiven] = useState('')
  const [counting, setCounting] = useState(false) // note counter, collapsed by default
  const [notes, setNotes] = useState<Record<number, number>>({})
  const [more, setMore] = useState(false)
  const notesSum = Object.entries(notes).reduce((s, [d, c]) => s + Number(d) * c, 0)
  const got = parseFloat(given) || 0
  // counting notes fills the amount; typing or a chip takes over from the count
  const setNote = (d: number, v: number) => setNotes(n => { const m = { ...n, [d]: Math.max(0, v) }; setGiven(String(Object.entries(m).reduce((t, [k, c]) => t + Number(k) * c, 0) || '')); return m })
  const noteCount = Object.values(notes).reduce((s, c) => s + c, 0)
  const change = Math.round((got - value) * 100) / 100
  const inr = (v: number) => '₹' + v.toLocaleString('en-IN')
  const chip = (on: boolean) => `press flex flex-1 items-center justify-center gap-[4px] rounded-[30px] border px-[16px] py-[8px] text-[14px] leading-[1.2] transition-colors ${on ? 'border-transparent bg-[rgba(38,31,142,0.1)] text-[#261f8e] font-medium' : 'border-[#c4c4c4] bg-white text-[#2b2b2b] hover:border-[#261f8e]'}`
  // stays pinned to the bottom of the scrolling payment column, so Count notes never hides it
  const actions = (
    <div className="sticky bottom-0 z-[1] flex w-full gap-[8px] bg-white pt-[16px] shadow-[0_-16px_16px_-8px_#fff]">
      <button type="button" onClick={onHold} className="press flex shrink-0 items-center gap-[8px] rounded-[100px] bg-white px-[32px] py-[16px] text-[16px] font-medium leading-[1.2] text-[#261f8e] shadow-[inset_0_0_0_1px_#261f8e] hover:bg-[rgba(38,31,142,0.04)]">
        <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="12" r="9" /><path d="M10 9v6M14 9v6" strokeLinecap="round" /></svg>Hold
      </button>
      <Button className="flex-1" disabled={!value} onClick={onReceived}>{method === 'cash' && change > 0 ? `Received ${money} · give back ${inr(change)}` : `Received · ${money}`}</Button>
    </div>
  )

  const right = (
    <div className="flex flex-col gap-[16px] w-full">
      <p className="text-[16px] font-medium leading-[1.2] text-black">Payment method</p>
      <div className="flex w-full gap-[8px]">
        <button type="button" className={chip(group === 'cash')} onClick={() => { setMethod('cash'); setMore(false) }}>Cash</button>
        <button type="button" className={chip(group === 'upi')} onClick={() => { setMethod(m.group === 'upi' ? method : 'upi1'); setMore(false) }}>UPI</button>
        <button type="button" className={chip(group === 'card')} onClick={() => { setMethod('card'); setMore(false) }}>Card</button>
        <button type="button" className={chip(more)} onClick={() => setMore(o => !o)}>More<svg aria-hidden width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="m9 6 6 6-6 6" /></svg></button>
      </div>
      {more && (
        <div className="pop-in flex w-full flex-col rounded-[16px] border border-[#e4e4e4] p-[8px]">
          {METHODS.filter(x => x.group === 'upi').map(x => (
            <button key={x.id} type="button" onClick={() => { setMethod(x.id); setMore(false) }} className="press flex w-full items-center gap-[16px] rounded-[12px] p-[8px] text-left hover:bg-[rgba(38,31,142,0.04)]">
              <img alt="" className="block size-[32px]" src={x.icon} />
              <MethodText title={x.title} sub={x.sub} badge={x.badge} />
              <Radio on={method === x.id} />
            </button>
          ))}
          {extraMore}
        </div>
      )}
      {group === 'upi' && (
        <div key="upi" className="flex flex-col gap-[16px] w-full animate-[fadeIn_200ms_ease-out]">
          <p className="text-[12px] text-[#8c8c8c]">Money goes to {m.title} <button type="button" onClick={() => setMore(true)} className="font-medium text-[#261f8e] underline">Change</button></p>
          <div className="flex flex-col items-center gap-[8px]">
            <div className="relative size-[270px]" aria-label="UPI QR">
              <div className="absolute left-0 top-0 size-[180px] origin-top-left scale-[1.5]">
                {QR_CELLS.map(([x, y]) => <div key={`${x}-${y}`} className="absolute size-[8.2px] bg-[#111]" style={{ left: 4 + x * 8.4, top: 4 + y * 8.4 }} />)}
              </div>
            </div>
            <p className="text-[11px] text-[#6b6b6b]">GPay · PhonePe · Paytm · any UPI app</p>
            <p className="rounded-[30px] bg-[rgba(38,31,142,0.06)] px-[16px] py-[8px] text-[12px] font-medium text-[#261f8e]">Check your UPI app before confirming</p>
          </div>
          <p className="w-full rounded-[16px] bg-[rgba(38,31,142,0.05)] p-[8px] text-[12px] leading-[1.4] text-[#261f8e]">This QR can’t confirm on its own. Mark it paid only after you see {money} in your UPI app or SMS.</p>
          {actions}
        </div>
      )}
      {group === 'cash' && (
        <div key="cash" className="flex flex-col gap-[16px] w-full animate-[fadeIn_200ms_ease-out]">
          <p className={label}>Customer gave <span className="text-[12px] font-normal text-[#8c8c8c]">(optional)</span></p>
          <TextField value={given} onChange={v => { setNotes({}); setGiven(v.replace(/[^0-9.]/g, '')) }} placeholder="Enter amount to see change" />
          <div className="flex flex-wrap gap-[8px]">
            {[value, ...cashSuggestions(value)].map((v, i) => (
              <button key={i} type="button" onClick={() => { setNotes({}); setGiven(String(v)) }} className="press rounded-[30px] border border-[#c4c4c4] px-[12px] py-[8px] text-[12px] text-[#2b2b2b] hover:border-[#261f8e]">{i === 0 ? `Exact ${inr(v)}` : inr(v)}</button>
            ))}
          </div>
          {/* note counter: one collapsible row under the amount (Figma 03d) */}
          <div className="flex w-full flex-col rounded-[16px] border border-[#e4e4e4]">
            <button type="button" aria-expanded={counting} onClick={() => setCounting(c => !c)} className="press flex w-full items-center gap-[8px] px-[16px] py-[16px] text-left">
              <span className="flex-1 text-[14px] font-medium leading-[1.2] text-[#261f8e]">Count notes</span>
              {noteCount > 0 && <span className="text-[12px] text-[#737373]">{noteCount} {noteCount === 1 ? 'note' : 'notes'} · {inr(notesSum)}</span>}
              <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#261f8e" strokeWidth="2" strokeLinecap="round" className={`transition-transform duration-200 ${counting ? 'rotate-180' : ''}`}><path d="m6 9 6 6 6-6" /></svg>
            </button>
            <div className={`grid transition-[grid-template-rows] duration-200 ease-out ${counting ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}>
              <div className="overflow-hidden">
                <div className="flex flex-col gap-[8px] px-[16px] pb-[16px]">
                  <div className="grid w-full grid-cols-2 gap-[8px]">
                    {NOTE_VALUES.map(d => <NoteRow key={d} d={d} count={notes[d] ?? 0} onSet={v => setNote(d, v)} />)}
                  </div>
                  <div className="flex items-center justify-between">
                    {notesSum > 0 ? <button type="button" onClick={() => { setNotes({}); setGiven('') }} className="press text-[12px] font-medium text-[#261f8e]">Clear</button> : <span />}
                    <p className="text-[14px] font-medium text-[#111]">Total {inr(notesSum)}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
          {got > 0 && value > 0 && (got >= value ? (
            // Figma "Change to give back": green panel, amount left, sum + which notes to use right
            <div className="flex items-center justify-between gap-[16px] rounded-[16px] bg-[rgba(25,137,77,0.08)] p-[16px]">
              <div className="flex flex-col gap-[4px]">
                <p className="text-[12px] text-[#737373]">Give back to customer</p>
                <p className="text-[24px] font-medium leading-[1.25] text-[#19894d]">{inr(change)}</p>
              </div>
              <div className="flex flex-col items-end gap-[4px] text-right">
                <p className="text-[12px] text-[#737373]">{inr(got)} given − {inr(value)} bill</p>
                {change > 0 && <p className="text-[12px] font-medium text-[#111]">Use {changeNotes(change)}</p>}
              </div>
            </div>
          ) : (
            <p className="rounded-[16px] bg-[rgba(226,0,19,0.06)] p-[16px] text-[14px] font-medium text-[#e20013]">{inr(Math.round((value - got) * 100) / 100)} short</p>
          ))}
          <p className="text-[12px] text-[#8c8c8c]">Skip this if you got the exact amount. Open Count notes to add up notes instead.</p>
          {actions}
        </div>
      )}
      {group === 'card' && (
        <div key="card" className="flex flex-col gap-[16px] w-full animate-[fadeIn_200ms_ease-out]">
          <p className="w-full rounded-[16px] bg-[rgba(38,31,142,0.05)] p-[8px] text-[12px] leading-[1.4] text-[#261f8e]">Swipe {money} on your own card machine, then mark it received.</p>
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
function NoteRow({ d, count, onSet }: { d: number; count: number; onSet: (n: number) => void }) {
  const [focus, setFocus] = useState(false)
  return (
    <div className="flex items-center justify-between gap-[8px] rounded-[16px] border border-[#ededed] py-[8px] pl-[16px] pr-[8px]">
      <div className="flex min-w-0 flex-col">
        <p className="text-[16px] font-medium leading-[20px] text-[#111]">₹{d.toLocaleString('en-IN')}</p>
        {count > 0 && <p className="text-[12px] leading-[15px] text-[#737373]">= ₹{(d * count).toLocaleString('en-IN')}</p>}
      </div>
      <div className="flex shrink-0 items-center gap-[4px]">
        <button type="button" aria-label={`One less ₹${d} note`} disabled={!count} onClick={() => onSet(count - 1)} className="press flex h-[32px] w-[24px] items-center justify-center rounded-[16px] disabled:opacity-30">
          <img alt="" className="block size-[16px]" src={ICON.minus} />
        </button>
        <input value={String(count)} inputMode="numeric" aria-label={`Number of ₹${d} notes`}
          onFocus={e => { setFocus(true); e.currentTarget.select() }} onBlur={() => setFocus(false)}
          onChange={e => onSet(Number(e.target.value.replace(/\D/g, '').slice(0, 3) || 0))}
          className={`h-[32px] w-[48px] rounded-[8px] bg-white text-center text-[16px] font-medium outline-none ${focus ? 'border-2 border-[#261f8e]' : 'border-[1.5px] border-[#c4c4c4]'} ${count ? 'text-[#111]' : 'text-[#8c8c8c]'}`} />
        <button type="button" aria-label={`One more ₹${d} note`} onClick={() => onSet(count + 1)} className="press flex h-[32px] w-[24px] items-center justify-center rounded-[16px]">
          <img alt="" className="block size-[16px]" src={ICON.plus} />
        </button>
      </div>
    </div>
  )
}

/** Notes a customer is likely to hand over: the amount rounded up to the next 10, 50, 100, 500 and 2000 (₹45 → ₹50, ₹100, ₹500). */
export function cashSuggestions(amount: number, count = 3): number[] {
  if (!(amount > 0)) return [500, 1000, 2000]
  const ups = [10, 50, 100, 500, 2000].map(step => Math.ceil(amount / step) * step).filter(v => v > amount)
  return [...new Set(ups)].sort((a, b) => a - b).slice(0, count)
}

export default function QuickBillModal({ startInCalc = false, onClose, onPaid }: { startInCalc?: boolean; onClose: () => void; onPaid: () => void }) {
  const [calc, setCalc] = useState(startInCalc)
  const [amount, setAmount] = useState('') // number-pad value
  const [expr, setExpr] = useState('') // calculator expression
  const [note, setNote] = useState('')
  const [method, setMethod] = useState('upi1')
  const [customer, setCustomer] = useState<BillCustomer | null>(BILL_CUSTOMERS[0])
  const [pickCustomer, setPickCustomer] = useState(false)
  const [paid, setPaid] = useState(false)
  // the Amount box is a drawn field: it shows focus only while no real input (e.g. Customer gave) has the cursor
  const [otherFocus, setOtherFocus] = useState(false)
  useEffect(() => {
    const h = () => setOtherFocus(document.activeElement instanceof HTMLInputElement || document.activeElement instanceof HTMLTextAreaElement)
    const out = () => setTimeout(h)
    document.addEventListener('focusin', h); document.addEventListener('focusout', out)
    return () => { document.removeEventListener('focusin', h); document.removeEventListener('focusout', out) }
  }, [])

  const value = calc ? evaluate(expr) : parseFloat(amount) || 0
  const shown = calc ? (expr ? fmt(value) : '') : amount
  const money = '₹' + fmt(value).replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  const m = METHODS.find(x => x.id === method)!

  const press = (v: string) => {
    if (!calc) {
      if (v === '⌫') return setAmount(a => a.slice(0, -1))
      if (v === '.' && amount.includes('.')) return
      if (/^\d*\.\d\d$/.test(amount)) return
      return setAmount(a => (a === '0' && v !== '.' ? v : a + v).slice(0, 9))
    }
    if (v === 'AC') return setExpr('')
    if (v === '⌫') return setExpr(e => e.slice(0, -1))
    if (v === '=') return setExpr(e => (e ? fmt(evaluate(e)) : e))
    if (v === '%') return setExpr(e => (/\d$/.test(e) ? e + '%' : e))
    if (OPS.includes(v)) return setExpr(e => (!e ? e : OPS.includes(e.slice(-1)) ? e.slice(0, -1) + v : e + v))
    if (v === '.' && /\d*\.\d*$/.test(expr.split(/[+−×÷]/).pop() ?? '')) return
    setExpr(e => e + v)
  }
  const toggleCalc = () => {
    if (calc) setAmount(expr ? fmt(evaluate(expr)) : '')
    else setExpr(amount)
    setCalc(c => !c)
  }
  const group = m.group === 'upi' ? 'upi' : method
  const paidBy = m.group === 'upi' ? 'UPI' : m.title
  const proceed = () => { if (value) setPaid(true) }
  const keyMap: Record<string, (e: KeyboardEvent) => void> = {
    Escape: onClose,
    'Ctrl+Enter': proceed,
    Enter: () => (calc ? press('=') : proceed()),
    Backspace: e => { if (!(e.target instanceof HTMLInputElement)) press('⌫') },
    'Alt+c': toggleCalc,
  }
  const keys: Record<string, string> = { '*': '×', '/': '÷', '-': '−', '+': '+', '%': '%' }
  for (const k of '0123456789.') keyMap[k] = e => { if (!(e.target instanceof HTMLInputElement)) press(k) }
  for (const [k, v] of Object.entries(keys)) keyMap[k] = e => { if (calc && !(e.target instanceof HTMLInputElement)) press(v) }
  useKeys(pickCustomer ? {} : paid ? { Escape: onPaid, Enter: onPaid } : keyMap)

  const label = 'text-[14px] font-medium leading-[1.2] text-[#646464]'

  const left = (
    <div className="flex flex-col gap-[16px] w-full">
      <div className="flex flex-col gap-[8px] w-full">
        <p className={label}>Amount <span className="text-[#e20013]">*</span></p>
        <div onMouseDown={() => (document.activeElement as HTMLElement | null)?.blur()} className={`flex w-full cursor-text items-center gap-[8px] rounded-[20px] border-2 bg-white py-[12px] pl-[16px] pr-[8px] ${otherFocus ? 'border-[#c4c4c4]' : 'border-[#261f8e] shadow-[0_0_0_1px_#261f8e]'}`}>
          <span className="text-[24px] font-medium leading-none text-[#8c8c8c]">₹</span>
          <span className="flex items-center">
            <span className="whitespace-nowrap text-[28px] font-semibold leading-none tracking-[-0.84px] text-black">{shown}</span>
            {!otherFocus && <span className="h-[30px] w-[2px] shrink-0 rounded-[10px] bg-[#261f8e] animate-[caret_1s_steps(1)_infinite]" />}
          </span>
          <span className="flex-1" />
          <span className="rounded-[6px] border border-[#e4e4e4] px-[4px] py-[2px] text-[10px] text-[#646464]">Alt C</span>
          <button onClick={toggleCalc} aria-label={calc ? 'Number pad' : 'Calculator keypad'} className="press flex size-[40px] shrink-0 items-center justify-center rounded-[12px] bg-[rgba(38,31,142,0.07)]">
            <img alt="" className="block size-[24px]" src={calc ? ICON.keyboard : ICON.calc} />
          </button>
        </div>
        {calc && /[+−×÷%]/.test(expr) && <p className="text-[13px] text-[#787880]">{spaced(expr)} = {money}</p>}
      </div>
      <div className={calc ? '' : 'flex h-[312px]'}><Keypad cols={calc ? CALC : SIMPLE} fixed={calc} onPress={press} /></div>
      <CustomerRow customer={customer} onOpen={() => setPickCustomer(true)} />
      <label className="flex flex-col gap-[8px] w-full">
        <span className={label}>Note on the bill</span>
        <TextField value={note} onChange={setNote} placeholder="e.g. Loose vegetables" />
        <span className="text-[12px] text-[#8f8f8f]">Optional · printed in place of item names</span>
      </label>
      <div className="flex flex-col gap-[8px] w-full">
        <p className={label}>Billed By</p>
        <div className="flex w-full items-center gap-[8px] rounded-[16px] border-2 border-[#c4c4c4] px-[16px] py-[12px]">
          <span className="text-[14px] text-[#2b2b2b]">Souradeep Debnath (You)</span>
          <span className="rounded-[30px] bg-[#f3f3f3] px-[8px] py-[4px] text-[10px] font-medium text-[#646464]">Owner</span>
          <span className="flex-1" />
          <img alt="" className="block size-[20px]" src={ICON.arrowDown} />
        </div>
      </div>
    </div>
  )

  return (
    <div className="absolute inset-0 z-30">
      <CheckoutPage title="Quick bill" subtitle="No items needed · just enter the amount" onBack={onClose} left={left} right={<PaymentPane value={value} method={method} setMethod={setMethod} onHold={onClose} onReceived={proceed} />}
        hints={[{ k: 'Esc', label: 'Cancel' }, { k: 'Ctrl', icon: KBD_ENTER, label: group === 'upi' ? 'Collect payment' : 'Mark received' }, { k: 'Alt C', label: 'Calculator' }]} />
      {pickCustomer && (
        <div className="absolute inset-0 z-[60]">
          <SelectCustomerModal current={customer} onClose={() => setPickCustomer(false)} onPick={c => { setCustomer(c); setPickCustomer(false) }} />
        </div>
      )}
      {paid && (
        // 04b Bill paid (Figma 3233:37808), reused for Quick bill: no items, just the amount
        <div className="absolute inset-0 z-[60]">
          <Overlay />
          <Modal step="paid" gap={24}>
            <ModalHeader title="Bill paid" subtitle={`Quick bill · ${money}`} onClose={onPaid} />
            <BillPaidBody method={paidBy} quick={{ amount: money, note: note.trim() || undefined }} />
            <PopupFooter
              hints={[{ icon: KBD_ENTER, label: 'New order' }, { k: 'Esc', label: 'Close' }]}
              actions={<>
                <Button variant="secondary">Share bill</Button>
                <Button variant="secondary" icon={PAID_ICONS.download} aria-label="Download bill" />
                <Button variant="secondary" icon={PAID_ICONS.print} aria-label="Print bill" />
                <Button icon="/figma/cust-add.svg" onClick={onPaid}>New order</Button>
              </>}
            />
          </Modal>
        </div>
      )}
    </div>
  )
}
