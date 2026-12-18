// Screens the sidebar can open that aren't designed in Figma yet: same page shell, empty body.
import { Stage, useNav, type Route } from '../../nav'
import Sidebar from '../../components/Sidebar'
import TopBar from '../../components/TopBar'

const PAGES: Partial<Record<Route, { title: string; subtitle: string }>> = {
  customers: { title: 'Customers', subtitle: 'People who buy from your store' },
  expenses: { title: 'Expenses', subtitle: 'Track what your store spends' },
  reports: { title: 'Reports', subtitle: 'Sales, profit and stock reports' },
  help: { title: 'Help & support', subtitle: 'Guides, FAQs and contact' },
}

export default function Placeholder() {
  const { route: r, base } = useNav()
  const route = r === 'newbill' ? base : r
  const page = PAGES[route] ?? { title: route, subtitle: '' }
  return (
    <Stage>
      <Sidebar />
      <main className="absolute left-[var(--content-left,290px)] transition-[left] duration-300 ease-[cubic-bezier(.3,.7,.2,1)] right-[16px] top-[16px] bottom-[16px] flex flex-col gap-[20px] pt-[12px]">
        <TopBar title={page.title} subtitle={page.subtitle} search />
        <div className="flex flex-1 flex-col gap-[6px] items-center justify-center rounded-[20px] border border-dashed border-[#d1d1d1]">
          <p className="font-medium leading-[19.2px] text-[#111] text-[16px]">{page.title} isn't in this prototype yet</p>
          <p className="font-normal leading-[16.8px] text-[#767676] text-[14px]">Use Home, Orders, Products or New Order to try the designed flows.</p>
        </div>
      </main>
    </Stage>
  )
}
