// Add product · Stock & purchase price panel.
// 4 Batches (3297:39430) for a product without variants or for one variant (opened from its row ›);
// 4b Stock by variant (3316:39475); 4c 3 selected (3318:39761) with 4f / 4g bulk pop-ups;
// 4d / 4e batch pop-ups (BatchPopup); 4h Switch to single stock (weighted average, live).
import BackButton from '../../../../components/ui/BackButton'
import { useState } from 'react'
import { SelectSwap, TickColumn } from '../../../../components/ui/SelectMotion'
import BatchesPanel, { Hint } from './BatchesPanel'
import { AddStockPopup, PurchasePricePopup } from './BulkPopups'
import { BATCHES, batchTotal, type Batch } from './data'
import { Checkbox, DotSep, Field, useKeys, type CheckState } from './parts'
import type { AddProductDraft, DraftVariant } from '../addProductState'

const img = {
  chevron: '/figma/stk-chevron-right-round.svg',
  placeholder: '/figma/stk-variant-placeholder.svg',
  clear: '/figma/stk-clear-x.svg',
  rupee: '/figma/stk-rupee.svg',
  pkg: '/figma/stk-package.svg',
}

type Row = { id: string; attrs: string[]; img?: string; price: string; stock: string; batches: Batch[] }

const fromDraft = (vs: DraftVariant[]): Row[] =>
  vs.map(v => ({ id: v.id, attrs: v.attrs, img: v.img, price: v.cost ?? '', stock: v.stock, batches: v.batches ?? [] }))

export default function StockTab({
  onBack,
  draft,
  unitShort = 'kg',
  onUpdateDraft,
}: {
  onBack?: () => void
  draft?: AddProductDraft
  unitShort?: string
  onUpdateDraft?: (patch: Partial<AddProductDraft>) => void
}) {
  const variants = draft?.variants ?? []
  const hasVariants = variants.length > 0
  const [low, setLow] = useState(draft?.lowAlert || '3')
  const [rows, setRows] = useState<Row[]>(() => fromDraft(variants))
  const [openId, setOpenId] = useState<string | null>(null)
  const open = rows.find(r => r.id === openId) ?? null

  const changeLow = (v: string) => { setLow(v); onUpdateDraft?.({ lowAlert: v }) }
  const updateRows = (fn: (rs: Row[]) => Row[]) => {
    const next = fn(rows)
    setRows(next)
    if (draft) onUpdateDraft?.({ variants: draft.variants.map(v => { const r = next.find(x => x.id === v.id); return r ? { ...v, stock: r.stock, cost: r.price, batches: r.batches } : v }) })
  }
  const patchRow = (id: string, p: Partial<Row>) => updateRows(rs => rs.map(r => (r.id === id ? { ...r, ...p } : r)))

  return (
    <div className="tab-in slim-scrollbar edge-bar flex min-h-0 w-full flex-1 flex-col items-start gap-[24px] overflow-y-auto pb-[8px]">
      <div className="flex w-full shrink-0 items-center gap-[12px]">
        {onBack && (
          <BackButton label={open ? 'Back to Stock by variant' : 'Back to Basic details'} onClick={() => (open ? setOpenId(null) : onBack())} />
        )}
        <div className="flex min-w-0 flex-1 flex-col gap-[4px] leading-[1.1]">
          <p className="text-[20px] font-medium tracking-[-0.4px] text-black">Stock &amp; purchase price</p>
          <p className="text-[12px] tracking-[-0.24px] text-[#757575]">
            {open ? `${open.attrs.join(' · ')} · batches` : 'Optional · track stock, purchase price and batches'}
          </p>
        </div>
      </div>

      {open ? (
        <BatchesPanel key={open.id} unit={unitShort} batches={open.batches}
          setBatches={bs => patchRow(open.id, { batches: bs, stock: String(batchTotal(bs)) })}
          onMerge={(qty, avg) => { patchRow(open.id, { batches: [], stock: String(qty), price: avg ? String(avg) : open.price }); setOpenId(null) }} />
      ) : hasVariants ? (
        <VariantsStock key="variants" rows={rows} unit={unitShort} low={low} setLow={changeLow}
          onChange={patchRow} onApply={(ids, p) => updateRows(rs => rs.map(r => (ids.has(r.id) && !r.batches.length ? { ...r, ...p } : r)))}
          onOpen={setOpenId} />
      ) : (
        <SingleProduct unit={unitShort} low={low} setLow={changeLow}
          onMerge={(qty, avg) => {
            onUpdateDraft?.({ stockMode: 'single', singleStock: String(qty), ...(avg ? { purchasePrice: String(avg) } : {}) })
            onBack?.()
          }} />
      )}
    </div>
  )
}

