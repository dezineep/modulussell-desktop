// 13 · Offers (Figma 3160:30230): search + Create offer toolbar, type filter chips + "N Offers · Active",
// offers table (Orders table kit: icon · name, Type 170, Valid till 130, Conditions 140, Active toggle 70, chevron),
// footer "Showing 10 of 10 offers" with ↑↓ Move · Space Turn on/off · ↵ Edit offer · N Create offer.
// Create offer (14–14g) lives in CreateOffer.tsx; opening a row (click / ↵) shows the same screen as Edit Offer, filled in.
import SearchFilters from '../../components/ui/SearchFilters'
import { OFFERS, type Kind, type Offer } from './data'
import { useEffect, useMemo, useRef, useState } from 'react'
import { SearchField } from '../../components/ui/Field'
import { Stage, useAddIntent } from '../../nav'
import Sidebar from '../../components/Sidebar'
import TopBar from '../../components/TopBar'
import Button from '../../components/ui/Button'
import Toast from '../../components/ui/Toast'
import { FiltersRow, OrdersTable, TableFooter, type Column, type Hint } from '../orders/OrdersViews'
import { ICON } from '../orders/assets'
import Toggle from '../../components/ui/Toggle'
import CreateOffer, { type NewOffer } from './CreateOffer'
import DeleteOffers from './DeleteOffers'
import SharedBulkBar from '../../components/ui/BulkBar'
import { useSelection } from '../orders/useSelection'


const KIND_ICON: Record<Kind, string> = {
  delivery: '/figma/offer-truck.svg', percent: '/figma/offer-discount.svg', flat: '/figma/offer-rupee.svg', item: '/figma/offer-box.svg',
}


const FILTERS = ['All', 'Free Delivery', '% Discount', 'Flat Discount', 'Free Item', 'Cancelled'] as const
type Filter = (typeof FILTERS)[number]
const FILTER_KIND: Partial<Record<Filter, Kind>> = { 'Free Delivery': 'delivery', '% Discount': 'percent', 'Flat Discount': 'flat', 'Free Item': 'item' }
const matches = (o: Offer, f: Filter) => f === 'All' || (f === 'Cancelled' ? !o.on : o.kind === FILTER_KIND[f])

const Text = ({ children, tone }: { children: string; tone: string }) =>
  <p className={`font-normal leading-[normal] text-[14px] whitespace-nowrap overflow-hidden text-ellipsis ${tone}`}>{children}</p>

const KEYS: Hint[] = [
  { keys: [{ icon: ICON.kUp }, { icon: ICON.kDown }], label: 'Move' },
  { keys: [{ text: 'Space' }], label: 'Turn on/off' },
  { keys: [{ icon: ICON.kEnter }], label: 'Edit offer' },
  { keys: [{ text: 'N' }], label: 'Create offer' },
]

