// 03e · Select payment method (Figma 5326:119264): opened by More (Alt 4) in Checkout and Quick bill.
// Single payment picks one way to pay (Pay later puts the bill on the customer's dues); Split payment shares the bill between UPI QR, Card and Cash.
import { Fragment, useRef, useState } from 'react'
import Button from '../../components/ui/Button'
import PopupFooter from '../../components/ui/PopupFooter'
import TabSwitcher from '../../components/ui/TabSwitcher'
import Kbd, { KBD_ENTER } from '../../components/ui/Kbd'
import DottedLine from '../../components/ui/DottedLine'
import { ICON } from './assets'
import { Modal, ModalHeader, Radio, useKeys } from './parts'
import AddUpiSheet from '../../components/AddUpiSheet'
import { useSettingsState } from '../settings/settingsState'

export type PayId = 'upi' | 'cash' | 'card' | 'split' | 'later'
export type SplitParts = Record<'upi' | 'card' | 'cash', number>
type PayOption = { id: Exclude<PayId, 'split' | 'later'>; title: string; sub: string; icon: string; badge?: string; upiId?: string }

/** Ways to pay one bill: each of the shop's UPI IDs (the default first), Card, Cash. */
function usePayOptions(): PayOption[] {
  const { storeDetails: d } = useSettingsState()
  return [
    ...[{ id: d.upiId, bank: d.upiBank }, ...d.otherUpis].map((u, i) => ({ id: 'upi' as const, upiId: u.id, title: u.id, sub: `${u.bank ?? 'UPI'} · paid to you directly`, icon: ICON.qr, badge: i ? undefined : 'Default' })),
    { id: 'card', title: 'Card', sub: 'Swipe on your own card machine', icon: ICON.card },
    { id: 'cash', title: 'Cash', sub: 'We show the change to return', icon: ICON.cash },
  ]
}

export const SPLIT_ROWS: { k: keyof SplitParts; title: string; sub: string; icon: string }[] = [
  { k: 'upi', title: 'UPI QR', sub: 'Paid to you directly · check your UPI app', icon: ICON.qr },
  { k: 'card', title: 'Card', sub: 'Swipe on your own card machine', icon: ICON.card },
  { k: 'cash', title: 'Cash', sub: 'We show the change next', icon: ICON.cash },
]
export const inr = (v: number) => '₹' + v.toLocaleString('en-IN')
/** How a paid bill names its payment: "UPI", "Cash", "Card", "Split", "Pay later". */
export const payLabel = (m: PayId) => (m === 'upi' ? 'UPI' : m === 'split' ? 'Split' : m === 'cash' ? 'Cash' : m === 'card' ? 'Card' : 'Pay later')
/** in place of the payment on a ₹0 bill */
export const NO_PAYMENT = 'No payment'
/** Pay later bills are due on the shop's settle day (5th, see Credit settings) of next month: "5 Jan". */
export const creditDue = (from = new Date()) => new Date(from.getFullYear(), from.getMonth() + 1, 5).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })

const MODES = ['single', 'split'] as const
type Mode = (typeof MODES)[number]

/** Icon + title + 10px caption: one row of either tab. */
export function PayLabel({ icon, title, sub, badge, dim }: { icon: string; title: string; sub: string; badge?: string; dim?: boolean }) {
  return (
    <span className={`flex min-w-px flex-[1_0_0] items-center gap-[8px] ${dim ? 'opacity-50' : ''}`}>
      <img alt="" className="block size-[32px] shrink-0" src={icon} />
      <span className="flex min-w-px flex-1 flex-col gap-[4px] whitespace-nowrap leading-[normal]">
        <span className="flex items-center gap-[8px] text-[14px] font-medium text-[#4d4d4d]">{title}
          {badge && <span className="rounded-[6px] bg-[rgba(38,31,142,0.1)] px-[8px] py-[4px] text-[10px] text-[#261f8e]">{badge}</span>}
        </span>
        <span className="text-[10px] text-[#939292]">{sub}</span>
      </span>
    </span>
  )
}

