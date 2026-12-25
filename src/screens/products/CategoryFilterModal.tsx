// Products › Filter by category. Same look as Add product › Select category (CategoryPicker 1a): 880 wide sheet,
// the shared Tile, groups side by side. Several categories can be ticked; Enter ticks the first search match,
// Ctrl Enter applies, Alt C clears, arrow keys move over the tiles (↓ from search).
import { finds } from '../../i18n/i18n'
import { useEffect, useRef, useState } from 'react'
import { SearchField } from '../../components/ui/Field'
import { StagePortal } from '../../nav'
import ModalShell from '../../components/ui/ModalShell'
import PopupFooter from '../../components/ui/PopupFooter'
import Button from '../../components/ui/Button'
import CategoryTile from '../../components/ui/CategoryTile'
import { moveTileFocus } from './addproduct/CategoryPicker'
import { CATEGORY_GROUPS } from './data'

export default function CategoryFilterModal({ selected, onApply, onClose }: {
  selected: string[]
  onApply: (categoryLabels: string[]) => void
  onClose: () => void
}) {
  const [picked, setPicked] = useState(selected)
  const toggle = (label: string) => setPicked(p => p.includes(label) ? p.filter(l => l !== label) : [...p, label])
  const [query, setQuery] = useState('')
  const q = query.trim().toLowerCase()
  const groups = CATEGORY_GROUPS
    .map(g => ({ ...g, items: q ? g.items.filter(i => finds(i.label, q)) : g.items }))
    .filter(g => g.items.length)
  const apply = (labels: string[]) => { onApply(labels); onClose() }
  const rootRef = useRef<HTMLDivElement>(null)
  // Alt C clears the ticks, Ctrl Enter applies them, arrows walk the tiles
  const keys = useRef((_: KeyboardEvent) => {})
  keys.current = e => {
    if (e.altKey && e.code === 'KeyC') { e.preventDefault(); e.stopPropagation(); setPicked([]) }
    else if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); apply(picked) }
    else if (rootRef.current && !e.altKey && !e.ctrlKey && !e.metaKey) moveTileFocus(e, rootRef.current)
  }
  useEffect(() => {
    const k = (e: KeyboardEvent) => keys.current(e)
    window.addEventListener('keydown', k, true)
    return () => window.removeEventListener('keydown', k, true)
  }, [])

  return (
    <StagePortal>
      <ModalShell fits width={880} heightClass="h-[min(760px,calc(100%-40px))]" title="Filter by category" subtitle="Tick one or more categories" onClose={onClose}
        footer={
          <PopupFooter hints={[{ k: 'Enter', label: 'Tick first match' }]}
            actions={<>
              {picked.length > 0 && <Button variant="secondary" keys="Alt C" onClick={() => setPicked([])}>Clear</Button>}
              <Button keys="Ctrl Enter" disabled={!picked.length && !selected.length} onClick={() => apply(picked)}>
                {picked.length ? `Show ${picked.length} ${picked.length === 1 ? 'category' : 'categories'}` : 'Show all'}
              </Button>
            </>} />
        }>
        <div ref={rootRef} className="contents">
        <SearchField size="popup" autoFocus value={query} onChange={setQuery} placeholder="Search categories"
          onEnter={() => { const first = groups[0]?.items[0]; if (first) { toggle(first.label); setQuery('') } }} />
        {/* fixed sheet height while searching; 8px below the search field */}
        <div className="slim-scrollbar edge-bar mt-[8px] grid min-h-0 content-start grid-cols-2 gap-x-[32px] gap-y-[24px] overflow-y-auto">
          {groups.map(g => (
            // big groups take the whole row; small ones sit two to a row
            <div key={g.name} className={`flex flex-col gap-[8px] min-w-0 ${g.items.length > 4 ? 'col-span-2' : ''}`}>
              <div className="flex items-start text-body-small leading-[1.2]">
                <p className="min-w-0 flex-1 font-medium text-ink">{g.name}</p>
                <p className="text-muted">{g.items.length} {g.items.length === 1 ? 'category' : 'categories'}</p>
              </div>
              <div className="flex flex-wrap gap-[8px]">
                {g.items.map(c => (
                  <CategoryTile key={c.id} item={{ name: c.label, img: c.img }} selected={picked.includes(c.label)} checked={picked.includes(c.label)}
                    onClick={() => toggle(c.label)} />
                ))}
              </div>
            </div>
          ))}
          {!groups.length && <p className="col-span-2 text-body-small-plus text-muted">No category matches “{query.trim()}”</p>}
        </div>
        </div>
      </ModalShell>
    </StagePortal>
  )
}
