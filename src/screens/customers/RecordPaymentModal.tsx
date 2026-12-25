// 18f · Record payment modal (Figma 5443:127739) — stacked over Customer details.
import DateField from '../../components/ui/DateField'
import { useEffect, useMemo, useRef, useState } from 'react'
import Button from '../../components/ui/Button'
import Checkbox from '../../components/ui/Checkbox'
import { TextField } from '../../components/ui/Field'
import ModalShell from '../../components/ui/ModalShell'
import { IMG, firstName, inr, type Customer } from './data'

type Method = 'Cash' | 'UPI' | 'Card'

const METHODS: { id: Method; icon: string }[] = [
  { id: 'Cash', icon: IMG.cash },
  { id: 'UPI', icon: IMG.upi },
  { id: 'Card', icon: IMG.card },
]

export default function RecordPaymentModal({
  customer: c,
  onClose,
  onSave,
}: {
  customer: Customer
  onClose: () => void
  onSave: (payload: { amount: number; method: Method; date: string; note?: string; sendWhatsapp: boolean }) => void
}) {
  const fullDue = c.due?.amount ?? 0
  const unpaidBills = useMemo(
    () => [...(c.duesLedger ?? [])].reverse().filter(e => e.billAmount != null && (e.unpaidAmount ?? 0) > 0),
    [c.duesLedger],
  )
  const oldestBill = unpaidBills[0]
  const oldestAmt = oldestBill?.unpaidAmount ?? 0
  const oldestName = oldestBill?.title.match(/#\d+/)?.[0] ?? '#21126601252'

  const [amountStr, setAmountStr] = useState(fullDue > 0 ? fullDue.toLocaleString('en-IN') : '')
  const [preset, setPreset] = useState<'full' | 'bill' | 'other'>(fullDue > 0 ? 'full' : 'other')
  const [method, setMethod] = useState<Method>('Cash')
  const [date, setDate] = useState('17 Dec, 2026')
  const [note, setNote] = useState('')
  const [sendWhatsapp, setSendWhatsapp] = useState(true)

  const amountNum = Number(amountStr.replace(/\D/g, '')) || 0
  const remaining = Math.max(0, fullDue - amountNum)
  const canSave = amountNum > 0
  const save = () => canSave && onSave({ amount: amountNum, method, date, note, sendWhatsapp })
  // Ctrl Enter saves from anywhere in the pop-up (Esc = Cancel comes from ModalShell)
  const saveRef = useRef(save)
  saveRef.current = save
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key !== 'Enter' || !(e.ctrlKey || e.metaKey) || e.defaultPrevented) return
      e.preventDefault(); saveRef.current()
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [])

  const summaryNote = (() => {
    if (amountNum <= 0) return null
    if (remaining === 0) {
      if (unpaidBills.length >= 2) return `Due after this payment: ₹0 · all ${unpaidBills.length} bills marked paid`
      if (unpaidBills.length === 1) return 'Due after this payment: ₹0 · bill marked paid'
      return 'Due after this payment: ₹0 · account settled'
    }
    if (oldestBill && amountNum >= oldestAmt) {
      return `Due after this payment: ${inr(remaining)} · Bill ${oldestName} marked paid`
    }
    return `Due after this payment: ${inr(remaining)}`
  })()

  return (
    <ModalShell
      width={520}
      zClass="z-[60]"
      title="Record payment"
      subtitle={`${c.name} · ${inr(fullDue)} due`}
      onClose={onClose}
      footer={
        <div className="flex items-center justify-end gap-[8px] w-full pt-[4px]">
          <Button variant="secondary" size="md" keys="Esc" onClick={onClose}>Cancel</Button>
          <Button variant="primary" size="md" keys="Ctrl Enter" disabled={!canSave} onClick={save}>Save payment</Button>
        </div>
      }
    >
      <div className="flex flex-col gap-[18px] w-full">
        {/* Amount received */}
        <div className="flex flex-col gap-[8px] w-full">
          <p className="font-medium text-body-medium text-primary leading-[1.2]">Amount received</p>
          <TextField
            value={amountStr}
            prefix="₹"
            placeholder="0"
            inputProps={{ autoFocus: true, inputMode: 'numeric' }}
            onChange={v => {
              const digits = v.replace(/\D/g, '')
              setAmountStr(digits ? Number(digits).toLocaleString('en-IN') : '')
              setPreset('other')
            }}
          />
          <div className="flex flex-wrap gap-[8px]">
            {fullDue > 0 && (
              <button
                type="button"
                onClick={() => {
                  setPreset('full')
                  setAmountStr(fullDue.toLocaleString('en-IN'))
                }}
                className={`press px-[12px] py-[6px] rounded-full border text-body-small-plus font-medium transition-colors cursor-pointer ${
                  preset === 'full'
                    ? 'bg-brand/8 border-transparent text-brand'
                    : 'bg-surface border-default text-label hover:border-brand'
                }`}
              >
                Full due {inr(fullDue)}
              </button>
            )}
            {oldestBill && oldestAmt > 0 && oldestAmt < fullDue && (
              <button
                type="button"
                onClick={() => {
                  setPreset('bill')
                  setAmountStr(oldestAmt.toLocaleString('en-IN'))
                }}
                className={`press px-[12px] py-[6px] rounded-full border text-body-small-plus font-medium transition-colors cursor-pointer ${
                  preset === 'bill'
                    ? 'bg-brand/8 border-transparent text-brand'
                    : 'bg-surface border-default text-label hover:border-brand'
                }`}
              >
                Bill {oldestName} · {inr(oldestAmt)}
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setPreset('other')
                setAmountStr('')
              }}
              className={`press px-[12px] py-[6px] rounded-full border text-body-small-plus font-medium transition-colors cursor-pointer ${
                preset === 'other'
                  ? 'bg-brand/8 border-transparent text-brand'
                  : 'bg-surface border-default text-label hover:border-brand'
              }`}
            >
              Other amount
            </button>
          </div>
        </div>

        {/* Paid by */}
        <div className="flex flex-col gap-[8px] w-full">
          <p className="font-medium text-body-medium text-primary leading-[1.2]">Paid by</p>
          <div className="flex gap-[8px] w-full">
            {METHODS.map(m => {
              const on = method === m.id
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMethod(m.id)}
                  className={`press flex flex-1 items-center justify-center gap-[6px] py-[10px] px-[12px] rounded-full border text-body-medium font-medium transition-colors cursor-pointer ${
                    on
                      ? 'bg-brand/8 border-transparent text-brand'
                      : 'bg-surface border-default text-label hover:border-brand'
                  }`}
                >
                  <img alt="" src={m.icon} className="block size-[16px]" />
                  {m.id}
                </button>
              )
            })}
          </div>
        </div>

        {/* Date + Note */}
        <div className="flex gap-[12px] w-full">
          <div className="flex flex-1 flex-col gap-[6px] min-w-0">
            <p className="font-medium text-body-medium text-primary leading-[1.2]">Date</p>
            <DateField value={date} onChange={setDate} placeholder="17 Dec, 2026" title="Payment date" />
          </div>
          <div className="flex flex-1 flex-col gap-[6px] min-w-0">
            <p className="font-medium text-body-medium text-primary leading-[1.2]">Note (optional)</p>
            <TextField value={note} onChange={setNote} placeholder="e.g. paid at shop" />
          </div>
        </div>

        {/* WhatsApp receipt checkbox */}
        <label className="flex items-center gap-[8px] cursor-pointer select-none">
          <Checkbox value={sendWhatsapp} onChange={() => setSendWhatsapp(v => !v)} />
          <span className="font-normal text-body-small-plus text-default">
            Send receipt to {firstName(c.name)} on WhatsApp
          </span>
        </label>

        {summaryNote && (
          <p className="font-medium text-body-small text-success-700 leading-[1.3]">
            {summaryNote}
          </p>
        )}
      </div>
    </ModalShell>
  )
}
