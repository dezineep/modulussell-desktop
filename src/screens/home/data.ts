// Home's figures, worked out from the shop's records (reports/ledger.ts, Orders, Products), so Home and Reports always agree.
import type { DateRange } from '../../components/ui/DateRangeModal'
import { onlineOrders } from '../orders/store'
import { products } from '../products/store'
import { getHealth } from '../products/data'
import { useCustomersState } from '../customers/customersState'
import { useVendorsState } from '../vendors/vendorsState'
import { useBuyStoreState } from '../buystore/buystoreState'
import { useSettingsState } from '../settings/settingsState'
import { DEMO_DAY } from '../../data/demo'
import { LEDGER, THIS_MONTH, TODAY, YESTERDAY, changePct, inr, lastDays, totalsFor, useLedger } from '../reports/ledger'

export { inr }

/** What kind of day it is, so Home never opens on a row of ₹0 (Figma 01j, 01k).
 *  `never`: no bill was ever made · `quiet`: none yet today, so yesterday's figures are shown to beat · `shut`: quiet, and closed today or evening already */
export function useDay() {
  useLedger()
  const { storeDetails } = useSettingsState()
  const never = LEDGER.every(d => !d.bills), quiet = !never && !totalsFor(lastDays(1)).bills
  const open = storeDetails.openDays.find(d => d.day === TODAY.toLocaleDateString('en-GB', { weekday: 'short' }))
  return { never, quiet, shut: quiet && (DEMO_DAY === 'closed' || (!DEMO_DAY && (!open?.from || new Date().getHours() >= 18))) }
}

export const CHANNEL_PERIODS = ['Today', 'Last 7 days', 'This month'] as const
/** while today has no bills */
export const QUIET_PERIODS = ['Yesterday', 'Last 7 days', 'This month'] as const
export type ChannelPeriod = (typeof CHANNEL_PERIODS)[number] | 'Yesterday'
const CHANNEL_RANGE: Record<ChannelPeriod, DateRange> = { Today: lastDays(1), Yesterday: YESTERDAY, 'Last 7 days': lastDays(7), 'This month': THIS_MONTH }
/** the shop's BUY store: none yet, being checked by us, paused by the shop, or live */
export function useBuyStatus() {
  const buy = useBuyStoreState()
  return buy.phase === 'first' ? 'none' : buy.phase === 'review' ? 'review' : buy.live ? 'live' : 'paused'
}

export type Part = { label: string; amount: number; color: string }
const CASH = 'var(--color-success-600)', UPI = 'var(--color-brand)', CARD = 'var(--color-warning-570)', LATER = 'var(--color-buy-600)'
/** GET /home/sales-split?range=…: the picked period's sales at the counter and on BUY. A store without BUY sells only at the counter,
 *  so it sees how customers paid instead: what should be in the cash drawer and what went to the bank (colours as in Reports). */
export function useSalesSplit(p: ChannelPeriod): { title: string; empty: string; parts: Part[] } {
  const some = (l: Part[]) => l.filter(x => x.amount > 0) // no rows of ₹0
  useLedger()
  const t = totalsFor(CHANNEL_RANGE[p]), buy = Math.round(t.sellers.find(x => x.online)?.sales ?? 0)
  if (useBuyStatus() === 'none') return {
    title: 'How customers paid', empty: 'Cash, UPI and card sales will show here',
    parts: some([
      { label: 'UPI', amount: t.upi, color: UPI }, { label: 'Cash', amount: t.cash, color: CASH }, { label: 'Card', amount: t.card, color: CARD },
      { label: 'Others', amount: t.other, color: 'var(--color-primary-360)' }, { label: 'On credit', amount: t.later, color: LATER },
    ]),
  }
  return {
    title: 'Sales by channel', empty: 'Counter and online sales will show here',
    parts: some([{ label: 'Offline (Counter)', amount: Math.round(t.sales) - buy, color: 'var(--color-brand)' }, { label: 'Online (BUY)', amount: buy, color: 'var(--color-buy)' }]),
  }
}

/** BUY orders waiting for the shop: the sidebar badge, Home's Orders to confirm and Reports' Store alerts */
export const useOnlineWaiting = () => {
  const list = onlineOrders.use()
  return { toConfirm: list.filter(o => o.status === 'Awaiting').length, onTheWay: list.filter(o => o.status === 'On the way').length }
}
/** products running low or finished, from Products */
export function useStock() {
  const list = products.use()
  return { all: list, low: list.filter(p => getHealth(p) === 'low'), out: list.filter(p => getHealth(p) === 'out') }
}