/** Pay later: Figma calendar + rupee coin + clock icon. Needs a customer on the bill (the amount goes on their dues). */
function PayLater({ customer, on, hi, onPick, onHover }: { customer: string | null; on: boolean; hi: boolean; onPick: () => void; onHover: () => void }) {
  const sub = customer ? `${customer} pays you by ${creditDue()} · added to dues` : 'Add a customer to the bill first'
  return (
    <button type="button" disabled={!customer} onClick={onPick} onMouseEnter={onHover}
      className={`flex w-full items-center gap-[8px] rounded-[12px] p-[8px] text-left disabled:cursor-default ${hi ? 'bg-[rgba(38,31,142,0.06)]' : ''}`}>
      <span className={`flex min-w-px flex-[1_0_0] items-center gap-[8px] ${customer ? '' : 'opacity-50'}`}>
        <span className="relative block size-[32px] shrink-0">
          <img alt="" className="absolute block" style={{ inset: '9.38% 15.63% 18.75% 12.5%' }} src="/figma/pl-calendar.svg" />
          <img alt="" className="absolute block" style={{ inset: '48.44% 45.31% 7.81% 10.94%' }} src="/figma/pl-coin.svg" />
          <img alt="" className="absolute block" style={{ inset: '57.81% 7.81% 7.81% 57.81%' }} src="/figma/pl-clock.svg" />
        </span>
        <span className="flex flex-col gap-[4px] whitespace-nowrap leading-[normal]">
          <span className="text-[14px] font-medium text-[#4d4d4d]">Pay later</span>
          <span className="text-[10px] text-[#939292]">{sub}</span>
        </span>
      </span>
      {customer && <Radio on={on} />}
    </button>
  )
}

