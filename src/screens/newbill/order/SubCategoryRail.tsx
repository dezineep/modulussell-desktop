// Sub-category side list for New Order (what the mobile side rail does, Figma 4994:53156, in our desktop list style):
// a narrow column of small category tiles; the lavender highlight of list rows glides to the chosen one.
// The list slides open and shut. Shift ↑ ↓ move, Shift ← hides, Shift → shows (handled in NewBill).
import { useEffect, useState } from 'react'
import { SlidingPill, useSlidingPill } from '../../../components/ui/SlidingPill'
import CategoryTile from '../../../components/ui/CategoryTile'
import { categoryImg, type SubCategory } from '../subCategories'

export const ALL_SUBS = 'All'

function Items({ category, subs, value, onChange }: { category: string; subs: SubCategory[]; value: string; onChange: (s: string) => void }) {
  const { track, box, animate } = useSlidingPill(value)
  useEffect(() => { track.current?.querySelector(`[data-pill="${CSS.escape(value)}"]`)?.scrollIntoView({ block: 'nearest' }) }, [value, track])
  return (
    <div ref={track} role="group" aria-label="Sub-category" className="fade-in relative flex flex-col gap-[8px]">
      <SlidingPill box={box} animate={animate} className="rounded-[12px] bg-brand-tint" />
      {[{ name: ALL_SUBS, img: categoryImg(category) }, ...subs].map(s => (
        <CategoryTile key={s.name} size="sm" item={s} selected={s.name === value} pill={s.name} onClick={() => onChange(s.name)} />
      ))}
    </div>
  )
}

export default function SubCategoryRail({ category, subs, open, value, onChange }: {
  category: string; subs: SubCategory[]; open: boolean; value: string; onChange: (s: string) => void
}) {
  // stays in the page until it has finished sliding shut
  const [mounted, setMounted] = useState(open)
  if (open && !mounted) setMounted(true)
  return (
    <div aria-hidden={!open} onTransitionEnd={e => { if (e.target === e.currentTarget && !open) setMounted(false) }}
      className={`shrink-0 overflow-hidden transition-[width,opacity] duration-300 ease-[cubic-bezier(.3,.7,.2,1)] motion-reduce:transition-none ${open ? 'w-[104px] opacity-100' : 'pointer-events-none w-0 opacity-0'}`}>
      {/* 80px tiles, 8px, then room for the scrollbar, which shows only when the window is too short */}
      <div className="slim-scrollbar h-full w-[96px] overflow-y-auto">
        {mounted && <Items key={category} category={category} subs={subs} value={value} onChange={onChange} />}
      </div>
    </div>
  )
}
