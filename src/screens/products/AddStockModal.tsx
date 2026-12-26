import { useEffect, useRef, useState } from 'react'
import Button from '../../components/ui/Button'
import { FrameBox, StagePortal } from '../../nav'
import Overlay from '../../components/ui/Overlay'
import CloseButton from '../../components/ui/CloseButton'
import { useExit } from '../../components/ui/useExit'
import { KbdHint, Keys } from '../../components/ui/Kbd'
import type { Product } from './data'
import BatchRows, { BATCH_COLS, COL_LABEL, QTY } from './BatchRows'
import { NOTHING_IN, lotsOf, priceOf, round, sumOf } from './incoming'
import { addStock, batchesIn, lastCost, type StockEdits, type StockIn } from './stock'
import { addedToday, weightedAvgPrice, type Batch } from './addproduct/stock/data'
import VariantStockModal, { type VariantStockPatch } from './VariantStockModal'
import AddStockVariants, { useVariantStock } from './AddStockVariants'

type Props = {
  product: Product
  onAdd: (edits: StockEdits) => void
  /** saved from one variant's stock sheet */
  onSaveVariant: (productId: string, variantId: string, patch: VariantStockPatch) => void
  /** saved from the product's own batch-wise sheet; `came`: the stock its new batches brought in */
  onSaveBatches: (patch: VariantStockPatch, came: StockIn) => void
  onClose: () => void
}

