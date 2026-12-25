// 24 · Vendors (Figma section 5750:148296): list, empty state (24 Empty), bulk selection (24b), add/delete pop-ups (24a/24c), vendor details (24d–24i).
import { melt } from '../../components/ui/fade'
import SortMenu from '../../components/ui/SortMenu'
import { downloadSheet } from '../../data/download'
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import Button from '../../components/ui/Button'
import EmptyState from '../../components/ui/EmptyState'
import { VendorsArt } from '../../components/ui/EmptyArt'
import SharedBulkBar from '../../components/ui/BulkBar'
import { SearchField } from '../../components/ui/Field'
import Toast from '../../components/ui/Toast'
import { useTableKeys } from '../../components/ui/useTableKeys'
import TableFooter, { type Hint } from '../../components/ui/TableFooter'
import { usePages } from '../../components/ui/usePages'
import { Stage, StagePortal, useAddIntent } from '../../nav'
import { ICON } from '../orders/assets'
import {
  FiltersRow,
  OrdersPage,
  OrdersTable,
  PlainCell,
  TwoLine,
  type Column,
} from '../orders/OrdersViews'
import { useSelection } from '../orders/useSelection'
import { VIMG, inr, type Vendor } from './data'
import { addVendor, clearVendorToOpen, deleteVendors, useVendorsState, vendorToOpen } from './vendorsState'

const AddVendorModal = lazy(() => import('./AddVendorModal'))
const DeleteVendorsModal = lazy(() => import('./DeleteVendorsModal'))
const VendorDetails = lazy(() => import('./VendorDetails'))

type FilterId = 'All' | 'Low stock' | 'Order pending' | 'Bought this month'
const FILTER_IDS: FilterId[] = ['All', 'Low stock', 'Order pending', 'Bought this month']
type SortId = 'default' | 'name' | 'products' | 'lowStock' | 'bought'

const SORT_LABELS: Record<SortId, string> = {
  default: 'Sort By',
  name: 'Name (A–Z)',
  products: 'Most Products',
  lowStock: 'Low Stock First',
  bought: 'Highest Bought',
}

const pendingPoOf = (v: Vendor) => v.purchaseOrders.find(po => po.status === 'pending')

const matchesFilter = (v: Vendor, f: FilterId) =>
  f === 'All'
    ? true
    : f === 'Low stock'
      ? v.lowStockCount > 0
      : f === 'Order pending'
        ? !!pendingPoOf(v)
        : v.bought30Days > 0

const COLS: Column<Vendor>[] = [
  {
    head: 'Vendor',
    width: 'minmax(0,1fr)',
    cell: v => <TwoLine main={v.name} sub={`${v.area} · ${v.phone}`} />,
  },
  {
    skip: 'tall',
    head: 'Products',
    width: '130px',
    cell: v => (
      <span className="inline-flex items-center px-[8px] py-[4px] rounded-[25px] bg-brand-soft text-brand text-body-small font-medium leading-[1.1] tracking-[-0.12px] whitespace-nowrap">
        {v.productsCount ? <>{v.productsCount} {v.productsCount === 1 ? 'product' : 'products'}</> : '—'}
      </span>
    ),
  },
  {
    skip: 'tall',
    head: 'Last bought',
    width: '150px',
    cell: v => <PlainCell>{v.lastBought}</PlainCell>,
  },
  {
    head: 'Low stock',
    width: '80px',
    end: true,
    cell: v =>
      v.lowStockCount > 0 ? (
        <p className="font-normal leading-[normal] text-danger-600 text-body-medium whitespace-nowrap">
          {v.lowStockCount} {v.lowStockCount === 1 ? 'item' : 'items'}
        </p>
      ) : (
        <PlainCell>—</PlainCell>
      ),
  },
  {
    head: 'Bought · 30 days',
    width: '120px',
    end: true,
    cell: v => (
      <p className="font-medium leading-[normal] text-body-medium text-ink whitespace-nowrap">
        {v.bought30Days ? inr(v.bought30Days) : '—'}
      </p>
    ),
  },
  {
    head: 'Purchase order',
    width: '144px',
    end: true,
    cell: v => {
      const po = pendingPoOf(v)
      return po ? (
        <div className="flex flex-col items-end gap-[4px] leading-[normal] whitespace-nowrap">
          <p className="font-medium text-warning-610 text-body-medium">Order pending</p>
          <p className="font-medium text-placeholder text-body-small">
            {po.id} · {po.dueShort}
          </p>
        </div>
      ) : (
        <p className="font-medium leading-[normal] text-body-medium text-ink whitespace-nowrap">—</p>
      )
    },
  },
]

