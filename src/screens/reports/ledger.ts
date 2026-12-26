// The shop's daily figures and the date range Reports shows. Home and Reports both read from here, so they always agree.
// A day = the demo history (sample.ts) + every bill (data/bills.ts) and expense (expenses/store.ts) saved in the app.
import { isMeasure } from '../../data/units'
import { bills, type SavedBill, type SoldLine } from '../../data/bills'
import { createStore } from '../../data/store'
import { TODAY } from '../../data/today'
import type { DateRange } from '../../components/ui/DateRangeModal'
import { expenseDay, expenses } from '../expenses/store'
import { SAMPLE_DAYS, type SampleDay, type SellerDay } from './sample'

export { TODAY }
export const EXPENSE_CATS = ['Payroll', 'Rent & bills', 'Stock transport', 'Marketing', 'Other'] as const
/** an expense's category → its row above; the rest are Other. Stock purchases are not here: they cost only when sold. */
const CAT_ROW: Record<string, number> = { payroll: 0, operational: 1, transport: 2, marketing: 3 }

/** `goods`: what the items sold cost the shop · `other`: bank transfer, cheque · `later`: sold on credit · `purchase`: stock bought */
export type Day = SampleDay & { purchase: number; exp: number[] }

export const day0 = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
export const inr = (n: number) => (Math.round(n) < 0 ? '−' : '') + '₹' + Math.abs(Math.round(n)).toLocaleString('en-IN')

/* ---------- days ---------- */

const mergeLines = (a: SoldLine[], b: SoldLine[]) => {
  const out = new Map(a.map(x => [x.id, x]))
  for (const x of b) {
    const y = out.get(x.id)
    out.set(x.id, y ? { ...y, qty: y.qty + x.qty, amount: y.amount + x.amount, cost: y.cost + x.cost } : x)
  }
  return [...out.values()]
}
const addSeller = (list: SellerDay[], s: SellerDay) => {
  const same = list.some(x => x.name === s.name)
  return same ? list.map(x => (x.name === s.name ? { ...x, sales: x.sales + s.sales, bills: x.bills + s.bills, returns: x.returns + s.returns } : x)) : [...list, s]
}
/** a sample order is in the day already: only the money that changed and what came back */
const withSample = (d: Day, b: SavedBill, was: NonNullable<SavedBill['sample']>): Day => ({
  ...d, cash: d.cash + b.pay.cash - was.cash, upi: d.upi + b.pay.upi - was.upi, card: d.card + b.pay.card - was.card, other: d.other + b.pay.other - was.other, later: d.later + b.pay.later - was.later,
  returns: d.returns + b.returned.amount, goods: d.goods - Math.round(b.returned.cost),
  sellers: addSeller(d.sellers, { ...b.by, sales: b.amount - Object.values(was).reduce((a, n) => a + n, 0), bills: 0, returns: b.returned.amount }),
})
const withBill = (d: Day, b: SavedBill): Day => b.sample ? withSample(d, b, b.sample) : ({
  ...d, bills: d.bills + 1, cash: d.cash + b.pay.cash, upi: d.upi + b.pay.upi, card: d.card + b.pay.card, other: d.other + b.pay.other, later: d.later + b.pay.later,
  returns: d.returns + b.returned.amount, goods: d.goods + Math.round(b.lines.reduce((a, l) => a + l.cost, 0) - b.returned.cost), // whole rupees, so the profit sum adds up
  items: mergeLines(d.items, b.lines), returning: d.returning + Number(b.buyer === 'returning'), first: d.first + Number(b.buyer === 'first'),
  sellers: addSeller(d.sellers, { ...b.by, sales: b.amount, bills: 1, returns: b.returned.amount }),
})

/** Paid once a month (payroll, rent & bills), so every day of the month carries an equal share.
 *  Otherwise payday looks like a big loss and all other days look better than they were. */
const MONTHLY = 2
let shares = new Map<string, number>()
export let LEDGER: Day[] = []

const NO_SALES: Omit<Day, 'date'> = { bills: 0, cash: 0, upi: 0, card: 0, other: 0, later: 0, returns: 0, goods: 0, items: [], sellers: [], returning: 0, first: 0, purchase: 0, exp: [0, 0, 0, 0, 0] }

function build() {
  const days = new Map(SAMPLE_DAYS.map((d): [number, Day] => [+d.date, { ...d, purchase: 0, exp: [0, 0, 0, 0, 0] }]))
  for (const e of expenses.get()) {
    const d = days.get(+expenseDay(e))
    if (!d) continue
    if (e.cat === 'stock') d.purchase += e.amount
    else d.exp[CAT_ROW[e.cat] ?? 4] += e.amount
  }
  for (const b of bills.get()) {
    const at = Math.min(day0(b.receipt.at), +TODAY) // past midnight with the app still open: today's last day
    const d = days.get(at) ?? { ...NO_SALES, date: new Date(at) } // a bill dated before the first day here
    if (!b.cancelled) days.set(+d.date, withBill(d, b))
  }
  LEDGER = [...days.values()].sort((a, b) => +a.date - +b.date)
  shares = new Map()
}
build()
const version = createStore(0)
const changed = () => { build(); version.set(v => v + 1) }
bills.subscribe(changed)
expenses.subscribe(changed)
/** Re-draws a card when a bill or an expense is saved (useTotals already does). */
export const useLedger = version.use

