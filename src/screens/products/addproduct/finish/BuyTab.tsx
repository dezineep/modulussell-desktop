// 6 BUY settings (Figma 3297:39599 · tab content 3297:39692).
import { useState, type ReactNode } from 'react'
import { ScreenHeader } from '../parts/fields'
import { Toggle } from '../stock/parts'
import { getBatchStats, getUnitShort, type AddProductDraft } from '../addProductState'
import { DashedLine } from './parts'

const ic = {
  trash: '/icons/trash.svg',
  unitChevron: '/figma/apbuy-unit-chevron.svg',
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

/** "0.5" + "Kg" → "500 g"; "2" + "Kg" → "2 kg"; other units → "2 pc". */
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

/** Read-only value box in the checklist (Figma: px-16 py-12 r16, 15px). */
function ValueBox({ width, children, suffix, muted }: { width: number; children: ReactNode; suffix?: string; muted?: boolean }) {
  return (
    <div className="bg-white border border-[#e4e4e4] flex gap-[8px] items-center px-[16px] py-[12px] rounded-[16px] shrink-0 leading-[1.2]" style={{ width }}>
      <p className={`flex-1 min-w-0 truncate font-normal text-[15px] ${muted ? 'text-[rgba(43,43,43,0.35)]' : 'text-[#2b2b2b]'}`}>{children}</p>
      {suffix && <p className="font-normal text-[#8a8989] text-[14px] whitespace-nowrap">{suffix}</p>}
    </div>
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
  onOpenVariants,
  onOpenBasic,
}: {
  draft?: AddProductDraft
  onChange?: (patch: Partial<AddProductDraft>) => void
  onOpenVariants?: () => void
  onOpenBasic?: () => void
}) {
  const [quickOn, setQuickOn] = useState(true)
  const [chips, setChips] = useState<string[]>(draft?.buyQuickChips ?? ['500 g', '1 kg', '2 kg'])
  const [fresh, setFresh] = useState<number | null>(null)
  const [chipDraft, setChipDraft] = useState('')
  const [chipUnit, setChipUnit] = useState<'kg' | 'g'>('kg')
  const [customQty, setCustomQty] = useState(true)

  const unit = draft?.unit ?? 'Kg'
  const unitShort = getUnitShort(unit)
  const minLabel = formatMin(draft?.minQty ?? '0.5', unit === 'Piece' ? 'Kg' : unit) || '500 g'

  // Variants on BUY (only when the product has variants)
  const variants = draft?.variants ?? []
  const hasVariants = variants.length > 0
  const live = variants.filter(v => v.featuredOnBuy && Number(v.stock) > 0).length
  const off = variants.filter(v => !v.featuredOnBuy).length
  const needsStock = variants.filter(v => v.featuredOnBuy && !(Number(v.stock) > 0)).length

  const addChip = () => {
    const t = chipDraft.trim()
    if (!t || !Number(t)) return
    const next = [...chips, `${Number(t).toLocaleString('en-IN')} ${chipUnit}`]
    setChips(next)
    setFresh(next.length - 1)
    onChange?.({ buyQuickChips: next })
    setChipDraft('')
  }
  const removeChip = (idx: number) => {
    const next = chips.filter((_, i) => i !== idx)
    setChips(next)
    setFresh(null)
    onChange?.({ buyQuickChips: next })
  }

  // Needed to go live — live from the draft
  const name = draft?.name.trim() ?? ''
  const mrp = Number(draft?.mrp) || 0
  const photo = draft?.photos[0]
  const stockQty = draft?.stockMode === 'single' ? Number(draft.singleStock) || 0
    : draft?.stockMode === 'batch' ? getBatchStats(draft.batches).totalQty : 0
  const category = draft?.category.split(/\s*[›>/]\s*/).filter(Boolean).pop() ?? ''

  const checklist: { key: string; icon: string; title: string; done: boolean; right: ReactNode }[] = [
    { key: 'name', icon: ic.name, title: 'Product name', done: !!name,
      right: <ValueBox width={260} muted={!name}>{name || 'Add a name'}</ValueBox> },
    { key: 'mrp', icon: ic.mrp, title: 'MRP / Rate', done: mrp > 0,
      right: <ValueBox width={180} muted={!mrp} suffix={`/ ${unit}`}>{mrp ? `₹ ${mrp.toLocaleString('en-IN')}` : '₹ 0'}</ValueBox> },
    { key: 'photo', icon: ic.photo, title: 'Product photo', done: !!photo,
      right: (
        <div className="flex gap-[8px] items-center shrink-0">
          {photo && <img alt="" className="size-[44px] rounded-[10px] object-cover border border-[#e4e4e4]" src={photo} />}
          <OutlinePill onClick={onOpenBasic}>{photo ? 'Change' : 'Add photo'}</OutlinePill>
        </div>
      ) },
    { key: 'stock', icon: ic.stock, title: 'Stock in hand', done: stockQty > 0,
      right: <ValueBox width={180} muted={!stockQty} suffix={unitShort}>{stockQty.toLocaleString('en-IN')}</ValueBox> },
    { key: 'category', icon: ic.category, title: 'Category', done: !!category,
      right: <OutlinePill onClick={onOpenBasic}>{category || 'Choose category'}</OutlinePill> },
  ]
  const doneCount = checklist.filter(c => c.done).length
  const allDone = doneCount === checklist.length

  return (
    <div className="flex flex-col gap-[24px] flex-1 min-h-0 overflow-y-auto no-scrollbar pb-[8px]">
      <ScreenHeader
        title="BUY settings"
        subtitle={<span className="text-[#757575]">{name || 'New product'} · {draft?.featuredOnBuy === false ? 'Hidden from BUY' : 'Live on BUY'}</span>}
      />

      {/* How customers order on BUY */}
      <div className="tab-in flex flex-col gap-[4px] w-full">
        <SectionLabel left="How customers order on BUY" right={`Min. ${minLabel}`} />
        <div className="flex flex-col gap-[8px] pt-[16px] pb-[16px] w-full">
          <ToggleRow title="Quick quantity chips" sub="Customers tap one to add that amount to the cart" on={quickOn} onChange={setQuickOn} />
          {quickOn && (
            <div className="row-in flex flex-col gap-[8px] w-full">
              <div className="flex gap-[8px] items-center w-full">
                {chips.map((c, idx) => (
                  <div key={`${c}-${idx}`}
                    className={`${fresh === idx ? 'row-in ' : ''}flex flex-1 min-w-0 gap-[8px] h-[44px] items-center justify-between p-[8px] pl-[16px] rounded-[16px] border border-[#e4e4e4] bg-white`}>
                    <p className="font-medium leading-none text-[#2b2b2b] text-[16px] tracking-[-0.48px] whitespace-nowrap truncate">{c}</p>
                    <button type="button" aria-label={`Remove ${c}`} onClick={() => removeChip(idx)} className="press shrink-0">
                      <img alt="" className="block size-[18px]" src={ic.trash} />
                    </button>
                  </div>
                ))}
              </div>
              <label className="bg-white border border-[#261f8e] flex gap-[8px] h-[44px] items-center p-[8px] pl-[8px] rounded-[16px] w-[253px]">
                <input
                  value={chipDraft}
                  onChange={e => setChipDraft(e.target.value.replace(/[^0-9.]/g, ''))}
                  onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addChip() } }}
                  placeholder="Enter quantity"
                  className="flex-1 min-w-0 bg-transparent outline-none font-normal leading-[1.2] text-[#2b2b2b] text-[16px] placeholder:text-[#8c8c8c]"
                />
                <button type="button" onClick={() => setChipUnit(u => (u === 'kg' ? 'g' : 'kg'))}
                  className="press flex gap-[4px] items-center shrink-0" aria-label="Change unit">
                  <span className="font-medium leading-[1.2] text-[#261f8e] text-[14px]">{chipUnit}</span>
                  <img alt="" className="block size-[18px]" src={ic.unitChevron} />
                </button>
              </label>
            </div>
          )}
        </div>
        <DashedLine />
        <div className="py-[16px] w-full">
          <ToggleRow title="Allow custom quantity" sub={`Customers can also type their own amount (${minLabel} or more)`} on={customQty} onChange={setCustomQty} />
        </div>
      </div>

      {/* Variants on BUY */}
      {hasVariants && (
        <div className="tab-in flex flex-col gap-[4px] w-full">
          <SectionLabel left="Variants on BUY" right={`${live} of ${variants.length} live`} />
          <button type="button" onClick={onOpenVariants}
            className="bg-white border border-[#e4e4e4] hover:border-[#261f8e] transition-colors flex flex-col px-[16px] py-[4px] rounded-[20px] text-left w-full">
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
            <div className="flex gap-[16px] items-center py-[16px] w-full">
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
    </div>
  )
}
