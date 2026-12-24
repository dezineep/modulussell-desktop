// Reports analytics in the desktop card style, with the same data and sections as the mobile Profit / Sales / Expense
// Analytics screens: one date range for the whole page, figures summed from one daily ledger, so every card agrees.
import Avatar from '../../components/ui/Avatar'
import { counterOrders, onlineOrders } from '../orders/store'
import { bills as savedBills } from '../../data/bills'
import { Fragment, useEffect, useState } from 'react'
import Rolling from '../../components/ui/Rolling'
import DottedLine from '../../components/ui/DottedLine'
import { ROW_HOVER } from '../../components/ui/rowStyles'
import { Keys } from '../../components/ui/Kbd'
import DateRangeButton from '../../components/ui/DateRangeButton'
import type { DateRange } from '../../components/ui/DateRangeModal'
import ModalShell from '../../components/ui/ModalShell'
import { Card, Headline, IMG, MiniStats, ProgressRow } from './cards'
import DayCard from './DayBars'
import { SAMPLE_DAYS } from './sample'
import { EXPENSE_CATS, day0, dayCosts, dayExpenses, dayProfit, daySales, inr, setRange, useTotals } from './ledger'

const fmt = (d: Date) => d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
export const rangeLabel = (r: DateRange) => (day0(r.start) === day0(r.end) ? fmt(r.start) : `${fmt(r.start)} – ${fmt(r.end)}`)
const dayCount = (n: number) => `${n} ${n === 1 ? 'day' : 'days'}`

/* ---------- range button (mobile "31 days · 01 Dec – 31 Dec · Change") ---------- */

export function RangeBar() {
  const { r, span } = useTotals()
  return <DateRangeButton value={r} onChange={v => v && setRange(v)} label={`${rangeLabel(r)} · ${dayCount(span)}`} />
}

/** Sales tab: opens Sales by staff from beside the date range (Alt T), so it takes no room in the cards */
export function StaffButton() {
  const [open, setOpen] = useState(false)
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (!e.altKey || e.ctrlKey || e.metaKey || e.code !== 'KeyT' || document.querySelector('[aria-modal], [data-overlay]')) return
      e.preventDefault(); setOpen(true)
    }
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  }, [])
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}
        className="press flex h-[50px] shrink-0 items-center gap-[8px] rounded-[15px] border border-[#ddd] bg-white px-[16px] hover:border-[#261f8e]">
        <svg aria-hidden width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="#261f8e" strokeWidth="1.5" strokeLinecap="round"><circle cx="12" cy="7" r="4" /><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" /></svg>
        <span className="whitespace-nowrap text-[12px] text-[#2b2b2b]">Sales by staff</span>
        <Keys k={['Alt', 'T']} />
      </button>
      {open && <StaffModal onClose={() => setOpen(false)} />}
    </>
  )
}

/* ---------- Profit ---------- */

/** One line of the profit sum. */
const SumRow = ({ sign, label, value, onOpen }: { sign?: string; label: string; value: string; onOpen?: () => void }) => {
  const body = (
    <>
      <span className="w-[16px] shrink-0 text-[16px] leading-[1.2] text-[#767676]">{sign}</span>
      <span className="flex flex-1 items-center text-[14px] leading-[1.2] text-[#5f5f5f]">{label}{onOpen && <img alt="" className="block size-[18px] shrink-0" src={IMG.right} />}</span>
      <span className="text-[16px] font-medium leading-[1.2] text-[#111]"><Rolling>{value}</Rolling></span>
    </>
  )
  return onOpen
    ? <button type="button" onClick={onOpen} className="press -mx-[8px] flex items-center rounded-[8px] px-[8px] py-[4px] text-left hover:bg-[#fafafa]">{body}</button>
    : <div className="flex items-center py-[4px]">{body}</div>
}

