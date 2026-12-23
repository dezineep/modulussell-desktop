import { useState } from 'react'
import PriceCell, { type PriceCellActions } from './PriceCell'
import { SearchField } from '../../components/ui/Field'
import { ROW_ON, ROW_HOVER } from '../../components/ui/rowStyles'
import ViewSwitch from '../../components/ui/ViewSwitch'
import { FoldOnSelect } from '../../components/ui/SearchFilters'
import FilterChips from '../../components/ui/FilterChips'
import { Fade } from '../../components/ui/SelectMotion'
import BulkBar from '../../components/ui/BulkBar'
import Checkbox, { type CheckValue } from '../../components/ui/Checkbox'
import { DeleteIconButton } from '../../components/ui/IconButton'
import ProductCard from '../../components/ui/ProductCard'
import { KbdHint, Tag } from './addproduct/parts/ui'
import { NavyKeys } from '../../components/ui/Kbd'
import { BuyToggle } from '../../components/ui/Toggle'
import { TableSeparator } from './addproduct/parts/fields'
import Kbd from '../../components/ui/Kbd'
import { ALL_CATEGORIES, sellingPrice, type Product } from './data'

const imgSort = '/figma/06f78f89-dde9-48c1-ab78-a20b56677a8e.svg'
const imgPrev = '/figma/27259a21-b7f9-4171-b1e3-e0692ea7d170.svg'
const imgNext = '/figma/87a14901-b7d3-4813-b814-6c515c52243c.svg'
const imgKUp = '/figma/856b1799-4d59-417b-b858-c4b473f25c57.svg'
const imgKEnter = '/figma/dbe1c6c4-29e8-496f-a915-b410fbd4d0b9.svg'
const imgKDownExact = '/figma/0019f18f-4283-43f2-b2fe-a0fdea51691e.svg'

export type View = 'grid' | 'list'
export type SortMode = 'default' | 'name' | 'price-asc' | 'price-desc' | 'stock-asc'

/** Header chip: what the stock is worth and what needs buying. Opens Stock overview (O), where each group can be listed. */
export function StockChip({ value, low, out, onClick }: { value: string; low: number; out: number; onClick: () => void }) {
  const needs = [{ n: low, label: 'low', dot: 'bg-[#c2730d]' }, { n: out, label: 'out', dot: 'bg-[#d92e33]' }].filter(x => x.n > 0)
  return (
    <button type="button" onClick={onClick} title="Stock overview (O)"
      aria-label={`Stock overview (O): stock value ${value}, ${low} running low, ${out} out of stock`}
      className="press flex h-[42px] shrink-0 items-center gap-[16px] whitespace-nowrap rounded-[50px] bg-[rgba(33,27,126,0.1)] px-[16px] text-[12px] text-[#424242] hover:bg-[rgba(33,27,126,0.16)]">
      <span className="flex items-center gap-[8px]">Stock value <span className="text-[14px] font-medium text-[#261f8e]">{value}</span></span>
      {needs.map(x => (
        <span key={x.label} className="flex items-center gap-[4px]">
          <span className={`size-[8px] rounded-full ${x.dot}`} />{x.n} {x.label}
        </span>
      ))}
      <Kbd>O</Kbd>
    </button>
  )
}

export function Toolbar({
  search,
  onSearch,
  selectedCategory,
  onOpenCategoryFilter,
  view,
  onView,
  onAdd,
}: {
  search: string
  onSearch: (v: string) => void
  selectedCategory: string[]
  onOpenCategoryFilter: () => void
  view: View
  onView: (v: View) => void
  onAdd: () => void
}) {
  const catObj = selectedCategory.length ? ALL_CATEGORIES.find(c => c.label === selectedCategory[0]) : null

  return (
    <div className="flex gap-[8px] items-center w-full shrink-0">
      <SearchField value={search} onChange={onSearch} placeholder="Search by Product name" className="w-[440px] min-w-[240px] shrink" />

      <button
        onClick={onOpenCategoryFilter}
        title={selectedCategory.length ? `Category: ${selectedCategory.join(', ')} · C` : 'Filter by category · C'}
        className={`border flex gap-[6px] h-[51px] px-[16px] items-center justify-center rounded-[20px] shrink-0 transition-colors bg-white ${
          catObj ? 'border-[#261f8e]' : 'border-[#e4e4e4] hover:border-[#261f8e]/50'
        }`}
      >
        {catObj ? (
          <div className="border border-[#e4e4e4] rounded-full size-[30px] flex items-center justify-center overflow-hidden bg-white">
            <img alt={catObj.label} className="size-[24px] object-contain" src={catObj.img} />
          </div>
        ) : (
          <img alt="Categories" className="size-[22px]" src="/figma/ap-cat-icon.svg" />
        )}
        {selectedCategory.length > 1 && <span className="text-[12px] font-medium text-[#261f8e]">+{selectedCategory.length - 1}</span>}
        <Kbd>C</Kbd>
      </button>

      <FoldOnSelect><ViewSwitch view={view} onChange={onView} memory="products-view" height={51} /></FoldOnSelect>

      <div className="flex-[1_0_0] min-w-px" />

      <button
        onClick={onAdd}
        className="press bg-[#261f8e] flex gap-[8px] items-center justify-center px-[20px] py-[10px] h-[42px] rounded-[30px] shrink-0 font-medium leading-[1.2] text-[16px] text-white tracking-[-0.48px] whitespace-nowrap"
      >
        <img alt="" className="block size-[20px] shrink-0" src="/figma/cust-add.svg" />
        Add product
        <NavyKeys k="Alt +" />
      </button>
    </div>
  )
}

