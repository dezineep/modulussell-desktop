import { useEffect, useMemo, useState } from 'react'
import { syncFromProducts } from '../newbill/fromProducts'
import { Stage, useAddIntent, useNav } from '../../nav'
import { openWithProduct } from '../newbill/direct'
import Sidebar from '../../components/Sidebar'
import TopBar from '../../components/TopBar'
import Toast from '../../components/ui/Toast'
import { KbdHint } from '../../components/ui/Kbd'
import AddProductModal from './addproduct/AddProductModal'
import { getBatchStats, getUnitShort, type AddProductDraft } from './addproduct/addProductState'
import ProductAddedToast from './addproduct/finish/ProductAddedToast'
import ProductAddedModal from './addproduct/finish/ProductAddedModal'
import StockOverviewPanel from './StockOverviewPanel'
import CategoryFilterModal from './CategoryFilterModal'
import FeatureAllModal from './FeatureAllModal'
import ProductOverviewModal from './ProductOverviewModal'
import PrintBarcodeModal from './PrintBarcodeModal'
import AddStockModal from './AddStockModal'
import EmptyProductsState from './EmptyProductsState'
import {
  INITIAL_PRODUCTS,
  getHealth,
  type Product,
  type StockHealth,
} from './data'
import {
  FiltersRow,
  type ProductFilter,
  ProductGrid,
  ProductTable,
  SelectionBar,
  StockSummaryBar,
  TableFooter,
  Toolbar,
  type SortMode,
  type View,
} from './ProductViews'

type Phase = 'page' | 'modal' | 'added'
const PAGE_SIZE = 20

