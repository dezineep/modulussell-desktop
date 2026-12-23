// 6 BUY settings (Figma 3297:39599 · tab content 3297:39692).
import { getUnitShort } from '../../../../data/units'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { KbdHint } from '../../../../components/ui/Kbd'
import { ScreenHeader } from '../parts/fields'
import { Toggle } from '../stock/parts'
import { getBatchStats, type AddProductDraft } from '../addProductState'
import { DashedLine } from './parts'
import CategoryPicker from '../CategoryPicker'
import { StagePortal } from '../../../../nav'
import BuyVariantsModal from '../../BuyVariantsModal'
import type { VariantOption } from '../../data'
import { useSquareCrop } from '../../../../components/ui/SquareCrop'

const ic = {
  chevronRight: '/figma/apbuy-chevron-right.svg',
  dotLive: '/figma/apbuy-dot-live.svg',
  dotOff: '/figma/apbuy-dot-off.svg',
  dotStock: '/figma/apbuy-dot-stock.svg',
  name: '/figma/apbuy-pencil-edit-02.svg',
  mrp: '/figma/apbuy-discount-tag-01.svg',
  photo: '/figma/apbuy-photo-camera.svg',
  stock: '/figma/apbuy-package.svg',
  category: '/figma/apbuy-category.svg',
}

/** "0.5" + "Kg" → "500 g"; "2" + "Kg" → "2 kg"; other units → "2 pc", "2 box". */
function formatMin(qty: string, unit: string) {
  const n = Number(qty) || 0
  if (!n) return ''
  if (unit === 'Kg' && n < 1) return `${Math.round(n * 1000)} g`
  if (unit === 'Litre' && n < 1) return `${Math.round(n * 1000)} ml`
  return `${n.toLocaleString('en-IN')} ${getUnitShort(unit)}`
}

function SectionLabel({ left, right }: { left: string; right?: string }) {
  return (
    <div className="flex items-center justify-between gap-[8px] leading-[1.2] text-[12px] whitespace-nowrap">
      <p className="font-medium text-black">{left}</p>
      {right && <p className="font-normal text-[#757575]">{right}</p>}
    </div>
  )
}

function ToggleRow({ title, sub, on, onChange }: { title: string; sub: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex gap-[16px] items-center w-full">
      <div className="flex flex-1 flex-col gap-[4px] leading-[1.2] min-w-0">
        <p className="font-medium text-[14px] text-black">{title}</p>
        <p className="font-normal text-[#8a8989] text-[12px]">{sub}</p>
      </div>
      <Toggle on={on} onChange={onChange} />
    </div>
  )
}

/** Editable value box in the checklist (Figma: px-16 py-12 r16, 15px). Typing saves straight to the draft. */
function ValueBox({ width, value, placeholder, prefix, suffix, numeric, onChange, onClick, label }: {
  width: number; value: string; placeholder: string; prefix?: string; suffix?: string; numeric?: boolean; label: string
  onChange?: (v: string) => void
  /** read-only box (e.g. batch-wise stock): clicking jumps to where it's edited */
  onClick?: () => void
}) {
  const box = 'bg-white border-2 border-[#c4c4c4] focus-within:border-[#261f8e] hover:border-[#8c8c8c] transition-colors flex gap-[8px] items-center h-[44px] px-[16px] rounded-[14px] shrink-0 leading-[1.2] cursor-text'
  if (!onChange) return (
    <button type="button" onClick={onClick} className={`${box} text-left`} style={{ width }}>
      <span className={`flex-1 min-w-0 truncate font-normal text-[16px] ${value ? 'text-[#2b2b2b]' : 'text-[#8c8c8c]'}`}>{value || placeholder}</span>
      {suffix && <span className="font-normal text-[#8a8989] text-[16px] whitespace-nowrap">{suffix}</span>}
    </button>
  )
  return (
    <label className={box} style={{ width }}>
      {prefix && <span className={`font-normal text-[16px] ${value ? 'text-[#2b2b2b]' : 'text-[#8c8c8c]'}`}>{prefix}</span>}
      <input aria-label={label} value={value} placeholder={placeholder} inputMode={numeric ? 'decimal' : undefined}
        onChange={e => onChange(numeric ? e.target.value.replace(/[^\d.]/g, '').replace(/(\..*)\./g, '$1') : e.target.value)}
        className="flex-1 min-w-0 bg-transparent outline-none font-normal text-[16px] text-[#2b2b2b] placeholder:text-[#8c8c8c]" />
      {suffix && <span className="font-normal text-[#8a8989] text-[16px] whitespace-nowrap">{suffix}</span>}
    </label>
  )
}

