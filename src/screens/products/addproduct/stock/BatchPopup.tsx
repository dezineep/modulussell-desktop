// 4d Add batch (3351:51128) / 4e Edit batch (3355:50877) pop-up: Quantity + Batch No., Expiry + Purchase price.
import DateField from '../../../../components/ui/DateField'
import { fmtDate } from '../../../../components/ui/DateRangeModal'
import { useState } from 'react'
import { daysLeft, type Batch } from './data'
import { Button, Field, Label, Popup, useKeys } from './parts'

const noComma = (d: Date) => fmtDate(d).replace(',', '')

export default function BatchPopup({ batch, unit, defaultPrice = '770', fresh, today, onClose, onSave }: {
  batch: Batch | null; unit: string; defaultPrice?: string
  /** starting values of a new batch */ fresh?: Partial<Batch>; /** the day expiry counts from */ today?: Date
  onClose: () => void; onSave: (b: Batch) => void
}) {
  const edit = !!batch
  const [f, setF] = useState<Batch>(batch ?? { id: 'b' + Date.now(), no: '', qty: '5', expiry: '26 Nov 2026', price: defaultPrice, added: '24 Nov', ...fresh })
  const set = (k: keyof Batch) => (v: string) => setF(s => ({ ...s, [k]: v }))
  const save = () => { if (parseFloat(f.qty) > 0) onSave({ ...f, no: f.no.trim() || 'B-' + (2043 + Math.floor(Math.random() * 50)) }) }
  useKeys(true, { esc: onClose, ctrlEnter: save })
  const days = daysLeft(f.expiry, today)
  const saveLabel = edit ? 'Save changes' : 'Save batch'
  return (
    <Popup x={420} y={edit ? 270 : 276} w={600} onClose={onClose}
      title={edit ? 'Edit batch' : 'Add batch'}
      subtitle={edit ? `${batch.no} · added ${batch.added}` : 'Stock that arrived together'}
      hints={[{ k: 'Esc', label: 'Cancel' }, { k: 'Ctrl', enter: true, label: saveLabel }]}
      actions={<>
        <Button variant="secondary" onClick={onClose}>Cancel</Button>
        <Button onClick={save}>{saveLabel}</Button>
      </>}>
      <div className="flex w-full flex-col gap-[16px]">
        <div className="flex w-full gap-[8px]">
          <Field label="Quantity" required value={f.qty} onChange={set('qty')} suffix={unit} className="min-w-px flex-1" autoFocus />
          <Field label="Batch No." value={f.no} onChange={set('no')} placeholder="e.g. B-2041" className="min-w-px flex-1" />
        </div>
        <div className="flex w-full flex-col gap-[4px]">
          <div className="flex w-full gap-[8px]">
            <div className="flex min-w-px flex-1 flex-col gap-[4px] leading-[1.2]">
              <Label text="Expiry Date" />
              <DateField value={f.expiry} onChange={set('expiry')} title="Select Expiry Date" clearable format={noComma} />
            </div>
            <Field label="Purchase Price" prefix="₹" value={f.price} onChange={set('price')} className="min-w-px flex-1" />
          </div>
          {days !== null && days >= 0 && days <= 7 && (
            <p key="soon" className="fade-in text-[12px] font-medium leading-[1.2] text-[#c46d00]">Expires in {days} day{days === 1 ? '' : 's'}.</p>
          )}
          {days !== null && days < 0 && <p key="past" className="fade-in text-[12px] font-medium leading-[1.2] text-[#d92d20]">Already expired.</p>}
        </div>
      </div>
    </Popup>
  )
}
