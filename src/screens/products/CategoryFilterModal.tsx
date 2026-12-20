// Products › Filter by category. Same look as Add product › Select category (CategoryPicker 1a): 880 wide sheet,
// the shared Tile, groups side by side. Picking a tile applies the filter; Enter applies the first search match.
import { useEffect, useRef, useState } from 'react'
import { SearchField } from '../../components/ui/Field'
import { StagePortal } from '../../nav'
import ModalShell from '../../components/ui/ModalShell'
import PopupFooter from '../../components/ui/PopupFooter'
import Button from '../../components/ui/Button'
import { Tile } from './addproduct/CategoryPicker'
import { CATEGORY_GROUPS } from './data'

export default function CategoryFilterModal({ selected, onSelect, onClose }: {
  selected: string | null
  onSelect: (categoryLabel: string | null) => void
  onClose: () => void
}) {
  const [query, setQuery] = useState('')
  const q = query.trim().toLowerCase()
  const groups = CATEGORY_GROUPS
    .map(g => ({ ...g, items: q ? g.items.filter(i => i.label.toLowerCase().includes(q)) : g.items }))
    .filter(g => g.items.length)
  const pick = (label: string | null) => { onSelect(label); onClose() }
  // Alt C clears the filter
  const clear = useRef(() => {})
  clear.current = () => { if (selected) pick(null) }
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.altKey && e.code === 'KeyC') { e.preventDefault(); e.stopPropagation(); clear.current() } }
    window.addEventListener('keydown', k, true)
    return () => window.removeEventListener('keydown', k, true)
  }, [])

  return (
    <StagePortal>
      <ModalShell width={880} heightClass="h-[min(760px,calc(100%-40px))]" title="Filter by category" subtitle="Show products from one category" onClose={onClose}
        footer={
          <PopupFooter hints={[{ k: 'Enter', label: 'Apply first match' }]}
            actions={selected ? <Button variant="secondary" keys="Alt C" onClick={() => pick(null)}>Clear filter</Button> : undefined} />
        }>
        <SearchField size="popup" autoFocus value={query} onChange={setQuery} placeholder="Search categories"
          onEnter={() => { const first = groups[0]?.items[0]; if (first) pick(first.label) }} />
        {/* fixed sheet height while searching; 8px below the search field */}
        <div className="no-scrollbar mt-[8px] grid min-h-0 content-start grid-cols-2 gap-x-[32px] gap-y-[24px] overflow-y-auto">
          {groups.map(g => (
            // big groups take the whole row; small ones sit two to a row
            <div key={g.name} className={`flex flex-col gap-[8px] min-w-0 ${g.items.length > 4 ? 'col-span-2' : ''}`}>
              <div className="flex items-start text-[12px] leading-[1.2]">
                <p className="min-w-0 flex-1 font-medium text-black">{g.name}</p>
                <p className="text-[#8a8989]">{g.items.length} {g.items.length === 1 ? 'category' : 'categories'}</p>
              </div>
              <div className="flex flex-wrap gap-[8px]">
                {g.items.map(c => (
                  <Tile key={c.id} item={{ name: c.label, img: c.img }} selected={selected === c.label} checked={selected === c.label}
                    onClick={() => pick(selected === c.label ? null : c.label)} />
                ))}
              </div>
            </div>
          ))}
          {!groups.length && <p className="col-span-2 text-[13px] text-[#8a8989]">No category matches “{query.trim()}”</p>}
        </div>
      </ModalShell>
    </StagePortal>
  )
}
