// Reports analytics in the desktop card style, with the same data and sections as the mobile Profit / Sales / Expense
// Analytics screens: one date range for the whole page, figures summed from one daily ledger, so every card agrees.
import { SALES_STAFF } from '../../data/team'
import { ONLINE_ORDERS, ORDERS } from '../orders/data'
import { Fragment, useEffect, useState, useSyncExternalStore } from 'react'
import DottedLine from '../../components/ui/DottedLine'
import { Keys } from '../../components/ui/Kbd'
import DateRangeButton from '../../components/ui/DateRangeButton'
import type { DateRange } from '../../components/ui/DateRangeModal'
import ModalShell from '../../components/ui/ModalShell'
import { Card, Headline, IMG, MiniStats, ProgressRow } from './cards'

/* ---------- daily ledger (demo shop, 1 Nov – today) ---------- */

const TODAY = new Date(2026, 11, 19)
const FIRST = new Date(2026, 10, 1)
export const EXPENSE_CATS = ['Payroll', 'Rent & bills', 'Stock transport', 'Marketing', 'Other'] as const
/** who rang up the bills; the last row is BUY online orders (customers ordering themselves). Payment split
 *  matches mobile (Cash / UPI / Card): online payments are not tracked through Razorpay yet. */
/** Sales by staff rows: first four sales staff + online orders. */
const SELLERS: { name: string; role: string; online?: true }[] = [
  ...SALES_STAFF.slice(0, 4).map(m => ({ name: m.name, role: m.role })),
  { name: 'Online orders', role: 'Customers ordering online', online: true },
]
type Day = { date: Date; cash: number; upi: number; card: number; returns: number; bills: number; purchase: number; exp: number[]; staff: number[] }

const r10 = (n: number) => Math.round(n / 10) * 10
const LEDGER: Day[] = []
for (let d = new Date(FIRST), i = 0; d <= TODAY; d = new Date(d.getTime() + 864e5), i++) {
  const k = (i * 37 + 11) % 23, sun = d.getDay() === 0
  const bills = 28 + k + (sun ? 14 : 0)
  const sale = bills * (300 + ((i * 13) % 90))
  const exp = [0, 0, 0, 0, 0]
  if (d.getDate() === 1) exp[0] = 30000
  if (d.getDate() === 5) exp[1] = 18500
  if (i % 4 === 1) exp[2] = 450 + (i % 3) * 150
  if (i % 9 === 4) exp[3] = 1200
  if (i % 6 === 2) exp[4] = 260 + (i % 5) * 40
  LEDGER.push({
    date: d, bills,
    // mix moves day to day (weekends lean cash), so the split is worth looking at
    ...(() => { const g = 0.1 + ((i * 7) % 9) / 100, c = (sun || d.getDay() === 6 ? 0.42 : 0.3) + ((i * 5) % 11) / 100; return { cash: r10(sale * c), card: r10(sale * g), upi: r10(sale * (1 - c - g)) } })(),
    returns: i % 5 === 3 ? r10(sale * 0.02) : 0,
    purchase: i % 4 === 0 ? r10(sale * 3.1) : 0,
    // bills split across staff (Revi Teja is new, no bills yet); the last share is BUY online orders
    exp, staff: (() => { const on = Math.round(bills * 0.14), c = bills - on, a = Math.round(c * 0.55), b = Math.round(c * 0.3); return [a, b, c - a - b, 0, on] })(),
  })
}
/** share of a sale that is the goods' cost (what was paid to the supplier), so profit = sales − goods cost − expenses */
const GOODS_COST = 0.75

/* ---------- one date range for the page ---------- */

let range: DateRange = { start: new Date(2026, 11, 1), end: new Date(2026, 11, 31) }
const subs = new Set<() => void>()
const setRange = (r: DateRange) => { range = r; subs.forEach(f => f()) }
export const useRange = () => useSyncExternalStore(f => (subs.add(f), () => subs.delete(f)), () => range)