export function SelectionBar({ count, total, onSelectAll, onClear, onFeatureBuy, onAddStock, onEditPrices, onPrintBarcodes, onDelete }: {
  count: number
  total: number
  onSelectAll: () => void
  onClear: () => void
  onFeatureBuy: () => void
  onAddStock: () => void
  onEditPrices: () => void
  onPrintBarcodes: () => void
  onDelete: () => void
}) {
  return (
    <BulkBar noun="product" count={count} total={total} onSelectAll={onSelectAll} onClear={onClear} actions={[
      { label: 'Feature on BUY', icon: '/figma/3e808b47-b74f-4df9-b976-34e0782babd7.svg', onClick: onFeatureBuy, k: 'F' },
      { label: 'Add stock', icon: '/figma/prod-icon-add-stock.svg', onClick: onAddStock, k: 'A' },
      { label: 'Edit prices', icon: '/figma/ap-var-rupee.svg', onClick: onEditPrices, k: 'E' },
      { label: 'Print barcodes', icon: '/icons/barcode.svg', onClick: onPrintBarcodes, k: 'P' },
      { label: 'Delete', icon: '/icons/trash.svg', danger: true, onClick: onDelete, k: 'Delete' },
    ]} />
  )
}

// Figma 3948:88673 filter chips (All · With Discount), plus BUY Featured / In stock / Out of stock
export type ProductFilter = 'all' | 'discount' | 'buy' | 'in' | 'out'
const PRODUCT_FILTERS: { id: ProductFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'discount', label: 'With Discount' },
  { id: 'buy', label: 'BUY Featured' },
  { id: 'in', label: 'In stock' },
  { id: 'out', label: 'Out of stock' },
]

