// Date range pop-up — desktop take on the mobile "Select Start Date · Calendar" sheet:
// Start / End segment, the picked date in large type, month + year steppers, day grid, Today + Next/Apply.
// Keys: ← → day, ↑ ↓ week, PgUp/PgDn month (Shift = year), Enter pick, T today, Ctrl Enter apply, Esc close.
import { useEffect, useRef, useState } from 'react'
import ModalShell from './ModalShell'
import PopupFooter from './PopupFooter'
import Button from './Button'
import { KBD_ENTER } from './Kbd'

export type DateRange = { start: Date; end: Date }
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const TODAY = new Date(2026, 11, 19)
const day = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate())
const add = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)
const addMonths = (d: Date, n: number) => {
  const last = new Date(d.getFullYear(), d.getMonth() + n + 1, 0).getDate()
  return new Date(d.getFullYear(), d.getMonth() + n, Math.min(d.getDate(), last))
}
const same = (a?: Date, b?: Date) => !!a && !!b && a.getTime() === b.getTime()
export const fmtDate = (d: Date) => `${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)}, ${d.getFullYear()}`

function Stepper({ label, onPrev, onNext, hint }: { label: string; onPrev: () => void; onNext: () => void; hint: string }) {
  const arrow = (dir: 'prev' | 'next', f: () => void) => (
    <button type="button" aria-label={`${dir === 'prev' ? 'Previous' : 'Next'} ${hint}`} onClick={f}
      className="press flex size-[32px] items-center justify-center rounded-full text-[18px] text-[#424242] hover:bg-[rgba(38,31,142,0.06)]">
      {dir === 'prev' ? '‹' : '›'}
    </button>
  )
  return (
    <div className="flex h-[48px] flex-1 items-center justify-between rounded-[40px] border border-[#e4e4e4] px-[8px]">
      {arrow('prev', onPrev)}
      <span className="text-[16px] font-medium text-[#261f8e]">{label}</span>
      {arrow('next', onNext)}
    </div>
  )
}

export default function DateRangeModal({ value, onApply, onClose }: { value?: DateRange | null; onApply: (r: DateRange | null) => void; onClose: () => void }) {
  const [start, setStart] = useState<Date | undefined>(value?.start)
  const [end, setEnd] = useState<Date | undefined>(value?.end)
  const [step, setStep] = useState<'start' | 'end'>('start')
  const [cursor, setCursor] = useState<Date>(value?.start ?? TODAY)
  const y = cursor.getFullYear(), m = cursor.getMonth()
  const days = new Date(y, m + 1, 0).getDate()
  const lead = (new Date(y, m, 1).getDay() + 6) % 7

  const pick = (d: Date) => {
    d = day(d); setCursor(d)
    if (step === 'start') { setStart(d); if (end && end < d) setEnd(undefined); setStep('end') }
    else if (start && d < start) { setStart(d); setEnd(undefined) }
    else setEnd(d)
  }
  const apply = () => { if (start) onApply({ start, end: end ?? start }) }
  const next = () => (step === 'start' ? start && setStep('end') : apply())

  const ref = useRef({ cursor, pick, apply, next })
  ref.current = { cursor, pick, apply, next }
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const { cursor: c, pick: p, apply: a } = ref.current
      if (e.altKey || e.metaKey) return
      const go = (d: Date) => { e.preventDefault(); setCursor(d) }
      if (e.ctrlKey) { if (e.key === 'Enter') { e.preventDefault(); a() } return }
      switch (e.key) {
        case 'ArrowLeft': return go(add(c, -1))
        case 'ArrowRight': return go(add(c, 1))
        case 'ArrowUp': return go(add(c, -7))
        case 'ArrowDown': return go(add(c, 7))
        case 'PageUp': return go(addMonths(c, e.shiftKey ? -12 : -1))
        case 'PageDown': return go(addMonths(c, e.shiftKey ? 12 : 1))
        case 'Enter': e.preventDefault(); return p(c)
        case 't': case 'T': return go(TODAY)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const shown = step === 'start' ? start : end
  const seg = (k: 'start' | 'end', label: string, d?: Date) => (
    <button type="button" onClick={() => setStep(k)}
      className={`flex flex-1 flex-col items-center gap-[4px] rounded-[16px] py-[16px] ${step === k ? 'bg-white shadow-[inset_0_0_0_2px_#261f8e]' : ''}`}>
      <span className={`text-[13px] ${step === k ? 'text-[#261f8e]' : 'text-[#737380]'}`}>{label}</span>
      <span className={`text-[16px] font-medium ${d ? 'text-black' : step === k ? 'text-black' : 'text-[#737380]'}`}>{d ? fmtDate(d) : 'Select'}</span>
    </button>
  )

  return (
    <ModalShell title={step === 'start' ? 'Select Start Date' : 'Select End Date'} subtitle="Calendar" width={560} onClose={onClose}
      footer={<PopupFooter
        hints={[{ k: ['PgUp', 'PgDn'], label: 'Month' }, { k: 'T', label: 'Today' }, { k: 'Ctrl', icon: KBD_ENTER, label: 'Apply' }]}
        actions={<>
          {(start || value) && <Button variant="secondary" onClick={() => onApply(null)}>Clear</Button>}
          <Button variant="secondary" onClick={() => pick(TODAY)}>Today</Button>
          <Button disabled={!start} onClick={next}>{step === 'start' ? 'Next' : 'Apply'}</Button>
        </>} />}>
      <div className="flex flex-col gap-[24px]">
        <div className="flex items-center gap-[8px] rounded-[20px] bg-[#f6f6fb] p-[8px]">
          {seg('start', 'Start Date', start)}
          <span className="text-[16px] text-[#8b8b8b]">→</span>
          {seg('end', 'End Date', end)}
        </div>
        <div className="flex flex-col items-center gap-[8px]">
          <p className="text-[14px] text-[#737380]">Selected {step === 'start' ? 'Start' : 'End'} Date</p>
          <p className="text-[24px] font-medium text-black">{shown ? fmtDate(shown) : 'Pick a date'}</p>
        </div>
        <div className="flex gap-[16px]">
          <Stepper label={MONTHS[m]} hint="month" onPrev={() => setCursor(addMonths(cursor, -1))} onNext={() => setCursor(addMonths(cursor, 1))} />
          <Stepper label={String(y)} hint="year" onPrev={() => setCursor(addMonths(cursor, -12))} onNext={() => setCursor(addMonths(cursor, 12))} />
        </div>
        <div className="grid grid-cols-7 gap-[8px]">
          {WEEK.map(w => <span key={w} className="text-center text-[12px] font-medium text-[#8b8b8b]">{w}</span>)}
          {Array.from({ length: lead }, (_, i) => <span key={`l${i}`} />)}
          {Array.from({ length: days }, (_, i) => {
            const d = new Date(y, m, i + 1)
            const edge = same(d, start) || same(d, end)
            const inside = start && end && d > start && d < end
            const cur = same(d, cursor)
            return (
              <button key={i} type="button" onClick={() => pick(d)}
                className={`press flex h-[48px] items-center justify-center rounded-[12px] text-[16px] ${
                  edge ? 'bg-[#261f8e] text-white' : inside ? 'bg-[#eeedfb] text-[#261f8e]' : 'border border-[#e4e4e4] text-[#424242] hover:border-[#261f8e]'
                } ${cur ? 'outline outline-2 outline-offset-2 outline-[#261f8e]' : ''} ${same(d, TODAY) && !edge ? 'font-semibold' : ''}`}>
                {i + 1}
              </button>
            )
          })}
        </div>
      </div>
    </ModalShell>
  )
}
