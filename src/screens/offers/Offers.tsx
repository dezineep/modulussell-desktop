// 13 · Offers (Figma 3160:30230): search + Create offer toolbar, type filter chips + "N Offers · Active",
// offers table (Orders table kit: icon · name, Type 170, Valid till 130, Conditions 140, Active toggle 70, chevron),
// footer "Showing 10 of 10 offers" with ↑↓ Move · Space Turn on/off · ↵ Edit offer · N Create offer.
// Create offer (14–14g) lives in CreateOffer.tsx; opening a row (click / ↵) shows the same screen as Edit Offer, filled in.
import SearchFilters from '../../components/ui/SearchFilters'
import { conditionsOf, offersStore, offerType, tillLabel, type Kind, type NewOffer, type Offer } from './data'
import { useMemo, useRef, useState } from 'react'
import { useTableKeys } from '../../components/ui/useTableKeys'
import { SearchField } from '../../components/ui/Field'
import { Stage, useAddIntent } from '../../nav'
import TopBar from '../../components/TopBar'
import EmptyState from '../../components/ui/EmptyState'
import { OffersArt } from '../../components/ui/EmptyArt'
import Button from '../../components/ui/Button'
import Toast from '../../components/ui/Toast'
import { FiltersRow, NoRows, OrdersTable, type Column } from '../orders/OrdersViews'
import TableFooter, { type Hint } from '../../components/ui/TableFooter'
import { usePages } from '../../components/ui/usePages'
import { ICON } from '../orders/assets'
import Toggle from '../../components/ui/Toggle'
import CreateOffer from './CreateOffer'
import DeleteOffers from './DeleteOffers'
import { SelectSwap } from '../../components/ui/SelectMotion'
import SharedBulkBar from '../../components/ui/BulkBar'
import { useSelection } from '../orders/useSelection'
import DateRangeModal, { fmtDate, parseDate } from '../../components/ui/DateRangeModal'

const KIND_ICON: Record<Kind, string> = {
  delivery: '/figma/offer-truck.svg', percent: '/figma/offer-discount.svg', flat: '/figma/offer-rupee.svg', item: '/figma/offer-box.svg',
}


const FILTERS = ['All', 'Free Delivery', '% Discount', 'Flat Discount', 'Free Item', 'Cancelled'] as const
type Filter = (typeof FILTERS)[number]
const FILTER_KIND: Partial<Record<Filter, Kind>> = { 'Free Delivery': 'delivery', '% Discount': 'percent', 'Flat Discount': 'flat', 'Free Item': 'item' }
const matches = (o: Offer, f: Filter) => f === 'All' || (f === 'Cancelled' ? !o.on : o.kind === FILTER_KIND[f])

const Text = ({ children, tone }: { children: string; tone: string }) =>
  <p className={`font-normal leading-[normal] text-body-medium whitespace-nowrap overflow-hidden text-ellipsis ${tone}`}>{children}</p>

const KEYS: Hint[] = [
  { keys: [{ icon: ICON.kUp }, { icon: ICON.kDown }], label: 'Move' },
  { keys: [{ text: 'X' }], label: 'Select' },
  { keys: [{ text: 'F' }], label: 'Turn on/off' },
  { keys: [{ icon: ICON.kEnter }], label: 'Edit offer' },
  { keys: [{ text: 'N' }], label: 'Create offer' },
]