const day0 = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
export function useTotals() {
  const r = useRange()
  const days = LEDGER.filter(x => day0(x.date) >= day0(r.start) && day0(x.date) <= day0(r.end))
  const sum = (f: (x: Day) => number) => days.reduce((a, x) => a + f(x), 0)
  const sales = sum(x => x.cash + x.upi + x.card)
  const exp = EXPENSE_CATS.map((_, i) => sum(x => x.exp[i]))
  const expenses = exp.reduce((a, b) => a + b, 0)
  const span = Math.round((day0(r.end) - day0(r.start)) / 864e5) + 1
  const elapsed = Math.max(0, Math.round((Math.min(day0(r.end), day0(TODAY)) - day0(r.start)) / 864e5) + 1)
  return {
    r, span, days, sales, expenses, exp,
    cash: sum(x => x.cash), upi: sum(x => x.upi), card: sum(x => x.card),
    returns: sum(x => x.returns), bills: sum(x => x.bills), purchases: sum(x => x.purchase),
    sellers: SELLERS.map((s, i) => {
      // each row's share of the day's bills, applied to the day's takings (payment split is Cash / UPI / Card, as on mobile)
      const share = (x: Day) => x.staff[i] / Math.max(1, x.bills)
      const sales = sum(x => share(x) * (x.cash + x.upi + x.card))
      const bills = sum(x => x.staff[i])
      const returns = s.online ? 0 : sum(x => share(x) * x.returns)
      return { ...s, sales, bills, returns, avg: bills ? sales / bills : 0 }
    }).sort((a, b) => b.sales - a.sales),
    profit: Math.round(sales * (1 - GOODS_COST) - expenses),
    perDay: elapsed ? expenses / elapsed : 0,
  }
}

export const inr = (n: number) => (n < 0 ? '−' : '') + '₹' + Math.abs(Math.round(n)).toLocaleString('en-IN')
const short = (n: number) => (Math.abs(n) >= 1e5 ? `${+(n / 1e5).toFixed(1)}L` : Math.abs(n) >= 1e3 ? `${+(n / 1e3).toFixed(1)}K` : `${Math.round(n)}`)
const fmt = (d: Date) => d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
export const rangeLabel = (r: DateRange) => `${fmt(r.start)} – ${fmt(r.end)}`

/* ---------- range button (mobile "31 days · 01 Dec – 31 Dec · Change") ---------- */