function OutlinePill({ children, onClick }: { children: ReactNode; onClick?: () => void }) {
  return (
    <button type="button" onClick={onClick}
      className="press bg-white border border-[#261f8e] hover:bg-[rgba(38,31,142,0.04)] flex items-center px-[16px] py-[8px] rounded-[30px] shrink-0 font-medium leading-[1.2] text-[#261f8e] text-[14px] whitespace-nowrap transition-colors">
      {children}
    </button>
  )
}

export default function BuyTab({
  draft,
  onChange,
  onOpenVariants: onEditVariants,
  onOpenBasic,
}: {
  draft?: AddProductDraft
  onChange?: (patch: Partial<AddProductDraft>) => void
  /** jump to the Variants section (to add stock) */
  onOpenVariants?: () => void
  /** jump to Basic details; `field` is the label of the field to put the cursor in */
  onOpenBasic?: (field?: string) => void
}) {
  const customQty = draft?.customQtyOn ?? true
  const setCustomQty = (v: boolean) => onChange?.({ customQtyOn: v })

  const unit = draft?.unit ?? 'Kg'
  const unitShort = getUnitShort(unit)
  const minLabel = formatMin(draft?.minQty ?? '1', unit)

  // Variants on BUY (only when the product has variants)
  // on by default: a variant goes live as soon as it has stock, unless it was turned off here
  const variants = draft?.variants ?? []
  const [variantsOpen, setVariantsOpen] = useState(false)
  const openVariants = () => setVariantsOpen(true)
  const saveVariants = (vs: VariantOption[]) => onChange?.({ variants: variants.map(v => ({ ...v, featuredOnBuy: vs.find(x => x.id === v.id)?.featuredOnBuy ?? v.featuredOnBuy })) })
  const hasVariants = variants.length > 0
  const live = variants.filter(v => v.featuredOnBuy && Number(v.stock) > 0).length
  const off = variants.filter(v => !v.featuredOnBuy).length
  const needsStock = variants.filter(v => v.featuredOnBuy && !(Number(v.stock) > 0)).length


  // Needed to go live — live from the draft
  const name = draft?.name.trim() ?? ''
  const mrp = Number(draft?.mrp) || 0
  const photo = draft?.photos[0]
  const stockQty = draft?.stockMode === 'single' ? Number(draft.singleStock) || 0
    : draft?.stockMode === 'batch' ? getBatchStats(draft.batches).totalQty : 0
  const category = draft?.category.split(/\s*[›>/]\s*/).filter(Boolean).pop() ?? ''

  // Add photo → file picker + square crop; Choose category → category picker (same pop-ups as Basic details)
  const [catOpen, setCatOpen] = useState(false)
  const photoInput = useRef<HTMLInputElement>(null)
  const [cropEl, cropSquare] = useSquareCrop()
  const addPhotos = (files: FileList | null) =>
    cropSquare(Array.from(files ?? []).filter(f => /^image\/(png|jpe?g)$/.test(f.type)), urls => onChange?.({ photos: [...(draft?.photos ?? []), ...urls] }))
  const openPhoto = () => photoInput.current?.click()
  const openCategory = () => setCatOpen(true)

  const checklist: { key: string; icon: string; title: string; done: boolean; right: ReactNode }[] = [
    { key: 'name', icon: ic.name, title: 'Product name', done: !!name,
      right: <ValueBox width={260} label="Product name" value={draft?.name ?? ''} placeholder="Add a name" onChange={v => onChange?.({ name: v })} /> },
    { key: 'mrp', icon: ic.mrp, title: 'MRP / Rate', done: mrp > 0,
      right: <ValueBox width={180} label="MRP / Rate" numeric prefix="₹" suffix={`/ ${unit}`} value={draft?.mrp ?? ''} placeholder="0" onChange={v => onChange?.({ mrp: v })} /> },
    { key: 'photo', icon: ic.photo, title: 'Product photo', done: !!photo,
      right: (
        <div className="flex gap-[8px] items-center shrink-0">
          {photo && <img alt="" className="size-[44px] rounded-[10px] object-cover border border-[#e4e4e4]" src={photo} />}
          <OutlinePill onClick={openPhoto}>{photo ? 'Add more' : 'Add photo'}</OutlinePill>
        </div>
      ) },
    { key: 'stock', icon: ic.stock, title: 'Stock in hand', done: stockQty > 0,
      right: draft?.stockMode === 'batch'
        // batch-wise stock is edited batch by batch in Basic details
        ? <ValueBox width={180} label="Stock in hand" suffix={unitShort} value={stockQty ? stockQty.toLocaleString('en-IN') : ''} placeholder="0" onClick={() => onOpenBasic?.('Stock')} />
        : <ValueBox width={180} label="Stock in hand" numeric suffix={unitShort} value={draft?.singleStock ?? ''} placeholder="0"
            onChange={v => onChange?.({ singleStock: v, stockMode: v ? 'single' : 'none' })} /> },
    { key: 'category', icon: ic.category, title: 'Category', done: !!category,
      right: <OutlinePill onClick={openCategory}>{category || 'Choose category'}</OutlinePill> },
  ]
  const doneCount = checklist.filter(c => c.done).length
  const allDone = doneCount === checklist.length

  // Keyboard: ↑ ↓ move through the rows (custom quantity, variants, checklist), Enter opens the row, Space flips the toggle
  const FIELD: Record<string, string> = { name: 'Product Name', mrp: 'MRP / Rate', photo: 'photo', stock: 'Stock', category: 'Category' }
  const rows: { key: string; run: () => void }[] = [
    { key: 'qty', run: () => setCustomQty(!customQty) },
    ...(hasVariants ? [{ key: 'variants', run: openVariants }] : []),
    ...checklist.map(c => ({ key: c.key, run: c.key === 'photo' ? openPhoto : c.key === 'category' ? openCategory
      : () => {
        // Enter puts the cursor in the row's own field; batch-wise stock has none, so it jumps to Basic details
        const box = document.querySelector<HTMLInputElement>(`[data-buyrow="${c.key}"] input`)
        if (box) box.focus(); else onOpenBasic?.(FIELD[c.key])
      } })),
  ]
  const [hi, setHi] = useState(-1)
  const rootRef = useRef<HTMLDivElement>(null)
  const ref = useRef({ rows, hi })
  ref.current = { rows, hi }
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const { rows: r, hi: h } = ref.current
      const el = e.target instanceof HTMLElement ? e.target : null
      if (e.altKey || e.ctrlKey || e.metaKey || e.defaultPrevented || el?.closest('input, textarea') || [...document.querySelectorAll('[data-popup], [aria-modal]')].some(m => !m.contains(rootRef.current))) return
      const go = (n: number) => { e.preventDefault(); setHi(n) }
      if (e.key === 'ArrowDown') return go(Math.min(r.length - 1, h + 1))
      if (e.key === 'ArrowUp') return go(Math.max(0, h - 1))
      if ((e.key === 'Enter' || e.key === ' ') && r[h]) { e.preventDefault(); r[h].run() }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  useEffect(() => { if (hi >= 0) document.querySelector(`[data-buyrow="${rows[hi]?.key}"]`)?.scrollIntoView({ block: 'nearest' }) }, [hi])
  const ring = (key: string) => (rows[hi]?.key === key ? 'rounded-[12px] bg-[#eeedfb] -mx-[8px] px-[8px]' : '')

  return (
    <div ref={rootRef} className="flex flex-col gap-[24px] flex-1 min-h-0 overflow-y-auto slim-scrollbar edge-bar pb-[8px]">
      <ScreenHeader
        title="BUY settings"
        subtitle={<span className="text-[#757575]">{name || 'New product'} · {draft?.featuredOnBuy === false ? 'Hidden from BUY' : 'Live on BUY'}</span>}
      />

      {/* How customers order on BUY */}
      <div className="tab-in flex flex-col gap-[4px] w-full">
        <SectionLabel left="How customers order on BUY" right={`Min. ${minLabel}`} />
        {/* label → chips line: 8px (section gap 4 + 4) */}
        <div className="flex flex-col gap-[8px] pt-[4px] pb-[16px] w-full">
          <p className="font-normal leading-[1.2] text-[#8a8989] text-[12px]">
            {draft?.quickChipsOn === false ? 'Quick quantity chips are off' : `Quick quantity chips: ${(draft?.buyQuickChips ?? []).join(' · ') || 'none'}`} · set them in More details
          </p>
        </div>
        <DashedLine />
        <div data-buyrow="qty" className={`py-[16px] w-full ${ring('qty')}`}>
          <ToggleRow title="Allow custom quantity" sub={`Customers can also type their own amount (${minLabel} or more)`} on={customQty} onChange={setCustomQty} />
        </div>
      </div>

      {/* Variants on BUY */}
      {hasVariants && (
        <div className="tab-in flex flex-col gap-[4px] w-full">
          <SectionLabel left="Variants on BUY" right={`${live} of ${variants.length} live`} />
          <button type="button" onClick={openVariants} data-buyrow="variants"
            className={`${rows[hi]?.key === 'variants' ? '!bg-[#eeedfb]' : ''} bg-white border border-[#e4e4e4] hover:border-[#261f8e] transition-colors flex flex-col px-[16px] py-[4px] rounded-[20px] text-left w-full`}>
            <div className="flex gap-[16px] items-center py-[16px] w-full">
              <div className="flex flex-1 flex-col gap-[8px] min-w-0">
                <p className="font-medium leading-[1.2] text-[14px] text-black">Choose variants</p>
                <div className="flex gap-[4px] h-[6px] w-full">
                  {live > 0 && <div className="bg-[#01ae0f] rounded-[3px] h-full" style={{ flexGrow: live }} />}
                  {off > 0 && <div className="bg-[#c4c4c4] rounded-[3px] h-full" style={{ flexGrow: off }} />}
                  {needsStock > 0 && <div className="bg-[#e20013] rounded-[3px] h-full" style={{ flexGrow: needsStock }} />}
                </div>
                <div className="flex gap-[16px] items-center leading-[1.2] text-[12px] whitespace-nowrap">
                  {[
                    { dot: ic.dotLive, n: live, label: 'live' },
                    { dot: ic.dotOff, n: off, label: 'turned off' },
                    { dot: ic.dotStock, n: needsStock, label: needsStock === 1 ? 'needs stock' : 'need stock' },
                  ].map(l => (
                    <span key={l.label} className="flex gap-[4px] items-center">
                      <img alt="" className="block size-[4px]" src={l.dot} />
                      <span className="font-medium text-[#2b2b2b]">{l.n}</span>
                      <span className="font-normal text-[#8a8989]">{l.label}</span>
                    </span>
                  ))}
                </div>
              </div>
              <img alt="" className="block size-[24px] shrink-0" src={ic.chevronRight} />
            </div>
          </button>
        </div>
      )}

      {/* Needed to go live */}
      <div className="tab-in bg-white border border-[#e4e4e4] flex flex-col pt-[16px] pb-[8px] px-[24px] rounded-[16px] w-full">
        <div className="flex items-center justify-between gap-[8px] pb-[8px]">
          <p className="font-medium leading-[1.2] text-[16px] text-black">Needed to go live</p>
          <span className={`px-[8px] py-[4px] rounded-[46px] font-medium leading-[1.2] text-[12px] whitespace-nowrap ${
            allDone ? 'bg-[rgba(0,189,16,0.1)] text-[#01ae0f]' : 'bg-[rgba(226,0,19,0.08)] text-[#e20013]'}`}>
            {allDone ? `All ${checklist.length} done` : `${doneCount} of ${checklist.length} done`}
          </span>
        </div>
        {checklist.map((row, i) => (
          <div key={row.key}>
            {i > 0 && <DashedLine />}
            <div data-buyrow={row.key} className={`flex gap-[16px] items-center py-[16px] w-full ${ring(row.key)}`}>
              <img alt="" className="block size-[24px] shrink-0" src={row.icon} />
              <div className="flex flex-1 flex-col gap-[4px] leading-[1.2] min-w-0">
                <p className="font-medium text-[16px] text-black">{row.title}</p>
                <p className={`font-normal text-[12px] ${row.done ? 'text-[#8a8989]' : 'text-[#e20013]'}`}>Needed for BUY</p>
              </div>
              {row.right}
            </div>
          </div>
        ))}
      </div>

      <input ref={photoInput} type="file" accept="image/png,image/jpeg" multiple hidden
        onChange={e => { addPhotos(e.target.files); e.target.value = '' }} />
      {cropEl}
      {catOpen && <CategoryPicker value={draft?.category} onPick={c => onChange?.({ category: c })} onClose={() => setCatOpen(false)} />}

      {variantsOpen && (
        <StagePortal>
          <BuyVariantsModal product={{ name: name || 'New product', unit: unitShort, img: photo ?? null }}
            variants={variants.map(v => ({ id: v.id, label: v.attrs.join(' · '), attrs: v.attrs, price: Number(v.mrp) || mrp, stock: Number(v.stock) || 0, featuredOnBuy: v.featuredOnBuy, img: v.img }))}
            onSave={saveVariants} onClose={() => setVariantsOpen(false)}
            onAddStock={vs => { saveVariants(vs); setVariantsOpen(false); onEditVariants?.() }} />
        </StagePortal>
      )}

      <div data-kbd className="flex flex-wrap items-center gap-x-[16px] gap-y-[8px]">
        <KbdHint k={['↑', '↓']} label="Move" />
        <KbdHint k="Enter" label="Open / fix" />
        <KbdHint k="Space" label="Toggle" />
        <KbdHint k={['Ctrl', 'Shift', 'F']} label="Feature on BUY" />
      </div>
    </div>
  )
}
