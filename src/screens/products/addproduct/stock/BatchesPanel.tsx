// Batch-wise stock of one product or variant: total, one row per batch, Add / Edit batch, Switch to single stock.
// Used by Add product · Stock & purchase price and by the Variant stock sheet.
import { useEffect, useRef, useState } from 'react'
import { Keys } from '../../../../components/ui/Kbd'
import BatchPopup from './BatchPopup'
import { batchTotal, daysLeft, shortDate, weightedAvgPrice, type Batch } from './data'
import { Button, DotSep, Popup, useKeys } from './parts'

const img = { plus: '/figma/stk-plus.svg', edit: '/figma/stk-edit.svg', linkArrow: '/figma/stk-link-arrow.svg' }

export const Hint = ({ children }: { children: string }) => (
  <p className="w-full text-[12px] leading-[1.2] text-[#8a8989]">{children}</p>
)

export default function BatchesPanel({ unit, per = unit, batches, setBatches, onMerge, hint, fresh, today, keys, onPop }: {
  unit: string; batches: Batch[]; setBatches: (b: Batch[]) => void; onMerge: (qty: number, avg: number) => void
  /** unit after a price ("pc" when unit is "pcs") */ per?: string
  /** line above the list */ hint?: string
  /** starting values of a new batch */ fresh?: Partial<Batch>
  /** the day expiries count from (default: the Add product demo day) */ today?: Date
  /** show and answer the one-key shortcuts (N add, B single stock) */ keys?: boolean
  /** a pop-up over the panel opened or closed */ onPop?: (open: boolean) => void
}) {
  const [pop, setPop] = useState<null | { kind: 'batch'; batch: Batch | null } | { kind: 'merge' }>(null)
  const popRef = useRef(onPop)
  popRef.current = onPop
  useEffect(() => { popRef.current?.(!!pop) }, [pop])
  const expires = !batches.length || batches.some(b => b.expiry) // clothing has no expiry: show when it came in instead
  const total = batchTotal(batches)
  const avg = weightedAvgPrice(batches)
  const save = (b: Batch) => {
    setBatches(batches.some(x => x.id === b.id) ? batches.map(x => (x.id === b.id ? b : x)) : [...batches, b])
    setPop(null)
  }
  return (
    <div className="tab-in flex w-full flex-col gap-[16px]">
      <Hint>{hint ?? 'Track each delivery with its own expiry and purchase price — billing sells the earliest expiry first.'}</Hint>
      <div className="flex w-full items-baseline gap-[8px] leading-[1.2]">
        <p className="min-w-px flex-1 text-[12px] font-medium tracking-[-0.24px] text-[#646464]">Stock in hand</p>
        <p className="shrink-0 whitespace-nowrap text-[11px] text-[#8a8989]">{expires ? 'Billing sells the earliest expiry first' : 'Oldest batch sells first'}</p>
      </div>

      <div className="flex w-full flex-col gap-[8px]">
        <div className="flex items-baseline gap-[8px] whitespace-nowrap leading-[1.2]">
          <p key={total} className="fade-in text-[22px] font-semibold text-black">{total}</p>
          <p className="text-[12px] text-[#8a8989]">{unit} in {batches.length} batch{batches.length === 1 ? '' : 'es'}</p>
        </div>
        <div className="flex w-full flex-col">
          <div className="flex w-full items-center gap-[12px] py-[12px] text-[12px] font-medium leading-[normal] text-[#8a8a8a]">
            <p className="min-w-px flex-1">Batch</p>
            <p className="w-[120px] shrink-0">Quantity</p>
            <p className="w-[160px] shrink-0">{expires ? 'Expiry' : 'Added'}</p>
            <p className="w-[140px] shrink-0">Purchase price</p>
            <span className="size-[18px] shrink-0" />
          </div>
          <DotSep />
          {batches.map(b => {
            const d = daysLeft(b.expiry, today)
            return (
              <div key={b.id} className="row-in w-full">
                <div className="flex w-full items-center gap-[12px] py-[16px] text-[14px] leading-[normal] text-black">
                  <p className="min-w-px flex-1 truncate">{b.no}</p>
                  <p className="w-[120px] shrink-0">{b.qty} {unit}</p>
                  {/* Figma colours both 4 batches orange (short shelf life), incl. B-2041 which is past Figma's "today". */}
                  <p className={`w-[160px] shrink-0 ${d !== null && d <= 7 ? 'text-[#c46d00]' : ''}`}>{expires ? (b.expiry ? shortDate(b.expiry) : '—') : b.added}</p>
                  <p className="w-[140px] shrink-0">{b.price ? `₹${b.price} / ${per}` : '—'}</p>
                  <button type="button" aria-label={`Edit ${b.no}`} onClick={() => setPop({ kind: 'batch', batch: b })} className="press size-[18px] shrink-0">
                    <img alt="" src={img.edit} className="block size-[18px]" />
                  </button>
                </div>
                <DotSep />
              </div>
            )
          })}
          <button type="button" data-sheet-key="KeyN" onClick={() => setPop({ kind: 'batch', batch: null })}
            className="press flex w-full items-center gap-[8px] py-[16px] text-left text-[14px] font-medium leading-[normal] text-[#261f8e]">
            <img alt="" src={img.plus} className="block size-[18px] shrink-0" />
            Add batch
            {keys && <Keys k="N" />}
          </button>
        </div>
      </div>

      {batches.length > 0 && (
        <button type="button" data-sheet-key="KeyB" onClick={() => setPop({ kind: 'merge' })}
          className="press flex items-center self-start rounded-[38px] bg-[#261f8e14] px-[12px] py-[8px] text-[12px] font-medium leading-[normal] tracking-[-0.36px] text-[#261f8e] transition-colors hover:bg-[#261f8e1f]">
          Switch to single stock
          {keys && <span className="pl-[8px]"><Keys k="B" /></span>}
          <img alt="" className="block size-[16px] shrink-0" src={img.linkArrow} />
        </button>
      )}

      {pop?.kind === 'batch' && (
        <BatchPopup fresh={fresh} today={today} batch={pop.batch} unit={unit} defaultPrice={batches[batches.length - 1]?.price || ''} onClose={() => setPop(null)} onSave={save} />
      )}
      {pop?.kind === 'merge' && (
        <MergePopup batches={batches} unit={unit} per={per} total={total} avg={avg}
          onClose={() => setPop(null)} onMerge={() => { setPop(null); onMerge(total, avg) }} />
      )}
    </div>
  )
}

/* 4h · Switch to single stock? */
function MergePopup({ batches, unit, per, total, avg, onClose, onMerge }: {
  batches: Batch[]; unit: string; per: string; total: number; avg: number; onClose: () => void; onMerge: () => void
}) {
  useKeys(true, { esc: onClose, ctrlEnter: onMerge })
  const n = batches.length
  return (
    <Popup x={500} y={385} w={440} title="Switch to single stock?" subtitle={batches.map(b => b.no).join(' · ')}
      onClose={onClose} hints={[{ k: 'Esc', label: 'Cancel' }]}
      actions={<>
        <Button variant="secondary" onClick={onClose}>Cancel</Button>
        <Button variant="danger" onClick={onMerge}>Merge batches</Button>
      </>}>
      <p className="w-full text-[14px] leading-[normal] text-[#424242]">
        Your {n} batch{n === 1 ? '' : 'es'} will be merged into one stock of {total} {unit}. Batch numbers and expiry dates will be deleted
        {avg ? <>, and the purchase price becomes the average ₹{avg}/{per}.</> : '.'}
      </p>
    </Popup>
  )
}