/** GET /home/needs-you: the tiles on top, what waits for the owner. */
export function useNeedsYou() {
  useLedger()
  const { toConfirm, onTheWay } = useOnlineWaiting(), { all, low, out } = useStock(), { customers } = useCustomersState()
  const { vendors } = useVendorsState(), buy = useBuyStatus()
  const online = (r: DateRange) => totalsFor(r).sellers.find(x => x.online)?.bills ?? 0
  const due = customers.filter(c => c.due), late = due.filter(c => c.due?.overdue)
  const owed = (list: typeof due) => list.reduce((a, c) => a + (c.due?.amount ?? 0), 0)
  return {
    buy, newOrders: online(lastDays(1)), cameYesterday: online(YESTERDAY), toConfirm, onTheWay,
    products: all.length, low: low.length, out: out.length,
    late, lateAmount: owed(late), dueLater: owed(due) - owed(late),
    /** nobody buys on credit here: supplier orders on their way take the place of Late payments (when the shop has vendors) */
    credit: due.length > 0 || customers.some(c => c.credit?.enabled),
    vendors: vendors.length, coming: vendors.flatMap(v => v.purchaseOrders).filter(po => po.status === 'pending'),
  }
}

export const MONEY = ['Sales', 'Profit', 'Expenses'] as const
export type Money = (typeof MONEY)[number]
const MONEY_OF = { Sales: 'sales', Profit: 'profit', Expenses: 'expenses' } as const
export const MONEY_RANGES = ['Today', '1 Week', '1 Month'] as const
export type MoneyRange = (typeof MONEY_RANGES)[number]
export const MONEY_DAYS: Record<MoneyRange, number> = { Today: 1, '1 Week': 7, '1 Month': 30 }
/** GET /home/money?range=…: sales, profit and expenses of the picked days, side by side; a today without bills is left out, so they end on yesterday */
export function useMoney(range: MoneyRange, quiet: boolean) {
  useLedger()
  const n = MONEY_DAYS[range], end = quiet ? YESTERDAY.end : TODAY, dates = lastDays(n, end), t = totalsFor(dates)
  const of = (m: Money) => ({ total: inr(t[MONEY_OF[m]]), change: m === 'Expenses' || (quiet && n === 1) ? null : changePct(n, MONEY_OF[m], end) })
  return { dates, profit: t.profit, Sales: of('Sales'), Profit: of('Profit'), Expenses: of('Expenses') }
}

/** GET /home/profit: "Profit this month" card, and the plan cards in Reports, Profit. */
export function useProfit() {
  useLedger()
  const month = totalsFor(THIS_MONTH), monthDays = month.span
  /** salaries and rent are spread over the whole month; the rest over the days so far */
  const spread = (i: number) => month.exp[i] / (i < 2 ? monthDays : month.elapsed)
  const shopCost = { Salary: spread(0), 'Rent & bills': spread(1), Transport: spread(2), Other: spread(3) + spread(4) }
  const shopCostPerDay = Object.values(shopCost).reduce((a, b) => a + b, 0)
  const net = month.sales - month.returns
  // a shop that started this month: count from its first bill, not from the 1st
  const first = month.days.find(d => d.bills), trading = first ? Math.max(1, month.elapsed - (first.date.getDate() - 1)) : month.elapsed
  /** share of a sale left after the goods' cost; from the last 30 days while the month has no sales yet */
  const sold = net > 0 ? month : totalsFor(lastDays(30)), soldNet = sold.sales - sold.returns
  const margin = soldNet > 0 ? 1 - sold.goods / soldNet : 1
  return {
    thisMonth: month.profit, monthDays, shopCost, shopCostPerDay, margin, breakEvenPerDay: shopCostPerDay / margin,
    usualPerDay: net / trading, soldToday: totalsFor(lastDays(1)).sales,
    /** how many of 100 shops this store beats (needs other shops' figures, so a fixed estimate) */
    rankOutOf100: 95,
  }
}

export const TOP_RANGES = ['Today', '1 Week', '1 Month'] as const
export type TopRange = (typeof TOP_RANGES)[number]
const TOP_DATES: Record<TopRange | 'Yesterday', DateRange> = { Today: lastDays(1), Yesterday: YESTERDAY, '1 Week': lastDays(7), '1 Month': lastDays(30) }
/** GET /home/top-products?range=today|week|month: totals for the range + products ranked by units sold */
export function useTopProducts(range: TopRange | 'Yesterday') {
  useLedger()
  const t = totalsFor(TOP_DATES[range])
  return { sell: t.sales, profit: t.profit, returns: t.returns, items: t.items.filter(x => x.id !== 'amount').sort((a, b) => b.qty - a.qty) }
}