export function FiltersRow({
  filter,
  onFilter,
  picked,
  totalCount,
  sort,
  onSort,
}: {
  filter: ProductFilter
  onFilter: (f: ProductFilter) => void
  /** what else narrows the list (categories, a stock group): one chip each, click removes it */
  picked: { label: string; onClear: () => void }[]
  totalCount: number
  sort: SortMode
  onSort: (s: SortMode) => void
}) {
  const [sortOpen, setSortOpen] = useState(false)
  const sortLabels: Record<SortMode, string> = {
    default: 'Sort By',
    name: 'Name (A–Z)',
    'price-asc': 'Price (Low–High)',
    'price-desc': 'Price (High–Low)',
    'stock-asc': 'Stock (Low–High)',
  }

  return (
    <div className="flex gap-[16px] items-center w-full h-[29px] shrink-0 relative">
      <div className="flex gap-[8px] items-center self-stretch">
        <FilterChips options={PRODUCT_FILTERS} value={filter} onChange={onFilter} />
        {picked.map(c => (
          <button key={c.label} type="button" aria-label={`Remove ${c.label}`}
            onClick={c.onClear}
            className="press flex h-[29px] gap-[8px] items-center px-[16px] rounded-[15px] bg-[#261f8e14] text-[#261f8e] font-medium text-[12px] whitespace-nowrap"
          >
            {c.label}
            <img alt="" className="size-[10px]" src="/icons/close.svg" />
          </button>
        ))}
      </div>

      <div className="flex-1" />
      <p className="leading-[normal] font-medium text-[14px] text-black whitespace-nowrap">
        {totalCount} {totalCount === 1 ? 'Product' : 'Products'}
      </p>

      <div className="relative">
        <button onClick={() => setSortOpen(o => !o)} className="flex gap-[4px] items-center shrink-0">
          <img alt="" className="block size-[18px]" src={imgSort} />
          <p className="font-medium leading-[1.1] text-[#261f8e] text-[14px] tracking-[-0.42px] whitespace-nowrap">
            {sortLabels[sort]}
          </p>
        </button>
        {sortOpen && (
          <div className="absolute right-0 top-[26px] z-30 bg-white border border-[#e4e4e4] rounded-[14px] p-[6px] w-[176px] drop-shadow-[0_6px_18px_rgba(0,0,0,0.08)]">
            {(['default', 'name', 'price-asc', 'price-desc', 'stock-asc'] as SortMode[]).map(mode => (
              <button
                key={mode}
                onClick={() => { onSort(mode); setSortOpen(false) }}
                className={`w-full text-left px-[10px] py-[8px] rounded-[8px] text-[13px] ${
                  sort === mode ? 'bg-[#261f8e12] text-[#261f8e] font-medium' : 'text-[#2b2b2b] hover:bg-[#f6f6f9]'
                }`}
              >
                {mode === 'default' ? 'Default order' : sortLabels[mode]}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

const StockTag = ({ stock }: { stock: number | null }) =>
  stock == null || stock <= 0 ? <Tag tone="red">Out of Stock</Tag> : <Tag tone="green">In Stock: {stock}</Tag>

export function ProductGrid({
  products,
  onOpen,
  onToggleBuy,
  onAddStock,
  onShare,
  onPrintBarcode,
  onDelete,
  selectedIds,
  onToggleSelect,
  hi = -1,
}: {
  hi?: number
  products: Product[]
  onOpen: (p: Product) => void
  onToggleBuy: (id: string, val: boolean) => void
  onAddStock: (p: Product) => void
  onShare: (p: Product) => void
  onPrintBarcode: (p: Product) => void
  /** left out while rows are ticked: deleting then acts on the whole selection */
  onDelete?: (p: Product) => void
  selectedIds: Set<string>
  onToggleSelect: (id: string) => void
}) {
  return (
    <div className="grid grid-cols-5 gap-[16px] w-full animate-[fadeIn_200ms_ease-out]">
      {products.map((p, i) => (
        <div key={p.id} data-prow={i} className="min-w-0">
          <ProductCard
            img={p.img} name={p.name} price={sellingPrice(p)} active={i === hi} onClick={() => onOpen(p)}
            meta={<>{p.options > 1 ? `${p.options} variants` : 'No variants'} · Cost {p.cost}</>}
            tags={<StockTag stock={p.stock} />}
            topLeft={<Fade show={selectedIds.size > 0}><CheckboxCircle checked={selectedIds.has(p.id)} onClick={() => onToggleSelect(p.id)} /></Fade>}
            topRight={<KeyBadge k="F" on={i === hi}><span className="flex" style={{ zoom: 46 / 65 }}><BuyToggle on={p.featuredOnBuy} onChange={v => onToggleBuy(p.id, v)} /></span></KeyBadge>}
            bottom={<ProductActions p={p} on={i === hi} onPhoto onAddStock={onAddStock} onShare={onShare} onPrintBarcode={onPrintBarcode} selecting={selectedIds.size > 0} onDelete={onDelete} />}
          />
        </div>
      ))}
    </div>
  )
}

/** Small key cap pinned on a row action while that row is highlighted, so the key is learnt where it is used. */
function KeyBadge({ k, on, fill, children }: { k: string; on: boolean; fill?: boolean; children: React.ReactNode }) {
  return (
    <span className={`relative flex ${fill ? 'w-full min-w-0' : ''}`}>
      {children}
      {on && <span aria-hidden className="pointer-events-none absolute -right-[4px] -top-[8px] flex h-[16px] min-w-[16px] items-center justify-center rounded-[4px] bg-[#261f8e] px-[4px] text-[10px] font-medium leading-none text-white">{k}</span>}
    </span>
  )
}

/** Add stock, Share, Print barcode, Delete: the same round buttons on a list row and on a grid card. */
function ProductActions({ p, on, onPhoto, selecting, onAddStock, onShare, onPrintBarcode, onDelete }: {
  p: Product; on: boolean; onPhoto?: boolean; /** rows are ticked: Delete is in the selection bar */ selecting: boolean
  onAddStock: (p: Product) => void; onShare: (p: Product) => void; onPrintBarcode: (p: Product) => void; onDelete?: (p: Product) => void
}) {
  const items: [string, string, string, (p: Product) => void][] = [
    ['A', 'Add stock', 'add-stock', onAddStock], ['L', 'Share', 'sent', onShare], ['P', 'Print barcode', 'barcode', onPrintBarcode],
  ]
  return (
    <div className="flex items-center gap-[8px]">
      {items.map(([k, label, icon, run]) => (
        <KeyBadge key={k} k={k} on={on}>
          <button type="button" onClick={() => run(p)} aria-label={`${label}: ${p.name}`} title={`${label} (${k})`}
            className="press flex size-[38px] items-center justify-center rounded-[100px] border border-[#261f8e] bg-white hover:bg-[#f4f3ff]">
            <img alt="" className="size-[18px]" src={`/figma/prod-icon-${icon}.svg`} />
          </button>
        </KeyBadge>
      ))}
      {onDelete && <Fade show={!selecting}><DeleteIconButton size="md" onPhoto={onPhoto} label={`Delete ${p.name}`} shortcut="Del" shortcutOn={on} onClick={() => onDelete(p)} /></Fade>}
    </div>
  )
}

// a wide list spreads out (32px between columns); a narrow one keeps that room for the product name
const COLS = 'grid grid-cols-[20px_1fr_96px_168px_160px_88px_176px] gap-[24px] @min-[1240px]:gap-[32px] tall:grid-cols-[20px_1fr_96px_160px_88px_176px] tall:gap-[16px] items-center'
/** the product sits 16px from its checkbox; every other gap is the full one */
const CLOSE = '-ml-[8px] @min-[1240px]:-ml-[16px] min-w-0 tall:ml-0'
/** every label starts on the same left line as the content under it */
const HEADS = ['Product', 'Stock', 'Selling Price', 'Purchase Price', 'Feature on BUY', 'Actions']

/** Product list cell: photo (or lavender blank) · name / grey second line. Shared by the Products table and Top selling products. */
export function ProductCell({ img, name, sub }: { img: string | null | undefined; name: string; sub: string }) {
  return (
    <div className="flex gap-[12px] items-center min-w-0">
      {img ? (
        <img alt="" className="h-[45px] w-[43px] object-cover rounded-[12px] shrink-0" src={img} />
      ) : (
        <div className="h-[45px] w-[43px] rounded-[12px] bg-[#eeedf8] shrink-0" />
      )}
      <div className="flex flex-col gap-[2px] min-w-0 font-normal whitespace-nowrap">
        <p className="leading-[normal] overflow-hidden text-ellipsis text-[14px] text-black">{name}</p>
        <p className="leading-[normal] text-[#8b8b8b] text-[12px] truncate">{sub}</p>
      </div>
    </div>
  )
}

function CheckboxCircle({ checked, onClick }: { checked: CheckValue; onClick: () => void }) {
  return <Checkbox value={checked} onChange={onClick} />
}

export function ProductTable({
  products,
  selectedIds,
  onToggleSelect,
  onToggleAll,
  onOpen,
  onToggleBuy,
  onAddStock,
  onShare,
  onPrintBarcode,
  onDelete,
  onHi,
  hi = -1,
  ...price
}: PriceCellActions & {
  hi?: number
  /** the cursor went into a price on this row */
  onHi: (row: number) => void
  products: Product[]
  selectedIds: Set<string>
  onToggleSelect: (id: string) => void
  onToggleAll: () => void
  onOpen: (p: Product) => void
  onToggleBuy: (id: string, val: boolean) => void
  onAddStock: (p: Product) => void
  onShare: (p: Product) => void
  onPrintBarcode: (p: Product) => void
  onDelete?: (p: Product) => void
}) {
  const allChecked = products.length > 0 && products.every(p => selectedIds.has(p.id))
  return (
    <div className="@container flex flex-col w-full">
      {/* stays on top while the list scrolls */}
      <div className="sticky -top-px -mt-px pt-px z-20 -mx-[8px] bg-white px-[8px]">
      <div className={`${COLS} pb-[8px]`}>
        <CheckboxCircle checked={allChecked || (selectedIds.size > 0 && 'mixed')} onClick={onToggleAll} />
        {HEADS.map(h => (
          <p key={h} className={`font-medium text-[#8b8b8b] text-[12px] whitespace-nowrap ${h === 'Purchase Price' ? 'tall:hidden' : ''} ${h === 'Product' ? CLOSE : ''}`}>{h}</p>
        ))}
      </div>
      <TableSeparator />
      </div>
      {products.map((p, i) => {
        const checked = selectedIds.has(p.id)
        const on = i === hi
        return (
          <div key={p.id}>
            {i > 0 && <TableSeparator />}
            <div
              data-prow={i}
              onClick={() => onOpen(p)}
              className={`${COLS} scroll-mt-[32px] -mx-[8px] px-[8px] py-[16px] h-[77px] cursor-pointer transition-colors ${on ? ROW_ON : ROW_HOVER}`}
            >
              <span onClick={e => e.stopPropagation()} className="flex"><KeyBadge k="X" on={on}><CheckboxCircle checked={checked} onClick={() => onToggleSelect(p.id)} /></KeyBadge></span>
              <div className={CLOSE}><ProductCell img={p.img} name={p.name} sub={p.variantsSubtitle} /></div>
              <div className="flex"><StockTag stock={p.stock} /></div>
              <div className="flex min-w-0" onClick={e => e.stopPropagation()}>
                <KeyBadge k="E" on={on} fill><PriceCell p={p} kind="sell" row={i} onFocus={() => onHi(i)} {...price} /></KeyBadge>
              </div>
              <div className="flex min-w-0 tall:hidden" onClick={e => e.stopPropagation()}>
                <KeyBadge k="R" on={on} fill><PriceCell p={p} kind="cost" row={i} onFocus={() => onHi(i)} {...price} /></KeyBadge>
              </div>
              <div className="flex" onClick={e => e.stopPropagation()}>
                <KeyBadge k="F" on={on}><BuyToggle on={p.featuredOnBuy} onChange={v => onToggleBuy(p.id, v)} /></KeyBadge>
              </div>
              <div className="flex" onClick={e => e.stopPropagation()}>
                <ProductActions p={p} on={on} onAddStock={onAddStock} onShare={onShare} onPrintBarcode={onPrintBarcode} selecting={selectedIds.size > 0} onDelete={onDelete} />
              </div>
            </div>
          </div>
        )
      })}
      <TableSeparator />
    </div>
  )
}

function PageBtn({
  children,
  current,
  disabled,
  arrow,
  onClick,
}: {
  children: React.ReactNode
  current?: boolean
  disabled?: boolean
  arrow?: boolean
  onClick?: () => void
}) {
  return (
    <button
      disabled={disabled}
      onClick={onClick}
      className={`flex h-[32px] items-center justify-center min-w-[32px] ${arrow ? 'w-[32px]' : 'px-[8px]'} rounded-[30px] shrink-0 font-medium leading-[normal] text-[13px] whitespace-nowrap ${
        current ? 'bg-[rgba(38,31,142,0.1)] text-[#261f8e]' : 'bg-white border border-[#e4e4e4] text-[#424242]'
      } ${disabled ? 'opacity-40 cursor-default' : 'hover:border-[#261f8e]'}`}
    >
      {children}
    </button>
  )
}

export function TableFooter({
  view,
  page,
  totalPages,
  totalCount,
  pageSize,
  onPage,
}: {
  view: View
  page: number
  totalPages: number
  totalCount: number
  pageSize: number
  onPage: (p: number) => void
}) {
  const start = totalCount === 0 ? 0 : (page - 1) * pageSize + 1
  const end = Math.min(page * pageSize, totalCount)
  const hints = [
    { keys: [{ icon: imgKUp }, { icon: imgKDownExact }], label: 'Move' },
    ...(view === 'list' ? [{ keys: [{ text: 'X' }], label: 'Select' }] : []),
    { keys: [{ icon: imgKEnter }], label: 'Open product' },
    { keys: [{ text: 'Alt' }, { text: '+' }], label: 'Add product' },
    { keys: [{ text: 'V' }], label: 'Switch view' },
  ]
  return (
    <div className="flex items-center justify-between py-[12px] h-[56px] w-full shrink-0">
      <p className="leading-[normal] font-normal text-[#8b8b8b] text-[12px] whitespace-nowrap">
        Showing {start}–{end} of {totalCount} products
      </p>
      <div className="flex gap-[6px] items-center">
        <PageBtn arrow disabled={page <= 1} onClick={() => onPage(page - 1)}>
          <img alt="Previous" className="block size-[18px]" src={imgPrev} />
        </PageBtn>
        {Array.from({ length: totalPages }, (_, i) => i + 1).map(n => (
          <PageBtn key={n} current={n === page} onClick={() => onPage(n)}>{n}</PageBtn>
        ))}
        <PageBtn arrow disabled={page >= totalPages} onClick={() => onPage(page + 1)}>
          <img alt="Next" className="block size-[18px]" src={imgNext} />
        </PageBtn>
      </div>
      <div className="flex gap-[16px] items-center py-[2px]">
        {hints.map(h => <KbdHint key={h.label} keys={h.keys} label={h.label} />)}
      </div>
    </div>
  )
}
