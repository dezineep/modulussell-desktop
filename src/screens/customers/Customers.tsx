// 18 · Customers (Figma 3163:31462): search + New Customer, type/dues filters, sort, customers table, pagination + N shortcut.
import { melt } from '../../components/ui/fade'
import SortMenu from '../../components/ui/SortMenu'
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { useTableKeys } from '../../components/ui/useTableKeys'
import TableFooter, { type Hint } from '../../components/ui/TableFooter'
import { usePages } from '../../components/ui/usePages'
import { SearchField } from '../../components/ui/Field'
import Toast from '../../components/ui/Toast'
import EmptyState from '../../components/ui/EmptyState'
import { CustomersArt } from '../../components/ui/EmptyArt'
import Button from '../../components/ui/Button'
import { Stage, StagePortal, useAddIntent } from '../../nav'
import {
  FiltersRow,
  NoRows,
  OrdersPage,
  OrdersTable,
  PlainCell,
  TwoLine,
  WithLead,
  type Column,
} from '../orders/OrdersViews'
import { useSelection } from '../orders/useSelection'
import { ICON } from '../orders/assets'
import { addCustomer, deleteCustomers, recordCustomerPayment, useCustomersState } from './customersState'
import SharedBulkBar from '../../components/ui/BulkBar'
import BulkActions, { type BulkKind } from './BulkActions'
import { customersOpen } from './openFilter'
import { firstName } from './data'
import { IMG, inr, type Customer } from './data'
import { BuysOnChips, TypeChip, reminderSent } from './parts'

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
          ? c.buysOn.includes('BUY')
          : c.type === f

/** Figma cells: Customer fill · Type 130 · Buys on 136 · Last order 150 · Orders 80 · Purchased 120 · Credit due 144. */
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
  { skip: 'tablet', head: 'Type', width: '130px', cell: c => <TypeChip type={c.type} /> },
  { skip: 'tall', head: 'Buys on', width: '136px', cell: c => <BuysOnChips on={c.buysOn} /> },
  { skip: 'tall', head: 'Last order', width: '150px', cell: c => <PlainCell>{c.lastOrder}</PlainCell> },
  { head: 'Orders', width: '80px', end: true, cell: c => <PlainCell>{c.orders}</PlainCell> },
  {
    head: 'Purchased',
    width: '120px',
    end: true,
    cell: c => <p className="font-medium leading-[normal] text-body-medium text-ink whitespace-nowrap">{c.purchased ? inr(c.purchased) : '—'}</p>,
  },
  {
    head: 'Credit due',
    width: '144px',
    end: true,
    cell: c =>
      c.due ? (
        <div className="flex flex-col items-end gap-[4px] whitespace-nowrap">
          <p className={`font-medium leading-[normal] text-body-medium ${c.due.overdue ? 'text-danger-570' : 'text-ink'}`}>
            {inr(c.due.amount)}
          </p>
          <p className={`text-body-small leading-[normal] ${c.due.overdue ? 'text-danger-570' : 'text-placeholder'}`}>
            {c.due.note}
          </p>
        </div>
      ) : (
        <p className="text-body-medium text-placeholder">—</p>
      ),
  },
]

const KEYS: Hint[] = [
  { keys: [{ icon: ICON.kUp }, { icon: ICON.kDown }], label: 'Move' },
  { keys: [{ text: 'X' }], label: 'Select' },
  { keys: [{ icon: ICON.kEnter }], label: 'Open customer' },
  { keys: [{ text: 'Alt' }, { text: '1–6' }], label: 'Filter' },
  { keys: [{ text: 'N' }], label: 'New customer' },
  { keys: [{ text: '/' }], label: 'Search' },
]

