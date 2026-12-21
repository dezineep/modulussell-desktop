import { useState } from 'react'
import { SearchField } from '../../components/ui/Field'
import { ROW_ON, ROW_HOVER } from '../../components/ui/rowStyles'
import ViewSwitch from '../../components/ui/ViewSwitch'
import { FoldOnSelect } from '../../components/ui/SearchFilters'
import FilterChips from '../../components/ui/FilterChips'
import BulkBar from '../../components/ui/BulkBar'
import Checkbox, { type CheckValue } from '../../components/ui/Checkbox'
import { DeleteIconButton } from '../../components/ui/IconButton'
import { KbdHint, Tag } from './addproduct/parts/ui'
import { NavyKeys } from '../../components/ui/Kbd'
import { BuyToggle } from '../../components/ui/Toggle'
import { TableSeparator } from './addproduct/parts/fields'
import Kbd from '../../components/ui/Kbd'
import { ALL_CATEGORIES, type Product, type StockHealth } from './data'

const imgSort = '/figma/06f78f89-dde9-48c1-ab78-a20b56677a8e.svg'
const imgChevron = '/figma/f9513e71-41cc-4f19-a9af-e8d30a761b72.svg'
const imgPrev = '/figma/27259a21-b7f9-4171-b1e3-e0692ea7d170.svg'
const imgNext = '/figma/87a14901-b7d3-4813-b814-6c515c52243c.svg'
const imgKUp = '/figma/856b1799-4d59-417b-b858-c4b473f25c57.svg'
const imgKEnter = '/figma/dbe1c6c4-29e8-496f-a915-b410fbd4d0b9.svg'
const imgKDownExact = '/figma/0019f18f-4283-43f2-b2fe-a0fdea51691e.svg'

export type View = 'grid' | 'list'
export type SortMode = 'default' | 'name' | 'price-asc' | 'price-desc' | 'stock-asc'

