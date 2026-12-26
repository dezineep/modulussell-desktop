// 19 · Reports (Figma section 3465:62430): tabs Overview (20 · 3162:31197) · Sales (20b · 3634:74004) ·
// Products (20c · 3635:73313). Cards are the shared report blocks in ./cards.
import { useEffect, useState, type CSSProperties } from 'react'
import ProfitTab from './ProfitTab'
import { ExpenseAnalytics, ExpenseCategories, OrderSources, ProfitAnalytics, RangeBar, SalesAnalytics, StaffButton, rangeLabel } from './analytics'
import { LEDGER, THIS_MONTH, TODAY, dayExpenses, daySales, inr, lastDays, qtyLabel, setRange, totalsFor, useLedger, useRange, useTotals, type Day } from './ledger'
import { clearReportsTab, firstReportsTab, openReportsTab } from './openTab'
import { useOnlineWaiting, useStock } from '../home/data'
import { getHealth } from '../products/data'
import { openProductsFilter } from '../products/openFilter'
import { Stage, useNav } from '../../nav'
import TopBar from '../../components/TopBar'
import { useActiveStore } from '../../data/activeStore'
import Button from '../../components/ui/Button'
import EmptyState from '../../components/ui/EmptyState'
import { ExpensesArt, ReportsArt } from '../../components/ui/EmptyArt'
import { useSettingsState } from '../settings/settingsState'
import TabSwitcher from '../../components/ui/TabSwitcher'
import TopProductsModal from '../home/TopProductsModal'
import {
  AlertList, Card, Donut, FlatTable, Headline, IMG, LegendItem, MiniStat, MiniStats, RankedList, Rule, SeeAll, StatusChip,
  type Dot,
} from './cards'

const TABS = ['Overview', 'Sales', 'Products', 'Profit', 'Expenses'] as const
type Tab = (typeof TABS)[number]

/* ---------- shared cards ---------- */

const LEGEND5: Dot[] = ['brand', 'blue', 'green', 'amber', 'buy']
const pctOf = (n: number, all: number) => (all ? Math.round((n / all) * 100) : 0)

/** Sales by category: the 4 biggest, the rest together as Others. */
function CategorySales() {
  const { items, sales } = useTotals()
  const by = new Map<string, number>()
  for (const x of items) by.set(x.category, (by.get(x.category) ?? 0) + x.amount)
  const rest = by.get('Others') ?? 0
  by.delete('Others')
  const all = [...by].sort((a, b) => b[1] - a[1]), others = rest + all.slice(4).reduce((a, [, v]) => a + v, 0)
  const rows = [...all.slice(0, 4), ...(others > 0 ? [['Others', others] as [string, number]] : [])]
  if (!rows.length) return null
  return (
    <Card title="Sales by category" fixed={420}>
        <div className="flex gap-[24px] items-center w-full">
          <Donut parts={rows.map(([, v], i) => ({ dot: LEGEND5[i], amount: v }))} size={152} value={sales >= 1e5 ? `₹${+(sales / 1e5).toFixed(2)}L` : inr(sales)} caption="sales" />
          <div className="flex flex-1 flex-col gap-[8px] items-start min-w-0">
            {rows.map(([l, v], i) => <LegendItem key={l} dot={LEGEND5[i]} label={l} value={`${pctOf(v, sales)}%`} />)}
          </div>
        </div>
        <Rule src={IMG.dash} />
        <MiniStats items={[[inr(sales), 'Total'], [String(by.size + (rest ? 1 : 0)), 'Categories'], [`${pctOf(rows[0][1], sales)}%`, 'Top category']]} />
    </Card>
  )
}

/** Products sold on these dates, by money made; typed amounts (Quick bill) are not a product. */
const useSold = () => useTotals().items.filter(x => x.id !== 'amount')

function TopProducts() {
  const [all, setAll] = useState(false)
  const top = useSold().slice(0, 4)
  if (!top.length) return null
  return (
    <Card title="Top products" action={<SeeAll onClick={() => setAll(true)} />}>
      <RankedList items={top.map(p => ({ img: p.img, name: p.name, value: inr(p.amount), pct: (p.amount / top[0].amount) * 100, note: `${qtyLabel(p.qty, p.unit)} sold` }))} />
      {all && <TopProductsModal initial="1 Month" onClose={() => setAll(false)} />}
    </Card>
  )
}

/* ---------- 20 · Overview ---------- */

/** Bills with a customer's name on them: who came back and who is new. */
function RepeatCustomers() {
  const t = useTotals(), named = t.returning + t.first
  if (!named) return null
  return (
    <Card title="Repeat customers" fixed={340}>
      <div className="flex gap-[16px] items-center w-full">
        <Donut parts={[{ dot: 'brand', amount: t.returning }, { dot: 'lavender', amount: t.first }]} size={128} value={t.returning ? `${pctOf(t.returning, named)}%` : `${named}`} caption={t.returning ? 'came back' : 'first time'} />
        <div className="flex flex-1 flex-col gap-[8px] items-start min-w-0">
          {t.returning > 0 && <MiniStat value={t.returning.toLocaleString('en-IN')} label="Bought before" fill={false} />}
          {t.first > 0 && <MiniStat value={t.first.toLocaleString('en-IN')} label="First time" fill={false} />}
          {t.bills > named && <MiniStat value={(t.bills - named).toLocaleString('en-IN')} label="Bills without a name" fill={false} />}
        </div>
      </div>
    </Card>
  )
}