/** Profit as a sum anyone can check (sold − cost of items sold − expenses), beside one profit bar a day. */
export function ProfitAnalytics({ onTab }: { onTab: (t: 'Sales' | 'Expenses') => void }) {
  const t = useTotals()
  return (
    <DayCard title={t.profit < 0 ? 'Your loss' : 'Your profit'} label="Profit each day" signed value={dayProfit}
      parts={d => [['You sold', daySales(d)], ['Returned', d.returns], ['Cost of items sold', d.goods], ['Shop costs', dayCosts(d)]]}>
      <Headline value={inr(Math.abs(t.profit))} />
      <div className="flex flex-col gap-[16px]">
        <SumRow label="You sold" value={inr(t.sales)} onOpen={() => onTab('Sales')} />
        {t.returns > 0 && <SumRow sign="−" label="Returned by customers" value={inr(t.returns)} />}
        <SumRow sign="−" label="Cost of items sold" value={inr(t.goods)} />
        <div className="flex flex-col">
          <SumRow sign="−" label="Shop costs" value={inr(t.costs)} onOpen={() => onTab('Expenses')} />
          <p className="pl-[16px] text-[12px] leading-[1.4] text-[#767676]">Salary and rent are shared over the whole month</p>
        </div>
      </div>
      <DottedLine />
      <div className="flex flex-col gap-[4px]">
        <p className="flex justify-between text-[14px] leading-[1.2] text-[#5f5f5f]">Stock you bought<span className="text-[16px] font-medium text-[#111]"><Rolling>{inr(t.purchases)}</Rolling></span></p>
        <p className="text-[12px] leading-[1.4] text-[#767676]">Counts as a cost only when you sell it</p>
      </div>
    </DayCard>
  )
}

/* ---------- Sales ---------- */

/** Total, how customers paid and the daily graph in one card. */
export function SalesAnalytics() {
  const t = useTotals()
  const pct = (v: number) => (t.sales ? Math.round((v / t.sales) * 100) : 0)
  return (
    <DayCard title="Total sale" label="Sales each day" value={daySales}
      note={days => { const n = days.reduce((a, d) => a + d.bills, 0); return `${n.toLocaleString('en-IN')} ${n === 1 ? 'bill' : 'bills'}` }}>
      <Headline value={inr(t.sales)} />
      <MiniStats items={[[t.bills.toLocaleString('en-IN'), 'Bills'], [t.bills ? inr(t.sales / t.bills) : '—', 'Avg. bill'], [inr(t.returns), 'Returns']]} />
      <ProgressRow label={`UPI · ${pct(t.upi)}%`} value={inr(t.upi)} pct={pct(t.upi)} color="#261f8e" track="rgba(38,31,142,0.15)" />
      <ProgressRow label={`Cash · ${pct(t.cash)}%`} value={inr(t.cash)} pct={pct(t.cash)} color="#009a0b" track="rgba(0,154,11,0.15)" />
      <ProgressRow label={`Card · ${pct(t.card)}%`} value={inr(t.card)} pct={pct(t.card)} color="#c98a00" track="rgba(201,138,0,0.15)" />
      {t.later > 0 && <ProgressRow label={`On credit · ${pct(t.later)}%`} value={inr(t.later)} pct={pct(t.later)} color="#a52226" track="rgba(165,34,38,0.15)" />}
    </DayCard>
  )
}

const CART = <svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M3 4h2l2.4 10.2a1 1 0 0 0 1 .8h8.9a1 1 0 0 0 1-.8L20 7H6" /><circle cx="9" cy="19" r="1.5" /><circle cx="17" cy="19" r="1.5" /></svg>

/** A pop-up's figures on one line: the net sale, then the small ones. */
const NetSales = ({ sales, returns, bills }: { sales: number; returns: number; bills: number }) => (
  <div className="flex items-end gap-[32px]">
    <div className="flex shrink-0 flex-col gap-[4px]">
      <Headline value={inr(sales - returns)} />
      <p className="text-[12px] leading-[1.2] text-[#767676]">Net sales</p>
    </div>
    <div className="min-w-0 flex-1"><MiniStats items={[[inr(sales), 'Sold'], [inr(returns), 'Returned'], [bills.toLocaleString('en-IN'), 'Bills']]} /></div>
  </div>
)

/** Sales by staff (mobile "Sales by Staff"): the total on one line, then one row a person, best first, online orders last.
 *  A row opens that person's bills. */
