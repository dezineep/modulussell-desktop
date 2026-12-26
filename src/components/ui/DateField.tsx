// Date input: looks like a TextField with a calendar icon, but opens the calendar pop-up (DateRangeModal, single mode)
// instead of taking typed text. Value stays a "15 Jun, 2026" string so screens keep their existing state.
// `cell`: bare text for table cells (stock batch rows), the cell's own border stays.
import { useState, type ReactNode } from 'react'
import { FIELD_BOX } from './Field'
import DateRangeModal, { fmtDate, parseDate } from './DateRangeModal'

const CAL = '/icons/offer-calendar.svg'

export default function DateField({ value, onChange, placeholder = 'Select date', title, clearable, cell, className = '', trailing, format = fmtDate }: {
  value: string; onChange: (v: string) => void; placeholder?: string
  /** pop-up heading, e.g. "Select Expiry Date" */
  title?: string
  /** pop-up shows Clear when a date is set (optional dates) */
  clearable?: boolean
  cell?: boolean
  className?: string
  trailing?: ReactNode
  /** how a picked date is written back; default "15 Jun, 2026" */
  format?: (d: Date) => string
}) {
  const [open, setOpen] = useState(false)
  const d = parseDate(value)
  const text = <span className={`min-w-0 flex-1 truncate text-left ${value ? 'text-default' : 'text-placeholder'}`}>{value || placeholder}</span>
  return (
    <>
      {cell ? (
        <button type="button" onClick={() => setOpen(true)} className={`flex min-w-0 flex-1 items-center gap-[8px] bg-transparent text-body-medium outline-none ${className}`}>
          {text}{trailing}
        </button>
      ) : (
        <button type="button" aria-haspopup="dialog" onClick={() => setOpen(true)}
          className={`${FIELD_BOX} flex w-full items-center gap-[8px] outline-none transition-colors hover:border-brand/50 focus-visible:border-brand ${className}`}>
          <img alt="" className="block size-[20px] shrink-0" src={CAL} />
          {text}{trailing}
        </button>
      )}
      {open && (
        <DateRangeModal single title={title} value={d ? { start: d, end: d } : null} clearable={clearable}
          onClose={() => setOpen(false)}
          onApply={r => { onChange(r ? format(r.start) : ''); setOpen(false) }} />
      )}
    </>
  )
}