function LowStock({ low, setLow, unit, perVariant }: { low: string; setLow: (v: string) => void; unit: string; perVariant?: boolean }) {
  return (
    <>
      <Field label={perVariant ? 'Low stock alert · per variant' : 'Low stock alert'} value={low} onChange={setLow} suffix={unit} />
      <Hint>We’ll remind you to reorder below this.</Hint>
    </>
  )
}

/* ---------- 4 · product without variants ---------- */
function SingleProduct({ unit, low, setLow, onMerge }: { unit: string; low: string; setLow: (v: string) => void; onMerge: (qty: number, avg: number) => void }) {
  const [batches, setBatches] = useState(BATCHES)
  return (
    <div className="flex w-full flex-col gap-[16px]">
      <BatchesPanel unit={unit} batches={batches} setBatches={setBatches} onMerge={onMerge} />
      <LowStock low={low} setLow={setLow} unit={unit} />
    </div>
  )
}

/* ---------- 4b / 4c · stock by variant ---------- */
function VariantsStock({ rows, unit, low, setLow, onChange, onApply, onOpen }: {
  rows: Row[]; unit: string; low: string; setLow: (v: string) => void
  onChange: (id: string, p: Partial<Row>) => void
  onApply: (ids: Set<string>, p: Partial<Row>) => void
  onOpen: (id: string) => void
}) {
  const [selecting, setSelecting] = useState(false)
  const [sel, setSel] = useState<Set<string>>(new Set())
  const [pop, setPop] = useState<null | 'price' | 'stock'>(null)
  const headState: CheckState = sel.size === 0 ? 'unchecked' : sel.size === rows.length ? 'checked' : 'indeterminate'
  const toggle = (id: string) => setSel(s => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n })
  const toggleAll = () => setSel(sel.size ? new Set() : new Set(rows.map(r => r.id)))
  const exitSelect = () => { setSelecting(false); setSel(new Set()) }
  const apply = (p: Partial<Row>) => { onApply(sel, p); setPop(null) }
  const total = rows.reduce((s, r) => s + (parseFloat(r.stock) || 0), 0)
  const inStock = rows.filter(r => (parseFloat(r.stock) || 0) > 0).length
  useKeys(selecting && !pop, { esc: exitSelect })

  const pill = 'press flex items-center justify-center gap-[4px] rounded-[20px] border border-[#e5e5e5] bg-white px-[16px] py-[8px] text-[12px] font-medium leading-[1.2] text-[#646464] transition-[border-color,opacity] hover:border-[#261f8e66] disabled:pointer-events-none disabled:opacity-40'

  return (
    <div className="tab-in flex w-full flex-col gap-[16px]">
      <Hint>Type the stock you have now, or open a variant for batches. Tick variants to add stock to several at once.</Hint>

      <SelectSwap on={selecting}>{selecting ? (
        <div className="flex w-full items-center justify-between">
          <div className="flex items-center gap-[8px]">
            <button type="button" aria-label="Stop selecting" onClick={exitSelect}
              className="press flex items-center rounded-[50px] border border-[#e5e5e5] px-[16px] py-[8px] hover:border-[#261f8e66]">
              <img alt="" src={img.clear} className="block size-[18px]" />
            </button>
            <p className="whitespace-pre text-[12px] font-medium leading-[1.4] text-[#424242]">{`${rows.length} Variants\n${sel.size} selected`}</p>
          </div>
          <div className="flex items-center gap-[8px]">
            <button type="button" disabled={!sel.size} onClick={() => setPop('price')} className={pill}>
              <img alt="" src={img.rupee} className="block size-[16px]" />Purchase price
            </button>
            <button type="button" disabled={!sel.size} onClick={() => setPop('stock')} className={pill}>
              <img alt="" src={img.pkg} className="block size-[16px]" />Add Stock
            </button>
          </div>
        </div>
      ) : (
        <div className="flex w-full items-baseline gap-[8px] leading-[1.2]">
          <p className="min-w-px flex-1 text-[12px] font-medium tracking-[-0.24px] text-[#646464]">Stock by variant</p>
          <p className="shrink-0 whitespace-nowrap text-[11px] text-[#8a8989]">{`Total ${total} ${unit} · ${inStock} in stock  ·`}</p>
          <button type="button" onClick={() => setSelecting(true)} className="shrink-0 text-[13px] font-medium text-[#261f8e] underline">Select</button>
        </div>
      )}</SelectSwap>

      <div className="flex w-full flex-col">
        <div className="flex w-full items-center gap-[12px] py-[12px] text-[12px] font-medium leading-[normal] text-[#8a8989]">
          <TickColumn open={selecting} gap={12}><Checkbox state={headState} onClick={toggleAll} /></TickColumn>
          <p className="min-w-px flex-1">Variant</p>
          <p className="w-[161px] shrink-0">Purchase price</p>
          <p className="w-[172px] shrink-0">Stock in hand</p>
          <span className="w-[20px] shrink-0" />
        </div>
        <DotSep />
        {rows.map((r, i) => (
          <div key={r.id} className="row-in w-full" style={{ animationDelay: `${i * 30}ms` }}>
            <VariantRow row={r} unit={unit} selecting={selecting} checked={sel.has(r.id)} onCheck={() => toggle(r.id)}
              onChange={p => onChange(r.id, p)} onOpen={() => onOpen(r.id)} />
            {i < rows.length - 1 && <DotSep />}
          </div>
        ))}
      </div>

      <LowStock low={low} setLow={setLow} unit={unit} perVariant />

      {pop === 'price' && <PurchasePricePopup count={sel.size} onClose={() => setPop(null)} onApply={price => apply({ price })} />}
      {pop === 'stock' && (
        <AddStockPopup count={sel.size} onClose={() => setPop(null)}
          onApply={({ stock, price, low: l }) => { if (l) setLow(l); apply({ stock, ...(price ? { price } : {}) }) }} />
      )}
    </div>
  )
}