function StaffModal({ onClose }: { onClose: () => void }) {
  const t = useTotals()
  const top = Math.max(1, ...t.sellers.map(s => s.sales))
  const [person, setPerson] = useState<Seller | null>(null)
  const rows = [...t.sellers].sort((a, b) => Number(!!a.online) - Number(!!b.online))
  return (
    <>
    <ModalShell title="Sales by staff" subtitle={`${dayCount(t.span)} · ${rangeLabel(t.r)}`} width={640} onClose={onClose}>
      <div className="flex flex-col gap-[16px]">
        <NetSales {...t} />
        <DottedLine />
        <div className="flex flex-col">
          {rows.map((s, i) => (
            <Fragment key={s.name}>
              {i > 0 && <DottedLine />}
              <button type="button" onClick={() => setPerson(s)} aria-label={`See ${s.name}'s bills`}
                className={`row-in flex items-center gap-[16px] rounded-[12px] px-[8px] py-[16px] text-left outline-none transition-colors focus-visible:bg-[#eeedfb] ${ROW_HOVER}`}>
                <Avatar name={s.name} size="md">{s.online ? CART : undefined}</Avatar>
                <span className="flex min-w-0 flex-1 flex-col gap-[8px]">
                  <span className="flex justify-between gap-[16px] text-[14px] font-medium leading-[1.2] text-[#111]">
                    <span className="truncate">{s.name}</span><span>{inr(s.sales)}</span>
                  </span>
                  <span className={`h-[8px] w-full overflow-clip rounded-[999px] ${s.online ? 'bg-buy/15' : 'bg-[rgba(38,31,142,0.15)]'}`}>
                    <span className={`bar-fill block h-full rounded-[999px] ${s.online ? 'bg-buy' : 'bg-[#261f8e]'}`} style={{ width: `${(s.sales / top) * 100}%` }} />
                  </span>
                  <span className="flex justify-between gap-[16px] text-[12px] leading-[1.2] text-[#767676]">
                    <span className="truncate">{s.role}</span>
                    <span className="shrink-0">{s.bills ? `${s.bills} bills` : 'No bills yet'}{s.returns > 0 && ` · ${inr(s.returns)} returned`}</span>
                  </span>
                </span>
                <img alt="" className="block size-[18px] shrink-0" src={IMG.right} />
              </button>
            </Fragment>
          ))}
        </div>
      </div>
    </ModalShell>
    {person && <StaffBills s={person} range={rangeLabel(t.r)} onClose={() => setPerson(null)} />}
    </>
  )
}

type Seller = ReturnType<typeof useTotals>['sellers'][number]
const STORE = <svg aria-hidden width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M3 9l1.5-5h15L21 9M3 9v11h18V9M3 9c0 1.7 1.3 3 3 3s3-1.3 3-3c0 1.7 1.3 3 3 3s3-1.3 3-3c0 1.7 1.3 3 3 3s3-1.3 3-3M10 20v-4h4v4" /></svg>

/** One person's bills (mobile "Bills"): who · role · range, Net sales / Bills / Returns, then their latest bills.
 *  Replace staffBills() with GET /reports/staff/:id/bills?range=… */
const SAMPLE_SELLERS = SAMPLE_DAYS[SAMPLE_DAYS.length - 1].sellers.filter(x => !x.online)
function staffBills(s: Seller) {
  if (!s.bills) return []
  if (s.online) return onlineOrders.get().map(o => ({ id: o.id, time: o.time, customer: o.customer, items: o.itemsDetail, amount: o.amount, status: o.status === 'Delivered' ? 'Delivered' : o.status, online: true }))
  const mine = savedBills.get(), made = new Set(mine.map(b => b.id)) // bills made here know who made them
  const real = counterOrders.get().filter(o => !o.cancelled && mine.some(b => b.id === o.id && b.by.name === s.name))
  // today's sample bills, shared out: each person gets as many as Reports counts for them
  const at = SAMPLE_SELLERS.findIndex(x => x.name === s.name), before = SAMPLE_SELLERS.slice(0, Math.max(0, at)).reduce((n, x) => n + x.bills, 0)
  const sample = at < 0 ? [] : counterOrders.get().filter(o => !made.has(o.id)).slice(before, before + SAMPLE_SELLERS[at].bills).filter(o => !o.cancelled)
  return [...real, ...sample]
    .map(o => ({ id: o.id, time: o.time, customer: o.customer, items: o.itemsDetail, amount: o.amount, status: 'Paid', online: false }))
}

