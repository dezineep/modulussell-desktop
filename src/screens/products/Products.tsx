import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import SearchFilters from '../../components/ui/SearchFilters'
import { poHandoff, type Expense } from '../expenses/data'
import { addExpense } from '../expenses/store'
import PoCreated from '../expenses/PoCreated'

const AddExpense = lazy(() => import('../expenses/AddExpense'))
import { Stage, useAddIntent, useNav } from '../../nav'
import { openVendorNext } from '../vendors/vendorsState'
import { openWithProduct } from '../newbill/direct'
import { usePhoneScan } from '../../components/phoneScanner'
import useScanBurst from '../../components/useScanBurst'
import Sidebar from '../../components/Sidebar'
import TopBar from '../../components/TopBar'
import Toast from '../../components/ui/Toast'
import { buyProductUrl, shareLink } from '../../components/ui/shareLink'
import { KbdHint } from '../../components/ui/Kbd'
import AddProductModal from './addproduct/AddProductModal'
import { productFromDraft } from './fromDraft'
import { SelectSwap } from '../../components/ui/SelectMotion'
import { products as productList } from './store'
import ProductAddedToast from './addproduct/finish/ProductAddedToast'
import ProductAddedModal from './addproduct/finish/ProductAddedModal'
import SuccessModal from '../../components/ui/SuccessModal'
import StockOverviewPanel, { HEALTH_NAME } from './StockOverviewPanel'
import CategoryFilterModal from './CategoryFilterModal'
import DeleteProducts from './DeleteProducts'
import FeatureAllModal, { getIssues } from './FeatureAllModal'
import ProductOverviewModal from './ProductOverviewModal'
import PrintBarcodeModal from './PrintBarcodeModal'
import PrintLabelsModal from './PrintLabelsModal'
import { addedToday, nextBatchNo } from './addproduct/stock/data'
import AddStockModal from './AddStockModal'
import EditPricesModal from './EditPricesModal'
import { PRICE_NAME, focusPrice } from './PriceCell'
import { applyPrices, isSinglePrice, priceLines, type PriceEdits, type PriceKind } from './prices'
import EmptyProductsState from './EmptyProductsState'
import {
  getHealth,
  hasBarcode,
  type Product,
  type StockHealth,
} from './data'
import {
  FiltersRow,
  type ProductFilter,
  ProductGrid,
  ProductTable,
  SelectionBar,
  StockChip,
  TableFooter,
  Toolbar,
  type SortMode,
  type View,
} from './ProductViews'
import { clearProductsFilter, peekProductsFilter } from './openFilter'

type Phase = 'page' | 'modal' | 'added'
const PAGE_SIZE = 20

