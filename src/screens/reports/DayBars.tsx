// The one graph on Reports (Overview, Sales, Profit, Expenses): the picked bar's figures as a heading, and rounded bars under it.
// A bar is a day, and over a longer period a week, a month or a year, so the whole period always fits and stays easy to read.
// Click a bar or use ← →; click it again (or Enter) to see the days in it. A single picked day is shown beside the 6 days before it.
import { useEffect, useRef, useState, type ReactNode } from 'react'
import Kbd from '../../components/ui/Kbd'
import Rolling from '../../components/ui/Rolling'
import { Card } from './cards'
import { LEDGER, TODAY, day0, inr, useLedger, useRange, type Day } from './ledger'

const H = 224
const NAVY = 'var(--color-brand)', GREEN = 'var(--color-success-670)', RED = 'var(--color-danger)'
const profitTone = (n: number) => (n < 0 ? RED : GREEN)
const short = (n: number) => (n < 0 ? '−' : '') + (Math.abs(n) >= 1e5 ? `${+(Math.abs(n) / 1e5).toFixed(1)}L` : Math.abs(n) >= 1e3 ? `${+(Math.abs(n) / 1e3).toFixed(1)}k` : `${Math.abs(n)}`)
const text = (d: Date, o: Intl.DateTimeFormatOptions) => d.toLocaleDateString('en-GB', o).replace('Sept ', 'Sep ').replace(/Sept$/, 'Sep')
const dayName = (d: Date) => text(d, { weekday: 'short', day: 'numeric', month: 'short' })
const dayMonth = (d: Date) => text(d, { day: 'numeric', month: 'short' })

/* ---------- what one bar covers ---------- */

type Unit = 'day' | 'week' | 'month' | 'year'
type Span = { start: Date; end: Date }
const DAY = 864e5
const daysIn = (s: Span) => Math.round((day0(s.end) - day0(s.start)) / DAY) + 1
/** the smallest unit that keeps the bars wide enough to read and click */
const unitFor = (s: Span): Unit => { const n = daysIn(s); return n <= 31 ? 'day' : n <= 93 ? 'week' : n <= 731 ? 'month' : 'year' }
/** the whole day, week (Monday to Sunday), month or year `d` is in */
function around(d: Date, unit: Unit): Span {
  const y = d.getFullYear(), m = d.getMonth(), n = d.getDate()
  if (unit === 'year') return { start: new Date(y, 0, 1), end: new Date(y, 11, 31) }
  if (unit === 'month') return { start: new Date(y, m, 1), end: new Date(y, m + 1, 0) }
  const mon = n - ((d.getDay() + 6) % 7)
  return unit === 'week' ? { start: new Date(y, m, mon), end: new Date(y, m, mon + 6) } : { start: d, end: d }
}

/** one bar: the part of its week / month / year inside the period, and the days with figures in it */
type Bar = Span & { days: Day[]; name: string; short: string; soFar: boolean }
function barsOf(span: Span, unit: Unit): Bar[] {
  const out: Bar[] = [], years = span.start.getFullYear() !== span.end.getFullYear()
  for (let at = span.start; at <= span.end;) {
    const whole = around(at, unit), end = whole.end < span.end ? whole.end : span.end
    const same = at.getMonth() === end.getMonth(), range = +at === +end ? dayMonth(at) : `${same ? at.getDate() : dayMonth(at)}–${dayMonth(end)}`
    const full = +at === +whole.start && (+end === +whole.end || +end === +TODAY)
    // the month is written once, on the first week that ends in it
    const week = (+at === +end ? '' : `${at.getDate()}–`) + (out.length && out[out.length - 1].end.getMonth() === end.getMonth() ? end.getDate() : dayMonth(end))
    out.push({
      start: at, end, days: LEDGER.filter(x => x.date >= at && x.date <= end), soFar: unit !== 'day' && +at === +whole.start && +end === +TODAY && whole.end > TODAY,
      name: unit === 'day' ? dayName(at) : unit === 'week' ? range : !full ? `${range} ${end.getFullYear()}` : unit === 'month' ? text(at, { month: 'long', year: 'numeric' }) : `${at.getFullYear()}`,
      short: unit === 'day' ? `${at.getDate()}` : unit === 'week' ? week : unit === 'month' ? text(at, { month: 'short' }) + (years && (!at.getMonth() || !out.length) ? ` ${at.getFullYear()}` : '') : `${at.getFullYear()}`,
    })
    at = new Date(end.getFullYear(), end.getMonth(), end.getDate() + 1)
  }
  return out
}

