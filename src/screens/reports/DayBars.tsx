// The one daily graph on Reports (Overview, Sales, Profit, Expenses): the picked day's figures as a heading, and a
// rounded bar a day under it. Click a day or use ← →. A single picked day is shown beside the 6 days before it, to compare.
import { useEffect, useRef, useState, type ReactNode } from 'react'
import Rolling from '../../components/ui/Rolling'
import { Card } from './cards'
import { LEDGER, TODAY, day0, inr, useLedger, useRange, type Day } from './ledger'

const H = 224
const NAVY = '#261f8e', GREEN = '#178554', RED = '#e20013'
const profitTone = (n: number) => (n < 0 ? RED : GREEN)
const short = (n: number) => (n < 0 ? '−' : '') + (Math.abs(n) >= 1e5 ? `${+(Math.abs(n) / 1e5).toFixed(1)}L` : Math.abs(n) >= 1e3 ? `${+(Math.abs(n) / 1e3).toFixed(1)}k` : `${Math.abs(n)}`)
const dayName = (d: Date) => d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })

/** round steps (1, 2, 5 × 10ⁿ), about 4 rows, always with a 0 line */
function scale(values: number[]) {
  const hi = Math.max(0, ...values), lo = Math.min(0, ...values), raw = Math.max(1, hi - lo) / 4, p = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 5, 10].map(m => m * p).find(s => s >= raw)!
  const top = Math.max(step, Math.ceil(hi / step) * step), bottom = Math.floor(lo / step) * step
  return { y: (v: number) => ((top - v) / (top - bottom)) * H, ticks: Array.from({ length: Math.round((top - bottom) / step) + 1 }, (_, i) => bottom + i * step) }
}

/** `value` is the day's bar and its heading, `parts` what it is made of */
type Props = { label: string; value: (d: Day) => number; parts?: (d: Day) => [label: string, amount: number][]; note?: (d: Day) => string | null; signed?: boolean }

/** Report card: the period's total and its split on the left (children), the daily graph on the right. */
export default function DayCard({ title, children, ...bars }: Props & { title: string; children: ReactNode }) {
  const r = useRange()
  return (
    <Card title={title} className="!p-[24px]">
      <div className="flex w-full items-stretch gap-[48px]">
        <div className="flex w-[320px] shrink-0 flex-col gap-[24px]">{children}</div>
        {/* a new range starts again on its last day */}
        <Bars key={`${+r.start}-${+r.end}`} {...bars} />
      </div>
    </Card>
  )
}

/** Round arrow button; the arrow is also its key. */
const Step = ({ by, label, off, onClick }: { by: 1 | -1; label: string; off: boolean; onClick: () => void }) => (
  <button type="button" title={label} aria-label={label} disabled={off} onClick={onClick}
    className="press flex size-[32px] items-center justify-center rounded-full border border-[#e4e4e4] bg-white text-[#261f8e] enabled:hover:border-[#261f8e] disabled:text-[#c4c4c4]">
    <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={by < 0 ? 'M20 12H4m6-6-6 6 6 6' : 'M4 12h16m-6-6 6 6-6 6'} /></svg>
  </button>
)

