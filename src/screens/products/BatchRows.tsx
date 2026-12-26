// The batches a delivery goes to, as rows of an Add new stock table: the new batch first, already numbered, then the batches
// the shop has, soonest to expire first, each with a box to add to it. Used for one product (AddStockModal) and for many
// (BulkStockModal), on the same columns: batch, new stock, purchase price, expiry. Rules in ./incoming.ts.
import DateField from '../../components/ui/DateField'
import DottedLine from '../../components/ui/DottedLine'
import { InlineInput, TextField } from '../../components/ui/Field'
import { Keys } from '../../components/ui/Kbd'
import { isMeasure } from '../../data/units'
import { daysLeft, fmtExpiry, type Batch } from './addproduct/stock/data'
import { newNumbers, sameNo, setNew, type BatchIn, type NewBatch } from './incoming'
import { selectKeys } from './sheetRows'

export const BATCH_COLS = 'grid grid-cols-[1fr_128px_136px_152px] items-center gap-[16px]'
export const COL_LABEL = 'text-body-small font-medium leading-[1.2] text-muted'
const inr = (n: number) => '₹' + n.toLocaleString('en-IN')
/** finds the first quantity box, in any language (a batch number is plain text) */
export const QTY = 'input[inputmode="decimal"]'
/** half a kilo can come in, half a piece can't */
export const amountText = (unit: string, text: string) => (isMeasure(unit) ? text : text.replace(/\D/g, '')).slice(0, 7)
export const UnitText = ({ children }: { children: string }) => <span className="shrink-0 text-body-small-plus text-tertiary">{children}</span>
/** days until it expires; without a date it comes last */
const until = (b: Batch) => daysLeft(b.expiry, new Date()) ?? Infinity

export const ExpiryField = ({ value, onChange }: { value: string; onChange: (v: string) => void }) => (
  <DateField value={value} onChange={onChange} placeholder="Date" title="Select Expiry Date" clearable format={fmtExpiry} className="!h-[40px] !gap-[8px] !rounded-[10px] !px-[8px]" />
)

export default function BatchRows({ have, value: v, unit, cost, name, titled, onChange, onEdit }: {
  have: Batch[]; value: BatchIn; unit: string; /** last purchase price */ cost: number | null; /** for screen readers */ name: string
  /** the column heads say "New batch", so the rows don't */ titled?: boolean
  onChange: (v: BatchIn) => void
  /** change the batches the shop has: dates, prices, back to single stock */ onEdit?: () => void
}) {
  const nos = newNumbers(have, v.fresh)
  const mine = have.filter(b => Number(b.qty) > 0).sort((a, b) => until(a) - until(b))
  const several = v.fresh.length > 1
  const link = 'press whitespace-nowrap text-body-small font-medium text-brand'
  const newRow = (l: NewBatch, i: number) => {
    const old = have.find(b => sameNo(b.no, nos[i])) // the number typed is one the shop has: it goes in there
    const set = (change: Partial<NewBatch>) => onChange(setNew(v, l.id, change))
    return (
      <div key={l.id} className={BATCH_COLS}>
        <div data-lots className="flex min-w-0 items-center gap-[8px]">
          <TextField size="sm" value={l.no ?? nos[i]} onChange={no => set({ no })} placeholder="Batch number" className="!h-[40px] !rounded-[10px] !border-2 !border-input-border !px-[8px] focus-within:!border-input-border-focus"
            prefix={titled ? undefined : <span className="shrink-0 text-body-small text-tertiary">New batch</span>}
            inputProps={{ 'aria-label': `Batch number for ${name}`, ...selectKeys, onBlur: () => !l.no?.trim() && set({ no: undefined }) }} />
          {several && (
            <button type="button" tabIndex={-1} aria-label={`Remove batch ${nos[i]}`} title="Remove batch" onClick={() => onChange({ ...v, fresh: v.fresh.filter(x => x !== l) })}
              className="press flex size-[40px] shrink-0 items-center justify-center rounded-full hover:bg-neutral-30">
              <img alt="" src="/icons/close.svg" className="size-[16px]" />
            </button>
          )}
        </div>
        <InlineInput label={`Quantity in batch ${nos[i]}`} prefix="" placeholder="0" value={l.qty} suffix={<UnitText>{unit}</UnitText>}
          onChange={qty => set({ qty: amountText(unit, qty) })} inputProps={{ ...selectKeys, autoFocus: true }} />
        <InlineInput label={`Purchase price of ${nos[i]}`} placeholder="0" value={l.price ?? String(cost ?? '')} onChange={price => set({ price: price.slice(0, 9) })} inputProps={selectKeys} />
        {old
          ? <p className="truncate text-body-medium text-tertiary">{old.expiry || 'No expiry'}</p>
          : <ExpiryField value={l.expiry} onChange={expiry => set({ expiry })} />}
      </div>
    )
  }
  const oldRow = (b: Batch) => {
    const days = until(b)
    return (
      <div key={b.id}>
        <DottedLine />
        <div className={`${BATCH_COLS} h-[56px]`}>
          <div className="flex min-w-0 flex-col gap-[4px]">
            <p className="truncate text-body-medium font-medium leading-[1.2] text-primary">{b.no}</p>
            <p className="truncate text-body-small leading-[1.2] text-tertiary">In stock {b.qty} {unit}</p>
          </div>
          {days < 0 ? <span /> /* nothing goes into an expired batch */ : (
            <InlineInput label={`Quantity in batch ${b.no}`} prefix="" placeholder="0" value={v.tops[b.id] ?? ''} suffix={<UnitText>{unit}</UnitText>}
              onChange={qty => onChange({ ...v, tops: { ...v.tops, [b.id]: amountText(unit, qty) } })} inputProps={selectKeys} />
          )}
          <p className="truncate text-body-medium text-default">{Number(b.price) ? inr(Number(b.price)) : '—'}</p>
          <p className={`truncate text-body-medium ${days < 0 ? 'text-danger' : days <= 7 ? 'text-warning' : 'text-default'}`}>{days < 0 ? 'Expired' : b.expiry || 'No expiry'}</p>
        </div>
      </div>
    )
  }
  return (
    <div className="flex w-full flex-col gap-[8px]">
      {v.fresh.map(newRow)}
      <div className="flex items-center gap-[16px] py-[4px]">
        <button type="button" onClick={() => onChange({ ...v, fresh: [...v.fresh, { id: Math.max(...v.fresh.map(l => l.id)) + 1, qty: '', expiry: '' }] })} className={link}>+ Another batch</button>
        {onEdit && <button type="button" onClick={onEdit} className={`${link} flex items-center gap-[8px]`}>Edit batches{titled && <Keys k="B" />}</button>}
      </div>
      {mine.length > 0 && titled && <p className={`${COL_LABEL} pt-[8px]`}>Or add to a batch you have</p>}
      {mine.length > 0 && <div className={titled ? 'slim-scrollbar edge-bar max-h-[228px] overflow-y-auto' : ''}>{mine.map(oldRow)}</div>}
    </div>
  )
}
