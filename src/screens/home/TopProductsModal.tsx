// Top selling products pop-up (desktop of mobile "Top Selling Products"). Opened from Home's trophy card and
// Reports' Top products "See all". Today · 1 Week · 1 Month (T / W / M or ← →), Sell / Profit / Return strip, then
// the Products list rows (same ProductCell + dotted separators) ranked by units sold.
import { useEffect, useRef, useState } from 'react'
import ModalShell from '../../components/ui/ModalShell'
import TabSwitcher from '../../components/ui/TabSwitcher'
import EmptyState from '../../components/ui/EmptyState'
import { ReportsArt } from '../../components/ui/EmptyArt'
import DottedLine from '../../components/ui/DottedLine'
import { Keys } from '../../components/ui/Kbd'
import { ProductCell } from '../products/ProductViews'
import { TOP_RANGES, inr, useTopProducts, type TopRange } from './data'
import { qtyLabel } from '../reports/ledger'

/** single-key shortcuts for the range tabs (the pop-up is open, so app-wide single keys are off) */
const RANGE_KEY: Record<TopRange, string> = { Today: 'T', '1 Week': 'W', '1 Month': 'M' }
const COLS = 'grid grid-cols-[1fr_96px_120px] gap-[16px] items-center'

export default function TopProductsModal({ onClose, initial = 'Today' }: { onClose: () => void; initial?: TopRange }) {
  const [range, setRange] = useState<TopRange>(initial)
  const data = useTopProducts(range)
  const list = useRef<HTMLDivElement>(null)

  // T / W / M pick a range, ← → step through them, ↑ ↓ scroll the rows, from anywhere in the pop-up (a focused tab handles its own arrows)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return
      const hit = TOP_RANGES.find(r => e.key.toUpperCase() === RANGE_KEY[r])
      if (hit) { e.preventDefault(); setRange(hit); return }
      const v = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0
      if (v) { e.preventDefault(); list.current?.scrollBy({ top: v * 77 }); return }
      const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
      if (!d) return
      e.preventDefault()
      setRange(r => TOP_RANGES[Math.min(TOP_RANGES.length - 1, Math.max(0, TOP_RANGES.indexOf(r) + d))])
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const stats = [
    { label: 'Sell', value: inr(data.sell), color: 'text-brand' },
    { label: 'Profit', value: inr(data.profit), color: 'text-success-670' },
    { label: 'Return', value: inr(data.returns), color: 'text-danger-560' },
  ].filter(s => s.value !== '₹0')

  return (
    <ModalShell fits title="Top selling products" subtitle="Your best sellers, ranked by units sold" width={640} heightClass="h-[760px]" gapClass="gap-[16px]" onClose={onClose}>
      {/* tabs, totals and the table head stay pinned; only the rows scroll */}
      <div className="flex flex-1 flex-col gap-[16px] min-h-0 w-full">
        <TabSwitcher tabs={TOP_RANGES} value={range} onChange={setRange}
          label={r => <span className="flex items-center gap-[8px]">{r}<Keys k={RANGE_KEY[r]} /></span>} />

        {stats.length > 0 && <div className="border border-default flex items-center py-[16px] rounded-[16px] w-full">
          {stats.map((s, i) => (
            <div key={s.label} className={`flex flex-1 flex-col gap-[4px] items-center leading-normal ${i > 0 ? 'border-l border-default' : ''}`}>
              <p className="font-normal text-placeholder text-body-small">{s.label}</p>
              <p className={`font-semibold text-heading-h3 ${s.color}`}>{s.value}</p>
            </div>
          ))}
        </div>}

        {data.items.length === 0 ? (
          <EmptyState inCard art={<ReportsArt />} title="No products sold in this period" text="Add products to your bills and your best sellers show here" />
        ) : (
          <div className="flex flex-1 flex-col min-h-0 w-full">
            {/* the header is pinned inside the list, so its columns line up with the rows beside the scrollbar */}
            <div ref={list} className="flex-1 min-h-0 overflow-y-auto slim-scrollbar edge-bar">
            <div className={`${COLS} sticky -top-px z-[1] bg-surface py-[12px] h-[42px]`}>
              {['Product', 'Sold', 'Amount'].map((h, i) => (
                <p key={h} className={`font-medium text-placeholder text-body-small whitespace-nowrap ${i ? 'justify-self-end' : ''}`}>{h}</p>
              ))}
            </div>
            {data.items.map(p => (
              <div key={p.id}>
                <DottedLine />
                <div className={`${COLS} py-[16px] h-[77px]`}>
                  <ProductCell img={p.img} name={p.name} sub={p.category} />
                  <p className="leading-[normal] justify-self-end font-normal text-neutral-710 text-body-medium whitespace-nowrap">{qtyLabel(p.qty, p.unit)}</p>
                  <p className="leading-[normal] justify-self-end font-medium text-success-670 text-body-medium whitespace-nowrap">{inr(p.amount)}</p>
                </div>
              </div>
            ))}
            </div>
          </div>
        )}
      </div>
    </ModalShell>
  )
}
