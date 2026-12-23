// Home's figures, worked out from the shop's records (reports/ledger.ts, Orders, Products), so Home and Reports always agree.
import type { DateRange } from '../../components/ui/DateRangeModal'
import { onlineOrders } from '../orders/store'
import { products } from '../products/store'
import { getHealth } from '../products/data'
import { expenseDay, expenses } from '../expenses/store'
import { THIS_MONTH, TODAY, dayExpenses, inr, lastDays, totalsFor, useLedger } from '../reports/ledger'

export { inr }

export const CHANNEL_PERIODS = ['Today', 'Last 7 days', 'This month'] as const
export type ChannelPeriod = (typeof CHANNEL_PERIODS)[number]
const CHANNEL_RANGE: Record<ChannelPeriod, DateRange> = { Today: lastDays(1), 'Last 7 days': lastDays(7), 'This month': THIS_MONTH }
/** GET /home/sales-by-channel?range=…: counter (offline) vs BUY (online) takings for the picked period */
export function useChannels(p: ChannelPeriod) {
  useLedger()
  const t = totalsFor(CHANNEL_RANGE[p]), buy = Math.round(t.sellers.find(x => x.online)?.sales ?? 0)
  return { counter: Math.round(t.sales) - buy, buy }
}

/** BUY orders waiting for the shop: the sidebar badge, Home's New orders card and Reports' Store alerts */
export const useOnlineWaiting = () => {
  const list = onlineOrders.use()
  return { toConfirm: list.filter(o => o.status === 'Awaiting').length, onTheWay: list.filter(o => o.status === 'On the way').length }
}
/** products running low or finished, from Products */
export function useStock() {
  const list = products.use()
  return { all: list, low: list.filter(p => getHealth(p) === 'low'), out: list.filter(p => getHealth(p) === 'out') }
}

/** GET /home/kpis: the three cards on top. Each fact is shown here only, nowhere else on Home. */
export function useKpis() {
  useLedger()
  const { toConfirm, onTheWay } = useOnlineWaiting(), { low, out } = useStock(), t = totalsFor(lastDays(1))
  return {
    newOrders: t.sellers.find(x => x.online)?.bills ?? 0, toConfirm, onTheWay,
    expensesToday: t.days.reduce((a, d) => a + dayExpenses(d), 0),
    expenseEntries: expenses.get().filter(e => e.cat !== 'stock' && +expenseDay(e) === +TODAY).length,
    low: low.length, out: out.length,
  }
}

/** GET /home/profit: "Left after costs this month" card, and the plan cards in Reports, Profit. */
export function useProfit() {
  useLedger()
  const month = totalsFor(THIS_MONTH), monthDays = month.span
  /** salaries and rent are spread over the whole month; the rest over the days so far */
  const spread = (i: number) => month.exp[i] / (i < 2 ? monthDays : month.elapsed)
  const shopCost = { Salary: spread(0), 'Rent & bills': spread(1), Transport: spread(2), Other: spread(3) + spread(4) }
  const shopCostPerDay = Object.values(shopCost).reduce((a, b) => a + b, 0)
  const net = month.sales - month.returns
  /** share of a sale left after the goods' cost */
  const margin = 1 - month.goods / net
  return {
    thisMonth: month.profit, monthDays, shopCost, shopCostPerDay, margin, breakEvenPerDay: shopCostPerDay / margin,
    usualPerDay: net / month.elapsed, soldToday: totalsFor(lastDays(1)).sales,
    /** how many of 100 shops this store beats (needs other shops' figures, so a fixed estimate) */
    rankOutOf100: 95,
  }
}

export const TOP_RANGES = ['Today', '1 Week', '1 Month'] as const
export type TopRange = (typeof TOP_RANGES)[number]
const TOP_DAYS: Record<TopRange, number> = { Today: 1, '1 Week': 7, '1 Month': 30 }
/** GET /home/top-products?range=today|week|month: totals for the range + products ranked by units sold */
export function useTopProducts(range: TopRange) {
  useLedger()
  const t = totalsFor(lastDays(TOP_DAYS[range]))
  return { sell: t.sales, profit: t.profit, returns: t.returns, items: t.items.filter(x => x.id !== 'amount').sort((a, b) => b.qty - a.qty) }
}