export default function Offers() {
  const [offers, setOffers] = useState(OFFERS)
  const [filter, setFilter] = useState<Filter>('All')
  const [query, setQuery] = useState('')
  const [cursor, setCursor] = useState<string | undefined>()
  const [toast, setToast] = useState<{ title: string; detail: string } | null>(null)
  const [creating, setCreating] = useState(false)
  const [editing, setEditing] = useState<Offer | null>(null)

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return offers.filter(o => matches(o, filter) && (!q || o.name.toLowerCase().includes(q)))
  }, [offers, filter, query])
  const activeCount = offers.filter(o => o.on).length
  const { selected, toggle: tick, toggleAll, clear } = useSelection(visible.map(o => o.id))
  const [deleting, setDeleting] = useState<Offer[] | null>(null)
  const remove = (ids: string[]) => {
    const gone = offers.filter(o => ids.includes(o.id))
    setOffers(l => l.filter(o => !ids.includes(o.id)))
    setEditing(null); clear()
    setToast({ title: gone.length === 1 ? 'Offer deleted' : `${gone.length} offers deleted`, detail: gone.length === 1 ? gone[0].name : gone.map(o => o.name).slice(0, 2).join(', ') + (gone.length > 2 ? '…' : '') })
  }

  const toggle = (id: string) => {
    const o = offers.find(x => x.id === id)
    if (!o) return
    setOffers(l => l.map(x => (x.id === id ? { ...x, on: !x.on } : x)))
    setCursor(id)
    setToast({ title: o.on ? 'Offer turned off' : 'Offer turned on', detail: `${o.name} · ${o.type}` })
  }
  const create = () => setCreating(true)
  const published = (o: NewOffer) => {
    const id = 'n' + Date.now()
    setOffers(l => [{ id, ...o, on: true }, ...l])
    setCreating(false); setFilter('All'); setCursor(id)
    setToast({ title: 'Offer published', detail: `${o.name} · ${o.type}` })
  }
  const edit = (o: Offer) => { setCursor(o.id); setEditing(o) }
  const saved = (o: NewOffer) => {
    if (!editing) return
    const id = editing.id
    setOffers(l => l.map(x => (x.id === id ? { ...x, ...o } : x)))
    setEditing(null); setCursor(id)
    setToast({ title: 'Offer updated', detail: `${o.name} · ${o.type}` })
  }

  useAddIntent('offers', create)

  const cols: Column<Offer>[] = [
    { head: 'Offer', width: 'minmax(0,1fr)', cell: o => (
      <div className="flex flex-1 gap-[12px] items-center min-w-0">
        <img alt="" className="block size-[24px] shrink-0" src={KIND_ICON[o.kind]} />
        <Text tone="text-black">{o.name}</Text>
      </div>
    ) },
    { head: 'Type', width: '170px', cell: o => <Text tone="text-[#404040]">{o.type}</Text> },
    { head: 'Valid till', width: '130px', cell: o => <Text tone="text-black">{o.till}</Text> },
    { head: 'Conditions', width: '140px', cell: o => <Text tone="text-[#8b8b8b]">{o.conditions ? `${o.conditions} Conditions` : '—'}</Text> },
    { head: 'Active', width: '70px', cell: o => (
      <div onClick={e => e.stopPropagation()}><Toggle on={o.on} onChange={() => toggle(o.id)} /></div>
    ) },
  ]

  // ↑ ↓ move · Space turn on/off · ↵ edit · N create · / search (Figma footer hints)
  const ref = useRef({ visible, cursor, toggle, edit, create })
  ref.current = { visible, cursor, toggle, edit, create }
  const search = useRef<HTMLInputElement>(null)
  const creatingRef = useRef(creating)
  creatingRef.current = creating || !!editing || !!deleting || selected.size > 0
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const s = ref.current
      if (creatingRef.current) return
      if (e.ctrlKey || e.metaKey || e.altKey) return
      if (e.target instanceof HTMLInputElement) { if (e.key === 'Escape') (e.target as HTMLInputElement).blur(); return }
      if (e.key === '/') { e.preventDefault(); search.current?.focus() }
      else if (e.key === 'n' || e.key === 'N') { e.preventDefault(); s.create() }
      else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault()
        const i = s.visible.findIndex(r => r.id === s.cursor)
        const n = e.key === 'ArrowDown' ? Math.min(s.visible.length - 1, i + 1) : Math.max(0, i - 1)
        setCursor(s.visible[n]?.id)
        requestAnimationFrame(() => document.querySelector('[data-active]')?.scrollIntoView({ block: 'nearest' }))
      } else if (e.key === ' ' && s.cursor) { e.preventDefault(); s.toggle(s.cursor) }
      else if (e.key === 'Enter') { const o = s.visible.find(r => r.id === s.cursor); if (o) s.edit(o) }
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [])

  return (
    <Stage height={1032}>
      <Sidebar />
      {creating || editing ? <CreateOffer key={editing?.id ?? 'new'} editing={editing ?? undefined} onBack={() => { setCreating(false); setEditing(null) }} onPublish={editing ? saved : published}
        onDelete={editing ? () => remove([editing.id]) : undefined} /> : (
      <main className="absolute left-[var(--content-left,290px)] transition-[left] duration-300 ease-[cubic-bezier(.3,.7,.2,1)] right-[16px] top-[16px] bottom-[16px] flex flex-col gap-[20px] pt-[12px] pb-[24px]">
        <TopBar title="Offers" subtitle="Create and manage offers for your customers" />
        <SearchFilters>
        <div className="flex gap-[12px] items-center w-full">
          <SearchField inputRef={search} value={query} onChange={setQuery} placeholder="Search by offer name" className="w-[440px] min-w-[240px] shrink" />
          <div className="flex-[1_0_0] min-w-px" />
          <Button size="md" icon="/figma/cust-add.svg" keys="N" onClick={create}>Create offer</Button>
        </div>
        {selected.size ? (
          <SharedBulkBar noun="offer" count={selected.size} onClear={clear} actions={[
            { label: 'Delete', icon: '/icons/trash.svg', danger: true, k: 'Delete', onClick: () => setDeleting(offers.filter(o => selected.has(o.id))) },
          ]} />
        ) : (
        <FiltersRow options={FILTERS} value={filter} onChange={setFilter}
          right={<p className="font-medium leading-[normal] text-[14px] text-black whitespace-nowrap">{activeCount} Offers · Active</p>} />
        )}
        </SearchFilters>
        <div className="flex flex-1 flex-col min-h-0 w-full">
          <div key={filter} className="fade-in min-h-0 overflow-y-auto no-scrollbar">
            <OrdersTable rows={visible} cols={cols} active={cursor} selected={selected} onToggle={tick} onToggleAll={toggleAll} onOpen={edit} />
            {!visible.length && (
              <p className="fade-in py-[40px] text-center font-normal text-[#8b8b8b] text-[14px]">
                {query ? `No offers match “${query}”` : filter === 'Cancelled' ? 'No offers are turned off' : `No ${filter.toLowerCase()} offers yet`}
              </p>
            )}
          </div>
          <div className="flex-1" />
          <TableFooter noun="offers" openLabel="Edit offer" all={visible.length} total={offers.length} keys={KEYS} />
        </div>
      </main>
      )}
      {deleting && <DeleteOffers offers={deleting} onDelete={() => remove(deleting.map(o => o.id))} onClose={() => setDeleting(null)} />}
      {toast && (
        <Toast key={toast.title + toast.detail} title={toast.title} detail={toast.detail} onClose={() => setToast(null)} />
      )}
    </Stage>
  )
}