export default function Offers() {
  const offers = offersStore.use(), setOffers = offersStore.set
  const [filter, setFilter] = useState<Filter>('All')
  const [query, setQuery] = useState('')
  const [toast, setToast] = useState<{ title: string; detail: string } | null>(null)
  const [creating, setCreating] = useState(false)
  const [editing, setEditing] = useState<Offer | null>(null)
  const search = useRef<HTMLInputElement>(null)

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return offers.filter(o => matches(o, filter) && (!q || o.name.toLowerCase().includes(q)))
  }, [offers, filter, query])
  const activeCount = offers.filter(o => o.on).length
  const { shown, scroller, paging } = usePages(visible, [filter, query].join('|'))
  const { selected, toggle: tick, toggleAll, togglePage, clear } = useSelection(visible.map(o => o.id), shown.map(o => o.id))
  const [deleting, setDeleting] = useState<Offer[] | null>(null)
  const [validity, setValidity] = useState<Offer[] | null>(null) // ticked offers waiting on the calendar
  const toggleOffer = (id: string) => {
    const o = offers.find(x => x.id === id)
    if (!o) return
    setOffers(l => l.map(x => (x.id === id ? { ...x, on: !x.on } : x)))
    setToast({ title: o.on ? 'Offer turned off' : 'Offer turned on', detail: `${o.name} · ${offerType(o)}` })
  }
  const create = () => setCreating(true)
  const edit = (o: Offer) => setEditing(o)

  const { cursor, setCursor } = useTableKeys({
    rows: shown,
    paging,
    onOpen: o => { setCursor(o.id); edit(o) },
    onToggle: tick,
    onToggleAll: toggleAll,
    onToggleActive: o => { setCursor(o.id); toggleOffer(o.id) },
    onDelete: o => { setCursor(o.id); setDeleting([o]) },
    spaceTogglesActive: true,
    onCreate: create,
    searchRef: search,
    blocked: creating || !!editing || !!deleting || !!validity,
    selectedCount: selected.size,
  })
  const names = (list: Offer[]) => list.length === 1 ? list[0].name : list.map(o => o.name).slice(0, 2).join(', ') + (list.length > 2 ? '…' : '')
  const picked = offers.filter(o => selected.has(o.id))
  // bulk: turn the ticked offers on / off together
  const setOn = (on: boolean) => {
    const changed = picked.filter(o => o.on !== on)
    setOffers(l => l.map(o => (selected.has(o.id) ? { ...o, on } : o)))
    clear()
    setToast({ title: `${changed.length === 1 ? 'Offer' : `${changed.length} offers`} turned ${on ? 'on' : 'off'}`, detail: names(changed) })
  }
  // bulk: one end date for the ticked offers; clearing it means "no end date" (—)
  const setTill = (list: Offer[], d: Date | null) => {
    const ids = new Set(list.map(o => o.id))
    const till = d ? fmtDate(d) : ''
    setOffers(l => l.map(o => (ids.has(o.id) ? { ...o, till } : o)))
    clear()
    setToast({ title: d ? `Valid till ${tillLabel({ till })}` : 'No end date', detail: `${list.length === 1 ? '' : `${list.length} offers · `}${names(list)}` })
  }
  const remove = (ids: string[]) => {
    const gone = offers.filter(o => ids.includes(o.id))
    setOffers(l => l.filter(o => !ids.includes(o.id)))
    setEditing(null); clear()
    setToast({ title: gone.length === 1 ? 'Offer deleted' : `${gone.length} offers deleted`, detail: gone.length === 1 ? gone[0].name : gone.map(o => o.name).slice(0, 2).join(', ') + (gone.length > 2 ? '…' : '') })
  }

  const toggle = (id: string) => {
    toggleOffer(id)
    setCursor(id)
  }
  const published = (o: NewOffer) => {
    const id = 'n' + Date.now()
    setOffers(l => [{ id, ...o, on: true }, ...l])
    setCreating(false); setFilter('All'); setCursor(id)
    setToast({ title: 'Offer published', detail: `${o.name} · ${offerType(o)}` })
  }
  const saved = (o: NewOffer) => {
    if (!editing) return
    const id = editing.id
    setOffers(l => l.map(x => (x.id === id ? { ...x, ...o } : x)))
    setEditing(null); setCursor(id)
    setToast({ title: 'Offer updated', detail: `${o.name} · ${offerType(o)}` })
  }

  useAddIntent('offers', create)

  const cols: Column<Offer>[] = [
    { head: 'Offer', width: 'minmax(0,1fr)', cell: o => (
      <div className="flex flex-1 gap-[12px] items-center min-w-0">
        <img alt="" className="block size-[24px] shrink-0" src={KIND_ICON[o.kind]} />
        <Text tone="text-ink">{o.name}</Text>
      </div>
    ) },
    { head: 'Type', width: '170px', cell: o => <Text tone="text-label">{offerType(o)}</Text> },
    { head: 'Valid till', width: '130px', cell: o => <Text tone="text-ink">{tillLabel(o)}</Text> },
    { head: 'Conditions', width: '140px', cell: o => <Text tone="text-placeholder">{conditionsOf(o) ? `${conditionsOf(o)} ${conditionsOf(o) === 1 ? 'Condition' : 'Conditions'}` : '—'}</Text> },
    { head: 'Active', width: '70px', cell: o => (
      <div onClick={e => e.stopPropagation()} className="relative flex" title="Turn on/off (F)">
        <Toggle on={o.on} onChange={() => toggle(o.id)} />
        {o.id === cursor && selected.size === 0 && (
          <span aria-hidden className="pointer-events-none absolute -right-[4px] -top-[8px] flex h-[16px] min-w-[16px] items-center justify-center rounded-[4px] bg-brand px-[4px] text-caption font-medium leading-none text-inverse">
            F
          </span>
        )}
      </div>
    ) },
  ]

  return (
    <Stage height={1032}>
      {creating || editing ? <CreateOffer key={editing?.id ?? 'new'} editing={editing ?? undefined} onBack={() => { setCreating(false); setEditing(null) }} onPublish={editing ? saved : published}
        onDelete={editing ? () => remove([editing.id]) : undefined} /> : (
      <main className="absolute left-[var(--content-left,298px)] transition-[left] duration-300 ease-[cubic-bezier(.3,.7,.2,1)] right-[16px] top-[16px] bottom-[16px] flex flex-col gap-[16px] pt-[16px] pb-[24px]">
        <TopBar title="Offers" subtitle="Create and manage offers for your customers" />
        {offers.length > 0 && <SearchFilters>
        <div className="flex gap-[12px] items-center w-full">
          <SearchField inputRef={search} value={query} onChange={setQuery} placeholder="Search by offer name" className="w-[440px] min-w-[240px] shrink!" />
          <div className="flex-[1_0_0] min-w-px" />
          <Button size="md" icon="/figma/cust-add.svg" keys="N" onClick={create}>Create offer</Button>
        </div>
        <SelectSwap on={selected.size > 0}>{selected.size ? (
          <SharedBulkBar noun="offer" count={selected.size} onClear={clear} actions={[
            ...(picked.some(o => !o.on) ? [{ label: 'Turn on', icon: '/icons/toggle-on.svg', k: 'O', onClick: () => setOn(true) }] : []),
            ...(picked.some(o => o.on) ? [{ label: 'Turn off', icon: '/icons/toggle-off.svg', k: 'F', onClick: () => setOn(false) }] : []),
            { label: 'Edit validity', icon: '/icons/offer-calendar.svg', k: 'V', onClick: () => setValidity(picked) },
            { label: 'Delete', icon: '/icons/trash.svg', danger: true, k: 'Delete', onClick: () => setDeleting(offers.filter(o => selected.has(o.id))) },
          ]} />
        ) : (
        <FiltersRow options={FILTERS} value={filter} onChange={setFilter}
          right={activeCount > 0 ? <p className="font-medium leading-[normal] text-body-medium text-ink whitespace-nowrap">{activeCount} Offers · Active</p> : undefined} />
        )}</SelectSwap>
        </SearchFilters>}
        {!offers.length ? (
          <EmptyState art={<OffersArt />} title="Give customers a reason to come back" text="Make an offer once. It comes off the bill by itself, at your counter and on BUY.">
            <Button size="md" icon="/figma/cust-add.svg" keys="N" onClick={create}>Create offer</Button>
          </EmptyState>
        ) : <div className="flex flex-1 flex-col min-h-0 w-full">
          <div ref={scroller} className="min-h-0 overflow-y-auto slim-scrollbar edge-bar">
            <OrdersTable rows={shown} cols={cols} active={cursor} selected={selected} onToggle={tick} onToggleAll={togglePage} onOpen={edit} onDelete={o => setDeleting([o])} />
            {!visible.length && (
              <NoRows>
                {query ? `No offers match “${query}”` : filter === 'Cancelled' ? 'No offers are turned off' : `No ${filter.toLowerCase()} offers yet`}
              </NoRows>
            )}
          </div>
          <div className="flex-1" />
          <TableFooter noun="offers" paging={paging} total={offers.length} keys={KEYS} />
        </div>}
      </main>
      )}
      {validity && (() => {
        const first = parseDate(validity[0].till)
        const same = validity.every(o => o.till === validity[0].till)
        return <DateRangeModal single title={validity.length === 1 ? 'Valid till' : `Valid till · ${validity.length} offers`}
          value={first && same ? { start: first, end: first } : null}
          onApply={r => { setTill(validity, r ? r.start : null); setValidity(null) }} onClose={() => setValidity(null)} />
      })()}
      {deleting && <DeleteOffers offers={deleting} onDelete={() => remove(deleting.map(o => o.id))} onClose={() => setDeleting(null)} />}
      {toast && (
        <Toast key={toast.title + toast.detail} title={toast.title} detail={toast.detail} onClose={() => setToast(null)} />
      )}
    </Stage>
  )
}
