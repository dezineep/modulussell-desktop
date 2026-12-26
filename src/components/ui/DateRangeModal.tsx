// Date range pop-up — desktop take on the mobile "Select Start Date · Calendar" sheet:
// Start / End segment, month + year steppers, day grid, Today + Next/Apply.
// Keys: ← → day, ↑ ↓ week, PgUp/PgDn month (Shift = year), Enter pick, T today, Ctrl Enter apply, Esc close.
import { useEffect, useRef, useState } from 'react'
import ModalShell from './ModalShell'
import PopupFooter from './PopupFooter'
import Button from './Button'
import { KBD_ENTER } from './Kbd'
import { TODAY } from '../../data/today'

export type DateRange = { start: Date; end: Date }
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const day = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate())
const add = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)
const addMonths = (d: Date, n: number) => {
  const last = new Date(d.getFullYear(), d.getMonth() + n + 1, 0).getDate()
  return new Date(d.getFullYear(), d.getMonth() + n, Math.min(d.getDate(), last))
}
const same = (a?: Date, b?: Date) => !!a && !!b && a.getTime() === b.getTime()
/** Reads "15 Jun, 2026", "26 Nov 2026" or "17 Dec" (current year) back into a date. */
export const parseDate = (v: string): Date | undefined => {
  const m = v.trim().match(/^(\d{1,2})\s+([A-Za-z]{3})[a-z]*,?\s*(\d{4})?$/)
  if (!m) return undefined
  const mi = MONTHS.findIndex(x => x.slice(0, 3).toLowerCase() === m[2].toLowerCase())
  return mi < 0 ? undefined : new Date(m[3] ? Number(m[3]) : TODAY.getFullYear(), mi, Number(m[1]))
}
/** true while a calendar pop-up is open: screen-level key handlers stand aside so Esc / Enter / Ctrl Enter reach the calendar only */
let openCalendars = 0
export const isCalendarOpen = () => openCalendars > 0
export const fmtDate = (d: Date) => `${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)}, ${d.getFullYear()}`

function Stepper({ label, onPrev, onNext, hint }: { label: string; onPrev: () => void; onNext: () => void; hint: string }) {
  const arrow = (dir: 'prev' | 'next', f: () => void) => (
    <button type="button" aria-label={`${dir === 'prev' ? 'Previous' : 'Next'} ${hint}`} onClick={f}
      className="press flex size-[32px] items-center justify-center rounded-full text-heading-h3 text-label hover:bg-brand/6">
      {dir === 'prev' ? '‹' : '›'}
    </button>
  )
  return (
    <div className="flex h-[40px] flex-1 items-center justify-between rounded-[40px] border border-default px-[4px]">
      {arrow('prev', onPrev)}
      <span className="text-body-medium font-medium text-brand">{label}</span>
      {arrow('next', onNext)}
    </div>
  )
}