export default function Products() {
  const { go } = useNav()
  // "Add to bill": New Order opens with the name typed in (the part before ' - ', which New Order's catalogue uses)
  const addToBill = (p: Product) => { openWithProduct(p.name.split(' - ')[0]); go('newbill') }
  const [products, setProducts] = useState<Product[]>(INITIAL_PRODUCTS)
  useEffect(() => syncFromProducts(products), [products]) // New Order sells this same list
  const [view, setView] = useState<View>('list')
  const [phase, setPhase] = useState<Phase>('page')
  const [lastAddedId, setLastAddedId] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [addedToast, setAddedToast] = useState(false)

  // Filters, search, sort, selection, pagination
  const [search, setSearch] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)
  const [healthFilter, setHealthFilter] = useState<StockHealth | null>(null)
  const [filter, setFilter] = useState<ProductFilter>('all')
  const [sort, setSort] = useState<SortMode>('default')
  const [page, setPage] = useState(1)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())

  // Sub-modals
  const [stockOverviewOpen, setStockOverviewOpen] = useState(false)
  const [categoryModalOpen, setCategoryModalOpen] = useState(false)
  const [featureAllModalOpen, setFeatureAllModalOpen] = useState(false)
  const [overviewProductId, setOverviewProductId] = useState<string | null>(null)
  const [barcodeProductId, setBarcodeProductId] = useState<string | null>(null)
  const [addStockProductId, setAddStockProductId] = useState<string | null>(null)

  useAddIntent('products', () => setPhase('modal'))

  // Keyboard shortcuts (`V` switch view) when no modal is open; Alt + (add product) is app-wide, in App.tsx
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (phase !== 'page' || stockOverviewOpen || categoryModalOpen || featureAllModalOpen || overviewProductId || barcodeProductId || addStockProductId) return
      const tag = (e.target as HTMLElement | null)?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA') return
      if (e.key.toLowerCase() === 'v') { e.preventDefault(); setView(v => (v === 'list' ? 'grid' : 'list')) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [phase, stockOverviewOpen, categoryModalOpen, featureAllModalOpen, overviewProductId, barcodeProductId, addStockProductId])

  const stats = useMemo(() => {
    let healthy = 0
    let low = 0
    let out = 0
    let missingCostCount = 0
    products.forEach(p => {
      const h = getHealth(p)
      if (h === 'healthy') healthy++
      else if (h === 'low') low++
      else out++
      if (p.costNum == null) missingCostCount++
    })
    return {
      stockValueLabel: '₹4,86,250',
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
      if (q && !p.name.toLowerCase().includes(q)) return false
      if (selectedCategory && p.categoryLeaf !== selectedCategory) return false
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

  const featureAllOn = products.length > 0 && products.every(p => !p.img || !p.categoryLeaf || !p.stock || p.featuredOnBuy)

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

  const toggleSelectAllVisible = () => {
    setSelectedIds(prev => {
      const allChecked = pageItems.length > 0 && pageItems.every(p => prev.has(p.id))
      const next = new Set(prev)
      if (allChecked) pageItems.forEach(p => next.delete(p.id))
      else pageItems.forEach(p => next.add(p.id))
      return next
    })
  }

  // Keyboard: ↑↓ pick a row, Enter opens it, A add stock, B print barcode, L copy BUY link, F feature on BUY,
  // X select, Ctrl A select page, ←→ page, / search, Esc lets go. Plain letters only fire when not typing.
  const [hi, setHi] = useState(-1)
  useEffect(() => setHi(-1), [search, selectedCategory, healthFilter, filter, sort, safePage, view])
  useEffect(() => {
    if (hi >= 0) document.querySelector(`[data-prow="${hi}"]`)?.scrollIntoView({ block: 'nearest' })
  }, [hi])
  const modalOpen = phase !== 'page' || stockOverviewOpen || categoryModalOpen || featureAllModalOpen || !!overviewProductId || !!barcodeProductId || !!addStockProductId
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (modalOpen || e.defaultPrevented || e.metaKey || e.altKey) return
      const el = e.target instanceof HTMLElement ? e.target : null
      const typing = !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA')
      const last = pageItems.length - 1
      const cur = pageItems[hi]
      const run = (f: () => void) => { e.preventDefault(); f() }
      if (typing) { // from the search box, ↓ or Enter drops into the list
        if ((e.key === 'ArrowDown' || e.key === 'Enter') && last >= 0) run(() => { el!.blur(); setHi(0) })
        return
      }
      if (e.ctrlKey) { if (e.key.toLowerCase() === 'a') run(toggleSelectAllVisible); return }
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key
      if (k === 'ArrowDown') return run(() => setHi(h => Math.min(last, h + 1)))
      if (k === 'ArrowUp') return run(() => setHi(h => (h <= 0 ? -1 : h - 1)))
      if (k === 'ArrowRight' && safePage < totalPages) return run(() => setPage(safePage + 1))
      if (k === 'ArrowLeft' && safePage > 1) return run(() => setPage(safePage - 1))
      if (k === '/') return run(() => document.querySelector<HTMLInputElement>('input[placeholder="Search by Product name"]')?.focus())
      if (k === 'Escape' && hi >= 0) return run(() => setHi(-1))
      if (!cur) return
      if (selectedIds.size && 'abfl'.includes(k)) return // with rows ticked, F / B act on the selection (BulkBar)
      if (k === 'Enter') return run(() => setOverviewProductId(cur.id))
      if (k === 'a') return run(() => setAddStockProductId(cur.id))
      if (k === 'b') return run(() => setBarcodeProductId(cur.id))
      if (k === 'l') return run(() => setToast(`Copied BUY link for ${cur.name}`))
      if (k === 'f') return run(() => toggleProductBuy(cur.id, !cur.featuredOnBuy))
      if (k === 'x' || k === ' ') return run(() => toggleSelect(cur.id))
      if (k === 'n') return run(() => addToBill(cur))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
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
      <main className="absolute left-[var(--content-left,290px)] transition-[left] duration-300 ease-[cubic-bezier(.3,.7,.2,1)] right-[16px] top-[16px] bottom-[16px] flex flex-col gap-[16px] pt-[12px]">
        <TopBar title="Products" subtitle="Manage your product catalogue" />

        {products.length > 0 && (
          <StockSummaryBar
            stockValueLabel={stats.stockValueLabel}
            totalProducts={stats.totalProducts}
            availableToSell={stats.availableToSell}
            healthyCount={stats.healthy}
            lowCount={stats.low}
            outCount={stats.out}
            activeHealth={healthFilter}
            onToggleHealth={h => { setHealthFilter(prev => (prev === h ? null : h)); setPage(1) }}
            onOpenOverview={() => setStockOverviewOpen(true)}
          />
        )}

        <div className="flex flex-col gap-[16px] flex-1 min-h-0">
          <Toolbar
            search={search}
            onSearch={v => { setSearch(v); setPage(1) }}
            selectedCategory={selectedCategory}
            onOpenCategoryFilter={() => setCategoryModalOpen(true)}
            view={view}
            onView={setView}
            featureAllOn={featureAllOn}
            onToggleFeatureAll={next => {
              if (next) setFeatureAllModalOpen(true)
              else {
                setProducts(prev => prev.map(p => ({ ...p, featuredOnBuy: false })))
                setToast('Removed products from BUY store')
              }
            }}
            onAdd={() => setPhase('modal')}
          />

          {products.length === 0 ? (
            <EmptyProductsState onAction={() => setPhase('modal')} />
          ) : (
            <>
              {selectedIds.size > 0 ? (
                <SelectionBar
                  total={products.length}
                  count={selectedIds.size}
                  onClear={() => setSelectedIds(new Set())}
                  onFeatureBuy={() => {
                    setProducts(prev => prev.map(p => (selectedIds.has(p.id) ? { ...p, featuredOnBuy: true } : p)))
                    setToast(`${selectedIds.size} products featured on BUY`)
                    setSelectedIds(new Set())
                  }}
                  onPrintBarcodes={() => {
                    const first = pageItems.find(p => selectedIds.has(p.id))
                    if (first) setBarcodeProductId(first.id)
                  }}
                  onDelete={() => deleteProducts([...selectedIds])}
                />
              ) : (
                <FiltersRow
                  filter={filter}
                  onFilter={f => { setFilter(f); setPage(1) }}
                  selectedCategory={selectedCategory}
                  onClearCategory={() => setSelectedCategory(null)}
                  totalCount={filtered.length}
                  sort={sort}
                  onSort={setSort}
                />
              )}

              <div key={`${view}-${safePage}`} className="flex flex-col flex-1 min-h-0 overflow-y-auto no-scrollbar">
                {filtered.length === 0 ? (
                  <EmptyProductsState
                    title="No matching products"
                    subtitle="Try clearing your search or category filter, or add a new product straight away."
                    ctaLabel="Reset filters"
                    onAction={() => { setSearch(''); setSelectedCategory(null); setHealthFilter(null); setFilter('all') }}
                  />
                ) : listView ? (
                  <>
                    <ProductTable
                      hi={hi}
                      products={pageItems}
                      selectedIds={selectedIds}
                      onToggleSelect={toggleSelect}
                      onToggleAll={toggleSelectAllVisible}
                      onOpen={p => setOverviewProductId(p.id)}
                      onToggleBuy={toggleProductBuy}
                      onAddStock={p => setAddStockProductId(p.id)}
                      onShare={p => setToast(`Copied BUY link for ${p.name}`)}
                      onPrintBarcode={p => setBarcodeProductId(p.id)}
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
                    onShare={p => setToast(`Copied BUY link for ${p.name}`)}
                    onPrintBarcode={p => setBarcodeProductId(p.id)}
                  />
                )}
                {pageItems.length > 0 && (
                  <div data-kbd className="flex flex-wrap items-center gap-x-[16px] gap-y-[8px] pt-[8px]">
                    <KbdHint k={['↑', '↓']} label="Move" />
                    <KbdHint k="Enter" label="Open" />
                    <KbdHint k="A" label="Add stock" />
                    <KbdHint k="B" label="Print barcode" />
                    <KbdHint k="N" label="Add to bill" />
                    <KbdHint k="L" label="Copy BUY link" />
                    <KbdHint k="F" label="Feature on BUY" />
                    <KbdHint k="X" label="Select" />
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
          onSelect={c => { setSelectedCategory(c); setPage(1) }}
          onClose={() => setCategoryModalOpen(false)}
        />
      )}

      {featureAllModalOpen && (
        <FeatureAllModal
          products={products}
          onConfirm={() => {
            setProducts(prev => prev.map(p => (p.img && p.categoryLeaf && p.stock && p.stock > 0 ? { ...p, featuredOnBuy: true } : p)))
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
          onDelete={id => deleteProducts([id])}
          onPrintBarcode={() => setBarcodeProductId(overviewProduct.id)}
          onAddStock={() => setAddStockProductId(overviewProduct.id)}
          onEdit={() => setPhase('modal')}
          onShare={() => setToast(`Copied BUY link for ${overviewProduct.name}`)}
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
            setToast(`Added ${added} units to stock`)
          }}
          onUpdateVariants={(id, additions) => {
            setProducts(prev =>
              prev.map(p => {
                if (p.id !== id || !p.variants) return p
                const updatedVars = p.variants.map(v => ({ ...v, stock: v.stock + (additions[v.id] ?? 0) }))
                const totalStock = updatedVars.reduce((acc, v) => acc + v.stock, 0)
                return { ...p, variants: updatedVars, stock: totalStock }
              }),
            )
            setToast('Variant stocks updated')
          }}
          onSwitchBatchWise={() => setPhase('modal')}
          onClose={() => setAddStockProductId(null)}
        />
      )}

      {phase === 'modal' && (
        <AddProductModal
          onClose={() => setPhase('page')}
          onSave={(draft?: AddProductDraft) => {
            if (draft && (draft.name.trim() || draft.mrp.trim())) {
              const id = `p-new-${Date.now()}`
              const u = getUnitShort(draft.unit)
              const priceNum = Number(draft.mrp) || 1100
              const stockNum =
                draft.stockMode === 'batch'
                  ? getBatchStats(draft.batches).totalQty
                  : draft.stockMode === 'single'
                  ? Number(draft.singleStock) || 0
                  : draft.variants.length
                  ? draft.variants.reduce((s, v) => s + (Number(v.stock) || 0), 0)
                  : 10
              const costNum = draft.purchasePrice ? Number(draft.purchasePrice) : null
              const created: Product = {
                id,
                name: draft.name.trim() || 'Kaju Katli',
                category: draft.category || 'Dairy Products › Sweets & Chocolates',
                categoryLeaf: draft.category.split('›').pop()?.trim() || 'Sweets & Chocolates',
                stock: stockNum,
                lowAlert: Number(draft.lowAlert) || 5,
                unit: u,
                options: Math.max(1, draft.variants.length),
                variantsSubtitle: draft.variants.length
                  ? draft.attrDefs.map(a => `${a.name}: ${a.values.join(', ')}`).join(' · ')
                  : 'No Variants',
                price: `₹${priceNum}/${u}`,
                priceNum,
                cost: costNum != null ? `₹${costNum}/${u}` : '—',
                costNum,
                img: draft.photos[0] || '/figma/prod-cat-sweets.png',
                barcode: draft.barcode || undefined,
                featuredOnBuy: draft.featuredOnBuy,
                hasDiscount: draft.discountMode === 'regular' ? Number(draft.regularDiscount) > 0 : draft.bulkRanges.some(r => Number(r.qty) > 0 && Number(r.disc) > 0),
              }
              setProducts(prev => [created, ...prev])
              setLastAddedId(id)
              // 7b pop-up only when the product went live on BUY; otherwise just the toast.
              if (draft.featuredOnBuy) setPhase('added')
              else { setPhase('page'); setAddedToast(true) }
            } else {
              setPhase('page')
            }
          }}
        />
      )}
      {phase === 'added' && (
        <ProductAddedModal
          productName={lastAdded?.name ?? ''}
          onShare={() => setToast('Copied BUY link')}
          onPrintBarcode={() => {
            setPhase('page')
            if (lastAddedId) setBarcodeProductId(lastAddedId)
          }}
          onAddAnother={() => setPhase('modal')}
          onViewProduct={() => {
            setPhase('page')
            if (lastAddedId) setOverviewProductId(lastAddedId)
          }}
          onClose={() => { setPhase('page'); setAddedToast(true) }}
        />
      )}
      {addedToast && lastAdded && (
        <ProductAddedToast name={lastAdded.name} onBuy={lastAdded.featuredOnBuy} onClose={() => setAddedToast(false)} />
      )}
      {toast && <Toast title={toast} onClose={() => setToast(null)} />}
    </Stage>
  )
}