export function StockSummaryBar({
  stockValueLabel,
  totalProducts,
  availableToSell,
  healthyCount,
  lowCount,
  outCount,
  activeHealth,
  onToggleHealth,
  onOpenOverview,
}: {
  stockValueLabel: string
  totalProducts: number
  availableToSell: number
  healthyCount: number
  lowCount: number
  outCount: number
  activeHealth: StockHealth | null
  onToggleHealth: (h: StockHealth) => void
  onOpenOverview: () => void
}) {
  const pills: {
    id: StockHealth
    label: string
    count: number
    dot: string
    bg: string
    activeBg: string
    activeBorder: string
    text: string
  }[] = [
    {
      id: 'healthy',
      label: 'Healthy',
      count: healthyCount,
      dot: '#178554',
      bg: 'bg-[#1785540f]',
      activeBg: 'bg-[#e6f5ed]',
      activeBorder: 'border-[#178554]',
      text: 'text-[#145334]',
    },
    {
      id: 'low',
      label: 'Running low',
      count: lowCount,
      dot: '#c2730d',
      bg: 'bg-[#c2730d12]',
      activeBg: 'bg-[#fdf3e3]',
      activeBorder: 'border-[#c2730d]',
      text: 'text-[#6e4206]',
    },
    {
      id: 'out',
      label: 'Out of stock',
      count: outCount,
      dot: '#d92e33',
      bg: 'bg-[#d92e3310]',
      activeBg: 'bg-[#fde9ea]',
      activeBorder: 'border-[#d92e33]',
      text: 'text-[#7a181b]',
    },
  ]

  return (
    <div className="bg-white border border-[#e4e4e4] flex items-center gap-[18px] px-[20px] py-[12px] rounded-[18px] w-full shrink-0">
      <div className="flex items-baseline gap-[8px] whitespace-nowrap">
        <p className="font-normal text-[#767676] text-[12px]">Stock value</p>
        <p className="font-semibold text-[#111] text-[18px] leading-none">{stockValueLabel}</p>
        <p className="font-normal text-[#8a8989] text-[12px]">
          · {totalProducts} products · {availableToSell} available to sell
        </p>
      </div>

      <div className="h-[24px] w-px bg-[#ececec] shrink-0" />

      <div className="flex items-center gap-[8px] flex-1 min-w-0">
        {pills.map(pill => {
          const active = activeHealth === pill.id
          return (
            <button
              key={pill.id}
              onClick={() => onToggleHealth(pill.id)}
              className={`flex items-center gap-[8px] h-[28px] px-[12px] rounded-[999px] text-[12px] border transition-colors whitespace-nowrap ${
                active
                  ? `${pill.activeBg} ${pill.activeBorder} ${pill.text}`
                  : `${pill.bg} border-transparent text-[#2b2b2b] hover:border-[#d9d9e0]`
              }`}
            >
              <span className="size-[7px] rounded-full shrink-0" style={{ backgroundColor: pill.dot }} />
              <span className="font-normal">{pill.label}</span>
              <span className="font-semibold">{pill.count}</span>
              {active && <img alt="Clear" className="size-[10px] ml-[2px]" src="/icons/close.svg" />}
            </button>
          )
        })}
      </div>

      <div className="h-[24px] w-px bg-[#ececec] shrink-0" />

      <button
        onClick={onOpenOverview}
        className="flex items-center gap-[4px] font-medium text-[#261f8e] text-[13px] hover:underline whitespace-nowrap shrink-0"
      >
        See stock overview
        <img alt="" className="size-[16px]" src="/figma/prod-chevron-right.svg" />
      </button>
    </div>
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

export function SelectionBar({ count, total, onSelectAll, onClear, onFeatureBuy, onPrintBarcodes, onDelete }: {
  count: number
  total: number
  onSelectAll: () => void
  onClear: () => void
  onFeatureBuy: () => void
  onPrintBarcodes: () => void
  onDelete: () => void
}) {
  return (
    <BulkBar noun="product" count={count} total={total} onSelectAll={onSelectAll} onClear={onClear} actions={[
      { label: 'Feature on BUY', icon: '/figma/3e808b47-b74f-4df9-b976-34e0782babd7.svg', onClick: onFeatureBuy, k: 'F' },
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
  selectedCategory,
  onClearCategory,
  totalCount,
  sort,
  onSort,
}: {
  filter: ProductFilter
  onFilter: (f: ProductFilter) => void
  selectedCategory: string[]
  onClearCategory: (category: string) => void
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
      <div className="flex gap-[4px] items-center self-stretch">
        <FilterChips options={PRODUCT_FILTERS} value={filter} onChange={onFilter} />
        {selectedCategory.map(c => (
          <button key={c}
            onClick={() => onClearCategory(c)}
            className="flex gap-[6px] items-center px-[12px] py-[6px] rounded-[10px] bg-[#261f8e14] text-[#261f8e] font-medium text-[12px] whitespace-nowrap"
          >
            {c}
            <img alt="Clear" className="size-[10px]" src="/icons/close.svg" />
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

function ProductCard({
  p,
  onOpen,
  onToggleBuy,
  onAddStock,
  onShare,
  onPrintBarcode,
}: {
  p: Product
  onOpen: () => void
  onToggleBuy: (val: boolean) => void
  onAddStock: () => void
  onShare: () => void
  onPrintBarcode: () => void
}) {
  return (
    <div onClick={onOpen} className="flex flex-col gap-[8px] items-start min-w-0 cursor-pointer group">
      <div className="border border-[#ececf1] aspect-square overflow-clip relative rounded-[10px] w-full bg-white">
        {p.img ? (
          <img
            alt={p.name}
            className="absolute inset-0 object-cover rounded-[10px] size-full transition-transform duration-300 group-hover:scale-[1.04]"
            src={p.img}
          />
        ) : (
          <div className="absolute inset-0 bg-[#eeedf8] rounded-[10px]" />
        )}

        <div
          onClick={e => e.stopPropagation()}
          className="absolute right-[7px] top-[7px]"
          style={{ zoom: 46 / 65 }}
        >
          <BuyToggle on={p.featuredOnBuy} onChange={onToggleBuy} />
        </div>

        <div
          onClick={e => e.stopPropagation()}
          className="absolute bottom-[7px] left-[7px] flex gap-[6px] items-center"
        >
          <button
            onClick={onAddStock}
            aria-label="Add stock"
            className="press bg-white border border-[#261f8e] flex items-center justify-center rounded-[100px] size-[36px] hover:bg-[#f4f3ff]"
          >
            <img alt="" className="size-[18px]" src="/figma/prod-icon-add-stock.svg" />
          </button>
          <button
            onClick={onShare}
            aria-label="Share"
            className="press bg-white border border-[#261f8e] flex items-center justify-center rounded-[100px] size-[36px] hover:bg-[#f4f3ff]"
          >
            <img alt="" className="size-[18px]" src="/figma/prod-icon-sent.svg" />
          </button>
          <button
            onClick={onPrintBarcode}
            aria-label="Print barcode"
            className="press bg-white border border-[#261f8e] flex items-center justify-center rounded-[100px] size-[36px] hover:bg-[#f4f3ff]"
          >
            <img alt="" className="size-[18px]" src="/figma/prod-icon-barcode.svg" />
          </button>
        </div>
      </div>

      <p className="leading-[normal] font-normal overflow-hidden text-[13px] text-black text-ellipsis w-full whitespace-nowrap">
        {p.name}
      </p>

      <div className="flex flex-col gap-[4px] items-start leading-[normal] w-full whitespace-nowrap">
        <p className="font-semibold text-[#424242] text-[15px]">{p.price}</p>
        <p className="font-normal overflow-hidden text-[#8a8989] text-[12px] text-ellipsis w-full">
          {p.options > 1 ? `${p.options} variants` : 'No variants'} · Cost {p.cost}
        </p>
      </div>

      <div className="flex flex-wrap gap-[4px] items-start w-full">
        <StockTag stock={p.stock} />
      </div>
    </div>
  )
}

export function ProductGrid({
  products,
  onOpen,
  onToggleBuy,
  onAddStock,
  onShare,
  onPrintBarcode,
  hi = -1,
}: {
  hi?: number
  products: Product[]
  onOpen: (p: Product) => void
  onToggleBuy: (id: string, val: boolean) => void
  onAddStock: (p: Product) => void
  onShare: (p: Product) => void
  onPrintBarcode: (p: Product) => void
}) {
  return (
    <div className="grid grid-cols-5 gap-[20px] w-full animate-[fadeIn_200ms_ease-out]">
      {products.map((p, i) => (
        <div key={p.id} data-prow={i} className={`min-w-0 rounded-[12px] ${i === hi ? 'outline outline-2 outline-offset-4 outline-[#261f8e]' : ''}`}>
        <ProductCard
          p={p}
          onOpen={() => onOpen(p)}
          onToggleBuy={val => onToggleBuy(p.id, val)}
          onAddStock={() => onAddStock(p)}
          onShare={() => onShare(p)}
          onPrintBarcode={() => onPrintBarcode(p)}
        />
        </div>
      ))}
    </div>
  )
}

/** Small key cap pinned on a row action while that row is highlighted, so the key is learnt where it is used. */
function KeyBadge({ k, on, children }: { k: string; on: boolean; children: React.ReactNode }) {
  return (
    <span className="relative flex">
      {children}
      {on && <span aria-hidden className="pointer-events-none absolute -right-[4px] -top-[8px] flex h-[16px] min-w-[16px] items-center justify-center rounded-[4px] bg-[#261f8e] px-[4px] text-[10px] font-medium leading-none text-white">{k}</span>}
    </span>
  )
}

const colsClass = (showDelete: boolean) =>
  `grid ${showDelete ? 'grid-cols-[20px_1fr_130px_120px_120px_100px_184px_18px]' : 'grid-cols-[20px_1fr_130px_120px_120px_100px_142px_18px]'} gap-[12px] items-center`
const HEADS: [string, string][] = [
  ['Product', ''],
  ['Stock', ''],
  ['Selling Price', 'justify-self-end'],
  ['Purchase Price', 'justify-self-end'],
  ['Feature on BUY', 'justify-self-center'],
  ['Actions', 'justify-self-center'],
]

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
  hi = -1,
}: {
  hi?: number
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
  const showDelete = !!onDelete && selectedIds.size === 0
  const cols = colsClass(showDelete)
  return (
    <div className="flex flex-col w-full">
      <div className={`${cols} py-[12px] h-[42px]`}>
        <CheckboxCircle checked={allChecked || (selectedIds.size > 0 && 'mixed')} onClick={onToggleAll} />
        {HEADS.map(([h, c]) => (
          <p key={h} className={`font-medium text-[#8b8b8b] text-[12px] whitespace-nowrap ${c}`}>{h}</p>
        ))}
        <span />
      </div>
      {products.map((p, i) => {
        const checked = selectedIds.has(p.id)
        const on = i === hi
        return (
          <div key={p.id}>
            <TableSeparator />
            <div
              data-prow={i}
              onClick={() => onOpen(p)}
              className={`${cols} -mx-[8px] px-[8px] py-[16px] h-[77px] cursor-pointer transition-colors ${on ? ROW_ON : ROW_HOVER}`}
            >
              <span onClick={e => e.stopPropagation()} className="flex"><KeyBadge k="X" on={on}><CheckboxCircle checked={checked} onClick={() => onToggleSelect(p.id)} /></KeyBadge></span>
              <ProductCell img={p.img} name={p.name} sub={p.variantsSubtitle} />
              <div className="flex"><StockTag stock={p.stock} /></div>
              <p className="leading-[normal] justify-self-end font-medium text-[14px] text-black whitespace-nowrap">{p.price}</p>
              <p className="leading-[normal] justify-self-end font-normal text-[#5a5a5a] text-[14px] whitespace-nowrap">{p.cost}</p>
              <div className="flex justify-self-center" onClick={e => e.stopPropagation()}>
                <KeyBadge k="F" on={on}><BuyToggle on={p.featuredOnBuy} onChange={v => onToggleBuy(p.id, v)} /></KeyBadge>
              </div>
              <div className="flex gap-[8px] items-center justify-self-center" onClick={e => e.stopPropagation()}>
                <KeyBadge k="A" on={on}>
                <button
                  onClick={() => onAddStock(p)}
                  aria-label="Add stock" title="Add stock (A)"
                  className="press bg-white border border-[#261f8e] flex items-center justify-center rounded-[100px] size-[38px] hover:bg-[#f4f3ff]"
                >
                  <img alt="" className="size-[18px]" src="/figma/prod-icon-add-stock.svg" />
                </button></KeyBadge>
                <KeyBadge k="L" on={on}>
                <button
                  onClick={() => onShare(p)}
                  aria-label="Share" title="Share (L)"
                  className="press bg-white border border-[#261f8e] flex items-center justify-center rounded-[100px] size-[38px] hover:bg-[#f4f3ff]"
                >
                  <img alt="" className="size-[18px]" src="/figma/prod-icon-sent.svg" />
                </button></KeyBadge>
                <KeyBadge k="P" on={on}>
                <button
                  onClick={() => onPrintBarcode(p)}
                  aria-label="Print barcode" title="Print barcode (P)"
                  className="press bg-white border border-[#261f8e] flex items-center justify-center rounded-[100px] size-[38px] hover:bg-[#f4f3ff]"
                >
                  <img alt="" className="size-[18px]" src="/figma/prod-icon-barcode.svg" />
                </button></KeyBadge>
                {showDelete && <DeleteIconButton size="md" label={`Delete ${p.name}`} shortcut="Del" shortcutOn={on} onClick={() => onDelete!(p)} />}
              </div>
              <img alt="" className="justify-self-end block size-[18px]" src={imgChevron} />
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