function VariantRow({ row, unit, selecting, checked, onCheck, onChange, onOpen }: {
  row: Row; unit: string; selecting: boolean; checked: boolean
  onCheck: () => void; onChange: (p: Partial<Row>) => void; onOpen: () => void
}) {
  const batched = row.batches.length > 0
  const zero = (parseFloat(row.stock) || 0) === 0
  const box = 'flex min-w-px flex-1 items-center gap-[8px] overflow-clip rounded-[10px] px-[12px] py-[8px]'
  const input = 'min-w-px flex-1 bg-transparent p-0 text-[16px] leading-[normal] outline-none placeholder:text-[#8c8c8c]'
  return (
    <div className="flex w-full items-center gap-[12px] py-[12px] leading-[normal]">
      <TickColumn open={selecting} gap={12}><Checkbox state={checked ? 'checked' : 'unchecked'} onClick={onCheck} /></TickColumn>
      <div className="flex min-w-px flex-1 items-center gap-[12px]">
        {row.img ? (
          <img alt="" src={row.img} className="block size-[40px] shrink-0 rounded-[10px] object-cover" />
        ) : (
          <div className="flex size-[40px] shrink-0 items-center justify-center rounded-[10px] bg-[#6f6f6f14]">
            <img alt="" src={img.placeholder} className="block size-[24px]" />
          </div>
        )}
        <div className="flex flex-col items-start gap-[4px]">
          <div className="flex gap-[8px]">
            {row.attrs.map(v => (
              <span key={v} className="rounded-[8px] bg-[#f2f2f6] px-[8px] py-[4px] text-[12px] font-medium leading-[1.2] text-[#444]">{v}</span>
            ))}
          </div>
          <p className="text-[12px] text-[#8a8989]">{batched ? `${row.batches.length} batch${row.batches.length === 1 ? '' : 'es'}` : 'Single stock'}</p>
        </div>
      </div>
      <div className="flex w-[161px] shrink-0">
        {batched ? (
          <p className={`${box} text-[14px] text-[#8a8989]`}>By batch</p>
        ) : (
          <label className={`${box} border-2 border-[#c4c4c4] bg-white focus-within:border-[#261f8e]`}>
            <input value={row.price ? `₹${row.price}` : ''} placeholder="Add price" inputMode="decimal"
              onChange={e => onChange({ price: e.target.value.replace(/[^\d.]/g, '') })} className={`${input} text-black`} />
          </label>
        )}
      </div>
      <div className="flex w-[172px] shrink-0">
        <label className={`${box} ${batched ? '' : 'border-2 border-[#c4c4c4] bg-white focus-within:border-[#261f8e]'}`}>
          <input value={row.stock} readOnly={batched} inputMode="decimal" onChange={e => onChange({ stock: e.target.value.replace(/[^\d.]/g, '') })}
            className={`${input} ${zero ? 'text-[#d92d20]' : 'text-black'}`} />
          <span className="shrink-0 whitespace-nowrap text-[12px] text-[#8a8989]">{unit}</span>
        </label>
      </div>
      <button type="button" aria-label={`Open ${row.attrs.join(' ')} batches`} onClick={onOpen} className="press size-[20px] shrink-0">
        <img alt="" src={img.chevron} className="block size-[20px]" />
      </button>
    </div>
  )
}
