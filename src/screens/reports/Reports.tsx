// 19 · Reports (Figma section 3465:62430): tabs Overview (20 · 3162:31197) · Sales (20b · 3634:74004) ·
// Products (20c · 3635:73313). Cards are the shared report blocks in ./cards.
import { CATEGORY_SALES, COUNTER_VS_BUY, PRODUCT_KPIS, PRODUCT_PERFORMANCE, STORE_ALERTS, TOP_PRODUCTS } from './data'
import { useEffect, useState, type CSSProperties } from 'react'
import ProfitTab from './ProfitTab'
import { ExpenseAnalytics, ExpenseCategories, PaymentSplit, ProfitAnalytics, RangeBar, SalesAnalytics, SalesTrend, StaffButton, inr, rangeLabel, useRange, useTotals } from './analytics'
import { clearReportsTab, peekReportsTab } from './openTab'
import { Stage, useNav } from '../../nav'
import Sidebar from '../../components/Sidebar'
import TopBar from '../../components/TopBar'
import TabSwitcher from '../../components/ui/TabSwitcher'
import TopProductsModal from '../home/TopProductsModal'
import {
  AlertList, Card, Donut, FlatTable, Headline, IMG, LegendItem, MiniStat, MiniStats, RankedList, Rule, SeeAll, StackBars, StatusChip,
  type Dot,
} from './cards'

const TABS = ['Overview', 'Sales', 'Products', 'Profit', 'Expenses'] as const
type Tab = (typeof TABS)[number]

/* ---------- shared data ---------- */

// bar heights (px) from order counts: the busiest day fills 140px
const CVB_MAX = Math.max(1, ...COUNTER_VS_BUY.days.map(d => d.counter + d.buy))
const WEEK_BARS: [number, number][] = COUNTER_VS_BUY.days.map(d => [d.buy / CVB_MAX * 140, d.counter / CVB_MAX * 140])
const CVB_COUNTER = COUNTER_VS_BUY.days.reduce((a, d) => a + d.counter, 0)
const CVB_BUY = COUNTER_VS_BUY.days.reduce((a, d) => a + d.buy, 0)
const CVB_BUSIEST = COUNTER_VS_BUY.days.findIndex(d => d.counter + d.buy === CVB_MAX)


const LEGEND5: Dot[] = ['brand', 'blue', 'green', 'amber', 'buy']

function CounterVsBuy() {
  return (
    <Card title="Counter vs BUY" period="Last 7 days" fixed={420} headerH>
      <Headline value={String(CVB_COUNTER + CVB_BUY)} badge={`↑ ${COUNTER_VS_BUY.changePct}%`} note="orders" />
      <StackBars bars={WEEK_BARS} labels={COUNTER_VS_BUY.days.map(d => d.day)} hi={CVB_BUSIEST} legend={[String(CVB_COUNTER), String(CVB_BUY)]} />
    </Card>
  )
}

/** Donut card: donut + 5-row legend, rule, 3 mini stats. */
function DonutCard({ title, fixed, src, center, rows, stats }: {
  title: string; fixed?: number; src: string; center: [string, string]; rows: [string, string][]; stats: [string, string][]
}) {
  return (
    <Card title={title} period="This month" fixed={fixed}>
      <div className="flex gap-[20px] items-center w-full">
        <Donut src={src} size={150} value={center[0]} caption={center[1]} />
        <div className="flex flex-1 flex-col gap-[10px] items-start min-w-0">
          {rows.map(([l, v], i) => <LegendItem key={l} dot={LEGEND5[i]} label={l} value={v} />)}
        </div>
      </div>
      <Rule src={IMG.dash} />
      <MiniStats items={stats} />
    </Card>
  )
}

function TopProducts() {
  const [all, setAll] = useState(false)
  return (
    <Card title="Top products" period="This month" action={<SeeAll onClick={() => setAll(true)} />}>
      <RankedList items={TOP_PRODUCTS} />
      {all && <TopProductsModal initial="1 Month" onClose={() => setAll(false)} />}
    </Card>
  )
}

/* ---------- 20 · Overview ---------- */

function Overview() {
  const { go } = useNav()
  return (
    <>
      <div className="flex gap-[16px] items-start w-full">
        <SalesTrend />
        <CounterVsBuy />
      </div>
      <div className="flex gap-[8px] items-start w-full">
        <PaymentSplit />
        <ExpenseCategories />
        <Card title="Repeat customers" period="This month" fixed={340}>
          <div className="flex gap-[18px] items-center w-full">
            <Donut src={IMG.donutRepeat} size={130} value="62%" caption="returning" />
            <div className="flex flex-1 flex-col gap-[10px] items-start min-w-0">
              <MiniStat value="465" label="Returning" fill={false} />
              <MiniStat value="285" label="First-time" fill={false} />
              <MiniStat value="9 days" label="Between orders" fill={false} />
            </div>
          </div>
        </Card>
      </div>
      <div className="flex gap-[8px] items-start w-full">
        <TopProducts />
        <Card title="Store alerts" fixed={420} headerH>
          <AlertList onOpen={i => go(STORE_ALERTS[i].to)} items={STORE_ALERTS.map((a, i) => ({ ...a, icon: [IMG.check, IMG.alert, IMG.cash, IMG.time][i] ?? IMG.alert }))} />
        </Card>
      </div>
    </>
  )
}

