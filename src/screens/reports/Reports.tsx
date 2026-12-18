// 19 · Reports (Figma section 3465:62430): tabs Overview (20 · 3162:31197) · Sales (20b · 3634:74004) ·
// Products (20c · 3635:73313). Cards are the shared report blocks in ./cards.
import { useEffect, useState, type CSSProperties } from 'react'
import ProfitTab from './ProfitTab'
import { clearReportsTab, peekReportsTab } from './openTab'
import { Stage, useNav } from '../../nav'
import Sidebar from '../../components/Sidebar'
import TopBar from '../../components/TopBar'
import TabSwitcher from '../../components/ui/TabSwitcher'
import {
  AlertList, Card, Donut, FlatTable, Headline, IMG, LegendItem, LineChart, MiniStat, MiniStats, ProgressRow, RankedList, Rule, StackBars, StatusChip,
  type Dot, type StockStatus,
} from './cards'

const TABS = ['Overview', 'Sales', 'Products', 'Profit'] as const
type Tab = (typeof TABS)[number]

/* ---------- shared data ---------- */

const TREND = { labels: ['1 Nov', '5 Nov', '9 Nov', '13 Nov', '17 Nov', '21 Nov'], tip: { at: 62.6, label: 'Fri, 17 Nov', value: '₹21,480' } }
const WEEK_BARS: [number, number][] = [[19.6, 56], [22.4, 72.8], [16.8, 53.2], [25.2, 67.2], [28, 77], [42, 98], [21, 61.6]]

const TOP = [
  { img: '/figma/rep-p-milk.png', name: 'Amul Taaza Milk', value: '₹58,960', pct: 92.3, note: '1,240 sold' },
  { img: '/figma/rep-p-pomfret.png', name: 'Fresh Silver Pomfret', value: '₹54,600', pct: 84.8, note: '84 kg' },
  { img: '/figma/rep-p-atta.png', name: 'Aashirvaad Atta', value: '₹46,200', pct: 72, note: '160 sold' },
  { img: '/figma/rep-p-rice.png', name: 'India Gate Basmati', value: '₹38,400', pct: 60, note: '120 sold' },
]

const LEGEND5: Dot[] = ['brand', 'blue', 'green', 'amber', 'buy']

function TotalSales({ stats }: { stats: [string, string][] }) {
  return (
    <Card title="Total sales" period="This month" bare>
      <Headline value="₹3,84,220" badge="↑ 12%" note="vs October" />
      <LineChart {...TREND} />
      <MiniStats items={stats} />
    </Card>
  )
}

function CounterVsBuy() {
  return (
    <Card title="Counter vs BUY" period="Last 7 days" fixed={420} headerH>
      <Headline value="412" badge="↑ 9%" note="orders" />
      <StackBars bars={WEEK_BARS} labels={['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']} hi={5} legend={['302', '110']} />
    </Card>
  )
}

