// The demo shop's past: what was sold each day and every expense, from two months ago until today.
// Replace with GET /reports/daily and GET /expenses. New bills and expenses are added on top (ledger.ts).
import { TODAY } from '../../data/today'
import { DEMO_DAY } from '../../data/demo'
import type { Pay, SoldLine } from '../../data/bills'
import { SALES_STAFF } from '../../data/team'
import { INITIAL_PRODUCTS } from '../products/data'
import { IMG, type Expense } from '../expenses/data'
import type { OnlineOrder, Order } from '../orders/data'
import { allCounter, allOnline } from '../orders/earlier'

export type SellerDay = { name: string; role: string; online?: true; sales: number; bills: number; returns: number }
export type SampleDay = Pay & { date: Date; bills: number; returns: number; goods: number; items: SoldLine[]; sellers: SellerDay[]; returning: number; first: number }

/** what this shop usually sells: product → units in one bill, on average */
const BASKET: Record<string, number> = {
  p22: 0.55, p21: 0.9, p23: 0.35, p17: 0.08, p18: 0.25, p12: 0.03, p15: 0.06, p19: 0.01, p3: 0.02, p8: 0.05,
  r14: 0.12, r24: 0.4, r1: 0.15, p9c: 0.015, p11: 0.008, p20: 0.015,
}
const SOLD = Object.entries(BASKET).map(([id, rate]) => ({ p: INITIAL_PRODUCTS.find(p => p.id === id)!, rate }))

const r10 = (n: number) => Math.round(n / 10) * 10
/** remainder that is never negative, so days before the start of the pattern work too */
const mod = (a: number, n: number) => ((a % n) + n) % n
const FIRST = new Date(TODAY.getFullYear(), TODAY.getMonth() - 2, 1)
const PATTERN = Date.UTC(2026, 10, 1)

export const SAMPLE_DAYS: SampleDay[] = []
export const SAMPLE_EXPENSES: Expense[] = []
/** Today's orders, listed in Orders. Today's figures (paid by, staff, online) are added up from them. */
export const SAMPLE_ORDERS: { counter: Order[]; online: OnlineOrder[] } = { counter: [], online: [] }
/** Yesterday's orders, for Home's Recent orders while today has none */
export const SAMPLE_YESTERDAY: typeof SAMPLE_ORDERS = { counter: [], online: [] }
const TODAY_BILLS = DEMO_DAY === 'slow' ? 12 : DEMO_DAY === 'quiet' || DEMO_DAY === 'closed' || DEMO_DAY === 'new' ? 0 : 56
const worth = (list: { amount: number }[]) => list.reduce((a, o) => a + o.amount, 0)

