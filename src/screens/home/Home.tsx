// 01l · Home (Figma 6147:166369): what needs the owner, today's money, this month, recent orders. Sidebar + scrolling content column at x=290.
import { useEffect, useRef, useState } from 'react'
import { Stage } from '../../nav'
import { useActiveStore } from '../../data/activeStore'
import TopBar from '../../components/TopBar'
import NeedsYou from './NeedsYou'
import StartGuide, { DemoLine, TryDemo, useGuide } from './StartGuide'
import EarningsRow from './EarningsRow'
import RecentOrders from './RecentOrders'
import ProfitCard from './ProfitCard'
import TopProductsModal from './TopProductsModal'
import { useDay } from './data'
import { useSettingsState } from '../settings/settingsState'

export default function Home() {
  const store = useActiveStore()
  const { profile } = useSettingsState()
  const { quiet } = useDay(), guide = useGuide()
  const [topOpen, setTopOpen] = useState(false)
  // No mouse wheel? ↑ ↓ scroll a step, PgUp / PgDn / Space a page, Home / End to the ends (skipped while typing or with a pop-up open)
  const scroller = useRef<HTMLElement>(null)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = scroller.current, t = e.target instanceof Element ? e.target : null
      if (!el || location.hash === '#/newbill' /* New Order is open over this page */ || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return
      if (t?.closest('input, textarea, select, [contenteditable="true"], [data-overlay], [aria-modal]') || document.querySelector('[aria-modal]')) return
      const page = el.clientHeight * 0.85
      const by: Record<string, number> = { ArrowDown: 96, ArrowUp: -96, PageDown: page, PageUp: -page, ' ': e.shiftKey ? -page : page, End: el.scrollHeight, Home: -el.scrollHeight }
      if (!(e.key in by) || (e.key === ' ' && t?.closest('button, a, [role="button"]'))) return
      e.preventDefault()
      el.scrollBy({ top: by[e.key], behavior: e.key.startsWith('Arrow') ? 'auto' : 'smooth' })
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  return (
    <Stage>
      <main ref={scroller} className="absolute left-[var(--content-left,298px)] transition-[left] duration-300 ease-[cubic-bezier(.3,.7,.2,1)] right-[18px] top-[16px] bottom-0 overflow-y-auto slim-scrollbar edge-bar">
        <div className="flex flex-col gap-[16px] pt-[16px] pb-[24px]">
          <TopBar title={`Good Morning 👋, ${profile.fullName.split(' ')[0]}`} subtitle={guide?.whole ? `${store.name} is almost ready to sell` : `Here’s how ${store.name} is doing today`} calculator />
          <div className="flex flex-col gap-[8px]">
            <DemoLine />
            {guide && <StartGuide guide={guide} />}
            {/* a new shop: nothing to show before the first bill */}
            {guide?.whole ? <TryDemo /> : <>
              <NeedsYou guided={!!guide} />
              <EarningsRow onProducts={() => setTopOpen(true)} />
              <ProfitCard />
            </>}
          </div>
          <RecentOrders />
        </div>
      </main>
      {topOpen && <TopProductsModal initial={quiet ? '1 Week' : 'Today'} onClose={() => setTopOpen(false)} />}
    </Stage>
  )
}