export function RangeBar() {
  const { r, span } = useTotals()
  return <DateRangeButton value={r} onChange={v => v && setRange(v)} label={`${rangeLabel(r)} · ${span} days`} />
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

/* ---------- charts ---------- */

type Series = { label: string; color: string; values: (number | null)[] }
const CH = 220, PAD = 48

function scale(series: Series[]) {
  const all = series.flatMap(s => s.values.filter((v): v is number => v != null))
  const hi = Math.max(1, ...all), lo = Math.min(0, ...all)
  const step = Math.pow(10, Math.floor(Math.log10(Math.max(hi, -lo)))) * (Math.max(hi, -lo) / Math.pow(10, Math.floor(Math.log10(Math.max(hi, -lo)))) > 5 ? 2 : 1)
  const top = Math.ceil(hi / step) * step, bot = Math.floor(lo / step) * step
  const ticks: number[] = []
  for (let v = bot; v <= top + 1e-6; v += step) ticks.push(v)
  return { y: (v: number) => CH - ((v - bot) / (top - bot || 1)) * CH, ticks }
}

/** Smooth curve through the day points (Catmull-Rom as cubic Béziers); with `base` it closes down to that y as an area. */
function smooth(values: (number | null)[], x: (i: number) => number, y: (v: number) => number, base?: number) {
  const pts = values.flatMap((v, i) => (v == null ? [] : [[x(i), y(v)] as const]))
  if (!pts.length) return ''
  // control points never go below the lowest value, so a curve can't dip under the 0 line
  const floor = Math.max(...pts.map(p => p[1])), cy = (v: number) => Math.min(v, floor)
  let d = `M${pts[0][0]},${pts[0][1]}`
  for (let i = 0; i < pts.length - 1; i++) {
    const [p0, p1, p2, p3] = [pts[i - 1] ?? pts[i], pts[i], pts[i + 1], pts[i + 2] ?? pts[i + 1]]
    d += ` C${p1[0] + (p2[0] - p0[0]) / 6},${cy(p1[1] + (p2[1] - p0[1]) / 6)} ${p2[0] - (p3[0] - p1[0]) / 6},${cy(p2[1] - (p3[1] - p1[1]) / 6)} ${p2[0]},${p2[1]}`
  }
  return base == null ? d : `${d} L${pts[pts.length - 1][0]},${base} L${pts[0][0]},${base} Z`
}

/** Bars (grouped) or lines per day, with a hover read-out of that day (mobile: press and hold). */
function DayChart({ kind, series, days }: { kind: 'bars' | 'stack' | 'lines'; series: Series[]; days: Date[] }) {
  const [hover, setHover] = useState<number | null>(null)
  const n = days.length, W = 1000, colW = (W - PAD) / Math.max(1, n)
  // stacked: the scale runs to each day's total
  const { y, ticks } = scale(kind === 'stack' ? [{ ...series[0], values: days.map((_, i) => series.reduce((a, s) => a + (s.values[i] ?? 0), 0)) }] : series)
  const x = (i: number) => PAD + colW * (i + 0.5)
  const every = Math.ceil(n / 10)
  const shown = series.filter(s => s.values.some(v => v))
  if (!shown.length) return <Empty text="No sales, purchases or expenses in this range" />
  return (
    <div className="relative w-full">
      <svg viewBox={`0 -8 ${W} ${CH + 32}`} className="block h-[260px] w-full" preserveAspectRatio="none" onMouseLeave={() => setHover(null)}>
        {ticks.map(t => (
          <g key={t}>
            <line x1={PAD} x2={W} y1={y(t)} y2={y(t)} stroke={t === 0 ? '#c4c4c4' : '#efefef'} strokeWidth="1" vectorEffect="non-scaling-stroke" />
          </g>
        ))}
        {kind === 'stack' && days.map((_, i) => {
          let acc = 0
          return series.map(s => {
            const v = s.values[i]; if (!v) return null
            const top = y(acc + v), h = y(acc) - top; acc += v
            return <rect key={`${s.label}-${i}`} x={x(i) - colW * 0.3} width={colW * 0.6} y={top} height={h} fill={s.color} opacity={hover == null || hover === i ? 1 : 0.35} />
          })
        })}
        {kind === 'stack' ? null : kind === 'bars'
          ? series.map((s, si) => s.values.map((v, i) => v ? (
            <rect key={`${si}-${i}`} x={x(i) - colW * 0.4 + (colW * 0.8 / series.length) * si} width={(colW * 0.8 / series.length) * 0.85}
              y={Math.min(y(v), y(0))} height={Math.abs(y(v) - y(0))} rx="1.5" fill={s.color} opacity={hover == null || hover === i ? 1 : 0.35} />
          ) : null))
          : series.map(s => (
            <g key={s.label}>
              {/* one line alone gets a soft fill under it */}
              {series.length === 1 && <path d={smooth(s.values, x, y, y(0))} fill={s.color} opacity="0.08" />}
              <path d={smooth(s.values, x, y)} fill="none" stroke={s.color} strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinecap="round" />
            </g>
          ))}
        {hover != null && <line x1={x(hover)} x2={x(hover)} y1={0} y2={CH} stroke="#261f8e" strokeDasharray="4 4" vectorEffect="non-scaling-stroke" />}
        {days.map((_, i) => <rect key={i} x={x(i) - colW / 2} width={colW} y={-8} height={CH + 8} fill="transparent" onMouseEnter={() => setHover(i)} />)}
      </svg>
      {/* axis labels in HTML so the text is not stretched */}
      {ticks.map(t => <span key={t} className="absolute left-0 -translate-y-1/2 text-[10px] text-[#767676]" style={{ top: `${((y(t) + 8) / (CH + 40)) * 260}px` }}>{short(t)}</span>)}
      <div className="absolute bottom-0 left-0 right-0 h-[16px]">
        {days.map((d, i) => i % every === 0 && <span key={i} className="absolute -translate-x-1/2 text-[10px] text-[#767676]" style={{ left: `${(x(i) / W) * 100}%` }}>{d.getDate()}</span>)}
      </div>
      {hover != null && (
        <div className="pointer-events-none absolute top-0 z-[1] flex min-w-[168px] -translate-x-1/2 flex-col gap-[4px] rounded-[12px] border border-[#e4e4e4] bg-white p-[8px] shadow-[0_8px_24px_rgba(0,0,0,0.08)]"
          style={{ left: `${Math.min(88, Math.max(12, (x(hover) / W) * 100))}%` }}>
          <p className="text-[12px] font-medium text-[#111]">{days[hover].toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}</p>
          {series.map(s => (
            <p key={s.label} className="flex items-center gap-[8px] text-[12px] text-[#5f5f5f]"><span className="size-[8px] rounded-full" style={{ background: s.color }} />{s.label}<span className="ml-auto font-medium text-[#111]">{s.values[hover] == null ? '—' : inr(s.values[hover] as number)}</span></p>
          ))}
        </div>
      )}
    </div>
  )
}

const Legend = ({ series }: { series: Series[] }) => (
  <div className="flex flex-wrap items-center gap-[8px]">
    {series.map(s => <span key={s.label} className="flex items-center gap-[8px] rounded-[999px] bg-[#f6f6f8] px-[16px] py-[4px] text-[12px] text-[#111]"><span className="size-[8px] rounded-full" style={{ background: s.color }} />{s.label}</span>)}
  </div>
)

const Empty = ({ text }: { text: string }) => (
  <div className="flex h-[200px] w-full items-center justify-center text-[14px] text-[#767676]">{text}</div>
)

/** every calendar day of the range (days after today have no figures yet) */
function useRangeDays() {
  const { r, days } = useTotals()
  const out: { date: Date; d?: Day }[] = []
  for (let t = day0(r.start); t <= day0(r.end); t += 864e5) { const date = new Date(t); out.push({ date, d: days.find(x => day0(x.date) === t) }) }
  return out
}
const COL = { sale: '#261f8e', purchase: '#c98a00', expense: '#2448ad', profit: '#009a0b', cash: '#009a0b', upi: '#261f8e', card: '#c98a00' }

/* ---------- shared tiles ---------- */

const TILE = 'row-in flex min-w-px flex-1 self-stretch rounded-[15px] border border-[#e4e4e4] bg-white p-[16px] text-left'
const Chevron = () => <img alt="" className="block size-[18px] shrink-0" src={IMG.right} />

/** KPI tile (mobile Gross Sales / Total Expenses / Total Purchases); with onOpen it is a button with a chevron. */
function Tile({ label, value, onOpen }: { label: string; value: string; onOpen?: () => void }) {
  const body = (
    <>
      <span className="flex w-full items-center justify-between text-[12px] leading-[1.2] text-[#767676]">{label}{onOpen && <Chevron />}</span>
      <span className="text-[24px] font-semibold leading-[1.2] text-[#111]">{value}</span>
    </>
  )
  return onOpen
    ? <button type="button" onClick={onOpen} className={`press flex-col items-start gap-[8px] hover:bg-[#fafafa] ${TILE}`}>{body}</button>
    : <div className={`flex-col items-start gap-[8px] ${TILE}`}>{body}</div>
}

/* ---------- Profit analytics ---------- */

export function ProfitAnalytics({ onTab }: { onTab: (t: 'Sales' | 'Expenses') => void }) {
  const t = useTotals()
  const rows = useRangeDays()
  const series: Series[] = [
    { label: 'Sale', color: COL.sale, values: rows.map(x => x.d ? x.d.cash + x.d.upi + x.d.card : null) },
    { label: 'Purchase', color: COL.purchase, values: rows.map(x => x.d ? x.d.purchase : null) },
    { label: 'Expense', color: COL.expense, values: rows.map(x => x.d ? x.d.exp.reduce((a, b) => a + b, 0) : null) },
    { label: 'Profit', color: COL.profit, values: rows.map(x => x.d ? Math.round((x.d.cash + x.d.upi + x.d.card) * (1 - GOODS_COST) - x.d.exp.reduce((a, b) => a + b, 0)) : null) },
  ]
  return (
    <>
      <div className="flex w-full items-stretch gap-[8px]">
        <Card title="Total net profit">
          <Headline value={inr(t.profit)} badge={t.profit >= 0 ? 'Profit' : 'Loss'} />
        </Card>
        <Tile label="Gross sales" value={inr(t.sales)} onOpen={() => onTab('Sales')} />
        <Tile label="Total expenses" value={inr(t.expenses)} onOpen={() => onTab('Expenses')} />
        <Tile label="Total purchases" value={inr(t.purchases)} />
      </div>
      <Card title="Sale, purchase, expense & profit">
        <p className="-mt-[8px] text-[12px] text-[#767676]">Point at a day to see its figures</p>
        <DayChart kind="bars" series={series} days={rows.map(x => x.date)} />
        <Legend series={series} />
      </Card>
    </>
  )
}

/* ---------- Sales analytics ---------- */

export function SalesAnalytics() {
  const t = useTotals()
  const rows = useRangeDays()
  const series: Series[] = [
    { label: 'Cash', color: COL.cash, values: rows.map(x => x.d?.cash ?? null) },
    { label: 'Card', color: COL.card, values: rows.map(x => x.d?.card ?? null) },
    { label: 'UPI', color: COL.upi, values: rows.map(x => x.d?.upi ?? null) },
  ]
  return (
    <>
      <Card title="Total sale">
        <Headline value={inr(t.sales)} />
        <MiniStats items={[[inr(t.returns), 'Returns'], [t.bills.toLocaleString('en-IN'), 'Transactions'], [t.bills ? inr(t.sales / t.bills) : '—', 'Avg. order']]} />
      </Card>
      <Card title="Sales by payment method">
        <p className="-mt-[8px] text-[12px] text-[#767676]">Each bar is a day's sales, split by how customers paid · point at a day for the amounts</p>
        <DayChart kind="stack" series={series} days={rows.map(x => x.date)} />
        <Legend series={series} />
      </Card>
    </>
  )
}

const initials = (n: string) => n.split(' ').map(w => w[0]).slice(0, 2).join('')
const CART = <svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M3 4h2l2.4 10.2a1 1 0 0 0 1 .8h8.9a1 1 0 0 0 1-.8L20 7H6" /><circle cx="9" cy="19" r="1.5" /><circle cx="17" cy="19" r="1.5" /></svg>

/** Sales by staff (mobile "Sales by Staff"): net sales summary, then one ranked card per person + online orders. */
function StaffModal({ onClose }: { onClose: () => void }) {
  const t = useTotals()
  const top = Math.max(1, ...t.sellers.map(s => s.sales))
  const [person, setPerson] = useState<Seller | null>(null)
  return (
    <>
    <ModalShell title="Sales by staff" subtitle={`${t.span} days · ${rangeLabel(t.r)}`} width={880} onClose={onClose}>
      <div className="flex flex-col gap-[16px]">
        <Card title="Net sales">
          <Headline value={inr(t.sales - t.returns)} />
          <MiniStats items={[[t.bills.toLocaleString('en-IN'), 'Bills'], [inr(t.sales), 'Sales'], [inr(t.returns), 'Returns']]} />
        </Card>
        <div className="grid grid-cols-2 gap-[8px]">
          {t.sellers.map((s, i) => (
            <button type="button" key={s.name} onClick={() => setPerson(s)} aria-label={`See ${s.name}'s bills`}
              className="press row-in flex flex-col gap-[16px] rounded-[15px] border border-[#e4e4e4] bg-white p-[16px] text-left hover:border-[#261f8e]">
              <div className="flex items-center gap-[8px]">
                <span className={`flex size-[24px] shrink-0 items-center justify-center rounded-full text-[12px] font-medium ${i === 0 ? 'bg-[#261f8e] text-white' : 'bg-[#f0f0f0] text-[#5f5f5f]'}`}>{i + 1}</span>
                <span className="flex size-[40px] shrink-0 items-center justify-center rounded-full bg-[#e9e9f4] text-[14px] font-medium text-[#261f8e]">{s.online ? CART : initials(s.name)}</span>
                <span className="flex min-w-0 flex-1 flex-col gap-[4px]">
                  <span className="truncate text-[16px] font-medium text-[#111]">{s.name}</span>
                  <span className="truncate text-[12px] text-[#767676]">{s.role}</span>
                </span>
                <span className="flex shrink-0 flex-col items-end gap-[4px]">
                  <span className="text-[16px] font-semibold text-[#111]">{inr(s.sales)}</span>
                  <span className="text-[12px] text-[#767676]">{s.bills} bills</span>
                </span>
              </div>
              <ProgressRow label="" value="" pct={(s.sales / top) * 100} color="#261f8e" track="rgba(38,31,142,0.1)" />
              <MiniStats items={[[inr(s.sales), 'Sales'], [inr(s.returns), 'Returns'], [s.bills ? inr(s.avg) : '₹0', 'Avg. bill']]} />
            </button>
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
function staffBills(s: Seller) {
  if (s.online) return ONLINE_ORDERS.map(o => ({ id: o.id, time: o.time, customer: o.customer, items: o.itemsDetail, amount: o.amount, status: o.status === 'Delivered' ? 'Delivered' : o.status, online: true }))
  const seed = s.name.length
  return ORDERS.filter(o => !o.cancelled).map((_, i, a) => a[(i + seed) % a.length])
    .map(o => ({ id: o.id, time: o.time, customer: o.customer, items: o.itemsDetail, amount: o.amount, status: 'Paid', online: false }))
}

function StaffBills({ s, range, onClose }: { s: Seller; range: string; onClose: () => void }) {
  const bills = staffBills(s)
  return (
    <ModalShell title="Bills" width={720} zClass="z-[60]" onClose={onClose}>
      <div className="flex flex-col gap-[16px]">
        <section className="flex flex-col gap-[16px] rounded-[15px] border border-[#e4e4e4] bg-white p-[16px]">
          <div className="flex items-center gap-[16px]">
            <span className="flex size-[48px] shrink-0 items-center justify-center rounded-full bg-[#e9e9f4] text-[16px] font-medium text-[#261f8e]">{s.online ? CART : initials(s.name)}</span>
            <span className="flex min-w-0 flex-col gap-[4px]">
              <span className="truncate text-[18px] font-medium text-[#111]">{s.name}</span>
              <span className="truncate text-[12px] text-[#767676]">{s.role} · {range}</span>
            </span>
          </div>
          <MiniStats items={[[inr(s.sales - s.returns), 'Net sales'], [String(s.bills), 'Bills'], [inr(s.returns), `Returns`]]} />
        </section>
        {bills.length ? (
          <ul className="flex flex-col">
            {bills.map((b, i) => (
              <Fragment key={b.id + i}>
              {i > 0 && <DottedLine />}
              <li className="flex items-start gap-[16px] py-[16px]">
                <span className="mt-[4px] text-[#261f8e]">{b.online ? CART : STORE}</span>
                <span className="flex min-w-0 flex-1 flex-col gap-[4px]">
                  <span className="text-[12px] font-medium text-[#261f8e]">{b.id} · {b.time}</span>
                  <span className="truncate text-[16px] text-[#111]">{b.customer}</span>
                  <span className="truncate text-[12px] text-[#767676]">{b.items}</span>
                </span>
                <span className="flex shrink-0 flex-col items-end gap-[8px]">
                  <span className="text-[16px] font-semibold text-[#111]">{inr(b.amount)}</span>
                  <span className={`rounded-[99px] px-[8px] py-[4px] text-[12px] font-medium ${b.status === 'Paid' || b.status === 'Delivered' ? 'bg-[#e6f7e7] text-[#00800a]' : 'bg-[#e9e9f4] text-[#261f8e]'}`}>{b.status}</span>
                </span>
              </li>
              </Fragment>
            ))}
          </ul>
        ) : <Empty text="No bills in this range" />}
      </div>
    </ModalShell>
  )
}

/** Payment split card (Overview / Sales), from the same range. */
export function PaymentSplit() {
  const t = useTotals()
  const pct = (v: number) => (t.sales ? Math.round((v / t.sales) * 100) : 0)
  return (
    <Card title="Payment methods">
      <Headline value={`${pct(t.upi)}%`} badge="UPI is top" tone="info" />
      <ProgressRow label="UPI · to your UPI ID" value={inr(t.upi)} pct={pct(t.upi)} color="#261f8e" track="rgba(38,31,142,0.15)" />
      <ProgressRow label="Cash" value={inr(t.cash)} pct={pct(t.cash)} color="#009a0b" track="rgba(0,154,11,0.15)" />
      <ProgressRow label="Card · your card machine" value={inr(t.card)} pct={pct(t.card)} color="#c98a00" track="rgba(201,138,0,0.15)" />
    </Card>
  )
}

/** Total sales card on Overview: line of daily sales over the range. */
export function SalesTrend() {
  const t = useTotals()
  const rows = useRangeDays()
  return (
    <Card title="Total sales">
      <Headline value={inr(t.sales)} />
      <DayChart kind="lines" series={[{ label: 'Sales', color: COL.sale, values: rows.map(x => x.d ? x.d.cash + x.d.upi + x.d.card : null) }]} days={rows.map(x => x.date)} />
      <MiniStats items={[[t.bills.toLocaleString('en-IN'), 'Bills'], [t.bills ? inr(t.sales / t.bills) : '—', 'Avg. bill'], [inr(t.profit), 'Net profit']]} />
    </Card>
  )
}

/* ---------- Expense analytics ---------- */

const EXP_COL = ['#261f8e', '#2448ad', '#c98a00', '#009a0b', '#8c8c8c']

/** Expenses by category (Overview card and Expenses tab). */
export function ExpenseCategories() {
  const t = useTotals()
  return (
    <Card title="Expenses by category">
      {t.expenses
        ? EXPENSE_CATS.map((c, i) => (
          <ProgressRow key={c} label={`${c} · ${Math.round((t.exp[i] / t.expenses) * 100)}%`} value={inr(t.exp[i])} pct={(t.exp[i] / t.expenses) * 100} color={EXP_COL[i]} track="#f0f0f0" />
        ))
        : <Empty text="No expenses in this range" />}
    </Card>
  )
}

export function ExpenseAnalytics() {
  const t = useTotals()
  const rows = useRangeDays()
  // one line per category, like mobile's Expense Analytics chart
  const series: Series[] = EXPENSE_CATS.map((c, i) => ({ label: c, color: EXP_COL[i], values: rows.map(x => x.d?.exp[i] ?? null) }))
  return (
    <>
      {/* total + daily chart in one card (legend top-right), category split below: no empty space, chart fits the window */}
      <Card title="Total expenses">
        <div className="-mt-[8px] flex w-full items-end justify-between gap-[16px]">
          <div className="flex flex-col gap-[8px]">
            <Headline value={inr(t.expenses)} />
            <p className="text-[12px] text-[#767676]">{t.expenses ? `${inr(t.perDay)} a day on average` : 'No expenses in this range'} · point at a day for the amounts</p>
          </div>
          {t.expenses > 0 && <Legend series={series} />}
        </div>
        {t.expenses ? <DayChart kind="lines" series={series} days={rows.map(x => x.date)} /> : <Empty text="No expenses in this range" />}
      </Card>
      <ExpenseCategories />
    </>
  )
}
