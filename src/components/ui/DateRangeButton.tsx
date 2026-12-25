// Shared date-range button (Orders toolbar, Reports): calendar icon + the picked range (or the Alt C cap), opens DateRangeModal.
// Alt C opens it from anywhere on the page (physical key, so Mac ⌥ works) while no pop-up is open.
import { useEffect, useState } from 'react'
import DateRangeModal, { fmtDate, type DateRange } from './DateRangeModal'
import { Keys } from './Kbd'

const CALENDAR = '/figma/bd558839-139e-4d6e-95e7-1a33fa0a41f7.svg'

export default function DateRangeButton({ value, onChange, label }: {
  value: DateRange | null; onChange: (r: DateRange | null) => void
  /** text shown once a range is picked; defaults to "1–31 Dec" */
  label?: string
}) {
  const [open, setOpen] = useState(false)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!e.altKey || e.ctrlKey || e.metaKey || e.code !== 'KeyC' || document.querySelector('[aria-modal], [data-overlay]')) return
      e.preventDefault(); setOpen(true)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  return (
    <>
      <button type="button" aria-label="Pick date" title={value ? `${fmtDate(value.start)} – ${fmtDate(value.end)}` : 'Pick date (Alt C)'} onClick={() => setOpen(true)}
        className={`press flex h-[50px] shrink-0 items-center gap-[8px] rounded-[15px] px-[16px] border border-neutral-240 bg-surface hover:border-brand`}>
        <img alt="" className="block size-[19px]" src={CALENDAR} />
        {value && <span className="whitespace-nowrap text-body-small text-default">{label ?? `${value.start.getDate()}–${fmtDate(value.end).split(',')[0]}`}</span>}
        <Keys k={['Alt', 'C']} />
      </button>
      {open && <DateRangeModal value={value} onClose={() => setOpen(false)} onApply={r => { onChange(r); setOpen(false) }} />}
    </>
  )
}