/** round steps (1, 2, 5 × 10ⁿ), about 4 rows, always with a 0 line */
function scale(values: number[]) {
  const hi = Math.max(0, ...values), lo = Math.min(0, ...values), raw = Math.max(100, hi - lo) / 4, p = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 5, 10].map(m => m * p).find(s => s >= raw)!
  const top = Math.max(step, Math.ceil(hi / step) * step), bottom = Math.floor(lo / step) * step
  return { y: (v: number) => ((top - v) / (top - bottom)) * H, ticks: Array.from({ length: Math.round((top - bottom) / step) + 1 }, (_, i) => bottom + i * step) }
}

/** `value` is a day's amount, `parts` what it is made of; a longer bar adds up its days */
type Props = { label: string; value: (d: Day) => number; parts?: (d: Day) => [label: string, amount: number][]; note?: (days: Day[]) => string; signed?: boolean }

/** Report card: the period's total and its split on the left (children), the graph on the right. */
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

/** Small round button beside the heading: an arrow (also its key), or words. */
const Small = ({ label, off, onClick, keys, children }: { label: string; off?: boolean; onClick: () => void; keys?: string; children: ReactNode }) => (
  <button type="button" title={label} aria-label={label} disabled={off} onClick={e => { e.currentTarget.blur(); onClick() }}
    className="press flex h-[32px] min-w-[32px] items-center justify-center gap-[8px] whitespace-nowrap rounded-full border border-strong bg-surface text-body-small font-medium text-brand enabled:hover:border-brand disabled:text-neutral-330">
    {typeof children === 'string' ? <span className="flex items-center gap-[8px] px-[16px]">{children}{keys && <Kbd>{keys}</Kbd>}</span> : children}
  </button>
)
const Arrow = ({ by }: { by: 1 | -1 }) => (
  <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={by < 0 ? 'M20 12H4m6-6-6 6 6 6' : 'M4 12h16m-6-6 6 6-6 6'} /></svg>
)

function Bars(props: Props) {
  useLedger()
  const r = useRange()
  // bars opened to see what is in them: a year → its months → its days
  const [opened, setOpened] = useState<(Span & { bar: number })[]>([])
  const [pick, setPick] = useState<number>() // back out: the bar you came from is picked again
  const inside = opened[opened.length - 1] as (typeof opened)[number] | undefined
  const single = day0(r.start) === day0(r.end)
  // Days still to come, and days before the shop's first record, have nothing to show: the bars use the full width without them
  const first = LEDGER[0].date, from = new Date(r.start.getFullYear(), r.start.getMonth(), r.start.getDate() - (single ? 6 : 0))
  const all: Span = { start: from < first ? first : from, end: r.end > TODAY ? TODAY : new Date(day0(r.end)) }
  if (all.start > all.end || (single && r.start > TODAY)) return <div className="flex h-[224px] w-full items-center flex-1 justify-center text-body-medium text-tertiary">No bills or expenses on these dates</div>
  const back = opened.length ? unitFor(opened[opened.length - 2] ?? all) : null
  return (
    <Graph key={inside ? +inside.start : 'all'} {...props} span={inside ?? all} pick={pick}
      late={!inside && from < first ? dayMonth(first) : undefined} back={back && `Back to ${back}s`}
      onBack={() => { setPick(inside?.bar); setOpened(o => o.slice(0, -1)) }}
      onOpen={(bar, i) => { setPick(undefined); setOpened(o => [...o, { start: bar.start, end: bar.end, bar: i }]) }} />
  )
}