export default function SelectPaymentModal({ total, method, payTo, split, customer, onPick, onSplit, onClose }: {
  total: number; method: PayId; /** UPI ID this bill is paid to */ payTo: string; split: SplitParts | null
  /** name on the bill; null = walk-in, so Pay later is off */
  customer: string | null
  onPick: (id: PayOption['id'] | 'later', upiId?: string) => void; onSplit: (parts: SplitParts) => void; onClose: () => void
}) {
  const options = usePayOptions()
  const [mode, setMode] = useState<Mode>(method === 'split' ? 'split' : 'single')
  // the cursor runs over the payment rows, then Pay later (only with a customer)
  const rows: { id: PayOption['id'] | 'later'; upiId?: string }[] = [...options, ...(customer ? [{ id: 'later' as const }] : [])]
  const [hi, setHi] = useState(Math.max(0, rows.findIndex(r => r.id === method && (!r.upiId || r.upiId === payTo))))
  const pickRow = () => onPick(rows[hi].id, rows[hi].upiId)
  const [adding, setAdding] = useState(false)
  // amounts are typed one by one (nothing prefilled), like bulk discount ranges
  const [parts, setParts] = useState<Record<keyof SplitParts, string>>(() =>
    ({ upi: split?.upi ? String(split.upi) : '', card: split?.card ? String(split.card) : '', cash: split?.cash ? String(split.cash) : '' }))
  const nums = { upi: Number(parts.upi) || 0, card: Number(parts.card) || 0, cash: Number(parts.cash) || 0 }
  const added = nums.upi + nums.card + nums.cash
  const left = Math.round((total - added) * 100) / 100
  const ways = Object.values(nums).filter(Boolean).length
  const ready = left === 0 && ways >= 2
  const use = () => ready && onSplit(nums)
  const go = (f: () => void) => (e: KeyboardEvent) => { e.preventDefault(); f() }
  const inInput = (e: KeyboardEvent) => e.target instanceof HTMLInputElement
  // Split: ↑ ↓ move the cursor between the UPI / Card / Cash amount boxes
  const boxes = useRef<(HTMLInputElement | null)[]>([])
  const moveBox = (d: number) => {
    const i = boxes.current.findIndex(b => b === document.activeElement)
    boxes.current[Math.max(0, Math.min(SPLIT_ROWS.length - 1, i + d))]?.focus()
  }
  const move = (d: number) => go(() => (mode === 'single' ? setHi(h => Math.max(0, Math.min(rows.length - 1, h + d))) : moveBox(d)))
  useKeys(adding ? {} : { // the Add UPI ID sheet on top owns the keyboard
    Escape: onClose,
    n: e => { if (mode === 'single') go(() => setAdding(true))(e) },
    // Tab (only) switches Single ⇄ Split, never walks focus round the pop-up · ↑ ↓ move · Enter picks in Single · Ctrl Enter uses the split
    Tab: go(() => setMode(m => (m === 'single' ? 'split' : 'single'))),
    ArrowUp: move(-1), ArrowDown: move(1),
    Enter: e => (mode === 'single' ? go(() => pickRow())(e) : inInput(e) && go(use)(e)),
    'Ctrl+Enter': go(() => (mode === 'split' ? use() : pickRow())),
  })
  const status = left === 0 ? { text: 'All set', cls: 'bg-[#01ae0f1a] text-[#01ae0f]', bar: 'bg-[#01ae0f]' }
    : left > 0 ? { text: `${inr(left)} left`, cls: 'bg-[#fff7e8] text-[#9a6200]', bar: 'bg-[#261f8e]' }
    : { text: `${inr(-left)} too much`, cls: 'bg-[#e200131a] text-[#e20013]', bar: 'bg-[#e20013]' }

  return (
    <>
    <Modal width={640} gap={24} onClose={onClose} className="!p-[24px]">
      <ModalHeader title="Select payment method" subtitle="Choose how the customer pays this bill" onClose={onClose} />
      <div className="flex w-full flex-col gap-[16px]">
        <TabSwitcher tabs={MODES} value={mode} onChange={setMode} label={m => (m === 'split' ? 'Split payment' : 'Single payment')} />
        {mode === 'single' ? (
          <div key="single" className="fade-in flex w-full flex-col gap-[8px]">
            {options.map((o, i) => (
              <Fragment key={o.upiId ?? o.id}>
                <button type="button" onClick={() => onPick(o.id, o.upiId)} onMouseEnter={() => setHi(i)}
                  className={`flex w-full items-center gap-[8px] rounded-[12px] p-[8px] text-left ${i === hi ? 'bg-[rgba(38,31,142,0.06)]' : ''}`}>
                  <PayLabel icon={o.icon} title={o.title} sub={o.sub} badge={o.badge} />
                  <Radio on={method === o.id && (!o.upiId || o.upiId === payTo)} />
                </button>
                {/* as on mobile: under the UPI IDs, before Card and Cash */}
                {o.upiId && !options[i + 1].upiId && (
                  <>
                    <button type="button" onClick={() => setAdding(true)} className="press flex w-full items-center gap-[8px] rounded-[12px] p-[8px] text-left text-[14px] font-medium text-[#261f8e] hover:bg-[rgba(38,31,142,0.06)]">
                      <span className="flex size-[32px] shrink-0 items-center justify-center"><img alt="" className="block size-[16px]" src="/icons/add-16.svg" /></span>
                      <span className="flex-1">Add another UPI ID</span>
                      <Kbd>N</Kbd>
                    </button>
                    <DottedLine />
                  </>
                )}
              </Fragment>
            ))}
            <PayLater customer={customer} on={method === 'later'} hi={hi === options.length} onPick={() => onPick('later')} onHover={() => setHi(options.length)} />
          </div>
        ) : (
          <div key="split" className="fade-in flex w-full flex-col gap-[16px]">
            <div className="flex w-full flex-col gap-[8px] rounded-[12px] border border-[#e4e4e4] p-[16px]">
              <div className="flex w-full items-center">
                <p className="flex-1 text-[16px] text-[#4d4d4d]">{inr(added)} of {inr(total)} added</p>
                <span className={`rounded-[33px] px-[8px] py-[4px] text-[10px] ${status.cls}`}>{status.text}</span>
              </div>
              <div className="h-[6px] w-full overflow-hidden rounded-[3px] bg-[#efefef]">
                <div className={`h-full rounded-[3px] transition-[width] duration-200 ${status.bar}`} style={{ width: `${Math.min(100, total ? (added / total) * 100 : 0)}%` }} />
              </div>
            </div>
            <div className="flex w-full flex-col gap-[16px]">
              {SPLIT_ROWS.map((r, i) => (
                <div key={r.k} className="flex w-full flex-col gap-[16px]">
                  <div className="flex w-full items-center gap-[8px]">
                    <PayLabel icon={r.icon} title={r.title} sub={r.sub} />
                    <label className="flex w-[120px] shrink-0 items-center gap-[8px] rounded-[20px] border border-[#bdbdbd] bg-white p-[16px] text-[16px] leading-[normal] focus-within:border-[#261f8e]">
                      <span className="text-[#8f8f8f]">₹</span>
                      <input ref={el => { boxes.current[i] = el }} autoFocus={i === 0} value={parts[r.k]} inputMode="decimal" placeholder="0" aria-label={`${r.title} amount`}
                        onChange={e => { const v = e.target.value.replace(/[^0-9.]/g, ''); setParts(p => ({ ...p, [r.k]: v })) }}
                        className="w-full min-w-0 bg-transparent font-medium text-black outline-none placeholder:font-normal placeholder:text-[#8c8c8c]" />
                    </label>
                  </div>
                  {i === 0 && <div className="w-full border-t border-dashed border-[#e4e4e4]" />}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
      <PopupFooter
        hints={mode === 'split'
          ? [{ k: 'Esc', label: 'Cancel' }, { k: 'Tab', label: 'Single' }, { k: ['↑', '↓'], label: 'Move' }, { k: 'Ctrl', icon: KBD_ENTER, label: 'Use split' }]
          : [{ k: 'Esc', label: 'Cancel' }, { k: 'Tab', label: 'Split' }, { k: ['↑', '↓'], label: 'Move' }, { icon: KBD_ENTER, label: 'Use this' }]}
        actions={<>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          {mode === 'split' && <Button disabled={!ready} onClick={use}>Use split payment</Button>}
        </>} />
    </Modal>
    {/* a new UPI ID is used for this bill at once */}
    {adding && <AddUpiSheet onClose={() => setAdding(false)} onAdded={id => onPick('upi', id)} />}
    </>
  )
}