/** `single`: one date (DateField) — no Start/End segment, a pick moves the cursor and Apply returns { start, end: start }. */
export default function DateRangeModal({ value, onApply, onClose, single, title, clearable = true, max }: { value?: DateRange | null; onApply: (r: DateRange | null) => void; onClose: () => void; single?: boolean; title?: string; clearable?: boolean; /** last day that can be picked */ max?: Date }) {
  const [start, setStart] = useState<Date | undefined>(value?.start)
  const [end, setEnd] = useState<Date | undefined>(value?.end)
  const [step, setStep] = useState<'start' | 'end'>('start')
  const [cursor, moveTo] = useState<Date>(value?.start ?? TODAY)
  const setCursor = (d: Date) => moveTo(max && d > max ? max : d)
  const y = cursor.getFullYear(), m = cursor.getMonth()
  const days = new Date(y, m + 1, 0).getDate()
  const lead = (new Date(y, m, 1).getDay() + 6) % 7

  const pick = (d: Date) => {
    d = day(d); if (max && d > max) return
    setCursor(d)
    if (single) { setStart(d); setEnd(d); return }
    if (step === 'start') { setStart(d); if (end && end < d) setEnd(undefined); setStep('end') }
    else if (start && d < start) { setStart(d); setEnd(undefined) }
    else setEnd(d)
  }
  const apply = () => { if (start) onApply({ start, end: end ?? start }) }
  const next = () => (step === 'start' && !single ? start && setStep('end') : apply())

  useEffect(() => { openCalendars++; return () => { openCalendars-- } }, [])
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
    // first, so the arrows don't also move the focus between the pop-up's buttons
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [])

  const seg = (k: 'start' | 'end', label: string, d?: Date) => (
    <button type="button" onClick={() => setStep(k)}
      className={`flex flex-1 flex-col items-center gap-[4px] rounded-[12px] py-[8px] ${step === k ? 'bg-surface shadow-[inset_0_0_0_2px_var(--color-brand)]' : ''}`}>
      <span className={`text-body-small-plus ${step === k ? 'text-brand' : 'text-slate-540'}`}>{label}</span>
      <span className={`text-body-large font-medium ${d ? 'text-ink' : step === k ? 'text-ink' : 'text-slate-540'}`}>{d ? fmtDate(d) : 'Select'}</span>
    </button>
  )

  return (
    <ModalShell title={single ? title ?? 'Select Date' : step === 'start' ? 'Select Start Date' : 'Select End Date'} subtitle="Calendar" width={680} onClose={onClose}
      footer={<PopupFooter
        hints={[{ k: 'PgDn', label: 'Month' }, { k: 'T', label: 'Today' }, { k: 'Ctrl', icon: KBD_ENTER, label: 'Apply' }]}
        actions={<>
          {value && clearable && <Button variant="secondary" onClick={() => onApply(null)}>Clear</Button>}
          <Button variant="secondary" onClick={() => pick(TODAY)}>Today</Button>
          <Button disabled={!start} onClick={next}>{step === 'start' && !single ? 'Next' : 'Apply'}</Button>
        </>} />}>
      <div className="flex flex-col gap-[16px]">
        {!single && <div className="flex items-center gap-[8px] rounded-[16px] bg-neutral-30 p-[4px]">
          {seg('start', 'Start Date', start)}
          <span className="text-body-large text-placeholder">→</span>
          {seg('end', 'End Date', end)}
        </div>}
        <div className="flex gap-[16px]">
          <Stepper label={MONTHS[m]} hint="month" onPrev={() => setCursor(addMonths(cursor, -1))} onNext={() => setCursor(addMonths(cursor, 1))} />
          <Stepper label={String(y)} hint="year" onPrev={() => setCursor(addMonths(cursor, -12))} onNext={() => setCursor(addMonths(cursor, 12))} />
        </div>
        <div className="grid grid-cols-7 gap-[8px]">
          {WEEK.map(w => <span key={w} className="text-center text-body-small font-medium text-placeholder">{w}</span>)}
          {Array.from({ length: lead }, (_, i) => <span key={`l${i}`} />)}
          {Array.from({ length: days }, (_, i) => {
            const d = new Date(y, m, i + 1)
            const edge = same(d, start) || same(d, end)
            const inside = start && end && d > start && d < end
            const cur = same(d, cursor)
            return (
              <button key={i} type="button" disabled={!!max && d > max} onClick={() => pick(d)}
                className={`press flex h-[40px] items-center justify-center rounded-[12px] text-body-medium ${
                  edge ? 'bg-brand text-inverse' : inside ? 'bg-brand-tint text-brand' : max && d > max ? 'text-disabled' : 'border border-default text-label hover:border-brand'
                } ${cur ? 'outline outline-2 outline-offset-2 outline-brand' : ''} ${same(d, TODAY) && !edge ? 'font-semibold' : ''}`}>
                {i + 1}
              </button>
            )
          })}
        </div>
      </div>
    </ModalShell>
  )
}