/** What needs attention now, whatever dates are picked. */
function StoreAlerts() {
  const { go } = useNav()
  useLedger()
  const { gstin } = useSettingsState().docs
  const { toConfirm } = useOnlineWaiting(), { low, out } = useStock(), online = totalsFor(lastDays(1)).sellers.find(x => x.online)
  const gst = new Date(TODAY.getFullYear(), TODAY.getMonth() + (TODAY.getDate() > 11 ? 1 : 0), 11) // GSTR-1: the 11th, for the month before
  const short = [...out, ...low], names = short.slice(0, 2).map(p => p.name).join(', ')
  const items: { icon: string; tone: 'success' | 'warning' | 'brand'; title: string; note: string; open: () => void }[] = [
    ...(online?.bills ? [{ icon: IMG.check, tone: 'success' as const, title: `${online.bills} BUY orders today`, note: `${inr(online.sales)} from your online store${toConfirm ? ` · ${toConfirm} to confirm` : ''}`, open: () => go('orders') }]
      : toConfirm ? [{ icon: IMG.check, tone: 'success' as const, title: `${toConfirm} to confirm`, note: 'from your online store', open: () => go('orders') }] : []),
    ...(short.length ? [{ icon: IMG.alert, tone: 'warning' as const, title: short.length === 1 ? '1 product to restock' : `${short.length} products to restock`, note: `${names}${short.length > 2 ? ` +${short.length - 2}` : ''}`,
      open: () => { openProductsFilter(out.length ? 'out' : 'low'); go('products') } }] : []),
    ...(gstin ? [{ icon: IMG.time, tone: 'brand' as const, title: `GST return due ${gst.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}`,
      note: `GSTR-1 for ${new Date(gst.getFullYear(), gst.getMonth() - 1).toLocaleDateString('en-GB', { month: 'long' })}`, open: () => { setRange(THIS_MONTH); openReportsTab('Sales'); go('reports') } }] : []),
  ]
  if (!items.length) return null
  return <Card title="Store alerts" fixed={420}><AlertList onOpen={i => items[i].open()} items={items} /></Card>
}

const ROW = 'flex gap-[8px] items-start w-full empty:hidden [&>:only-child]:!w-full'
function Overview() {
  return (
    <>
      <SalesAnalytics />
      {/* cards without figures are left out; one alone takes the row */}
      <div className={ROW}>
        <OrderSources />
        <ExpenseCategories />
        <RepeatCustomers />
      </div>
      <div className={ROW}>
        <TopProducts />
        <StoreAlerts />
      </div>
    </>
  )
}

/* ---------- 20b · Sales ---------- */

const Kpi = ({ title, value, badge }: { title: string; value: string; badge?: string }) => (
  <Card title={title}><Headline value={value} badge={badge} /></Card>
)

function Sales() {
  const { days, span } = useTotals()
  const pay = ([['UPI', d => d.upi], ['Cash', d => d.cash], ['Card', d => d.card], ['Others', d => d.other], ['On credit', d => d.later]] as [string, (d: Day) => number][]).filter(p => days.some(d => p[1](d) > 0)) // no column of ₹0
  return (
    <>
      <SalesAnalytics />
      {/* one day: the card above already says it all */}
      {span > 1 && <div className="flex gap-[8px] items-start w-full">
        <Card title="Daily sales" className="!gap-0">
        <FlatTable head={['Date', 'Bills', ...pay.map(p => p[0]), 'Total']} right={[1, 2, 3, 4, 5, 6]}
          rows={[...days].reverse().filter(d => d.bills > 0).map(d => [
            <p className="font-medium text-ink">{d.date.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}</p>, <p className="text-ink">{d.bills}</p>,
            ...pay.map(p => <p className="text-ink">{p[1](d) ? inr(p[1](d)) : '—'}</p>),
            <p className="font-medium text-brand">{inr(daySales(d))}</p>,
          ])} />
        </Card>
        <OrderSources pinned />
      </div>}
    </>
  )
}

/* ---------- 20c · Products ---------- */