const KEYS: Hint[] = [
  { keys: [{ icon: ICON.kUp }, { icon: ICON.kDown }], label: 'Move' },
  { keys: [{ text: 'X' }], label: 'Select' },
  { keys: [{ icon: ICON.kEnter }], label: 'Open vendor' },
  { keys: [{ text: 'Alt' }, { text: '1–4' }], label: 'Filter' },
  { keys: [{ text: 'N' }], label: 'Add vendor' },
  { keys: [{ text: '/' }], label: 'Search' },
]

const downloadVendorsExcel = (list: Vendor[]) =>
  downloadSheet('vendors', ['Vendor', 'Area', 'Phone', 'Products', 'Last bought', 'Low stock', 'Bought 30 days', 'Purchase order'], list.map(v => {
    const po = pendingPoOf(v)
    return [v.name, v.area, v.phone, v.productsCount, v.lastBought, v.lowStockCount > 0 ? `${v.lowStockCount} items` : '-', inr(v.bought30Days), po ? `${po.id} (${po.dueShort})` : '-']
  }))

export default function Vendors() {
  const { vendors } = useVendorsState()
  const [filter, setFilter] = useState<FilterId>('All')
  const [q, setQ] = useState('')
  const [sort, setSort] = useState<SortId>('default')
  const [openId, setOpenId] = useState<string | null>(vendorToOpen) // Product overview › View vendor
  useEffect(() => clearVendorToOpen(), [])
  const [addOpen, setAddOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [rowDelete, setRowDelete] = useState<Vendor | null>(null)
  const [toast, setToast] = useState<{ title: string; detail?: string } | null>(null)
  const search = useRef<HTMLInputElement>(null)

  useAddIntent('vendors', () => setAddOpen(true))

  const totalLowStockItems = useMemo(
    () => vendors.reduce((sum, v) => sum + v.lowStockCount, 0),
    [vendors],
  )
  const pendingCount = useMemo(
    () => vendors.filter(v => !!pendingPoOf(v)).length,
    [vendors],
  )

  const filterOptions = useMemo(
    () =>
      [
        'All',
        { id: 'Low stock' as const, label: totalLowStockItems > 0 ? `Low stock · ${totalLowStockItems}` : 'Low stock' },
        { id: 'Order pending' as const, label: pendingCount > 0 ? `Order pending · ${pendingCount}` : 'Order pending' },
        'Bought this month',
      ] as const,
    [totalLowStockItems, pendingCount],
  )

  const visible = useMemo(() => {
    const t = q.trim().toLowerCase()
    const digits = t.replace(/\D/g, '')
    const list = vendors.filter(
      v =>
        matchesFilter(v, filter) &&
        (!t ||
          v.name.toLowerCase().includes(t) ||
          v.area.toLowerCase().includes(t) ||
          (!!digits && v.phone.replace(/\D/g, '').includes(digits))),
    )
    if (sort === 'name') return [...list].sort((a, b) => a.name.localeCompare(b.name))
    if (sort === 'products') return [...list].sort((a, b) => b.productsCount - a.productsCount)
    if (sort === 'lowStock') return [...list].sort((a, b) => b.lowStockCount - a.lowStockCount)
    if (sort === 'bought') return [...list].sort((a, b) => b.bought30Days - a.bought30Days)
    return list
  }, [vendors, filter, q, sort])

  const { shown, scroller, paging } = usePages(visible, [filter, q, sort].join('|'))
  const { selected, toggle, toggleAll, togglePage, clear } = useSelection(visible.map(v => v.id), shown.map(v => v.id))
  const picked = useMemo(() => vendors.filter(v => selected.has(v.id)), [vendors, selected])
  const openVendor = useMemo(() => vendors.find(v => v.id === openId) ?? null, [vendors, openId])

  const handleExport = () => {
    const list = picked.length ? picked : visible
    downloadVendorsExcel(list)
    setToast({
      title: `Downloaded Excel sheet (${list.length} ${list.length === 1 ? 'vendor' : 'vendors'})`,
    })
  }

  const { cursor, setCursor } = useTableKeys({
    rows: shown,
    paging,
    onOpen: v => setOpenId(v.id),
    onToggle: toggle,
    onToggleAll: toggleAll,
    onDelete: v => { setCursor(v.id); setRowDelete(v) },
    onCreate: () => setAddOpen(true),
    searchRef: search,
    blocked: !!openVendor || addOpen || deleteOpen || !!rowDelete,
    selectedCount: selected.size,
    onExtraKey: e => {
      const d = /^(Digit|Numpad)[1-4]$/.test(e.code) ? Number(e.code.slice(-1)) : 0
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
        placeholder="Search by vendor name or phone"
        className="w-[535px]"
      />
      <div className="flex-1" />
      <Button size="md" icon={VIMG.addWhite} keys="Alt V" onClick={() => setAddOpen(true)}>
        Add vendor
      </Button>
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
            {visible.length} {visible.length === 1 ? 'Vendor' : 'Vendors'}
          </p>
          <SortMenu value={sort} names={SORT_LABELS} onChange={setSort} />
        </div>
      }
    />
  )

  return (
    <Stage height={1032}>
      {openVendor ? (
        <Suspense fallback={null}>
          <VendorDetails
            key={openVendor.id}
            vendor={openVendor}
            onClose={() => setOpenId(null)}
            onToast={(title, detail) => setToast({ title, detail })}
          />
        </Suspense>
      ) : (
        <OrdersPage
          title="Vendors"
          scroller={scroller}
          subtitle="People you buy stock from"
          toolbar={vendors.length > 0 && toolbar}
          selecting={selected.size > 0}
          bar={
            selected.size > 0 ? (
              <SharedBulkBar
                noun="vendor"
                count={selected.size}
                total={visible.length}
                onSelectAll={() => {
                  if (selected.size < visible.length) toggleAll()
                }}
                onClear={clear}
                actions={[
                  {
                    label: 'Download Excel sheet',
                    icon: VIMG.download,
                    onClick: handleExport,
                    k: 'E',
                  },
                  {
                    label: 'Delete vendors',
                    icon: VIMG.deleteRed,
                    danger: true,
                    onClick: () => setDeleteOpen(true),
                    k: 'Delete',
                  },
                ]}
              />
            ) : (
              vendors.length > 0 && filters
            )
          }
          footer={
            vendors.length > 0 ? (
              <TableFooter
                noun={vendors.length === 1 ? 'vendor' : 'vendors'}
                paging={paging}
                total={vendors.length}
                keys={KEYS}
              />
            ) : null
          }
        >
          {vendors.length === 0 ? (
            <EmptyState art={<VendorsArt />} title="No vendors yet" text="Save the people you buy stock from and send them purchase orders in a few clicks." note="Vendors you pick while adding stock show up here too.">
              <Button size="md" icon={VIMG.addWhite} keys="Alt V" onClick={() => setAddOpen(true)}>Add vendor</Button>
            </EmptyState>
          ) : (
            <div>
              <OrdersTable
                rows={shown}
                cols={COLS}
                selected={selected}
                active={cursor}
                onToggle={toggle}
                onToggleAll={togglePage}
                onOpen={v => {
                  setCursor(v.id)
                  setOpenId(v.id)
                }}
                onDelete={v => setRowDelete(v)}
              />
              {!visible.length && (
                <div className="fade-in flex flex-col items-center gap-[8px] py-[48px]">
                  <p className="font-normal text-placeholder text-body-medium">
                    No vendors match {q ? `“${q}”` : filter}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      melt(() => { setQ(''); setFilter('All') })
                    }}
                    className="text-body-small-plus font-medium text-brand hover:underline cursor-pointer"
                  >
                    Show all vendors
                  </button>
                </div>
              )}
            </div>
          )}
        </OrdersPage>
      )}

      {addOpen && (
        <StagePortal>
          <Suspense fallback={null}>
            <AddVendorModal
              onClose={() => setAddOpen(false)}
              onSave={input => {
                const created = addVendor(input)
                setAddOpen(false)
                setCursor(created.id)
                setToast({ title: `Vendor added · ${created.name}` })
              }}
            />
          </Suspense>
        </StagePortal>
      )}

      {(deleteOpen && picked.length > 0 || rowDelete) && (() => {
        const targets = rowDelete ? [rowDelete] : picked
        return (
          <StagePortal>
            <Suspense fallback={null}>
              <DeleteVendorsModal
                vendors={targets}
                onClose={() => { setDeleteOpen(false); setRowDelete(null) }}
                onConfirm={() => {
                  const n = targets.length
                  deleteVendors(targets.map(v => v.id))
                  setDeleteOpen(false)
                  setRowDelete(null)
                  if (!rowDelete) clear()
                  setToast({
                    title: `${n} ${n === 1 ? 'vendor' : 'vendors'} deleted`,
                  })
                }}
              />
            </Suspense>
          </StagePortal>
        )
      })()}

      {toast && (
        <Toast
          key={toast.title + (toast.detail ?? '')}
          title={toast.title}
          detail={toast.detail}
          onClose={() => setToast(null)}
        />
      )}
    </Stage>
  )
}