function PaymentMethods() {
  return (
    <Card title="Payment methods" period="This month">
      <Headline value="57%" badge="UPI is top" tone="info" />
      <ProgressRow label="UPI · Razorpay QR" value="₹2,07,480" pct={57} color="#261f8e" track="rgba(38,31,142,0.15)" />
      <ProgressRow label="Cash" value="₹1,19,110" pct={33} color="#009a0b" track="rgba(0,154,11,0.15)" />
      <ProgressRow label="Card" value="₹34,580" pct={10} color="#2448ad" track="rgba(36,72,173,0.15)" />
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

const TopProducts = () => (
  <Card title="Top products" period="This month"><RankedList items={TOP} /></Card>
)

/* ---------- 20 · Overview ---------- */

function Overview() {
  const { go } = useNav()
  return (
    <>
      <div className="flex gap-[16px] items-start w-full">
        <TotalSales stats={[['1,284', 'Bills'], ['₹299', 'Avg. bill'], ['₹62,400', 'Profit']]} />
        <CounterVsBuy />
      </div>
      <div className="flex gap-[8px] items-start w-full">
        <PaymentMethods />
        <DonutCard title="Expenses" src={IMG.donutExpenses} center={['₹24.8K', 'total']}
          rows={[['Payroll', '48%'], ['Operational', '22%'], ['Direct', '13%'], ['Transport', '8%'], ['Marketing', '5%']]}
          stats={[['₹24,780', 'Total'], ['+5.1%', 'vs October'], ['6.4%', 'of sales']]} />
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
          <AlertList onOpen={i => go(i === 2 ? 'delivery' : i === 1 ? 'products' : 'reports')} items={[
            { icon: IMG.check, tone: 'success', title: 'Razorpay payout sent', note: '₹48,920 to HDFC •• 7845 · Today' },
            { icon: IMG.alert, tone: 'warning', title: '3 products below reorder level', note: 'Amul Butter, Basmati Rice +1' },
            { icon: IMG.cash, tone: 'warning', title: '₹9,360 COD to collect', note: 'Yadhu, Suresh, Manoj · confirm handover' },
            { icon: IMG.time, tone: 'brand', title: 'GST return due 11 Dec', note: '₹22,680 · GSTR-1 ready to export' },
          ]} />
        </Card>
      </div>
    </>
  )
}

/* ---------- 20b · Sales ---------- */

const Kpi = ({ title, value, badge }: { title: string; value: string; badge?: string }) => (
  <Card title={title} period="This month"><Headline value={value} badge={badge} /></Card>
)

const DAILY: [string, number, number, number, number][] = [
  ['Fri, 21 Nov', 214, 41380, 22140, 2310], ['Thu, 20 Nov', 186, 36920, 18460, 1840], ['Wed, 19 Nov', 172, 33100, 15780, 1520],
  ['Tue, 18 Nov', 198, 38240, 19950, 2060], ['Mon, 17 Nov', 166, 30560, 14300, 1390], ['Sun, 16 Nov', 231, 44720, 24610, 2880],
  ['Sat, 15 Nov', 117, 27310, 16750, 1240],
]
const inr = (n: number) => `₹${n.toLocaleString('en-IN')}`

function Sales() {
  return (
    <>
      <div className="flex gap-[8px] items-start w-full">
        <Kpi title="Total sales" value="₹3,84,220" badge="↑ 12%" />
        <Kpi title="Bills" value="1,284" badge="↑ 8%" />
        <Kpi title="Avg. bill" value="₹299" badge="↑ 4%" />
        <Kpi title="Returns" value="₹4,120" badge="12 bills" />
      </div>
      <div className="flex gap-[16px] items-start w-full">
        <Card title="Sales trend" period="This month" bare headerH>
          <Headline value="₹3,84,220" badge="↑ 12%" note="vs October" />
          <LineChart {...TREND} />
          <MiniStats items={[['1,284', 'Bills'], ['₹299', 'Avg. bill'], ['₹62,400', 'Profit']]} />
        </Card>
        <CounterVsBuy />
      </div>
      <div className="flex gap-[8px] items-start w-full">
        <PaymentMethods />
        <Card title="Busiest hours" period="Last 7 days">
          <Headline value="6–8 PM" badge="peak" note="most bills" />
          <StackBars bars={WEEK_BARS} labels={['9a', '11a', '1p', '3p', '5p', '7p', '9p']} hi={5} legend={['302', '110']} />
        </Card>
      </div>
      <Card title="Daily sales" period="This month" className="!gap-0">
        <FlatTable head={['Date', 'Bills', 'Counter', 'BUY online', 'Discounts', 'Total']} right={[1, 2, 3, 4, 5]}
          rows={DAILY.map(([d, b, c, o, x]) => [
            <p className="font-medium text-black">{d}</p>, <p className="text-black">{b}</p>, <p className="text-black">{inr(c)}</p>,
            <p className="text-black">{inr(o)}</p>, <p className="text-black">{inr(x)}</p>, <p className="font-medium text-[#261f8e]">{inr(c + o)}</p>,
          ])} />
      </Card>
    </>
  )
}

/* ---------- 20c · Products ---------- */

const PERF: [string, string, string, string, string, StockStatus][] = [
  ['Amul Taaza Milk · 1 L', 'Dairy', '1,240', '₹58,960', '54', 'In stock'],
  ['Fresh Silver Pomfret · 1 kg', 'Fish & meat', '84 kg', '₹54,600', '12 kg', 'In stock'],
  ['Aashirvaad Atta · 5 kg', 'Grocery & staples', '160', '₹46,200', '8', 'Low stock'],
  ['India Gate Basmati · 1 kg', 'Grocery & staples', '120', '₹38,400', '6', 'Low stock'],
  ['Amul Butter · 500 g', 'Dairy', '96', '₹26,880', '0', 'Out of stock'],
  ['Amul Masti Dahi · 400 g', 'Dairy', '210', '₹18,900', '22', 'In stock'],
  ['Lay’s Classic · 52 g', 'Snacks', '340', '₹6,800', '0', 'Out of stock'],
]

function Products() {
  return (
    <>
      <div className="flex gap-[8px] items-start w-full">
        <Kpi title="Units sold" value="3,420" badge="↑ 8%" />
        <Kpi title="Products sold" value="186" badge="of 248" />
        <Kpi title="Low stock" value="3" />
        <Kpi title="Out of stock" value="2" />
      </div>
      <div className="flex gap-[8px] items-start w-full">
        <TopProducts />
        <DonutCard title="Sales by category" fixed={420} src={IMG.donutCategory} center={['₹3.84L', 'sales']}
          rows={[['Dairy', '48%'], ['Grocery & staples', '22%'], ['Fish & meat', '13%'], ['Snacks', '8%'], ['Others', '5%']]}
          stats={[['₹3,84,220', 'Total'], ['+12%', 'vs October'], ['5', 'categories']]} />
      </div>
      <Card title="Product performance" period="This month" className="!gap-0">
        <FlatTable head={['Product', 'Category', 'Units sold', 'Sales', 'Stock left', 'Status']} right={[2, 3, 4, 5]} py={14}
          rows={PERF.map(([p, c, u, s, l, st]) => [
            <p className="font-medium text-black truncate">{p}</p>, <p className="text-[#8a8989] truncate">{c}</p>, <p className="text-black">{u}</p>,
            <p className="font-medium text-[#261f8e]">{s}</p>, <p className="text-black">{l}</p>, <StatusChip status={st} />,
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
  const pick = (t: Tab) => { setDir(TABS.indexOf(t) > TABS.indexOf(tab) ? 1 : -1); setTab(t) }
  return (
    <Stage height={1032}>
      <Sidebar />
      <main className="absolute left-[var(--content-left,290px)] transition-[left] duration-300 ease-[cubic-bezier(.3,.7,.2,1)] right-[16px] top-[16px] bottom-[16px] flex flex-col gap-[16px] pt-[12px]">
        <TopBar title="Reports" subtitle="How Store M17 test is doing · 1–17 Dec" calculator />
        <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar pb-[24px]">
          <div className="flex flex-col gap-[16px] items-start w-full">
            <TabSwitcher tabs={TABS} value={tab} onChange={pick} className="w-[576px]" />
            <div key={tab} style={{ '--tab-dy': `${dir * 14}px` } as CSSProperties} className="tab-in flex flex-col gap-[8px] items-start w-full">
              {tab === 'Overview' ? <Overview /> : tab === 'Sales' ? <Sales /> : tab === 'Products' ? <Products /> : <ProfitTab />}
            </div>
          </div>
        </div>
      </main>
    </Stage>
  )
}
