import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import SearchFilters from '../../components/ui/SearchFilters'
import type { Expense, PoItem } from '../expenses/data'
import { addExpense } from '../expenses/store'
import PoCreated from '../expenses/PoCreated'

const AddExpense = lazy(() => import('../expenses/AddExpense'))
import { Stage, useAddIntent, useNav } from '../../nav'
import { openVendorNext } from '../vendors/vendorsState'
import { openWithProduct } from '../newbill/direct'
import { usePhoneScan } from '../../components/phoneScanner'
import useScanBurst from '../../components/useScanBurst'
import TopBar from '../../components/TopBar'
import Toast from '../../components/ui/Toast'
import { buyProductUrl, shareLink } from '../../components/ui/shareLink'
import { KbdHint } from '../../components/ui/Kbd'
import TableFooter, { GRID_PAGE_KEYS } from '../../components/ui/TableFooter'
import { PAGE_SIZE, usePages } from '../../components/ui/usePages'
import AddProductModal from './addproduct/AddProductModal'
import { productFromDraft, withPhotos } from './fromDraft'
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
import PrintQueue from './PrintQueue'
import AddStockModal from './AddStockModal'
import type { VariantStockPatch } from './VariantStockModal'
import EditPricesModal from './EditPricesModal'
import BulkPhotosModal from './BulkPhotosModal'
import BulkStockModal from './BulkStockModal'
import { addStock, setOwnStock, stockAsPurchase, type StockEdits } from './stock'
import { PRICE_NAME, focusPrice } from './PriceCell'
import { applyPrices, isSinglePrice, priceLines, type PriceEdits, type PriceKind } from './prices'
import Button from '../../components/ui/Button'
import EmptyState from '../../components/ui/EmptyState'
import { ProductsArt } from '../../components/ui/EmptyArt'
import { LEDGER } from '../reports/ledger'
import BulkAddButton from './bulkadd/BulkAddButton'
import {
  getHealth,
  hasBarcode,
  type Product,
  type StockHealth,
} from './data'
import {
  FiltersRow,
  type ProductFilter,
  GRID_COLS,
  ProductGrid,
  ProductTable,
  SelectionBar,
  StockChip,
  productKeys,
  Toolbar,
  type SortMode,
  type View,
} from './ProductViews'
import { clearProductsFilter, editProductOpen, peekProductsFilter } from './openFilter'

type Phase = 'page' | 'modal' | 'added'