export const daySales = (x: Day) => x.cash + x.upi + x.card + x.other + x.later
export const dayExpenses = (x: Day) => x.exp.reduce((a, b) => a + b, 0)
const paidMonthly = (x: Day) => x.exp.slice(0, MONTHLY).reduce((a, b) => a + b, 0)
const monthlyShare = ({ date: d }: Day) => {
  const key = `${d.getFullYear()}-${d.getMonth()}`
  if (!shares.has(key)) {
    const paid = LEDGER.filter(x => x.date.getMonth() === d.getMonth() && x.date.getFullYear() === d.getFullYear()).reduce((a, x) => a + paidMonthly(x), 0)
    shares.set(key, Math.round(paid / new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()))
  }
  return shares.get(key)!
}
/** what running the shop cost that day: its share of salary and rent + the day's other expenses (dayExpenses = money paid out that day) */
export const dayCosts = (x: Day) => monthlyShare(x) + dayExpenses(x) - paidMonthly(x)
/** profit = sales − what customers returned − what the goods cost − the day's shop costs */
export const dayProfit = (x: Day) => Math.round(daySales(x) - x.returns - x.goods - dayCosts(x))

/* ---------- one date range for the page ---------- */

const plus = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)
export const THIS_MONTH: DateRange = { start: new Date(TODAY.getFullYear(), TODAY.getMonth(), 1), end: new Date(TODAY.getFullYear(), TODAY.getMonth() + 1, 0) }
/** the last n days, today included; or the n days up to `end` */
export const lastDays = (n: number, end = TODAY): DateRange => ({ start: plus(end, 1 - n), end })
export const YESTERDAY = lastDays(1, plus(TODAY, -1))
const range = createStore<DateRange>(THIS_MONTH)
export const getRange = range.get
export const setRange = range.set
export const useRange = range.use

/** every figure of a period, summed from the ledger: Home and Reports both use it, so their totals agree */
export function totalsFor(r: DateRange) {
  const days = LEDGER.filter(x => day0(x.date) >= day0(r.start) && day0(x.date) <= day0(r.end))
  const sum = (f: (x: Day) => number) => days.reduce((a, x) => a + f(x), 0)
  const exp = EXPENSE_CATS.map((_, i) => sum(x => x.exp[i]))
  const spent = exp.reduce((a, b) => a + b, 0)
  const span = Math.round((day0(r.end) - day0(r.start)) / 864e5) + 1
  const elapsed = Math.max(0, Math.round((Math.min(day0(r.end), day0(TODAY)) - day0(r.start)) / 864e5) + 1)
  return {
    r, span, days, sales: sum(daySales), expenses: spent, exp, goods: sum(x => x.goods), costs: sum(dayCosts),
    cash: sum(x => x.cash), upi: sum(x => x.upi), card: sum(x => x.card), other: sum(x => x.other), later: sum(x => x.later),
    returns: sum(x => x.returns), bills: sum(x => x.bills), purchases: sum(x => x.purchase),
    returning: sum(x => x.returning), first: sum(x => x.first),
    sellers: days.reduce<SellerDay[]>((a, x) => x.sellers.reduce(addSeller, a), []).sort((a, b) => b.sales - a.sales),
    /** products sold, most money first */
    items: days.reduce<SoldLine[]>((a, x) => mergeLines(a, x.items), []).sort((a, b) => b.amount - a.amount),
    profit: sum(dayProfit),
    elapsed, perDay: elapsed ? spent / elapsed : 0,
  }
}
export const useTotals = () => { useLedger(); return totalsFor(useRange()) }

/** Change against the same number of days just before (the last n days, up to `end`), in %; null when there is nothing to compare with. */
export function changePct(n: number, of: 'profit' | 'sales' | 'expenses', end = TODAY): number | null {
  const before = totalsFor(lastDays(n, plus(end, -n)))[of]
  return before > 0 ? ((totalsFor(lastDays(n, end))[of] - before) / before) * 100 : null
}

/** "38 kg", "225": how much of a product was sold or is left */
export const qtyLabel = (n: number, unit: string) => {
  const v = (Math.round(n * 10) / 10).toLocaleString('en-IN')
  return isMeasure(unit) ? `${v} ${unit === 'Kg' ? 'kg' : unit}` : v
}
