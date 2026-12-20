// 18 · Customers (Figma 3163:31462): search + New Customer, type/dues filters, sort, customers table, pagination + N shortcut.
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { SearchField } from '../../components/ui/Field'
import Toast from '../../components/ui/Toast'
import { NavyKeys } from '../../components/ui/Kbd'
import { Stage, StagePortal, useAddIntent } from '../../nav'
import Sidebar from '../../components/Sidebar'
import {
  FiltersRow,
  OrdersPage,
  OrdersTable,
  PlainCell,
  TableFooter,
  TwoLine,
  WithLead,
  type Column,
  type Hint,
} from '../orders/OrdersViews'
import { useSelection } from '../orders/useSelection'
import { ICON } from '../orders/assets'
import { addCustomer, deleteCustomers, recordCustomerPayment, useCustomersState } from './customersState'
import SharedBulkBar from '../../components/ui/BulkBar'
import BulkActions, { type BulkKind } from './BulkActions'
import { firstName } from './data'
import { IMG, inr, type Customer } from './data'
import { TypeChip } from './parts'

const CustomerDetails = lazy(() => import('./CustomerDetails'))
const AddCustomerModal = lazy(() => import('./AddCustomerModal'))

type FilterId = 'All' | 'Individual' | 'Business' | 'With dues' | 'Inactive' | 'Online Customers'
const FILTER_IDS: FilterId[] = ['All', 'Individual', 'Business', 'With dues', 'Inactive', 'Online Customers']
type SortId = 'default' | 'name' | 'orders' | 'purchased' | 'due'

const SORT_LABELS: Record<SortId, string> = {
  default: 'Sort By',
  name: 'Name (A–Z)',
  orders: 'Most Orders',
  purchased: 'Highest Purchased',
  due: 'Highest Due',
}

const matches = (c: Customer, f: FilterId) =>
  f === 'All'
    ? true
    : f === 'With dues'
      ? !!c.due
      : f === 'Inactive'
        ? !!c.inactive
        : f === 'Online Customers'
          ? !!c.online
          : c.type === f

/** Figma cells: Customer fill · Type 130 · Last order 150 · Orders 80 · Purchased 120 · Credit due 144. */
const COLS: Column<Customer>[] = [
  {
    head: 'Customer',
    width: 'minmax(0,1fr)',
    cell: c => (
      <WithLead
        lead={
          <span className="flex items-center justify-center px-[4px] py-[8px] shrink-0">
            <img alt="" className="block size-[24px]" src={c.avatar} />
          </span>
        }
      >
        <TwoLine main={c.name} sub={c.phone} />
      </WithLead>
    ),
  },
  { head: 'Type', width: '130px', cell: c => <TypeChip type={c.type} /> },
  { head: 'Last order', width: '150px', cell: c => <PlainCell>{c.lastOrder}</PlainCell> },
  { head: 'Orders', width: '80px', end: true, cell: c => <PlainCell>{c.orders}</PlainCell> },
  {
    head: 'Purchased',
    width: '120px',
    end: true,
    cell: c => <p className="font-medium leading-[normal] text-[14px] text-black whitespace-nowrap">{inr(c.purchased)}</p>,
  },
  {
    head: 'Credit due',
    width: '144px',
    end: true,
    cell: c =>
      c.due ? (
        <div className="flex flex-col items-end gap-[4px] whitespace-nowrap">
          <p className={`font-medium leading-[normal] text-[14px] ${c.due.overdue ? 'text-[#d92d20]' : 'text-black'}`}>
            {inr(c.due.amount)}
          </p>
          <p className={`text-[12px] leading-[normal] ${c.due.overdue ? 'text-[#d92d20]' : 'text-[#8c8c8c]'}`}>
            {c.due.note}
          </p>
        </div>
      ) : (
        <p className="text-[14px] text-[#8c8c8c]">—</p>
      ),
  },
]

const KEYS: Hint[] = [
  { keys: [{ icon: ICON.kUp }, { icon: ICON.kDown }], label: 'Move' },
  { keys: [{ icon: ICON.kEnter }], label: 'Open customer' },
  { keys: [{ text: 'Alt' }, { text: '1–6' }], label: 'Filter' },
  { keys: [{ text: 'N' }], label: 'New customer' },
  { keys: [{ text: '/' }], label: 'Search' },
]