export default function AddStockModal({
  product: p,
  onAdd,
  onSaveVariant,
  onSaveBatches,
  onClose,
}: Props) {
  const [closing, close] = useExit(onClose)
  const variants = p.variants && p.variants.length > 0 ? p.variants : null
  const unitDisplay = p.unit === 'pc' ? 'pcs' : p.unit.toLowerCase()

  // Single state
  const [addQty, setAddQty] = useState('')
  const qtyBox = useRef<HTMLInputElement>(null), sheet = useRef<HTMLDivElement>(null)
  const [purchasePrice, setPurchasePrice] = useState(p.costNum != null ? String(p.costNum) : '')

  const vs = useVariantStock(variants ?? [])
  const filled = Object.keys(vs.additions).length

  // one variant's stock sheet, on top of this one; closing it puts the cursor back in that row
  const [detailId, setDetailId] = useState<string | null>(null)
  const detail = variants?.find(v => v.id === detailId)
  // batch-wise sheet of a product without variants: what is there already, and what was typed here
  const own = batchesIn(p), cost = lastCost(p)
  const [into, setInto] = useState(NOTHING_IN)
  const typedIn = (): StockIn => {
    if (own.length) { const lots = lotsOf(own, into, cost); return { qty: sumOf(lots), price: priceOf(lots), lots } }
    const qty = Math.max(0, Number(addQty) || 0), price = Number(purchasePrice) || undefined
    return { qty, price: price === p.costNum ? undefined : price }
  }
  const [batches, setBatches] = useState<Batch[] | null>(null)
  const old = useRef<Batch[]>([])
  const toBatches = () => {
    const have = p.stock ?? 0, qty = Number(addQty) || 0, batch = (no: string, n: number, price: string, added: string): Batch => ({ id: no, no, qty: String(n), expiry: '', price, added })
    old.current = own.length ? own : have > 0 ? [batch('B-0001', have, String(p.costNum ?? ''), 'Earlier stock')] : []
    setBatches(own.length ? batchesIn(addStock(p, { '': typedIn() })) : qty ? [...old.current, batch(have > 0 ? 'B-0002' : 'B-0001', qty, purchasePrice, addedToday())] : old.current)
  }
  const saveBatches = (patch: VariantStockPatch) => {
    const fresh = patch.batches?.filter(b => !old.current.some(o => o.id === b.id)) ?? []
    onSaveBatches(patch, { qty: Math.max(0, patch.stock - (p.stock ?? 0)), price: weightedAvgPrice(fresh) || Number(purchasePrice) || undefined })
    onClose()
  }
  const detailOpen = useRef(false)
  detailOpen.current = !!detail || !!batches
  const backTo = useRef<HTMLElement | null>(null)
  const openDetail = (id: string) => {
    backTo.current = document.querySelector<HTMLElement>(`[data-srow][data-vid="${CSS.escape(id)}"] input`)
    setDetailId(id)
  }
  const closeDetail = () => { setDetailId(null); requestAnimationFrame(() => backTo.current?.focus()) }

  const closeRef = useRef(close)
  closeRef.current = close
  const submitRef = useRef<() => void>(() => {})

  const submit = () => {
    if (!variants) {
      const came = typedIn()
      if (came.qty || came.price) onAdd({ '': came })
      close()
      return
    }
    if (!filled) return
    onAdd(Object.fromEntries(Object.entries(vs.additions).map(([id, qty]) => [id, { qty }])))
    close()
  }

  submitRef.current = submit
  const batchRef = useRef(toBatches)
  batchRef.current = toBatches
  // Esc clears the ticks first, then closes
  const escRef = useRef(close)
  escRef.current = () => (vs.ticked.size ? vs.setTicked(new Set()) : closeRef.current())

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (detailOpen.current || document.querySelector('[data-menu]') || [...document.querySelectorAll('[role="dialog"]')].pop() !== sheet.current) return // what is open on top has its own keys
      const inBatches = !!document.activeElement?.closest('[data-lots]') // a batch number can have a B in it
      if (e.key === 'Escape') { e.stopPropagation(); escRef.current() }
      if (!variants && !inBatches && e.code === 'KeyB' && !e.altKey && !e.ctrlKey && !e.metaKey) { e.preventDefault(); e.stopPropagation(); batchRef.current() } // the fields take digits only
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); submitRef.current() }
      if (!variants && e.key === 'Enter' && !e.ctrlKey && !e.metaKey && document.activeElement instanceof HTMLInputElement) { // one item: Enter = next field, then save (variants have their own keys)
        const box = document.activeElement.closest('[role="dialog"], [aria-modal], form') ?? document.body
        const fields = [...box.querySelectorAll<HTMLElement>('input:not([type=checkbox]):not([type=radio]):not([disabled]), button[aria-haspopup=dialog]')]
        const i = fields.indexOf(document.activeElement)
        e.preventDefault(); e.stopPropagation()
        if (i >= 0 && i < fields.length - 1) fields[i + 1].focus(); else submitRef.current()
      }
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [variants])

  const currentStock = p.stock ?? 0
  const addedSingle = typedIn().qty
  const afterStock = round(currentStock + addedSingle)

  return (
    <StagePortal>
      <div className="absolute inset-0 flex items-center justify-center">
        <div className={closing ? 'fade-out' : ''}><Overlay onClick={close} /></div>
        <FrameBox className="flex items-center justify-center">
          <div ref={sheet} role="dialog" aria-modal="true" aria-label="Add new stock" className={`relative bg-surface flex flex-col gap-[24px] overflow-hidden p-[24px] rounded-[28px] max-h-[calc(100%-40px)] ${
            variants ? 'h-[760px] w-[960px]' : own.length ? 'w-[760px]' : 'w-[720px]'
          } ${closing ? 'pop-out' : 'pop-in'}`}>
            <div className="flex gap-[8px] items-center w-full shrink-0">
              <div className="flex flex-1 flex-col gap-[4px] min-w-0 leading-[1.1]">
                <p className="font-medium text-heading-h2 text-ink tracking-[-0.4px]">Add new stock</p>
                <p className="font-normal text-tertiary text-body-small tracking-[-0.24px]">
                  {variants
                    ? `${p.name} · ${variants.length} variants`
                    : `${p.name} · In stock ${currentStock} ${unitDisplay}`}
                  {own.length > 0 && !variants && addedSingle > 0 && <span className="font-semibold text-success"> → {afterStock} {unitDisplay}</span>}
                </p>
              </div>
              <CloseButton onClick={close} />
            </div>

            {variants ? <AddStockVariants s={vs} unit={unitDisplay} onDetails={openDetail} /> : own.length ? (
              <div className="flex w-full min-h-0 flex-col gap-[8px]">
                <div className={BATCH_COLS}>{['New batch', 'New stock', 'Purchase price', 'Expiry'].map(t => <p key={t} className={COL_LABEL}>{t}</p>)}</div>
                <BatchRows titled have={own} value={into} onChange={setInto} unit={unitDisplay} cost={cost} name={p.name} onEdit={toBatches} />
              </div>
            ) : (
              <div className="flex flex-col gap-[16px] w-full">
                <p className="font-normal leading-[1.2] text-muted text-body-small">
                  Enter the stock that just came in — it’s added to what you have.
                </p>
                <div className="bg-surface border border-default flex items-center justify-between p-[16px] rounded-[20px] w-full">
                  <div className="flex flex-col gap-[4px]">
                    <p className="text-muted text-caption-plus">In stock now</p>
                    <div className="flex gap-[3px] items-baseline">
                      <p className="font-semibold text-heading-h3 text-ink">{currentStock}</p>
                      <p className="whitespace-nowrap text-muted text-body-small">{unitDisplay}</p>
                    </div>
                  </div>
                  <p className="text-muted text-body-large">+</p>
                  <div className="flex flex-col gap-[4px]">
                    <p className="text-muted text-caption-plus">New stock</p>
                    <div className="flex gap-[3px] items-baseline">
                      <p className="font-semibold text-heading-h3 text-brand">{addedSingle}</p>
                      <p className="whitespace-nowrap text-muted text-body-small">{unitDisplay}</p>
                    </div>
                  </div>
                  <p className="text-muted text-body-large">=</p>
                  <div className="flex flex-col gap-[4px]">
                    <p className="text-muted text-caption-plus">After update</p>
                    <div className="flex gap-[3px] items-baseline">
                      <p className="font-semibold text-heading-h3 text-success">{afterStock}</p>
                      <p className="whitespace-nowrap text-muted text-body-small">{unitDisplay}</p>
                    </div>
                  </div>
                </div>

                <div className="flex gap-[8px] items-start w-full">
                  <div className="flex flex-1 flex-col gap-[4px] min-w-0">
                    <p className="font-medium text-secondary text-body-medium tracking-[-0.24px]">New Stock</p>
                    <label className="h-[44px] rounded-[14px] border-2 border-brand bg-surface px-[16px] text-body-large leading-[1.2] flex gap-[8px] items-center">
                      <input
                        ref={qtyBox}
                        autoFocus
                        value={addQty}
                        placeholder="0"
                        onChange={e => setAddQty(e.target.value.replace(/[^0-9]/g, ''))}
                        className="flex-1 min-w-0 bg-transparent outline-none text-default text-body-large placeholder:text-placeholder"
                      />
                      <span className="text-muted text-body-small-plus">{unitDisplay}</span>
                    </label>
                  </div>
                  <div className="flex flex-1 flex-col gap-[4px] min-w-0">
                    <p className="font-medium text-secondary text-body-medium tracking-[-0.24px]">Purchase Price</p>
                    <label className="h-[44px] rounded-[14px] border-2 border-strong bg-surface px-[16px] text-body-large leading-[1.2] focus-within:border-brand flex gap-[8px] items-center">
                      <span className="text-brand text-body-large">₹</span>
                      <input
                        value={purchasePrice}
                        onChange={e => setPurchasePrice(e.target.value.replace(/[^0-9.]/g, ''))}
                        placeholder="0"
                        className="flex-1 min-w-0 bg-transparent outline-none text-default text-body-large"
                      />
                      <span className="text-muted text-body-small-plus">/{unitDisplay}</span>
                    </label>
                  </div>
                </div>

                <button
                  type="button" onClick={toBatches}
                  className="press flex items-center gap-[8px] self-start rounded-[38px] bg-brand/8 px-[16px] py-[8px] text-body-small font-medium leading-[normal] tracking-[-0.36px] text-brand transition-colors hover:bg-brand/12"
                >
                  Switch to batch-wise
                  <Keys k="B" />
                  <img alt="" className="size-[16px]" src="/figma/prod-link-arrow.svg" />
                </button>
              </div>
            )}

            <div className="h-[1px] bg-surface-muted w-full shrink-0" />

            <div className="flex gap-[12px] items-center justify-between w-full shrink-0">
              {variants ? (
                <div className="flex flex-wrap items-center gap-x-[16px] gap-y-[8px]">
                  <KbdHint k={['↑', '↓', '←', '→']} label="Move" />
                  <KbdHint k={['+', '-']} label="Add 1 / less 1" />
                  <KbdHint k="X" label="Select" />
                  <KbdHint k="A" label="All" />
                  <KbdHint k="F" label="Filter" />
                  <KbdHint k="D" label="Details" />
                </div>
              ) : <KbdHint k="Enter" label="Next field" />}
              <div className="flex gap-[8px] items-center">
                <Button size="md" variant="secondary" onClick={close}>
                  Cancel
                </Button>
                <Button size="md" keys="Ctrl Enter" disabled={!!variants && !filled} onClick={submit}>
                  {filled ? `Update stock · ${filled}` : 'Update stock'}
                </Button>
              </div>
            </div>
          </div>
        </FrameBox>
      </div>
      {batches && <VariantStockModal product variant={{ attrs: [p.name], stock: currentStock, cost: p.costNum ?? undefined, lowAlert: p.lowAlert, batches }} unit={unitDisplay} per={p.unit.toLowerCase()}
        productCost={p.costNum} onSave={saveBatches} onClose={() => { setBatches(null); requestAnimationFrame(() => (qtyBox.current ?? sheet.current?.querySelector<HTMLElement>(QTY))?.focus()) }} />}
      {detail && <VariantStockModal variant={detail} unit={unitDisplay} per={p.unit.toLowerCase()} productCost={p.costNum}
        onSave={patch => onSaveVariant(p.id, detail.id, patch)} onClose={closeDetail} />}
    </StagePortal>
  )
}