/* ---------- 20b · Sales ---------- */

const Kpi = ({ title, value, badge }: { title: string; value: string; badge?: string }) => (
  <Card title={title} period="This month"><Headline value={value} badge={badge} /></Card>
)

function Sales() {
  const { days } = useTotals()
  return (
    <>
      <SalesAnalytics />
      <div className="flex gap-[8px] items-start w-full">
        <PaymentSplit />
        <CounterVsBuy />
      </div>
      <Card title="Daily sales" className="!gap-0">
        <FlatTable head={['Date', 'Bills', 'Cash', 'UPI', 'Card', 'Total']} right={[1, 2, 3, 4, 5]}
          rows={[...days].reverse().map(d => [
            <p className="font-medium text-black">{d.date.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}</p>, <p className="text-black">{d.bills}</p>,
            <p className="text-black">{inr(d.cash)}</p>, <p className="text-black">{inr(d.upi)}</p>, <p className="text-black">{inr(d.card)}</p>,
            <p className="font-medium text-[#261f8e]">{inr(d.cash + d.upi + d.card)}</p>,
          ])} />
        {!days.length && <p className="py-[24px] text-center text-[14px] text-[#767676]">No sales in this range</p>}
      </Card>
    </>
  )
}

/* ---------- 20c · Products ---------- */


function Products() {
  return (
    <>
      <div className="flex gap-[8px] items-start w-full">
        <Kpi title="Units sold" value={PRODUCT_KPIS.unitsSold.toLocaleString('en-IN')} badge={`↑ ${PRODUCT_KPIS.unitsChangePct}%`} />
        <Kpi title="Products sold" value={String(PRODUCT_KPIS.productsSold)} badge={`of ${PRODUCT_KPIS.productsTotal}`} />
        <Kpi title="Low stock" value={String(PRODUCT_KPIS.lowStock)} />
        <Kpi title="Out of stock" value={String(PRODUCT_KPIS.outOfStock)} />
      </div>
      <div className="flex gap-[8px] items-start w-full">
        <TopProducts />
        <DonutCard title="Sales by category" fixed={420} src={IMG.donutCategory} center={[`₹${+(CATEGORY_SALES.total / 1e5).toFixed(2)}L`, 'sales']}
          rows={CATEGORY_SALES.rows.map(r => [r.name, `${r.share}%`])}
          stats={[[inr(CATEGORY_SALES.total), 'Total'], [`+${CATEGORY_SALES.vsLastMonthPct}%`, `vs ${CATEGORY_SALES.lastMonth}`], [String(CATEGORY_SALES.rows.length), 'categories']]} />
      </div>
      <Card title="Product performance" period="This month" className="!gap-0">
        <FlatTable head={['Product', 'Category', 'Units sold', 'Sales', 'Stock left', 'Status']} right={[2, 3, 4, 5]} py={14}
          rows={PRODUCT_PERFORMANCE.map(({ name: p, category: c, sold: u, sales, left: l, status: st }) => [
            <p className="font-medium text-black truncate">{p}</p>, <p className="text-[#8a8989] truncate">{c}</p>, <p className="text-black">{u}</p>,
            <p className="font-medium text-[#261f8e]">{inr(sales)}</p>, <p className="text-black">{l}</p>, <StatusChip status={st} />,
          ])} />
      </Card>
    </>
  )
}

/* ---------- page ---------- */

export default function Reports() {
  const [tab, setTab] = useState<Tab>(() => peekReportsTab() ?? 'Overview')
  useEffect(() => clearReportsTab(), [])
  const [dir, setDir] = useState(1)
  const range = useRange()
  const pick = (t: Tab) => { setDir(TABS.indexOf(t) > TABS.indexOf(tab) ? 1 : -1); setTab(t) }
  return (
    <Stage height={1032}>
      <Sidebar />
      <main className="absolute left-[var(--content-left,290px)] transition-[left] duration-300 ease-[cubic-bezier(.3,.7,.2,1)] right-[16px] top-[16px] bottom-[16px] flex flex-col gap-[16px] pt-[12px]">
        <TopBar title="Reports" subtitle={`How Store M17 test is doing · ${rangeLabel(range)}`} calculator />
        <div className="flex-1 min-h-0 overflow-y-auto slim-scrollbar pb-[24px]">
          <div className="flex flex-col gap-[16px] items-start w-full">
            <div className="flex w-full items-center justify-between gap-[16px]">
              <TabSwitcher tabs={TABS} value={tab} onChange={pick} className="w-[640px]" />
              <div className="flex items-center gap-[8px]">{tab === 'Sales' && <StaffButton />}<RangeBar /></div>
            </div>
            <div key={tab} style={{ '--tab-dy': `${dir * 14}px` } as CSSProperties} className="tab-in flex flex-col gap-[8px] items-start w-full">
              {tab === 'Overview' ? <Overview /> : tab === 'Sales' ? <Sales /> : tab === 'Products' ? <Products />
                : tab === 'Expenses' ? <ExpenseAnalytics /> : <><ProfitAnalytics onTab={pick} /><ProfitTab /></>}
            </div>
          </div>
        </div>
      </main>
    </Stage>
  )
}