export default function Customers() {
  const { customers, totalCount } = useCustomersState()
  const [filter, setFilter] = useState<FilterId>('All')
  const [q, setQ] = useState('')
  const [sort, setSort] = useState<SortId>('default')
  const [sortOpen, setSortOpen] = useState(false)
  const [openId, setOpenId] = useState<string | null>(null)
  const [addOpen, setAddOpen] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const [cursor, setCursor] = useState<string | undefined>()
  const search = useRef<HTMLInputElement>(null)

  useAddIntent('customers', () => setAddOpen(true))

  const duesCount = useMemo(() => customers.filter(c => !!c.due).length, [customers])
  const filterOptions = useMemo(
    () =>
      [
        'All',
        'Individual',
        'Business',
        { id: 'With dues' as const, label: duesCount > 0 ? `With dues · ${duesCount}` : 'With dues' },
        'Inactive',
        'Online Customers',
      ] as const,
    [duesCount],
  )

  const visible = useMemo(() => {
    const t = q.trim().toLowerCase()
    const digits = t.replace(/\D/g, '')
    const list = customers.filter(
      c =>
        matches(c, filter) &&
        (!t || c.name.toLowerCase().includes(t) || (!!digits && c.phone.replace(/\D/g, '').includes(digits))),
    )
    if (sort === 'name') return [...list].sort((a, b) => a.name.localeCompare(b.name))
    if (sort === 'orders') return [...list].sort((a, b) => b.orders - a.orders)
    if (sort === 'purchased') return [...list].sort((a, b) => b.purchased - a.purchased)
    if (sort === 'due') return [...list].sort((a, b) => (b.due?.amount ?? 0) - (a.due?.amount ?? 0))
    return list
  }, [customers, filter, q, sort])

  const { selected, toggle, toggleAll, clear } = useSelection(visible.map(c => c.id))
  const [bulk, setBulk] = useState<BulkKind | null>(null)
  const picked = customers.filter(c => selected.has(c.id))
  const openCustomer = useMemo(() => customers.find(c => c.id === openId) ?? null, [customers, openId])

  // ↑ ↓ move, ↵ open, X / Space tick the row, Ctrl A tick all, N new customer, / search
  const ref = useRef({ visible, cursor, openId, addOpen, toggle, toggleAll })
  ref.current = { visible, cursor, openId, addOpen, toggle, toggleAll }
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const { visible: rows, cursor: cur, openId: o, addOpen: a, toggle: tick, toggleAll: tickAll } = ref.current
      // Alt 1–6 pick a filter chip (All … Online Customers), even from the search box; physical key so Mac ⌥ works
      const d = /^(Digit|Numpad)[1-6]$/.test(e.code) ? Number(e.code.slice(-1)) : 0
      if (e.altKey && !e.ctrlKey && !e.metaKey && d && !o && !a && !document.querySelector('[aria-modal], [data-overlay]')) {
        e.preventDefault(); setFilter(FILTER_IDS[d - 1]); return
      }
      if (o || a || e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        if (e.key === 'Escape' && e.target === search.current) search.current?.blur()
        // from the search box, ↓ or Enter drops into the list (first row), like Products
        if (!o && !a && e.target === search.current && (e.key === 'ArrowDown' || e.key === 'Enter') && rows.length) {
          e.preventDefault(); search.current?.blur(); setCursor(rows[0].id)
        }
        return
      }
      if (e.key === '/') {
        e.preventDefault()
        search.current?.focus()
      }
      if (document.querySelector('[aria-modal], [data-overlay]')) return
      if (e.ctrlKey && !e.altKey && !e.metaKey && e.key.toLowerCase() === 'a') { e.preventDefault(); tickAll(); return }
      if ((e.key.toLowerCase() === 'x' || e.key === ' ') && !e.ctrlKey && !e.altKey && !e.metaKey && cur) {
        e.preventDefault(); tick(cur); return
      }
      if (e.key.toLowerCase() === 'n' && !e.ctrlKey && !e.altKey && !e.metaKey) {
        e.preventDefault()
        setAddOpen(true)
      }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault()
        const i = rows.findIndex(r => r.id === cur)
        const n = e.key === 'ArrowDown' ? Math.min(rows.length - 1, i + 1) : Math.max(0, i - 1)
        setCursor(rows[n]?.id)
        requestAnimationFrame(() => document.querySelector('[data-active]')?.scrollIntoView({ block: 'nearest' }))
      }
      if (e.key === 'Enter') {
        const r = rows.find(x => x.id === cur)
        if (r) setOpenId(r.id)
      }
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [])

  const toolbar = (
    <div className="flex gap-[12px] items-center w-full">
      <SearchField
        inputRef={search}
        value={q}
        onChange={setQ}
        placeholder="Search customer name or Phone No."
        className="w-[535px]"
      />
      <div className="flex-1" />
      <button
        type="button"
        onClick={() => setAddOpen(true)}
        className="press bg-[#261f8e] hover:bg-[#1e1873] transition-colors flex gap-[4px] items-center px-[20px] py-[10px] rounded-[40px] shrink-0 cursor-pointer"
      >
        <img alt="" className="block size-[20px]" src={IMG.add} />
        <span className="font-medium leading-[1.2] text-[16px] text-white tracking-[-0.4px] whitespace-nowrap">
          New Customer
        </span>
        <span className="ml-[4px] flex gap-[4px]"><NavyKeys k="Alt" /><NavyKeys k="U" /></span>
      </button>
    </div>
  )

  const filters = (
    <FiltersRow
      options={filterOptions}
      value={filter}
      onChange={setFilter}
      right={
        <div className="flex items-center gap-[16px] relative">
          <p className="font-medium leading-[normal] text-[14px] text-black whitespace-nowrap">
            {totalCount} Customers
          </p>
          <button
            type="button"
            onClick={() => setSortOpen(o => !o)}
            className="flex gap-[4px] items-center shrink-0 cursor-pointer hover:underline"
          >
            <img alt="" className="block size-[18px]" src={IMG.sort} />
            <span className="font-medium leading-[1.1] text-[#261f8e] text-[14px] tracking-[-0.42px] whitespace-nowrap">
              {SORT_LABELS[sort]}
            </span>
          </button>
          {sortOpen && (
            <div className="absolute right-0 top-[calc(100%+6px)] z-30 bg-white border border-[#e4e4e4] rounded-[14px] py-[6px] min-w-[176px] shadow-[0_12px_32px_rgba(0,0,0,0.12)] pop-in">
              {(Object.keys(SORT_LABELS) as SortId[]).map(s => (
                <button
                  key={s}
                  type="button"
                  onClick={() => {
                    setSort(s)
                    setSortOpen(false)
                  }}
                  className={`w-full px-[14px] py-[8px] text-left text-[13px] cursor-pointer hover:bg-[#f4f4fa] ${
                    sort === s ? 'font-semibold text-[#261f8e]' : 'font-normal text-[#2b2b2b]'
                  }`}
                >
                  {s === 'default' ? 'Default order' : SORT_LABELS[s]}
                </button>
              ))}
            </div>
          )}
        </div>
      }
    />
  )

  return (
    <Stage height={1032}>
      <Sidebar />
      {openCustomer ? (
        <Suspense fallback={null}>
          <CustomerDetails key={openCustomer.id} customer={openCustomer} onClose={() => setOpenId(null)} onToast={msg => setToast(msg)} />
        </Suspense>
      ) : <OrdersPage
        title="Customer"
        subtitle="View your customer list"
        calculator={false}
        toolbar={toolbar}
        bar={selected.size ? (
          <SharedBulkBar noun="customer" count={selected.size} onClear={clear} actions={[
            { label: 'Send reminder', icon: IMG.whatsapp, onClick: () => setBulk('remind'), k: 'R' },
            { label: 'Record payment', icon: IMG.rupeeAdd, onClick: () => setBulk('pay'), k: 'P' },
            { label: 'Delete', icon: '/icons/trash.svg', danger: true, onClick: () => setBulk('delete'), k: 'Delete' },
          ]} />
        ) : filters}
        footer={<TableFooter noun="customers" openLabel="Open customer" total={totalCount} lastPage={38} keys={KEYS} />}
      >
        <div key={filter + sort} className="fade-in">
          <OrdersTable
            rows={visible}
            cols={COLS}
            selected={selected}
            active={cursor}
            onToggle={toggle}
            onToggleAll={toggleAll}
            onOpen={c => {
              setCursor(c.id)
              setOpenId(c.id)
            }}
          />
          {!visible.length && (
            <p className="fade-in py-[40px] text-center font-normal text-[#8b8b8b] text-[14px]">
              No customers match “{q}”
            </p>
          )}
        </div>
      </OrdersPage>}


      {addOpen && (
        <StagePortal>
          <Suspense fallback={null}>
            <AddCustomerModal
              onClose={() => setAddOpen(false)}
              onSave={input => {
                const created = addCustomer(input)
                setAddOpen(false)
                setCursor(created.id)
                setToast(`Customer added · ${created.name}`)
              }}
            />
          </Suspense>
        </StagePortal>
      )}

      {bulk && (
        <BulkActions kind={bulk} customers={picked} onClose={() => setBulk(null)}
          onRemind={l => { setToast(`WhatsApp reminder sent to ${l.length === 1 ? firstName(l[0].name) : `${l.length} customers`}`); clear() }}
          onPay={(p, method) => {
            const date = new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
            p.forEach(({ c, amount }) => recordCustomerPayment(c.id, { amount, method, date }))
            setToast(`${inr(p.reduce((s, x) => s + x.amount, 0))} recorded from ${p.length === 1 ? firstName(p[0].c.name) : `${p.length} customers`} · ${method}`); clear()
          }}
          onDelete={l => { deleteCustomers(l.map(c => c.id)); setToast(`${l.length} customer${l.length === 1 ? '' : 's'} deleted`); clear() }} />
      )}
      {toast && <Toast title={toast} onClose={() => setToast(null)} />}
    </Stage>
  )
}