function Products() {
  const sold = useSold(), { all, low, out } = useStock()
  const units = sold.reduce((a, x) => a + x.qty, 0)
  return (
    <>
      <div className="flex gap-[8px] items-start w-full">
        <Kpi title="Units sold" value={Math.round(units).toLocaleString('en-IN')} />
        <Kpi title="Products sold" value={String(sold.length)} badge={`of ${all.length}`} />
        {low.length > 0 && <Kpi title="Low stock now" value={String(low.length)} />}
        {out.length > 0 && <Kpi title="Out of stock now" value={String(out.length)} />}
      </div>
      <div className="flex gap-[8px] items-start w-full">
        <TopProducts />
        <CategorySales />
      </div>
      <Card title="Product performance" className="!gap-0">
        <FlatTable head={['Product', 'Category', 'Units sold', 'Sales', 'Stock left', 'Status']} right={[2, 3, 4, 5]} py={14}
          rows={sold.map(x => {
            const p = all.find(q => q.id === x.id), health = p && getHealth(p)
            return [
              <p className="font-medium text-ink truncate">{x.name}</p>, <p className="text-muted truncate">{x.category}</p>, <p className="text-ink">{qtyLabel(x.qty, x.unit)}</p>,
              <p className="font-medium text-brand">{inr(x.amount)}</p>, <p className="text-ink">{p ? qtyLabel(p.stock ?? 0, p.unit) : '—'}</p>,
              health ? <StatusChip status={health === 'healthy' ? 'In stock' : health === 'low' ? 'Low stock' : 'Out of stock'} /> : <p className="text-muted">Not tracked</p>,
            ]
          })} />
      </Card>
    </>
  )
}

/* ---------- nothing to report ---------- */

/** In place of a page of zeros: what to do next. null when the tab has figures to show. */
function useNothing(tab: Tab) {
  const { go } = useNav()
  const t = useTotals(), sold = t.items.some(x => x.id !== 'amount'), never = LEDGER.every(d => !d.bills)
  const bill = <Button size="md" keys="N" onClick={() => go('newbill')}>New Order (Bill)</Button>
  if (tab === 'Expenses') return t.expenses > 0 ? null : (
    <EmptyState art={<ExpensesArt />} title={LEDGER.some(dayExpenses) ? 'No expenses on these dates' : 'See where your money goes'} text="Add rent, salary or even a tea bill, and Sell shows the profit that is really yours.">
      <Button size="md" icon="/figma/cust-add.svg" keys="Alt E" onClick={() => go('expenses', { add: true })}>Add expense</Button>
    </EmptyState>
  )
  if (never) return <EmptyState art={<ReportsArt />} title="Your first report starts with one bill" text="Your sales, profit and best sellers show here on their own. There is nothing to set up.">{bill}</EmptyState>
  if (tab === 'Products' ? !sold : tab === 'Profit' ? !t.bills && !t.expenses : !t.bills) {
    const month = totalsFor(THIS_MONTH)
    const other = month.bills > 0 && t.r !== THIS_MONTH && (tab !== 'Products' || month.items.some(x => x.id !== 'amount'))
    return (
      <EmptyState art={<ReportsArt />} title={tab === 'Products' && t.bills ? 'See which products sell best' : 'No sales on these dates'}
        text={tab === 'Products' && t.bills ? 'Add products to your bills and your best sellers show here' : other ? 'Your shop has sales on other days this month.' : 'Make a bill and it shows here right away.'}>
        {other ? <Button size="md" onClick={() => setRange(THIS_MONTH)}>See this month</Button> : bill}
      </EmptyState>
    )
  }
  return null
}

/* ---------- page ---------- */

export default function Reports() {
  const [tab, setTab] = useState<Tab>(() => firstReportsTab())
  useEffect(() => clearReportsTab(), [])
  const [dir, setDir] = useState(1)
  const range = useRange()
  const nothing = useNothing(tab), fresh = LEDGER.every(d => !d.bills && !dayExpenses(d)) // a new shop: no tabs or dates to pick yet
  const store = useActiveStore()
  // let go of a clicked tab, so ← → move the graph's day (with the keyboard, the switcher focuses the next tab itself)
  const pick = (t: Tab) => { (document.activeElement as HTMLElement | null)?.blur(); setDir(TABS.indexOf(t) > TABS.indexOf(tab) ? 1 : -1); setTab(t) }
  return (
    <Stage height={1032}>
      <main className="absolute left-[var(--content-left,298px)] transition-[left] duration-300 ease-[cubic-bezier(.3,.7,.2,1)] right-[16px] top-[16px] bottom-[16px] flex flex-col gap-[16px] pt-[16px]">
        <TopBar title="Reports" subtitle={fresh ? `How ${store.name} is doing` : `How ${store.name} is doing · ${rangeLabel(range)}`} />
        <div className="flex-1 min-h-0 overflow-y-auto slim-scrollbar edge-bar pb-[24px]">
          <div className="flex flex-col gap-[16px] items-start w-full">
            {!fresh && <div className="flex w-full items-center justify-between gap-[16px]">
              <TabSwitcher tabs={TABS} value={tab} onChange={pick} className="min-w-0 max-w-[640px] flex-1" />
              <div className="flex shrink-0 items-center gap-[8px]">{tab === 'Sales' && !nothing && <StaffButton />}<RangeBar /></div>
            </div>}
            <div key={tab} style={{ '--tab-dy': `${dir * 14}px` } as CSSProperties} className="tab-in flex flex-col gap-[8px] items-start w-full">
              {nothing ?? (tab === 'Overview' ? <Overview /> : tab === 'Sales' ? <Sales /> : tab === 'Products' ? <Products />
                : tab === 'Expenses' ? <ExpenseAnalytics /> : <><ProfitAnalytics onTab={pick} /><ProfitTab /></>)}
            </div>
          </div>
        </div>
      </main>
    </Stage>
  )
}