export default function Products() {
  const { go } = useNav()
  // "Add to bill": New Order opens with the name typed in (the part before ' - ', which New Order's catalogue uses)
  const addToBill = (p: Product) => { openWithProduct(p.name.split(' - ')[0]); go('newbill') }
  const products = productList.use(), setProducts = productList.set // shared: New Order sells it, bills take its stock
  const [view, setView] = useState<View>('list')
  const [phase, setPhase] = useState<Phase>(() => (editProductOpen.peek() ? 'modal' : 'page'))
  const [editId, setEditId] = useState<string | null>(editProductOpen.peek)
  const [lastAddedId, setLastAddedId] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [priceToast, setPriceToast] = useState<{ title: string; detail?: string; undo?: () => void } | null>(null)
  const [photoIds, setPhotoIds] = useState<string[] | null>(null) // Add photos, for the ticked products
  const [stockIds, setStockIds] = useState<string[] | null>(null) // Add new stock, for many ticked products
  // after stock is added: suggest recording it as one purchase order, over Products (the screen behind stays put)
  const [bought, setBought] = useState<PoItem[] | null>(null)
  const [poItems, setPoItems] = useState<PoItem[] | null>(null)
  const receive = (edits: Map<string, StockEdits>) => {
    setProducts(prev => prev.map(p => { const e = edits.get(p.id); return e ? addStock(p, e) : p }))
    const items = products.flatMap(p => { const e = edits.get(p.id); return (e && stockAsPurchase(p, e)) || [] })
    if (items.length) setBought(items); else setToast('Purchase price saved')
  }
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
  useEffect(() => { clearProductsFilter(); editProductOpen.clear() }, [])
  const [sort, setSort] = useState<SortMode>('default')
  // a scan on this page (USB, Bluetooth or phone, cursor in the search box or not) finds the product here, whatever was filtered
  const scanned = useRef('')
  const findScanned = (code: string) => {
    if (!/\d/.test(code)) return // a long word typed fast
    scanned.current = code
    setSearch(code); setSelectedCategory([]); setHealthFilter(null); setFilter('all'); setHi(0)
  }
  const scanBurst = useScanBurst(findScanned)
  usePhoneScan(() => !document.querySelector('[aria-modal], [data-overlay], [data-popup], [data-onboarding]'), findScanned)
  const [hi, setHi] = useState(-1) // the row the keys act on
  const landOn = useRef<number | null>(null) // the tile the arrows arrive at on another page
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())

  // Sub-modals
  const [stockOverviewOpen, setStockOverviewOpen] = useState(false)
  const [categoryModalOpen, setCategoryModalOpen] = useState(false)
  const [featureAllModalOpen, setFeatureAllModalOpen] = useState(false)
  const [deleteIds, setDeleteIds] = useState<string[] | null>(null) // waiting on the Delete confirm
  const [featureIds, setFeatureIds] = useState<string[] | null>(null) // selected products → BUY, when some miss details
  const [overviewProductId, setOverviewProductId] = useState<string | null>(null)
  const [barcodeProductId, setBarcodeProductId] = useState<string | null>(null)
  const [toPrint, setToPrint] = useState<{ ids: string[]; justAdded?: boolean } | null>(null) // many products → Print labels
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
      if (location.hash === '#/newbill' || phase !== 'page' || stockOverviewOpen || categoryModalOpen || featureAllModalOpen || featureIds || overviewProductId || barcodeProductId || addStockProductId || photoIds || stockIds || pricesOf) return
      const tag = (e.target as HTMLElement | null)?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA') return
      if (e.key.toLowerCase() === 'v' && selectedIds.size === 0) { e.preventDefault(); setView(v => (v === 'list' ? 'grid' : 'list')) }
      if (e.key.toLowerCase() === 'c' && !e.altKey && !e.ctrlKey && !e.metaKey) { e.preventDefault(); setCategoryModalOpen(true) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [phase, stockOverviewOpen, categoryModalOpen, featureAllModalOpen, featureIds, overviewProductId, barcodeProductId, addStockProductId, photoIds, stockIds, pricesOf, selectedIds.size])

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

  const { shown: pageItems, scroller, paging } = usePages(filtered, [search, selectedCategory, healthFilter, filter, sort].join('|'))
  const { page, pages, setPage } = paging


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
  // X select, Ctrl A select page, ←→ page (grid: all four arrows move between the tiles, PgUp / PgDn page), / search, Esc lets go. Plain letters only fire when not typing.
  useEffect(() => {
    setHi(landOn.current ?? (search && search === scanned.current ? 0 : -1))
    landOn.current = null
  }, [search, selectedCategory, healthFilter, filter, sort, page, view])
  useEffect(() => {
    if (hi >= 0) document.querySelector(`[data-prow="${hi}"]`)?.scrollIntoView({ block: 'nearest' })
  }, [hi])
  const onlySearch = !!search && !selectedCategory.length && !healthFilter && filter === 'all'
  const modalOpen = phase !== 'page' || stockOverviewOpen || categoryModalOpen || featureAllModalOpen || !!featureIds || !!deleteIds || !!overviewProductId || !!barcodeProductId || !!addStockProductId || !!photoIds || !!stockIds || !!pricesOf
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (modalOpen || location.hash === '#/newbill' /* open over this page: the keys are its own */ || e.defaultPrevented || document.querySelector('[aria-modal], [data-overlay], [data-popup], [role="menu"], [role="listbox"]')) return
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
      if (!listView && k.startsWith('Arrow')) return run(() => {
        if (el?.tagName === 'BUTTON') el.blur()
        const turn = (to: number, at: number) => { if (to >= 1 && to <= pages) { landOn.current = Math.min(at, filtered.length - (to - 1) * PAGE_SIZE - 1); setPage(to) } else if (to < 1 && k === 'ArrowUp') setHi(-1) }
        const col = hi % GRID_COLS
        if (hi < 0) { if (k !== 'ArrowUp') setHi(0) }
        else if (k === 'ArrowRight') { if (hi < last) setHi(hi + 1); else turn(page + 1, 0) }
        else if (k === 'ArrowLeft') { if (hi > 0) setHi(hi - 1); else turn(page - 1, PAGE_SIZE - 1) }
        else if (k === 'ArrowDown') { if (hi - col + GRID_COLS <= last) setHi(Math.min(last, hi + GRID_COLS)); else turn(page + 1, col) }
        else if (hi >= GRID_COLS) setHi(hi - GRID_COLS)
        else turn(page - 1, PAGE_SIZE - GRID_COLS + col)
      })
      if (k === 'ArrowDown') return run(() => { if (el?.tagName === 'BUTTON') el.blur(); setHi(h => Math.min(last, h + 1)) })
      if (k === 'ArrowUp') return run(() => { if (el?.tagName === 'BUTTON') el.blur(); setHi(h => (h < 0 ? 0 : h === 0 ? -1 : h - 1)) })
      if (k === 'ArrowRight' && cur) return run(() => { focusPrice(hi, 'sell') }) // on a row: into its prices (PriceCell takes ← → from there)
      if ((k === 'PageDown' || k === 'ArrowRight') && page < pages) return run(() => setPage(page + 1))
      if ((k === 'PageUp' || (k === 'ArrowLeft' && !cur)) && page > 1) return run(() => setPage(page - 1))
      if (k === 'o') return run(() => setStockOverviewOpen(true))
      if (k === '/') return run(() => document.querySelector<HTMLInputElement>('main input[data-nodirty]')?.focus())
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
  // variants kept batch by batch open in the table for many products; settled on opening, so a variant switched to batches there doesn't swap the pop-up
  const byBatch = useMemo(() => !!addStockProduct?.variants?.some(v => v.batches?.length), [addStockProductId]) // eslint-disable-line react-hooks/exhaustive-deps
  const saveVariant = (id: string, vid: string, patch: VariantStockPatch) => setProducts(prev => prev.map(p => {
    if (p.id !== id || !p.variants) return p
    const variants = p.variants.map(v => (v.id === vid ? { ...v, ...patch } : v))
    return { ...p, variants, stock: variants.reduce((n, v) => n + v.stock, 0) }
  }))

  const listView = view === 'list'
  const bulkAdd = <BulkAddButton onAdded={ids => { setToast(null); setToPrint({ ids, justAdded: true }) }} />

  return (
    <Stage height={listView ? 1127 : 1032}>
      <main className="absolute left-[var(--content-left,298px)] transition-[left] duration-300 ease-[cubic-bezier(.3,.7,.2,1)] right-[16px] top-[16px] bottom-[16px] flex flex-col gap-[16px] pt-[16px]">
        <TopBar title="Products" subtitle="Manage your product catalogue"
          right={products.length > 0 && <StockChip value={stats.stockValueLabel} low={stats.low} out={stats.out} onClick={() => setStockOverviewOpen(true)} />} />

        <div className="flex flex-col gap-[8px] flex-1 min-h-0">
          {products.length > 0 && <SearchFilters selecting={selectedIds.size > 0}>
          <Toolbar
            search={search}
            onSearch={v => { setSearch(v); scanBurst.typed(v, search) }}
            selectedCategory={selectedCategory}
            onOpenCategoryFilter={() => setCategoryModalOpen(true)}
            view={view}
            onView={setView}
            onAdd={() => setPhase('modal')}
            more={bulkAdd}
          />
            <SelectSwap on={selectedIds.size > 0}>{selectedIds.size > 0 ? (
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
                  onAddStock={() => { if (selectedIds.size === 1) setAddStockProductId([...selectedIds][0]); else setStockIds([...selectedIds]) }}
                  onEditPrices={() => setPricesOf({ ids: [...selectedIds], kind: 'sell' })}
                  onAddPhotos={() => setPhotoIds([...selectedIds])}
                  onPrintBarcodes={() => {
                    const ids = products.filter(p => selectedIds.has(p.id)).map(p => p.id)
                    if (ids.length === 1) setBarcodeProductId(ids[0])
                    else if (ids.length) setToPrint({ ids })
                  }}
                  onDelete={() => setDeleteIds([...selectedIds])}
                />
                </div>
              ) : (
                <FiltersRow
                  filter={filter}
                  onFilter={setFilter}
                  picked={[
                    ...(healthFilter ? [{ label: HEALTH_NAME[healthFilter], onClear: () => { setHealthFilter(null) } }] : []),
                    ...selectedCategory.map(c => ({ label: c, onClear: () => setSelectedCategory(s => s.filter(l => l !== c)) })),
                  ]}
                  totalCount={filtered.length}
                  sort={sort}
                  onSort={setSort}
                />
              )}</SelectSwap>
          </SearchFilters>}

          {products.length === 0 ? (
            <EmptyState art={<ProductsArt />} title="Add your first product" text="Add what you sell once, then bill it in one tap, track its stock and sell it on BUY.">
              <Button size="md" icon="/figma/cust-add.svg" keys="Alt +" onClick={() => setPhase('modal')}>Add product</Button>
              {bulkAdd}
            </EmptyState>
          ) : (
            <>

              <div key={`${view}-${page}`} ref={scroller} className="flex flex-col flex-1 min-h-0 overflow-y-auto slim-scrollbar edge-bar">
                {filtered.length === 0 ? (
                  <EmptyState art={<ProductsArt />} title={search && search === scanned.current ? 'No product has this barcode' : 'No matching products'}
                    text="Try clearing your search or filters, or add a new product straight away.">
                    <Button size="md" keys={onlySearch ? 'Esc' : undefined} onClick={() => { setSearch(''); setSelectedCategory([]); setHealthFilter(null); setFilter('all') }}>{onlySearch ? 'Clear search' : 'Reset filters'}</Button>
                  </EmptyState>
                ) : listView ? (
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
                    <KbdHint k={listView ? ['↑', '↓'] : ['↑', '↓', '←', '→']} label="Move" />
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
                    {listView && hi >= 0 ? <KbdHint k={['←', '→']} label="Switch price" /> : pages > 1 && <KbdHint k={listView ? ['←', '→'] : ['PgUp', 'PgDn']} label="Page" />}
                    <KbdHint k="/" label="Search" />
                    <KbdHint k="V" label="List / grid" />
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        {filtered.length > 0 && <TableFooter className="" noun="products" paging={paging} total={products.length} keys={productKeys(view)} pageKeys={listView ? undefined : GRID_PAGE_KEYS} />}
      </main>

      {stockOverviewOpen && (
        <StockOverviewPanel
          stats={stats}
          onClose={() => setStockOverviewOpen(false)}
          onSelectHealth={h => { setHealthFilter(h) }}
          onAddMissingPrice={() => {
            const firstMissing = products.find(p => p.costNum == null)
            if (firstMissing) setAddStockProductId(firstMissing.id)
          }}
        />
      )}

      {categoryModalOpen && (
        <CategoryFilterModal
          selected={selectedCategory}
          onApply={c => { setSelectedCategory(c) }}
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
          onSavePhotos={(id, photos) => setProducts(prev => prev.map(p => (p.id === id ? withPhotos(p, photos) : p)))}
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

      {toPrint && (
        <PrintQueue {...toPrint} products={products}
          onSaveBarcodes={updated => { const by = new Map(updated.map(p => [p.id, p])); setProducts(prev => prev.map(p => by.get(p.id) ?? p)) }}
          onDone={(labels, n) => { setToPrint(null); setToast(`Printing ${labels} labels for ${n} products`); setSelectedIds(new Set()) }}
          onClose={left => { setToPrint(null); if (left.length) setSelectedIds(new Set(left)) }}
        />
      )}

      {pricesOf && (
        <EditPricesModal products={products.filter(p => pricesOf.ids.includes(p.id))} kind={pricesOf.kind}
          onSave={edits => { savePrices(edits); setSelectedIds(new Set()) }} onClose={() => setPricesOf(null)} />
      )}

      {photoIds && (
        <BulkPhotosModal products={products.filter(p => photoIds.includes(p.id))}
          onChange={(id, to) => setProducts(prev => prev.map(p => (p.id === id ? to(p) : p)))}
          onClose={n => { setPhotoIds(null); if (n) { setToast(n === 1 ? 'Photos added to 1 product' : `Photos added to ${n} products`); setSelectedIds(new Set()) } }} />
      )}

      {stockIds && (
        <BulkStockModal products={products} ids={stockIds} onSave={edits => { receive(edits); setSelectedIds(new Set()) }} onSaveVariant={saveVariant} onClose={() => setStockIds(null)} />
      )}

      {addStockProduct && byBatch && (
        <BulkStockModal products={products} ids={[addStockProduct.id]} onSave={receive} onSaveVariant={saveVariant} onClose={() => setAddStockProductId(null)} />
      )}

      {addStockProduct && !byBatch && (
        <AddStockModal
          product={addStockProduct}
          onAdd={edits => receive(new Map([[addStockProduct.id, edits]]))}
          onSaveVariant={saveVariant}
          onSaveBatches={(patch, came) => {
            setProducts(prev => prev.map(p => (p.id === addStockProduct.id ? setOwnStock(p, patch) : p)))
            const item = stockAsPurchase(addStockProduct, { '': came })
            if (item) setBought([item]); else setToast('Stock updated')
          }}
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
          onFirstBill={LEDGER.every(d => !d.bills) ? () => { setPhase('page'); go('newbill') } : undefined}
          onCreatePo={() => {
            setPhase('page')
            if (lastAdded) {
              setPoItems([{ id: lastAdded.id, name: lastAdded.name, sub: 'New product · no stock bought yet', qty: '1', unit: lastAdded.unit,
                price: String(lastAdded.costNum ?? ''), per: `/${lastAdded.unit}` }])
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
          action={priceToast.undo && <button type="button" className="press text-body-medium font-medium text-brand hover:underline" onClick={priceToast.undo}>Undo</button>} />
      )}
      {bought && (
        <SuccessModal title="Stock added" subtitle={`${bought.length > 1 ? `New stock of ${bought.length} products` : `${bought[0].qty} ${bought[0].unit} of ${bought[0].name}`} is in stock. Bought from a vendor? Record it as a purchase order.`}
          primary={{ label: 'Create purchase order', onClick: () => { setBought(null); setPoItems(bought) } }} onClose={() => setBought(null)} />
      )}
      {poItems && (
        <Suspense fallback={null}>
          <AddExpense prefill={{ cat: 'stock', items: poItems }} onClose={() => setPoItems(null)}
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
