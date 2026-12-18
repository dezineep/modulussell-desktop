// 01 · Home (Figma 3157:29510) — sidebar + scrolling content column at x=290.
import { Stage, useNav } from '../../nav'
import Sidebar from '../../components/Sidebar'
import { useActiveStore } from '../../components/StoreSwitcherModal'
import TopBar from '../../components/TopBar'
import KpiRow from './KpiRow'
import EarningsAttention from './EarningsAttention'
import RecentOrders from './RecentOrders'
import ProfitCard from './ProfitCard'

export default function Home() {
  const { go } = useNav()
  const store = useActiveStore()
  return (
    <Stage>
      <Sidebar />
      <main className="absolute left-[var(--content-left,290px)] transition-[left] duration-300 ease-[cubic-bezier(.3,.7,.2,1)] right-[18px] top-[16px] bottom-0 overflow-y-auto no-scrollbar">
        <div className="flex flex-col gap-[20px] pt-[12px] pb-[24px]">
          <TopBar title="Good Morning 👋, Souradeep" subtitle={`Here’s how ${store.name} is doing today`} search calculator />
          <div className="flex flex-col gap-[8px]">
            <KpiRow onProducts={() => go('products')} />
            <EarningsAttention />
            <ProfitCard />
          </div>
          <RecentOrders />
        </div>
      </main>
    </Stage>
  )
}