function StaffBills({ s, range, onClose }: { s: Seller; range: string; onClose: () => void }) {
  const bills = staffBills(s)
  return (
    <ModalShell title={s.name} subtitle={`${s.role} · ${range}`} width={640} zClass="z-[60]" onClose={onClose}>
      <div className="flex flex-col gap-[16px]">
        <NetSales {...s} />
        <DottedLine />
        {bills.length ? (
          <ul className="flex flex-col">
            {bills.map((b, i) => (
              <Fragment key={b.id + i}>
              {i > 0 && <DottedLine />}
              <li className="flex items-center gap-[16px] px-[8px] py-[8px]">
                <span className="text-[#261f8e]">{b.online ? CART : STORE}</span>
                <span className="flex min-w-0 flex-1 flex-col gap-[4px]">
                  <span className="text-[12px] font-medium text-[#261f8e]">{b.id} · {b.time}</span>
                  <span className="truncate text-[14px] font-medium text-[#111]">{b.customer}</span>
                  <span className="truncate text-[12px] text-[#767676]">{b.items}</span>
                </span>
                <span className="flex shrink-0 flex-col items-end gap-[8px]">
                  <span className="text-[14px] font-medium text-[#111]">{inr(b.amount)}</span>
                  <span className={`rounded-[99px] px-[8px] py-[4px] text-[12px] font-medium ${b.status === 'Paid' || b.status === 'Delivered' ? 'bg-[#e6f7e7] text-[#00800a]' : 'bg-[#e9e9f4] text-[#261f8e]'}`}>{b.status}</span>
                </span>
              </li>
              </Fragment>
            ))}
          </ul>
        ) : <div className="flex h-[200px] w-full items-center justify-center text-[14px] text-[#767676]">No bills in this range</div>}
      </div>
    </ModalShell>
  )
}

/** Where the orders came from: the shop's counter or online on BUY, and the busiest day.
 *  `pinned`: beside a long table it keeps its own height and stays in view while the table scrolls. */
export function OrderSources({ pinned }: { pinned?: boolean }) {
  const t = useTotals()
  const online = t.sellers.find(x => x.online)?.bills ?? 0
  const pct = (n: number) => (t.bills ? Math.round((n / t.bills) * 100) : 0)
  const orders = (n: number) => `${n.toLocaleString('en-IN')} ${n === 1 ? 'order' : 'orders'}`
  const busiest = t.days.length > 1 ? t.days.reduce((a, d) => (d.bills > a.bills ? d : a)) : null
  return (
    <Card title="Where orders came from" fixed={pinned ? 420 : undefined} className={pinned ? 'sticky top-0 !self-start' : ''}>
      <Headline value={t.bills.toLocaleString('en-IN')} note="orders" />
      <ProgressRow label={`At your shop · ${pct(t.bills - online)}%`} value={orders(t.bills - online)} pct={pct(t.bills - online)} color="#261f8e" track="rgba(38,31,142,0.15)" />
      <ProgressRow label={`Online on BUY · ${pct(online)}%`} value={orders(online)} pct={pct(online)} color="var(--color-buy)" track="color-mix(in srgb, var(--color-buy) 15%, transparent)" />
      {busiest && (
        <>
          <DottedLine />
          <p className="flex w-full justify-between text-[12px] leading-[1.4] text-[#5f5f5f]">Busiest day<span className="text-[14px] font-medium text-[#111]">{busiest.date.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })} · {orders(busiest.bills)}</span></p>
        </>
      )}
    </Card>
  )
}

/* ---------- Expenses ---------- */

const EXP_COL = ['#261f8e', '#2448ad', '#c98a00', '#009a0b', '#8c8c8c']

function ExpenseRows() {
  const t = useTotals()
  if (!t.expenses) return <p className="text-[14px] text-[#767676]">No expenses on these dates</p>
  return EXPENSE_CATS.map((c, i) => (
    <ProgressRow key={c} label={`${c} · ${Math.round((t.exp[i] / t.expenses) * 100)}%`} value={inr(t.exp[i])} pct={(t.exp[i] / t.expenses) * 100} color={EXP_COL[i]} track="#f0f0f0" />
  ))
}

/** Total, categories and the daily graph in one card. */
export function ExpenseAnalytics() {
  const t = useTotals()
  return (
    <DayCard title="Total expenses" label="Expenses each day" value={dayExpenses}
      parts={d => EXPENSE_CATS.map((c, i) => [c, d.exp[i]])}>
      <Headline value={inr(t.expenses)} note={t.elapsed > 1 && t.expenses ? `${inr(t.perDay)} a day` : undefined} />
      <ExpenseRows />
    </DayCard>
  )
}

/** Expenses by category card on Overview. */
export const ExpenseCategories = () => <Card title="Expenses by category"><ExpenseRows /></Card>