export default function Products() {
  const { go } = useNav()
  // "Add to bill": New Order opens with the name typed in (the part before ' - ', which New Order's catalogue uses)
  const addToBill = (p: Product) => { openWithProduct(p.name.split(' - ')[0]); go('newbill') }
  const products = productList.use(), setProducts = productList.set // shared: New Order sells it, bills take its stock
  const [view, setView] = useState<View>('list')
  const [phase, setPhase] = useState<Phase>('page')
  const [editId, setEditId] = useState<string | null>(null)
  const [lastAddedId, setLastAddedId] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [priceToast, setPriceToast] = useState<{ title: string; detail?: string; undo?: () => void } | null>(null)
  // after stock is added: suggest recording it as a purchase order (qty + cost carried over)
  const [poSuggest, setPoSuggest] = useState<{ p: Product; qty: number; price: number | null } | null>(null)
  const startPo = (s: { p: Product; qty: number; price: number | null }) => {
    setPoSuggest(null)
    poHandoff.item = { id: s.p.id, name: s.p.name, sub: `Stock added · ${s.qty} ${s.p.unit}`, qty: String(s.qty), unit: s.p.unit, inStock: true,
      price: String(s.price ?? s.p.costNum ?? ''), per: `/${s.p.unit}` }
    setPoOpen(true) // the purchase order sheet opens over Products; the screen behind stays put
  }
  const [poOpen, setPoOpen] = useState(false)
  const [poDone, setPoDone] = useState<Expense | null>(null)
  const [addedToast, setAddedToast] = useState(false)
  // L / the paper-plane button: the system share sheet with the product's BUY link (copies it where there's no share sheet)
  const shareProduct = (name: string) =>
    shareLink(name, buyProductUrl(name), `${name} on our BUY store`).then(r => {
      if (r === 'copied') setToast(`Copied BUY link for ${name}`)
    })

  // Filters, search, sort, selection, pagination
  const [search, setSearch] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<string[]>([])
  const [healthFilter, setHealthFilter] = useState<StockHealth | null>(() => (peekProductsFilter() === 'low' ? 'low' : null))
  const [filter, setFilter] = useState<ProductFilter>(() => { const f = peekProductsFilter(); return f && f !== 'low' ? f : 'all' })
  useEffect(() => clearProductsFilter(), [])
  const [sort, setSort] = useState<SortMode>('default')
  const [page, setPage] = useState(1)
  // a scan on this page (USB, Bluetooth or phone, cursor in the search box or not) finds the product here, whatever was filtered
  const scanned = useRef('')
  const findScanned = (code: string) => {
    if (!/\d/.test(code)) return // a long word typed fast
    scanned.current = code
    setSearch(code); setPage(1); setSelectedCategory([]); setHealthFilter(null); setFilter('all'); setHi(0)
  }
  const scanBurst = useScanBurst(findScanned)
  usePhoneScan(() => !document.querySelector('[aria-modal], [data-overlay], [data-popup], [data-onboarding]'), findScanned)
  const [hi, setHi] = useState(-1) // the row the keys act on
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())

  // Sub-modals
  const [stockOverviewOpen, setStockOverviewOpen] = useState(false)
  const [categoryModalOpen, setCategoryModalOpen] = useState(false)
  const [featureAllModalOpen, setFeatureAllModalOpen] = useState(false)
  const [deleteIds, setDeleteIds] = useState<string[] | null>(null) // waiting on the Delete confirm
  const [featureIds, setFeatureIds] = useState<string[] | null>(null) // selected products → BUY, when some miss details
  const [overviewProductId, setOverviewProductId] = useState<string | null>(null)
  const [barcodeProductId, setBarcodeProductId] = useState<string | null>(null)
  const [labelIds, setLabelIds] = useState<string[] | null>(null) // many products → Print labels
  const [addStockProductId, setAddStockProductId] = useState<string | null>(null)
  const [pricesOf, setPricesOf] = useState<{ ids: string[]; kind: PriceKind } | null>(null) // Edit prices: variants, batches or many products

  const savePrices = (edits: Map<string, PriceEdits>) => {
    const old = products.filter(p => edits.has(p.id)), now = old.map(p => applyPrices(p, edits.get(p.id)!))
    const swap = (to: Product[]) => setProducts(prev => prev.map(p => to.find(x => x.id === p.id) ?? p))
    swap(now)
    const kinds = (['sell', 'cost'] as const).filter(k => [...edits.values()].some(e => Object.keys(e[k] ?? {}).length))
    setToast(null)
    setPriceToast({
      title: kinds.length > 1 ? 'Prices saved' : `${PRICE_NAME[kinds[0]]} saved`,
      detail: now.length > 1 ? `${now.length} products`
        : `${now[0].name}${kinds.includes('sell') && !now[0].variants && now[0].mrpNum ? ` · MRP is now ₹${now[0].mrpNum.toLocaleString('en-IN')}` : ''}`,
      undo: () => { swap(old); setPriceToast(null) },
    })
  }

  useAddIntent('products', () => setPhase('modal'))

  // Keyboard shortcuts (`V` switch view, `C` category filter) when no modal is open; Alt + (add product) is app-wide, in App.tsx
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (phase !== 'page' || stockOverviewOpen || categoryModalOpen || featureAllModalOpen || featureIds || overviewProductId || barcodeProductId || addStockProductId || pricesOf) return
      const tag = (e.target as HTMLElement | null)?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA') return
      if (e.key.toLowerCase() === 'v' && selectedIds.size === 0) { e.preventDefault(); setView(v => (v === 'list' ? 'grid' : 'list')) }
      if (e.key.toLowerCase() === 'c' && !e.altKey && !e.ctrlKey && !e.metaKey) { e.preventDefault(); setCategoryModalOpen(true) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [phase, stockOverviewOpen, categoryModalOpen, featureAllModalOpen, featureIds, overviewProductId, barcodeProductId, addStockProductId, pricesOf, selectedIds.size])

  const stats = useMemo(() => {
    let healthy = 0
    let low = 0
    let out = 0
    let missingCostCount = 0
    let value = 0 // stock × purchase price (variants: each option's stock)
    products.forEach(p => {
      value += p.variants ? p.variants.reduce((t, v) => t + (v.cost ?? p.costNum ?? 0) * v.stock, 0) : (p.costNum ?? 0) * (p.stock ?? 0)
      const h = getHealth(p)
      if (h === 'healthy') healthy++
      else if (h === 'low') low++
      else out++
      if (p.costNum == null) missingCostCount++
    })
    return {
      stockValueLabel: `₹${Math.round(value).toLocaleString('en-IN')}`,
      totalProducts: products.length,
      availableToSell: products.length - out,
      missingCostCount,
      healthy,
      low,
      out,
    }
  }, [products])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    const list = products.filter(p => {
      if (q && !p.name.toLowerCase().includes(q) && !hasBarcode(p, q)) return false
      if (selectedCategory.length && !selectedCategory.includes(p.categoryLeaf)) return false
      if (healthFilter && getHealth(p) !== healthFilter) return false
      if (filter === 'discount' && !p.hasDiscount) return false
      if (filter === 'buy' && !p.featuredOnBuy) return false
      if (filter === 'in' && getHealth(p) === 'out') return false
      if (filter === 'out' && getHealth(p) !== 'out') return false
      return true
    })
    if (sort === 'name') return [...list].sort((a, b) => a.name.localeCompare(b.name))
    if (sort === 'price-asc') return [...list].sort((a, b) => a.priceNum - b.priceNum)
    if (sort === 'price-desc') return [...list].sort((a, b) => b.priceNum - a.priceNum)
    if (sort === 'stock-asc') return [...list].sort((a, b) => (a.stock ?? -1) - (b.stock ?? -1))
    return list
  }, [products, search, selectedCategory, healthFilter, filter, sort])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const pageItems = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)


  const toggleProductBuy = (id: string, val: boolean) => {
    setProducts(prev => prev.map(p => (p.id === id ? { ...p, featuredOnBuy: val } : p)))
  }

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  // Ctrl A / "Select all N": every product the search and filters show (all pages); again clears
  const toggleSelectAllFiltered = () => {
    setSelectedIds(prev => (filtered.length > 0 && filtered.every(p => prev.has(p.id)) ? new Set() : new Set(filtered.map(p => p.id))))
  }
  const toggleSelectAllVisible = () => {
    setSelectedIds(prev => {
      const allChecked = pageItems.length > 0 && pageItems.every(p => prev.has(p.id))
      const next = new Set(prev)
      if (allChecked) pageItems.forEach(p => next.delete(p.id))
      else pageItems.forEach(p => next.add(p.id))
      return next
    })
  }

  // Keyboard: ↑↓ pick a row, Enter opens it, A add stock, P print barcode, L copy BUY link, F feature on BUY,
  // X select, Ctrl A select page, ←→ page, / search, Esc lets go. Plain letters only fire when not typing.
  useEffect(() => setHi(search && search === scanned.current ? 0 : -1), [search, selectedCategory, healthFilter, filter, sort, safePage, view])
  useEffect(() => {
    if (hi >= 0) document.querySelector(`[data-prow="${hi}"]`)?.scrollIntoView({ block: 'nearest' })
  }, [hi])
  const modalOpen = phase !== 'page' || stockOverviewOpen || categoryModalOpen || featureAllModalOpen || !!featureIds || !!deleteIds || !!overviewProductId || !!barcodeProductId || !!addStockProductId || !!pricesOf
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (modalOpen || e.defaultPrevented || document.querySelector('[aria-modal], [data-overlay], [data-popup], [role="menu"], [role="listbox"]')) return
      const el = e.target instanceof HTMLElement ? e.target : null
      const typing = !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable)
      // Ctrl A (⌘A on Mac) selects every filtered product, outside the search box
      if ((e.ctrlKey || e.metaKey) && !typing && e.code === 'KeyA') { e.preventDefault(); toggleSelectAllFiltered(); return }
      if (e.metaKey) return
      if (el?.closest('[data-price]')) return // a price in the list has its own keys (PriceCell)
      const last = pageItems.length - 1
      const cur = pageItems[hi]
      const run = (f: () => void) => { e.preventDefault(); f() }
      if (typing) { // from the search box, ↓ or Enter drops into the list
        if (!e.altKey && !e.ctrlKey && (e.key === 'ArrowDown' || e.key === 'Enter') && last >= 0) run(() => { el!.blur(); setHi(0) })
        return
      }
      if (e.altKey || e.ctrlKey) return
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key
      if (k === 'ArrowDown') return run(() => { if (el?.tagName === 'BUTTON') el.blur(); setHi(h => Math.min(last, h + 1)) })
      if (k === 'ArrowUp') return run(() => { if (el?.tagName === 'BUTTON') el.blur(); setHi(h => (h < 0 ? 0 : h === 0 ? -1 : h - 1)) })
      if (k === 'ArrowRight' && safePage < totalPages) return run(() => setPage(safePage + 1))
      if (k === 'ArrowLeft' && safePage > 1) return run(() => setPage(safePage - 1))
      if (k === 'o') return run(() => setStockOverviewOpen(true))
      if (k === '/') return run(() => document.querySelector<HTMLInputElement>('input[placeholder="Search by Product name"]')?.focus())
      if (k === 'Escape' && selectedIds.size === 0 && hi >= 0) return run(() => setHi(-1))
      if (!cur) return
      if (selectedIds.size && 'apfler'.includes(k)) return // with rows ticked, F / P / E act on the selection (BulkBar)
      if (k === 'Enter') return run(() => setOverviewProductId(cur.id))
      if (e.code === 'KeyX' && !e.shiftKey) return run(() => { if (el?.tagName === 'BUTTON') el.blur(); toggleSelect(cur.id) })
      if (k === ' ') return run(() => { if (el?.tagName === 'BUTTON') el.blur(); toggleSelect(cur.id) })
      if (k === 'a') return run(() => setAddStockProductId(cur.id))
      if (k === 'e' || k === 'r') return run(() => { // selling price / purchase price
        const kind = k === 'e' ? 'sell' : 'cost'
        if (!isSinglePrice(priceLines(cur, kind)) || !focusPrice(hi, kind)) setPricesOf({ ids: [cur.id], kind })
      })
      if (k === 'p') return run(() => setBarcodeProductId(cur.id))
      if (k === 'l') return run(() => shareProduct(cur.name))
      if (k === 'f') return run(() => toggleProductBuy(cur.id, !cur.featuredOnBuy))
      if (k === 'n') return run(() => addToBill(cur))
      if ((k === 'Delete' || k === 'Backspace') && selectedIds.size === 0) return run(() => setDeleteIds([cur.id]))
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  })

  const deleteProducts = (ids: string[]) => {
    const idSet = new Set(ids)
    setProducts(prev => prev.filter(p => !idSet.has(p.id)))
    setSelectedIds(new Set())
    setToast(ids.length === 1 ? 'Product deleted' : `${ids.length} products deleted`)
  }


  const overviewProduct = products.find(p => p.id === overviewProductId) ?? null
  const lastAdded = products.find(p => p.id === lastAddedId) ?? null
  const barcodeProduct = products.find(p => p.id === barcodeProductId) ?? null
  const addStockProduct = products.find(p => p.id === addStockProductId) ?? null

  const listView = view === 'list'

  return (
    <Stage height={listView ? 1127 : 1032}>
      <Sidebar />
      <main className="absolute left-[var(--content-left,298px)] transition-[left] duration-300 ease-[cubic-bezier(.3,.7,.2,1)] right-[16px] top-[16px] bottom-[16px] flex flex-col gap-[16px] pt-[12px]">
        <TopBar title="Products" subtitle="Manage your product catalogue"
          right={products.length > 0 && <StockChip value={stats.stockValueLabel} low={stats.low} out={stats.out} onClick={() => setStockOverviewOpen(true)} />} />

        <div className="flex flex-col gap-[8px] flex-1 min-h-0">
          <SearchFilters selecting={selectedIds.size > 0}>
          <Toolbar
            search={search}
            onSearch={v => { setSearch(v); setPage(1); scanBurst.typed(v, search) }}
            selectedCategory={selectedCategory}
            onOpenCategoryFilter={() => setCategoryModalOpen(true)}
            view={view}
            onView={setView}
            onAdd={() => setPhase('modal')}
          />
            {products.length > 0 && <SelectSwap on={selectedIds.size > 0}>{selectedIds.size > 0 ? (
                <div className="pb-[7px]">{/* the bar is 7px taller than the filters: the list glides down so the 8px gap stays */}
                <SelectionBar
                  count={selectedIds.size}
                  total={filtered.length}
                  onSelectAll={toggleSelectAllFiltered}
                  onClear={() => setSelectedIds(new Set())}
                  onFeatureBuy={() => {
                    const picked = products.filter(p => selectedIds.has(p.id))
                    if (picked.some(p => getIssues(p).length)) { setFeatureIds(picked.map(p => p.id)); return }
                    setProducts(prev => prev.map(p => (selectedIds.has(p.id) ? { ...p, featuredOnBuy: true } : p)))
                    setToast(`${selectedIds.size} products featured on BUY`)
                    setSelectedIds(new Set())
                  }}
                  onEditPrices={() => setPricesOf({ ids: [...selectedIds], kind: 'sell' })}
                  onPrintBarcodes={() => {
                    const ids = products.filter(p => selectedIds.has(p.id)).map(p => p.id)
                    if (ids.length === 1) setBarcodeProductId(ids[0])
                    else if (ids.length) setLabelIds(ids)
                  }}
                  onDelete={() => setDeleteIds([...selectedIds])}
                />
                </div>
              ) : (
                <FiltersRow
                  filter={filter}
                  onFilter={f => { setFilter(f); setPage(1) }}
                  picked={[
                    ...(healthFilter ? [{ label: HEALTH_NAME[healthFilter], onClear: () => { setHealthFilter(null); setPage(1) } }] : []),
                    ...selectedCategory.map(c => ({ label: c, onClear: () => setSelectedCategory(s => s.filter(l => l !== c)) })),
                  ]}
                  totalCount={filtered.length}
                  sort={sort}
                  onSort={setSort}
                />
              )}</SelectSwap>}
          </SearchFilters>

          {products.length === 0 ? (
            <EmptyProductsState onAction={() => setPhase('modal')} />
          ) : (
            <>

              <div key={`${view}-${safePage}`} className="flex flex-col flex-1 min-h-0 overflow-y-auto slim-scrollbar edge-bar">
                {filtered.length === 0 ? (
                  <EmptyProductsState
                    title={search && search === scanned.current ? 'No product has this barcode' : 'No matching products'}
                    subtitle="Try clearing your search or category filter, or add a new product straight away."
                    ctaLabel="Reset filters"
                    onAction={() => { setSearch(''); setSelectedCategory([]); setHealthFilter(null); setFilter('all') }}
                  />
                ) : listView ? (
                  <>
                    <ProductTable
                      hi={hi}
                      onHi={setHi}
                      onSavePrice={(p, kind, n) => savePrices(new Map([[p.id, { [kind]: { '': n } }]]))}
                      onOpenPrices={(p, kind) => setPricesOf({ ids: [p.id], kind })}
                      onPriceRefused={(kind, why) => setPriceToast({ title: `${PRICE_NAME[kind]} not changed`, detail: why })}
                      onScan={findScanned}
                      products={pageItems}
                      selectedIds={selectedIds}
                      onToggleSelect={toggleSelect}
                      onToggleAll={toggleSelectAllVisible}
                      onOpen={p => setOverviewProductId(p.id)}
                      onToggleBuy={toggleProductBuy}
                      onAddStock={p => setAddStockProductId(p.id)}
                      onShare={p => shareProduct(p.name)}
                      onPrintBarcode={p => setBarcodeProductId(p.id)}
                      onDelete={p => setDeleteIds([p.id])}
                    />
                    <TableFooter view={view} page={safePage} totalPages={totalPages} totalCount={filtered.length} pageSize={PAGE_SIZE} onPage={setPage} />
                  </>
                ) : (
                  <ProductGrid
                    hi={hi}
                    products={pageItems}
                    onOpen={p => setOverviewProductId(p.id)}
                    onToggleBuy={toggleProductBuy}
                    onAddStock={p => setAddStockProductId(p.id)}
                    onShare={p => shareProduct(p.name)}
                    onPrintBarcode={p => setBarcodeProductId(p.id)}
                    selectedIds={selectedIds}
                    onToggleSelect={toggleSelect}
                    onDelete={p => setDeleteIds([p.id])}
                  />
                )}
                {pageItems.length > 0 && (
                  <div data-kbd className="flex flex-wrap items-center gap-x-[16px] gap-y-[8px] pt-[8px]">
                    <KbdHint k={['↑', '↓']} label="Move" />
                    <KbdHint k="Enter" label="Open" />
                    <KbdHint k="A" label="Add stock" />
                    <KbdHint k="E" label="Selling price" />
                    <KbdHint k="R" label="Purchase price" />
                    <KbdHint k="P" label="Print barcode" />
                    <KbdHint k="N" label="Add to bill" />
                    <KbdHint k="L" label="Share BUY link" />
                    <KbdHint k="F" label="Feature on BUY" />
                    <KbdHint k="X" label="Select" />
                    <KbdHint k="Del" label="Delete" />
                    {totalPages > 1 && <KbdHint k={['←', '→']} label="Page" />}
                    <KbdHint k="/" label="Search" />
                    <KbdHint k="V" label="List / grid" />
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        {products.length > 0 && filtered.length > 0 && !listView && (
          <div className="pb-[8px]">
            <TableFooter view={view} page={safePage} totalPages={totalPages} totalCount={filtered.length} pageSize={PAGE_SIZE} onPage={setPage} />
          </div>
        )}
      </main>

      {stockOverviewOpen && (
        <StockOverviewPanel
          stats={stats}
          onClose={() => setStockOverviewOpen(false)}
          onSelectHealth={h => { setHealthFilter(h); setPage(1) }}
          onAddMissingPrice={() => {
            const firstMissing = products.find(p => p.costNum == null)
            if (firstMissing) setAddStockProductId(firstMissing.id)
          }}
        />
      )}

      {categoryModalOpen && (
        <CategoryFilterModal
          selected={selectedCategory}
          onApply={c => { setSelectedCategory(c); setPage(1) }}
          onClose={() => setCategoryModalOpen(false)}
        />
      )}

      {featureIds && (
        <FeatureAllModal
          selection
          products={products.filter(p => featureIds.includes(p.id))}
          onConfirm={() => {
            const ready = products.filter(p => featureIds.includes(p.id) && !getIssues(p).length)
            setProducts(prev => prev.map(p => (ready.some(r => r.id === p.id) ? { ...p, featuredOnBuy: true } : p)))
            setToast(`${ready.length} products featured on BUY`)
            setSelectedIds(new Set())
          }}
          onFixProduct={p => {
            if (!p.stock || p.stock <= 0) setAddStockProductId(p.id)
            else setOverviewProductId(p.id)
          }}
          onClose={() => setFeatureIds(null)}
        />
      )}

      {deleteIds && (
        <DeleteProducts products={products.filter(p => deleteIds.includes(p.id))}
          onDelete={() => { deleteProducts(deleteIds); if (overviewProductId && deleteIds.includes(overviewProductId)) setOverviewProductId(null) }}
          onClose={() => setDeleteIds(null)} />
      )}

      {featureAllModalOpen && (
        <FeatureAllModal
          products={products}
          onConfirm={() => {
            setProducts(prev => prev.map(p => (getIssues(p).length ? p : { ...p, featuredOnBuy: true })))
            setToast('Ready products featured on BUY')
          }}
          onFixProduct={p => {
            if (!p.stock || p.stock <= 0) setAddStockProductId(p.id)
            else setOverviewProductId(p.id)
          }}
          onClose={() => setFeatureAllModalOpen(false)}
        />
      )}

      {overviewProduct && (
        <ProductOverviewModal
          product={overviewProduct}
          onAddToBill={() => addToBill(overviewProduct)}
          onClose={() => setOverviewProductId(null)}
          onToggleBuy={toggleProductBuy}
          onSaveVariants={(id, variants) => {
            setProducts(prev => prev.map(p => (p.id === id ? { ...p, variants, featuredOnBuy: variants.some(v => v.featuredOnBuy && v.stock > 0) } : p)))
            setToast('Variants on BUY saved')
          }}
          onDelete={id => setDeleteIds([id])}
          keysPaused={!!deleteIds}
          onPrintBarcode={() => setBarcodeProductId(overviewProduct.id)}
          onAddStock={() => setAddStockProductId(overviewProduct.id)}
          onEdit={() => { setEditId(overviewProduct.id); setPhase('modal') }}
          onShare={() => shareProduct(overviewProduct.name)}
          onViewVendor={id => { openVendorNext(id); go('vendors') }}
        />
      )}

      {barcodeProduct && (
        <PrintBarcodeModal
          product={barcodeProduct}
          onSaveBarcode={(id, code) => {
            setProducts(prev => prev.map(p => (p.id === id ? { ...p, barcode: code } : p)))
            setToast('Barcode added')
          }}
          onPrint={count => setToast(`Printing ${count} barcode labels`)}
          onClose={() => setBarcodeProductId(null)}
        />
      )}

      {labelIds && (
        <PrintLabelsModal
          products={products.filter(p => labelIds.includes(p.id))}
          onSaveBarcodes={updated => setProducts(prev => prev.map(p => updated.find(u => u.id === p.id) ?? p))}
          onPrint={(labels, n) => { setToast(`Printing ${labels} labels for ${n} products`); setSelectedIds(new Set()) }}
          onClose={() => setLabelIds(null)}
        />
      )}

      {pricesOf && (
        <EditPricesModal products={products.filter(p => pricesOf.ids.includes(p.id))} kind={pricesOf.kind}
          onSave={edits => { savePrices(edits); setSelectedIds(new Set()) }} onClose={() => setPricesOf(null)} />
      )}

      {addStockProduct && (
        <AddStockModal
          product={addStockProduct}
          onUpdateSingle={(id, added, newPrice) => {
            setProducts(prev =>
              prev.map(p => {
                if (p.id !== id) return p
                const nextStock = (p.stock ?? 0) + added
                const costStr = newPrice != null ? `₹${newPrice}${p.unit === 'pc' ? '/pc' : `/${p.unit}`}` : p.cost
                return { ...p, stock: nextStock, cost: costStr, costNum: newPrice ?? p.costNum }
              }),
            )
            const sp = products.find(p => p.id === id)
            if (sp) setPoSuggest({ p: sp, qty: added, price: newPrice ?? null })
          }}
          onUpdateVariants={(id, additions) => {
            setProducts(prev =>
              prev.map(p => {
                if (p.id !== id || !p.variants) return p
                const updatedVars = p.variants.map(v => {
                  const n = additions[v.id] ?? 0
                  // batch-wise variant: what just came in is its own batch
                  const batches = n && v.batches?.length
                    ? [...v.batches, { id: 'b' + Date.now() + v.id, no: nextBatchNo(v.batches), qty: String(n), expiry: '', price: v.batches[v.batches.length - 1].price, added: addedToday() }]
                    : v.batches
                  return { ...v, stock: v.stock + n, batches }
                })
                const totalStock = updatedVars.reduce((acc, v) => acc + v.stock, 0)
                return { ...p, variants: updatedVars, stock: totalStock }
              }),
            )
            const vp = products.find(p => p.id === id)
            const vq = Object.values(additions).reduce((s, n) => s + n, 0)
            if (vp && vq > 0) setPoSuggest({ p: vp, qty: vq, price: null }); else setToast('Variant stocks updated')
          }}
          onSaveVariant={(id, vid, patch) => setProducts(prev => prev.map(p => {
            if (p.id !== id || !p.variants) return p
            const variants = p.variants.map(v => (v.id === vid ? { ...v, ...patch } : v))
            return { ...p, variants, stock: variants.reduce((n, v) => n + v.stock, 0) }
          }))}
          onSwitchBatchWise={() => setPhase('modal')}
          onClose={() => setAddStockProductId(null)}
        />
      )}

      {phase === 'modal' && (
        <AddProductModal
          product={products.find(p => p.id === editId)}
          onClose={() => { setPhase('page'); setEditId(null) }}
          onSave={draft => {
            const old = products.find(p => p.id === editId), saved = productFromDraft(draft, old)
            if (old) {
              setProducts(prev => prev.map(p => (p.id === old.id ? saved : p)))
              setPhase('page'); setEditId(null); setToast(`${saved.name} saved`)
              return
            }
            setProducts(prev => [saved, ...prev])
            setLastAddedId(saved.id)
            setPhase('added') // 7b Product added: create a purchase order, print barcode or not now
          }}
        />
      )}
      {phase === 'added' && (
        <ProductAddedModal
          productName={lastAdded?.name ?? ''}
          live={!!lastAdded?.featuredOnBuy}
          onShare={() => lastAdded && shareProduct(lastAdded.name)}
          onPrintBarcode={() => {
            setPhase('page')
            if (lastAddedId) setBarcodeProductId(lastAddedId)
          }}
          onCreatePo={() => {
            setPhase('page')
            if (lastAdded) {
              poHandoff.item = { id: lastAdded.id, name: lastAdded.name, sub: 'New product · no stock bought yet', qty: '1', unit: lastAdded.unit,
                price: String(lastAdded.costNum ?? ''), per: `/${lastAdded.unit}` }
              setPoOpen(true) // opens over Products, like the Stock added hand-off
            }
          }}
          onClose={() => { setPhase('page'); setAddedToast(true) }}
        />
      )}
      {addedToast && lastAdded && (
        <ProductAddedToast name={lastAdded.name} onBuy={lastAdded.featuredOnBuy} onClose={() => setAddedToast(false)} />
      )}
      {toast && <Toast title={toast} onClose={() => setToast(null)} />}
      {priceToast && !toast && (
        <Toast key={`${priceToast.title}${priceToast.detail}`} title={priceToast.title} detail={priceToast.detail} onClose={() => setPriceToast(null)}
          action={priceToast.undo && <button type="button" className="press text-[14px] font-medium text-[#261f8e] hover:underline" onClick={priceToast.undo}>Undo</button>} />
      )}
      {poSuggest && (
        <SuccessModal title="Stock added" subtitle={`${poSuggest.qty} ${poSuggest.p.unit} of ${poSuggest.p.name} is in stock. Bought it from a vendor? Record it as a purchase order.`}
          primary={{ label: 'Create purchase order', onClick: () => startPo(poSuggest) }} onClose={() => setPoSuggest(null)} />
      )}
      {poOpen && (
        <Suspense fallback={null}>
          <AddExpense prefill={{ cat: 'stock' }} onClose={() => setPoOpen(false)}
            onSave={d => {
              const e = addExpense(d)
              if (e.po) setPoDone(e); else setToast('Expense saved')
            }} />
        </Suspense>
      )}
      {poDone && <PoCreated po={poDone} onClose={() => setPoDone(null)} />}
    </Stage>
  )
}
