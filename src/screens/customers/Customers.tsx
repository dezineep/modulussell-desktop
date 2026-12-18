// 18 · Customers (Figma 3163:31462): search + New Customer, type filters, customers table, footer with pagination
// and keyboard hints. A row opens the customer details pop-up (18b Insights / 18c Orders / 18d Business).
// The page shell, filter chips, table and footer are the Orders page blocks (orders/OrdersViews).
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { SearchField } from '../../components/ui/Field'
import { Stage, StagePortal } from '../../nav'
import Sidebar from '../../components/Sidebar'
import { FiltersRow, OrdersPage, OrdersTable, PlainCell, TableFooter, TwoLine, WithLead, type Column, type Hint } from '../orders/OrdersViews'
import { useSelection } from '../orders/useSelection'
import { ICON } from '../orders/assets'
import { CUSTOMERS, IMG, TOTAL_CUSTOMERS, inr, type Customer } from './data'
import { TypeChip } from './parts'

const CustomerDetails = lazy(() => import('./CustomerDetails'))

const FILTERS = ['All', 'Individual', 'Business', 'Inactive', 'Online Customers'] as const
type Filter = (typeof FILTERS)[number]

const matches = (c: Customer, f: Filter) =>
  f === 'All' ? true : f === 'Inactive' ? !!c.inactive : f === 'Online Customers' ? !!c.online : c.type === f

/** Figma cells: Customer fill · Type 130 · Last order 150 · Orders 80 · Purchased 120. */
const COLS: Column<Customer>[] = [
  { head: 'Customer', width: 'minmax(0,1fr)', cell: c => (
    <WithLead lead={<span className="flex items-center justify-center px-[4px] py-[8px] shrink-0"><img alt="" className="block size-[24px]" src={c.avatar} /></span>}>
      <TwoLine main={c.name} sub={c.phone} />
    </WithLead>
  ) },
  { head: 'Type', width: '130px', cell: c => <TypeChip type={c.type} /> },
  { head: 'Last order', width: '150px', cell: c => <PlainCell>{c.lastOrder}</PlainCell> },
  { head: 'Orders', width: '80px', end: true, cell: c => <PlainCell>{c.orders}</PlainCell> },
  { head: 'Purchased', width: '120px', end: true, cell: c => <p className="font-medium leading-[normal] text-[14px] text-black whitespace-nowrap">{inr(c.purchased)}</p> },
]

const KEYS: Hint[] = [
  { keys: [{ icon: ICON.kUp }, { icon: ICON.kDown }], label: 'Move' },
  { keys: [{ icon: ICON.kEnter }], label: 'Open customer' },
  { keys: [{ text: 'N' }], label: 'New customer' },
  { keys: [{ text: '/' }], label: 'Search' },
]

export default function Customers() {
  const [filter, setFilter] = useState<Filter>('All')
  const [q, setQ] = useState('')
  const [open, setOpen] = useState<Customer | null>(null)
  const [cursor, setCursor] = useState<string | undefined>()
  const search = useRef<HTMLInputElement>(null)

  const visible = useMemo(() => {
    const t = q.trim().toLowerCase(), digits = t.replace(/\D/g, '')
    return CUSTOMERS.filter(c => matches(c, filter) && (!t || c.name.toLowerCase().includes(t) || (!!digits && c.phone.replace(/\D/g, '').includes(digits))))
  }, [filter, q])
  const { selected, toggle, toggleAll } = useSelection(visible.map(c => c.id))

  // ↑ ↓ move, ↵ open, / search (Figma footer hints)
  const ref = useRef({ visible, cursor, open })
  ref.current = { visible, cursor, open }
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const { visible: rows, cursor: cur, open: o } = ref.current
      if (o || e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        if (e.key === 'Escape' && e.target === search.current) search.current?.blur()
        return
      }
      if (e.key === '/') { e.preventDefault(); search.current?.focus() }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault()
        const i = rows.findIndex(r => r.id === cur)
        const n = e.key === 'ArrowDown' ? Math.min(rows.length - 1, i + 1) : Math.max(0, i - 1)
        setCursor(rows[n]?.id)
        requestAnimationFrame(() => document.querySelector('[data-active]')?.scrollIntoView({ block: 'nearest' }))
      }
      if (e.key === 'Enter') { const r = rows.find(x => x.id === cur); if (r) setOpen(r) }
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [])

  const toolbar = (
    <div className="flex gap-[12px] items-center w-full">
      <SearchField inputRef={search} value={q} onChange={setQ} placeholder="Search customer name or Phone No." className="w-[535px]" />
      <div className="flex-1" />
      <button className="press bg-[#261f8e] hover:bg-[#1e1873] transition-colors flex gap-[4px] items-center px-[20px] py-[10px] rounded-[40px] shrink-0">
        <img alt="" className="block size-[20px]" src={IMG.add} />
        <span className="font-medium leading-[1.2] text-[16px] text-white tracking-[-0.8px] whitespace-nowrap">New Customer</span>
      </button>
    </div>
  )

  const filters = (
    <FiltersRow options={FILTERS} value={filter} onChange={setFilter} right={
      <>
        <p className="font-medium leading-[normal] text-[14px] text-black whitespace-nowrap">{TOTAL_CUSTOMERS} Customers</p>
        <button className="flex gap-[4px] items-center shrink-0">
          <img alt="" className="block size-[18px]" src={IMG.sort} />
          <span className="font-medium leading-[1.1] text-[#261f8e] text-[14px] tracking-[-0.42px] whitespace-nowrap">Sort By</span>
        </button>
      </>
    } />
  )

  return (
    <Stage height={1032}>
      <Sidebar />
      <OrdersPage title="Customer" subtitle="View your customer list" calculator={false} toolbar={toolbar} bar={filters}
        footer={<TableFooter noun="customers" openLabel="Open customer" total={TOTAL_CUSTOMERS} lastPage={38} keys={KEYS} />}>
        <div key={filter} className="fade-in">
          <OrdersTable rows={visible} cols={COLS} selected={selected} active={cursor} onToggle={toggle} onToggleAll={toggleAll}
            onOpen={c => { setCursor(c.id); setOpen(c) }} />
          {!visible.length && <p className="fade-in py-[40px] text-center font-normal text-[#8b8b8b] text-[14px]">No customers match “{q}”</p>}
        </div>
      </OrdersPage>
      {open && (
        // portal so the overlay also dims the sidebar
        <StagePortal>
          <Suspense fallback={null}>
            <CustomerDetails customer={open} onClose={() => setOpen(null)} />
          </Suspense>
        </StagePortal>
      )}
    </Stage>
  )
}