function Graph({ value: dayValue, parts: dayParts, note, signed, label, span, pick, late, back, onBack, onOpen }: Props & {
  span: Span; pick?: number; /** the day records start, when the period began before it */ late?: string; back: string | null; onBack: () => void; onOpen: (bar: Bar, i: number) => void
}) {
  const unit = unitFor(span), bars = barsOf(span, unit)
  const value = (b: Bar) => b.days.reduce((a, d) => a + dayValue(d), 0)
  const parts = (b: Bar) => {
    const sum = new Map<string, number>()
    b.days.forEach(d => dayParts?.(d).forEach(([k, v]) => sum.set(k, (sum.get(k) ?? 0) + v)))
    return [...sum].filter(([, v]) => v)
  }
  const [picked, setPicked] = useState(pick ?? bars.length - 1)
  const [hover, setHover] = useState<number | null>(null)

  const inner = unitFor(bars[picked]), open = () => { if (unit !== 'day') onOpen(bars[picked], picked) }

  // ← → move the picked bar, Enter opens it, Esc goes back (not while typing, on the tabs, or under a pop-up)
  const go = (i: number) => { setHover(null); if (bars[i]) setPicked(i) }
  const keys = useRef<Record<string, (() => void) | null>>({})
  keys.current = { ArrowLeft: () => go(picked - 1), ArrowRight: () => go(picked + 1), Enter: unit === 'day' ? null : open, Escape: back ? onBack : null }
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      const run = keys.current[e.key]
      if (!run || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return
      const el = e.target instanceof Element ? e.target : null
      if (el?.closest('input, textarea, [role="tab"]') || (e.key === 'Enter' && el?.closest('button, a')) || document.querySelector('[aria-modal], [data-overlay], [data-popup]')) return
      e.preventDefault(); run()
    }
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  }, [])

  const { y, ticks } = scale(bars.map(value))
  const at = hover ?? picked, bar = bars[at], total = value(bar)
  const every = Math.ceil(bars.length / 20)
  return (
    <div role="group" aria-label={label} className="relative flex min-w-0 flex-1 flex-col justify-between gap-[24px]">
      {/* beside the card title: the way in or back, and the bar before / after */}
      <div className="absolute -top-[40px] right-0 flex gap-[8px]">
        {back && <Small label={`${back} (Esc)`} keys="Esc" onClick={onBack}>{back}</Small>}
        {unit !== 'day' && <Small label={`See each ${inner} (Enter)`} keys="Enter" onClick={open}>{`See each ${inner}`}</Small>}
        <Small label={`The ${unit} before (←)`} off={!picked} onClick={() => go(picked - 1)}><Arrow by={-1} /></Small>
        <Small label={`The ${unit} after (→)`} off={picked === bars.length - 1} onClick={() => go(picked + 1)}><Arrow by={1} /></Small>
      </div>
      {/* the picked bar: its total, and what it is made of */}
      <div className="flex w-full items-end gap-[32px]">
        <div className="flex min-w-0 flex-1 flex-col gap-[4px]">
          <p className="truncate text-body-small leading-[1.2] text-tertiary">{signed && (total < 0 ? 'Loss · ' : 'Profit · ')}{bar.soFar ? `This ${unit} so far` : bar.name}{note && ` · ${note(bar.days)}`}</p>
          <p className="text-heading-h2 transition-colors duration-300 font-semibold leading-[1.2] tracking-[-0.3px]" style={{ color: signed ? profitTone(total) : NAVY }}><Rolling>{inr(total)}</Rolling></p>
        </div>
        {parts(bar).map(([k, v]) => (
          <div key={k} className="row-in flex min-w-[64px] shrink-0 flex-col gap-[4px]">
            <p className="text-body-small leading-[1.2] text-tertiary">{k}</p>
            <p className="text-body-medium font-medium leading-[24px] text-primary"><Rolling>{inr(v)}</Rolling></p>
          </div>
        ))}
      </div>
      <div className="flex w-full gap-[8px]">
        <div className="relative w-[40px] shrink-0 text-body-small leading-none text-tertiary" style={{ height: H }}>
          {ticks.map(t => <span key={t} className="absolute right-0 -translate-y-1/2 whitespace-nowrap" style={{ top: y(t) }}>{short(t)}</span>)}
        </div>
        <div className="fade-in relative flex min-w-0 flex-1" onMouseLeave={() => setHover(null)}>
          {ticks.map(t => <span key={t} aria-hidden className={`absolute inset-x-0 border-t ${t ? 'border-dashed border-default' : 'border-strong'}`} style={{ top: y(t) }} />)}
          {bars.map((b, i) => {
            const v = value(b), on = i === at
            const h = v ? Math.max(2, Math.abs(y(v) - y(0))) : 0 // true to scale; 2px only so a tiny amount is not invisible
            return (
              <button key={+b.start} type="button" tabIndex={-1} aria-pressed={i === picked} aria-label={`${b.name}, ${inr(v)}`}
                onMouseEnter={() => setHover(i)} onClick={() => (i === picked ? open() : go(i))} className="relative flex min-w-0 flex-1 cursor-pointer flex-col items-center outline-none">
                <span className="relative w-full" style={{ height: H }}>
                  <span className={`absolute left-1/2 w-[56%] max-w-[32px] -translate-x-1/2 rounded-[8px] transition-opacity duration-200 ${on ? '' : 'opacity-30'}`}
                    style={{ top: v < 0 ? y(0) : y(0) - h, height: h, background: signed ? profitTone(v) : NAVY }} />
                </span>
                <span className={`mt-[8px] flex h-[24px] items-center whitespace-nowrap rounded-[999px] px-[8px] text-body-small transition-colors ${on ? 'bg-brand-soft font-medium text-brand' : 'text-tertiary'}`}>
                  {unit === 'day' && bars.length <= 7 ? b.name.replace(/ \w+$/, '') : on || (i % every === 0 && Math.abs(i - at) >= every) ? b.short : ''}
                </span>
              </button>
            )
          })}
        </div>
      </div>
      {late && <p className="pl-[48px] text-body-small leading-[1.2] text-tertiary">Your records start on {late}</p>}
    </div>
  )
}