for (let d = FIRST; d <= TODAY; d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)) {
  // counted from a fixed date, so a day keeps its figures whenever the app is opened
  const i = Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - PATTERN) / 864e5)
  const today = +d === +TODAY, sun = d.getDay() === 0
  const bills = DEMO_DAY === 'new' ? 0 : today ? TODAY_BILLS : 28 + mod(i * 37 + 11, 23) + (sun ? 14 : 0)
  const online = bills === 56 && today ? 12 : Math.round(bills * 0.38), counter = bills - online

  const items = SOLD.map(({ p, rate }, k): SoldLine => {
    const qty = Math.round(bills * rate * (0.7 + mod(i * 7 + k * 5, 13) / 20))
    return { id: p.id, name: p.name, img: p.img, category: p.categoryLeaf || 'Others', unit: p.unit, qty, amount: qty * p.priceNum, cost: qty * (p.costNum ?? 0) }
  }).filter(x => x.qty)
  const sale = items.reduce((a, x) => a + x.amount, 0)
  const returns = mod(i, 5) === 3 ? r10(sale * 0.02) : 0
  // mix moves day to day (weekends lean cash), so the split is worth looking at
  const card = r10(sale * (0.1 + mod(i * 7, 9) / 100)), cash = r10(sale * ((sun || d.getDay() === 6 ? 0.42 : 0.3) + mod(i * 5, 11) / 100))

  // counter bills are shared by the first four sales staff (the fourth is new, no bills yet); online is customers ordering themselves
  const a = Math.round(counter * 0.55), b = Math.round(counter * 0.3)
  const seller = (n: number) => ({ sales: bills && (sale * n) / bills, bills: n })
  const day: SampleDay = {
    date: d, bills, cash, card, upi: sale - cash - card, other: 0, later: 0, returns, items,
    goods: Math.round(items.reduce((t, x) => t + x.cost, 0) * (1 - returns / (sale || 1))), // returned goods are back on the shelf
    returning: Math.round(bills * 0.36), first: Math.round(bills * 0.14),
    sellers: [
      ...[a, b, counter - a - b, 0].slice(0, SALES_STAFF.length).map((n, k) => ({ name: SALES_STAFF[k].name, role: SALES_STAFF[k].role, ...seller(n), returns: (returns * n) / (counter || 1) })),
      { name: 'Online orders', role: 'Customers ordering online', online: true, ...seller(online), returns: 0 },
    ],
  }
  const buy = bills && Math.round((sale * online) / bills)
  if (today && bills) {
    SAMPLE_ORDERS.online = allOnline(online, buy)
    SAMPLE_ORDERS.counter = allCounter(counter, sale - buy)
    day.card = worth(SAMPLE_ORDERS.counter.filter(o => o.payment === 'Card'))
    day.cash = worth(SAMPLE_ORDERS.counter.filter(o => o.payment === 'Cash')) + worth(SAMPLE_ORDERS.online.filter(o => o.pay === 'COD'))
    day.upi = sale - day.card - day.cash
    let from = 0
    for (const s of day.sellers) s.sales = s.online ? buy : worth(SAMPLE_ORDERS.counter.slice(from, (from += s.bills)))
  }
  if (!TODAY_BILLS && bills && +d === +new Date(TODAY.getFullYear(), TODAY.getMonth(), TODAY.getDate() - 1)) {
    SAMPLE_YESTERDAY.counter = allCounter(counter, sale - buy)
    SAMPLE_YESTERDAY.online = allOnline(online, buy).map(o => ({ ...o, status: 'Delivered' }))
  }
  SAMPLE_DAYS.push(day)
  if (DEMO_DAY === 'new') continue

  const label = today ? 'Today' : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
  const add = (e: Omit<Expense, 'id' | 'date'>) => SAMPLE_EXPENSES.push({ ...e, id: `e${SAMPLE_EXPENSES.length + 1}`, date: label })
  if (d.getDate() === 1) add({ name: 'Salaries · 7 staff', sub: 'repeats monthly', icon: IMG.user, cat: 'payroll', via: 'Bank', amount: 30000 })
  if (d.getDate() === 5) {
    add({ name: 'Shop rent', sub: 'repeats monthly', icon: IMG.store, cat: 'operational', via: 'Bank', amount: 15000 })
    add({ name: 'Electricity bill', sub: 'CESC', icon: IMG.store, cat: 'operational', via: 'UPI', amount: 3500 })
  }
  if (mod(i, 4) === 1) add({ name: 'Delivery fuel', icon: IMG.truck, cat: 'transport', via: 'Cash', amount: 450 + mod(i, 3) * 150 })
  if (mod(i, 9) === 4) add({ name: 'Instagram ads', sub: 'BUY promo', icon: IMG.discount, cat: 'marketing', via: 'Card', amount: 1200 })
  if (mod(i, 6) === 2) add({ name: 'Packaging boxes', sub: 'Gupta Traders', icon: IMG.package1, cat: 'direct', via: 'Cash', amount: 260 + mod(i, 5) * 40 })
  if (today) add({ name: 'Staff refreshments', icon: IMG.package1, cat: 'other', via: 'Cash', amount: 180 })
  if (mod(i, 4) === 0) add({ name: 'Purchase order', sub: 'Sea Catch Fisheries', icon: IMG.package, cat: 'stock', via: 'UPI', amount: r10(sale * 2.8) })
}
// purchase orders are numbered up to the latest, PO-1024
SAMPLE_EXPENSES.filter(e => e.cat === 'stock').reverse().forEach((e, n) => { e.name += ` · PO-${1024 - n}` })
