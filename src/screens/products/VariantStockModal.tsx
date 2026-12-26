// Variant stock (mobile V9 · Variant stock · 4252:44911 single, 4262:45021 batch-wise): stock, purchase price and
// low stock alert of ONE variant (opened with D from Add new stock), or of a product without variants (its Switch to batch-wise).
// Same size in both views.
import { useEffect, useRef, useState } from 'react'
import Button from '../../components/ui/Button'
import { TextField } from '../../components/ui/Field'
import { FieldLabel } from './addproduct/parts/fields'
import { Keys } from '../../components/ui/Kbd'
import ModalShell from '../../components/ui/ModalShell'
import PopupFooter from '../../components/ui/PopupFooter'
import { markDirty } from '../../components/ui/discardGuard'
import { StagePortal } from '../../nav'
import BatchesPanel, { Hint } from './addproduct/stock/BatchesPanel'
import { addedToday, batchTotal, nextBatchNo, weightedAvgPrice, type Batch } from './addproduct/stock/data'
import { useKeys } from './addproduct/stock/parts'
import { LOW_AT, type VariantOption } from './data'

export type VariantStockPatch = Pick<VariantOption, 'stock' | 'cost' | 'lowAlert' | 'batches'>

const whole = (x: string) => x.replace(/\D/g, '').replace(/^0+(?=\d)/, '')
const money = (x: string) => x.replace(/[^\d.]/g, '').replace(/(\..*)\./g, '$1')

export default function VariantStockModal({ variant: v, product, unit, per, productCost, onSave, onClose }: {
  variant: Pick<VariantOption, 'attrs' | 'stock' | 'cost' | 'lowAlert' | 'batches'>
  /** it is the whole product, not one of its variants */ product?: boolean
  /** "pcs" */ unit: string
  /** "pc", after the purchase price */ per: string
  productCost: number | null
  onSave: (patch: VariantStockPatch) => void
  onClose: () => void
}) {
  const name = v.attrs.join(' / ')
  const [stock, setStock] = useState(String(v.stock))
  const [cost, setCost] = useState(String(v.cost ?? productCost ?? ''))
  const [low, setLow] = useState(String(v.lowAlert ?? LOW_AT))
  const [batches, setBatches] = useState<Batch[] | null>(v.batches?.length ? v.batches : null)
  const [pop, setPop] = useState(false)
  const body = useRef<HTMLDivElement>(null)

  const changeBatches = (bs: Batch[] | null) => { markDirty(body.current); setBatches(bs) }
  const toBatches = () => changeBatches(Number(stock) > 0 ? [{ id: 'b' + Date.now(), no: 'B-0001', qty: stock, expiry: '', price: cost, added: 'Earlier stock' }] : [])
  const save = () => {
    const avg = batches ? weightedAvgPrice(batches) || Number(cost) : Number(cost)
    onSave({
      stock: batches ? batchTotal(batches) : Number(stock) || 0,
      cost: avg || undefined,
      lowAlert: low === '' ? undefined : Number(low),
      batches: batches?.length ? batches : undefined,
    })
    onClose()
  }

  useKeys(!pop, { ctrlEnter: save })
  // one-key shortcuts: the fields take digits only, so B and N are free
  useEffect(() => {
    if (pop) return
    const k = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.repeat) return
      const b = body.current?.querySelector<HTMLElement>(`[data-sheet-key="${e.code}"]`)
      if (b) { e.preventDefault(); b.click() }
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [pop])

  const hint = product ? 'Stock you have now.' : 'Stock you have now for this variant.'
  const suffix = (t: string) => <span className="shrink-0 text-body-small-plus text-tertiary">{t}</span>
  return (
    <StagePortal>
      <ModalShell width={720} heightClass="h-[560px]" zClass="z-auto" title={name} subtitle={product ? 'Stock & purchase price' : 'Stock & purchase price for this variant'} onClose={onClose}
        footer={<PopupFooter hints={batches ? [] : [{ k: 'Enter', label: 'Next field' }]} actions={<>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button keys="Ctrl Enter" onClick={save}>Save</Button>
        </>} />}>
        <div ref={body}>
          {batches ? (
            <BatchesPanel unit={unit} per={per} batches={batches} setBatches={changeBatches} keys onPop={setPop} today={new Date()}
              hint={hint} fresh={{ no: nextBatchNo(batches), qty: '', expiry: '', added: addedToday() }}
              onMerge={(qty, avg) => { changeBatches(null); setStock(String(qty)); if (avg) setCost(String(avg)) }} />
          ) : (
            <div className="tab-in flex w-full flex-col gap-[16px]">
              <Hint>{hint}</Hint>
              <div className="flex w-full gap-[8px]">
                <div className="flex min-w-0 flex-1 flex-col gap-[4px]">
                  <FieldLabel>Stock</FieldLabel>
                  <TextField value={stock} onChange={x => setStock(whole(x))} placeholder="0" suffix={suffix(unit)}
                    inputProps={{ 'aria-label': 'Stock', inputMode: 'numeric', autoFocus: true, onFocus: e => e.currentTarget.select() }} />
                </div>
                <div className="flex min-w-0 flex-1 flex-col gap-[4px]">
                  <FieldLabel>Purchase Price</FieldLabel>
                  <TextField prefix="₹" value={cost} onChange={x => setCost(money(x))} placeholder="0" suffix={suffix(`/${per}`)}
                    inputProps={{ 'aria-label': 'Purchase price', inputMode: 'decimal' }} />
                </div>
              </div>
              <div className="flex w-full flex-col gap-[4px]">
                <FieldLabel>Low Stock Alert</FieldLabel>
                <TextField value={low} onChange={x => setLow(whole(x))} placeholder="Optional" suffix={suffix(unit)}
                  inputProps={{ 'aria-label': 'Low stock alert', inputMode: 'numeric' }} />
                <Hint>{`We’ll remind you when ${name} falls below this.`}</Hint>
              </div>
              <button type="button" data-sheet-key="KeyB" onClick={toBatches}
                className="press flex items-center self-start rounded-[38px] bg-brand/8 px-[16px] py-[8px] text-body-small font-medium leading-[normal] tracking-[-0.36px] text-brand transition-colors hover:bg-brand/12">
                Switch to batch-wise
                <span className="pl-[8px]"><Keys k="B" /></span>
                <img alt="" className="block size-[16px] shrink-0" src="/figma/stk-link-arrow.svg" />
              </button>
            </div>
          )}
        </div>
      </ModalShell>
    </StagePortal>
  )
}