export default function Customers() {
  const { customers, totalCount } = useCustomersState()
  const [filter, setFilter] = useState<FilterId>(() => customersOpen.peek() ?? 'All')
  useEffect(() => customersOpen.clear(), [])
  const [q, setQ] = useState('')
  const [sort, setSort] = useState<SortId>('default')
  const [openId, setOpenId] = useState<string | null>(null)
  const [addOpen, setAddOpen] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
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

  const { shown, scroller, paging } = usePages(visible, [filter, q, sort].join('|'))
  const { selected, toggle, toggleAll, togglePage, clear } = useSelection(visible.map(c => c.id), shown.map(c => c.id))
  const [bulk, setBulk] = useState<BulkKind | null>(null)
  const [rowDelete, setRowDelete] = useState<Customer | null>(null)
  const picked = customers.filter(c => selected.has(c.id))
  const openCustomer = useMemo(() => customers.find(c => c.id === openId) ?? null, [customers, openId])

  const { cursor, setCursor } = useTableKeys({
    rows: shown,
    paging,
    onOpen: c => setOpenId(c.id),
    onToggle: toggle,
    onToggleAll: toggleAll,
    onDelete: c => { setCursor(c.id); setRowDelete(c) },
    onCreate: () => setAddOpen(true),
    searchRef: search,
    blocked: !!openId || addOpen || !!bulk || !!rowDelete,
    selectedCount: selected.size,
    onExtraKey: e => {
      const d = /^(Digit|Numpad)[1-6]$/.test(e.code) ? Number(e.code.slice(-1)) : 0
      if (e.altKey && !e.ctrlKey && !e.metaKey && d) {
        e.preventDefault()
        melt(() => setFilter(FILTER_IDS[d - 1]))
        return true
      }
    },
  })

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
      <Button size="md" icon={IMG.add} keys="Alt U" onClick={() => setAddOpen(true)}>New Customer</Button>
    </div>
  )

  const filters = (
    <FiltersRow
      options={filterOptions}
      value={filter}
      onChange={setFilter}
      right={
        <div className="flex items-center gap-[16px]">
          <p className="font-medium leading-[normal] text-body-medium text-ink whitespace-nowrap">
            {totalCount} Customers
          </p>
          <SortMenu value={sort} names={SORT_LABELS} onChange={setSort} />
        </div>
      }
    />
  )

  return (
    <Stage height={1032}>
      {openCustomer ? (
        <Suspense fallback={null}>
          <CustomerDetails key={openCustomer.id} customer={openCustomer} onClose={() => setOpenId(null)} onToast={msg => setToast(msg)} />
        </Suspense>
      ) : <OrdersPage
        title="Customer"
        scroller={scroller}
        subtitle="View your customer list"
        toolbar={customers.length > 0 && toolbar}
        selecting={selected.size > 0}
        bar={selected.size ? (
          <SharedBulkBar noun="customer" count={selected.size} onClear={clear} actions={[
            { label: 'Send reminder', icon: IMG.whatsapp, onClick: () => setBulk('remind'), k: 'R' },
            { label: 'Record payment', icon: IMG.rupeeAdd, onClick: () => setBulk('pay'), k: 'P' },
            { label: 'Delete', icon: '/icons/trash.svg', danger: true, onClick: () => setBulk('delete'), k: 'Delete' },
          ]} />
        ) : customers.length > 0 && filters}
        footer={customers.length > 0 && <TableFooter noun="customers" paging={paging} total={totalCount} keys={KEYS} />}
      >
        {!customers.length ? (
          <EmptyState art={<CustomersArt />} title="Know every customer by name" text="Save a name and phone number to see what they buy, sell on credit and send reminders on WhatsApp." note="Customers you add on a bill show up here too.">
            <Button size="md" icon={IMG.add} keys="Alt U" onClick={() => setAddOpen(true)}>New Customer</Button>
          </EmptyState>
        ) : <div>
          <OrdersTable
            rows={shown}
            cols={COLS}
            selected={selected}
            active={cursor}
            onToggle={toggle}
            onToggleAll={togglePage}
            onOpen={c => {
              setCursor(c.id)
              setOpenId(c.id)
            }}
            onDelete={c => setRowDelete(c)}
          />
          {!visible.length && (
            <NoRows>
              {q ? `No customers match “${q}”` : 'No customers match'}
            </NoRows>
          )}
        </div>}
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

      {(bulk || rowDelete) && (
        <BulkActions
          kind={rowDelete ? 'delete' : bulk!}
          customers={rowDelete ? [rowDelete] : picked}
          onClose={() => { setBulk(null); setRowDelete(null) }}
          onRemind={l => { setToast(reminderSent(l)); clear() }}
          onPay={(p, method) => {
            const date = new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
            p.forEach(({ c, amount }) => recordCustomerPayment(c.id, { amount, method, date }))
            setToast(`${inr(p.reduce((s, x) => s + x.amount, 0))} recorded from ${p.length === 1 ? firstName(p[0].c.name) : `${p.length} customers`} · ${method}`); clear()
          }}
          onDelete={l => { deleteCustomers(l.map(c => c.id)); setToast(`${l.length} customer${l.length === 1 ? '' : 's'} deleted`); if (!rowDelete) clear(); setRowDelete(null) }}
        />
      )}
      {toast && <Toast title={toast} onClose={() => setToast(null)} />}
    </Stage>
  )
}
