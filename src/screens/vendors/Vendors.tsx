// 24 · Vendors (Figma section 5750:148296): list, empty state (24 Empty), bulk selection (24b), add/delete pop-ups (24a/24c), vendor details (24d–24i).
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import Button from '../../components/ui/Button'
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
      <span className="inline-flex items-center px-[8px] py-[4px] rounded-[25px] bg-[#eae9f4] text-[#261f8e] text-[12px] font-medium leading-[1.1] tracking-[-0.12px] whitespace-nowrap">
        {v.productsCount} {v.productsCount === 1 ? 'product' : 'products'}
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
        <p className="font-normal leading-[normal] text-[#e00004] text-[14px] whitespace-nowrap">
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
      <p className="font-medium leading-[normal] text-[14px] text-black whitespace-nowrap">
        {inr(v.bought30Days)}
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
          <p className="font-medium text-[#c27c00] text-[14px]">Order pending</p>
          <p className="font-medium text-[#8b8b8b] text-[12px]">
            {po.id} · {po.dueShort}
          </p>
        </div>
      ) : (
        <p className="font-medium leading-[normal] text-[14px] text-black whitespace-nowrap">—</p>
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

function VendorsEmptyState({ onAdd }: { onAdd: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center w-full pt-[56px] px-[16px] gap-[10px] fade-in">
      <div className="relative h-[180px] w-[260px] shrink-0" aria-hidden="true">
        <img
          alt=""
          className="absolute block max-w-none"
          style={{ left: '4.81%', top: '83.61%', width: '90.38%', height: '2.78%' }}
          src={VIMG.emptyGround}
        />
        <img
          alt=""
          className="absolute block max-w-none"
          style={{ left: '58.27%', top: '22.5%', width: '36.54%', height: '59.44%' }}
          src={VIMG.emptyStorefront}
        />
        <img
          alt=""
          className="absolute block max-w-none"
          style={{ left: '10.58%', top: '26.94%', width: '28.85%', height: '27.22%' }}
          src={VIMG.emptyParcels}
        />
        <img
          alt=""
          className="absolute block max-w-none"
          style={{ left: '6.73%', top: '54.17%', width: '54.23%', height: '32.22%' }}
          src={VIMG.emptyVan}
        />
        <img
          alt=""
          className="absolute block max-w-none"
          style={{ left: '8.08%', top: '15.56%', width: '50%', height: '21.66%' }}
          src={VIMG.emptySparkles}
        />
      </div>
      <p className="font-medium text-[18px] text-black text-center leading-[normal]">No vendors yet</p>
      <p className="font-normal text-[12px] leading-[17px] text-[#707070] text-center w-[300px]">
        Save the people you buy stock from and send them purchase orders in a few clicks.
      </p>
      <div className="h-[6px]" />
      <Button size="md" keys="Alt V" onClick={onAdd}>
        Add vendor
      </Button>
      <p className="font-normal text-[12px] text-[#8a8989] text-center">
        Vendors you pick while adding stock show up here too.
      </p>
    </div>
  )
}

function downloadVendorsExcel(list: Vendor[]) {
  const esc = (s: string) => `"${s.replace(/"/g, '""')}"`
  const header = ['Vendor', 'Area', 'Phone', 'Products', 'Last bought', 'Low stock', 'Bought 30 days', 'Purchase order']
  const rows = list.map(v => {
    const po = pendingPoOf(v)
    return [
      v.name,
      v.area,
      v.phone,
      String(v.productsCount),
      v.lastBought,
      v.lowStockCount > 0 ? `${v.lowStockCount} items` : '-',
      inr(v.bought30Days),
      po ? `${po.id} (${po.dueShort})` : '-',
    ].map(esc).join(',')
  })
  const csv = [header.join(','), ...rows].join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `vendors-${list.length}.csv`
  a.click()
  URL.revokeObjectURL(url)
}

export default function Vendors() {
  const { vendors } = useVendorsState()
  const [filter, setFilter] = useState<FilterId>('All')
  const [q, setQ] = useState('')
  const [sort, setSort] = useState<SortId>('default')
  const [sortOpen, setSortOpen] = useState(false)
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

  useEffect(() => {
    if (!selected.size || openVendor || addOpen || deleteOpen) return
    const onKey = (e: KeyboardEvent) => {
      const el = e.target instanceof HTMLElement ? e.target : null
      if (el?.closest('input, textarea, select') || document.querySelector('[aria-modal], [data-overlay]')) return
      if (e.shiftKey && e.code === 'KeyE' && !e.altKey && !e.ctrlKey && !e.metaKey) {
        e.preventDefault()
        handleExport()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const { cursor, setCursor } = useTableKeys({
    rows: shown,
    paging,
    onOpen: v => setOpenId(v.id),
    onToggle: toggle,
    onToggleAll: toggleAll,
    onDelete: v => { setCursor(v.id); setRowDelete(v) },
    onCreate: () => setAddOpen(true),
    searchRef: search,
    blocked: !!openVendor || addOpen || deleteOpen || !!rowDelete || sortOpen,
    selectedCount: selected.size,
    onExtraKey: e => {
      const d = /^(Digit|Numpad)[1-4]$/.test(e.code) ? Number(e.code.slice(-1)) : 0
      if (e.altKey && !e.ctrlKey && !e.metaKey && d) {
        e.preventDefault()
        setFilter(FILTER_IDS[d - 1])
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
        <div className="flex items-center gap-[16px] relative">
          <p className="font-medium leading-[normal] text-[14px] text-black whitespace-nowrap">
            {visible.length} {visible.length === 1 ? 'Vendor' : 'Vendors'}
          </p>
          <button
            type="button"
            onClick={() => setSortOpen(o => !o)}
            className="flex gap-[4px] items-center shrink-0 cursor-pointer hover:underline"
          >
            <img alt="" className="block size-[18px]" src={VIMG.sort} />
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
            toolbar={toolbar}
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
              filters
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
            <VendorsEmptyState onAdd={() => setAddOpen(true)} />
          ) : (
            <div key={filter + sort} className="fade-in">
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
                  <p className="font-normal text-[#8b8b8b] text-[14px]">
                    No vendors match {q ? `“${q}”` : filter}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setQ('')
                      setFilter('All')
                    }}
                    className="text-[13px] font-medium text-[#261f8e] hover:underline cursor-pointer"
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