function Bars({ value, parts, note, signed, label }: Props) {
  useLedger()
  const r = useRange()
  const single = day0(r.start) === day0(r.end)
  // days still to come have nothing to show, so the graph stops at today and the bars use the full width
  const end = Math.min(day0(r.end), day0(TODAY))
  const days: { date: Date; d?: Day }[] = []
  for (let i = single ? -6 : 0; ; i++) {
    const date = new Date(r.start.getFullYear(), r.start.getMonth(), r.start.getDate() + i)
    if (day0(date) > end) break
    days.push({ date, d: LEDGER.find(x => day0(x.date) === day0(date)) })
  }
  const last = single && day0(r.start) > end ? -1 : days.reduce((a, x, i) => (x.d ? i : a), -1)
  const [picked, setPicked] = useState(last)
  const [hover, setHover] = useState<number | null>(null)

  // ← → move the picked day (not while typing, on the tabs, or under a pop-up)
  const move = useRef((_: number) => {})
  move.current = by => { setHover(null); setPicked(p => { let i = p + by; while (days[i] && !days[i].d) i += by; return days[i] ? i : p }) }
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if ((e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return
      if ((e.target instanceof Element && e.target.closest('input, textarea, [role="tab"]')) || document.querySelector('[aria-modal], [data-overlay], [data-popup]')) return
      e.preventDefault(); move.current(e.key === 'ArrowLeft' ? -1 : 1)
    }
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  }, [])

  if (last < 0) return <div className="flex h-[224px] w-full items-center flex-1 justify-center text-[14px] text-[#767676]">No bills or expenses on these dates</div>
  const { y, ticks } = scale(days.map(x => (x.d ? value(x.d) : 0)))
  const at = hover ?? picked, day = days[at].d!, why = note?.(day)
  const every = Math.ceil(days.length / 20)
  return (
    <div role="group" aria-label={label} className="flex min-w-0 flex-1 flex-col justify-between gap-[24px]">
      {/* the picked day: its total, what it is made of, and the day before / after */}
      <div className="flex w-full items-end gap-[32px]">
        <div className="flex min-w-0 flex-1 flex-col gap-[4px]">
          <p className="truncate text-[12px] leading-[1.2] text-[#767676]">{signed && (value(day) < 0 ? 'Loss · ' : 'Profit · ')}{dayName(day.date)}{why && ` · ${why}`}</p>
          <p className="text-[20px] transition-colors duration-300 font-semibold leading-[1.2] tracking-[-0.3px]" style={{ color: signed ? profitTone(value(day)) : NAVY }}><Rolling>{inr(value(day))}</Rolling></p>
        </div>
        {parts?.(day).map(([k, v]) => (
          <div key={k} className="row-in flex min-w-[64px] shrink-0 flex-col gap-[4px]">
            <p className="text-[12px] leading-[1.2] text-[#767676]">{k}</p>
            <p className="text-[14px] font-medium leading-[24px] text-[#111]"><Rolling>{inr(v)}</Rolling></p>
          </div>
        ))}
        <div className="flex shrink-0 gap-[8px]">
          <Step by={-1} label="Day before (←)" off={!days.some((x, i) => x.d && i < picked)} onClick={() => move.current(-1)} />
          <Step by={1} label="Day after (→)" off={!days.some((x, i) => x.d && i > picked)} onClick={() => move.current(1)} />
        </div>
      </div>
      <div className="flex w-full gap-[8px]">
        <div className="relative w-[40px] shrink-0 text-[12px] leading-none text-[#767676]" style={{ height: H }}>
          {ticks.map(t => <span key={t} className="absolute right-0 -translate-y-1/2 whitespace-nowrap" style={{ top: y(t) }}>{short(t)}</span>)}
        </div>
        <div className="relative flex min-w-0 flex-1" onMouseLeave={() => setHover(null)}>
          {ticks.map(t => <span key={t} aria-hidden className={`absolute inset-x-0 border-t ${t ? 'border-dashed border-[#e4e4e4]' : 'border-[#c4c4c4]'}`} style={{ top: y(t) }} />)}
          {days.map(({ date, d }, i) => {
            const v = d ? value(d) : 0, on = i === at
            const h = v ? Math.max(2, Math.abs(y(v) - y(0))) : 0 // true to scale; 2px only so a tiny amount is not invisible
            return (
              <button key={+date} type="button" tabIndex={-1} disabled={!d} aria-pressed={i === picked} aria-label={`${dayName(date)}${d ? `, ${inr(v)}` : ', no figures'}`}
                onMouseEnter={() => d && setHover(i)} onClick={() => { setHover(null); setPicked(i) }} className="relative flex min-w-0 flex-1 flex-col items-center outline-none enabled:cursor-pointer">
                <span className="relative w-full" style={{ height: H }}>
                  <span className={`absolute left-1/2 w-[56%] max-w-[24px] -translate-x-1/2 rounded-[999px] transition-opacity duration-200 ${on ? '' : 'opacity-30'}`}
                    style={{ top: v < 0 ? y(0) : y(0) - h, height: h, background: signed ? profitTone(v) : NAVY }} />
                </span>
                <span className={`mt-[8px] flex h-[24px] items-center whitespace-nowrap rounded-[999px] px-[8px] text-[12px] transition-colors ${on ? 'bg-[#e9e9f4] font-medium text-[#261f8e]' : 'text-[#767676]'}`}>
                  {days.length <= 7 ? dayName(date).replace(/ \w+$/, '') : on || (i % every === 0 && Math.abs(i - at) >= every) ? date.getDate() : ''}
                </span>
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
