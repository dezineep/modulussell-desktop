// Bill Date on Checkout, above Billed By: Today unless another day is picked (a sale written down later). Click or Alt C opens the calendar.
import { useState } from 'react'
import DateRangeModal, { fmtDate } from '../../../components/ui/DateRangeModal'
import { Keys } from '../../../components/ui/Kbd'
import { TODAY } from '../../../data/today'

export const BILL_DATE = 'bill-date'

/** `date` null = today */
export default function BillDateRow({ date, onChange }: { date: Date | null; onChange: (d: Date | null) => void }) {
  const [open, setOpen] = useState(false)
  const at = date ?? TODAY
  return (
    <div className="flex w-full flex-col gap-[4px]">
      <div className="label-row flex items-center justify-between"><p className="text-body-medium font-medium leading-[1.2] text-secondary">Bill Date</p><Keys k={['Alt', 'C']} /></div>
      <button id={BILL_DATE} type="button" onClick={() => setOpen(true)} className="flex w-full items-center gap-[8px] rounded-[16px] border border-default px-[16px] py-[8px] text-left outline-none hover:border-brand focus:border-brand">
        <span className="text-body-medium text-default">{date ? fmtDate(at) : 'Today'}</span>
        {!date && <span className="text-body-small text-placeholder">{fmtDate(at)}</span>}
        <span className="flex-1" />
        <img alt="" className="block size-[20px]" src="/icons/offer-calendar.svg" />
      </button>
      {open && <DateRangeModal single title="Bill Date" clearable={false} max={TODAY} value={{ start: at, end: at }} onClose={() => setOpen(false)}
        onApply={r => { if (r) onChange(+r.start === +TODAY ? null : r.start); setOpen(false); document.getElementById(BILL_DATE)?.focus() }} />}
    </div>
  )
}
