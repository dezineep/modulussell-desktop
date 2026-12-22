// Home earnings graph — live version of the Figma "Growth graph" (676 × 225 plot, #352BCA line, 18% → 0 gradient,
// dashed grid at ₹0 / 1k / 2k / 3k, tooltip on the 8th point). Dummy data per tab × range; switching tweens the
// curve, the y-axis, the tooltip and the totals.
import { useEffect, useRef, useState } from 'react'

type Metric = 'Profit' | 'Sales' | 'Expenses'
type Range = 'Today' | '1 Week' | '1 Month'

const W = 676, H = 225, BASE = 218.36, STEP = 70.57 // grid rows from the Figma plot
const HL = 7 // highlighted point (5 PM in Today)

/** 10 points each (₹, for "Today"); other ranges scale + reshape them. */
const DATA: Record<Metric, number[]> = {
  Profit: [400, 900, 750, 1500, 1350, 1950, 1800, 2300, 2150, 2700],
  Sales: [900, 1500, 1300, 2050, 1850, 2450, 2300, 2750, 2600, 2950],
  Expenses: [300, 450, 700, 550, 900, 800, 1100, 950, 1250, 1150],
}
// Point labels line up with the axis ticks: Today = 9 AM → Now (5 PM is point 7), Week = Sun 22 → Fri 27 Nov,
// Month = 2 → 27 Nov (today is Fri 27 Nov).
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri']
const clock = (h: number) => {
  const m = Math.round((h % 1) * 12) * 5, hh = Math.floor(h) + (m === 60 ? 1 : 0), mm = m % 60
  return `${hh % 12 || 12}${mm ? `:${String(mm).padStart(2, '0')}` : ''} ${hh < 12 ? 'AM' : 'PM'}`
}
const RANGE: Record<Range, { k: number; shape: number[]; x: string[]; at: (i: number) => string; vs: string }> = {
  Today: {
    k: 1, shape: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1], x: ['9 AM', '11 AM', '1 PM', '3 PM', '5 PM', 'Now'], vs: 'from yesterday',
    at: i => (i === 9 ? 'Now · Today' : `${clock(9 + (i * 8) / 7)} · Today`),
  },
  '1 Week': {
    k: 6, shape: [1.1, 0.8, 1.2, 0.9, 1.15, 0.85, 1, 1.05, 0.95, 1], x: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Today'], vs: 'from last week',
    at: i => { const d = (i * 5) / 9, day = Math.floor(d); return `${DAYS[day]} ${22 + day} Nov · ${d % 1 < 0.5 ? 'AM' : 'PM'}` },
  },
  '1 Month': {
    k: 25, shape: [0.9, 1.15, 0.85, 1.1, 0.95, 1.2, 0.9, 1, 1.1, 0.95], x: ['2 Nov', '7 Nov', '12 Nov', '17 Nov', '22 Nov', 'Today'], vs: 'from last month',
    at: i => (i === 9 ? 'Today' : `${2 + Math.round((i * 25) / 9)} Nov`),
  },
}
const TOTAL: Record<Metric, { label: string; today: number; pct: string }> = {
  Profit: { label: 'Total Earnings', today: 12000, pct: '23.5%' },
  Sales: { label: 'Total Sales', today: 25480, pct: '18.2%' },
  Expenses: { label: 'Total Expenses', today: 3240, pct: '4.6%' },
}

const series = (m: Metric, r: Range) => DATA[m].map((v, i) => v * RANGE[r].k * RANGE[r].shape[i])
const inr = (v: number) => '₹' + Math.round(v).toLocaleString('en-IN')
const short = (v: number) => (v >= 1e5 ? `₹${+(v / 1e5).toFixed(1)}L` : v >= 1000 ? `₹${+(v / 1000).toFixed(1)}k` : `₹${Math.round(v)}`)
/** Axis top: 3 rows of a "nice" step that fits the max. */
const niceStep = (max: number) => {
  const raw = max / 3, p = 10 ** Math.floor(Math.log10(raw))
  return [1, 2, 2.5, 5, 10].map(m => m * p).find(s => s >= raw)!
}

/** Smooth curve through the points (Catmull-Rom → cubic Bézier). */
function curve(pts: [number, number][]) {
  let d = `M${pts[0][0]} ${pts[0][1]}`
  for (let i = 0; i < pts.length - 1; i++) {
    const [p0, p1, p2, p3] = [pts[i - 1] ?? pts[i], pts[i], pts[i + 1], pts[i + 2] ?? pts[i + 1]]
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6]
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6]
    d += `C${c1[0]} ${c1[1]} ${c2[0]} ${c2[1]} ${p2[0]} ${p2[1]}`
  }
  return d
}

/** Tween an array of numbers toward `target` (easeOutCubic, 550ms). */
function useTween(target: number[], ms = 550) {
  const [v, setV] = useState(target)
  const from = useRef(target)
  const cur = useRef(target)
  useEffect(() => {
    from.current = cur.current
    const t0 = performance.now()
    let raf = 0
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / ms), e = 1 - (1 - p) ** 3
      const next = target.map((x, i) => from.current[i] + (x - from.current[i]) * e)
      cur.current = next
      setV(next)
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [target.join()]) // eslint-disable-line react-hooks/exhaustive-deps
  return v
}

export function useEarnings(metric: Metric, range: Range) {
  const data = series(metric, range)
  const step = niceStep(Math.max(...data))
  const total = TOTAL[metric].today * RANGE[range].k
  // one tween for everything: 10 points + axis step + total
  const anim = useTween([...data, step, total])
  return { values: anim.slice(0, 10), step: anim[10], total: inr(anim[11]), meta: TOTAL[metric], range: RANGE[range] }
}

export default function EarningsChart({ e }: { e: ReturnType<typeof useEarnings> }) {
  const { values, step } = e
  const [hover, setHover] = useState<number | null>(null)
  const y = (v: number) => BASE - (v / step) * STEP
  const pts = values.map((v, i) => [(i * W) / 9, y(v)] as [number, number])
  const line = curve(pts)
  const at = hover ?? HL
  const [hx, hy] = pts[at]
  const left = (hx / W) * 100, top = (hy / H) * 100
  // keep the tooltip inside the plot: drop below the point near the top, hug the edge near the sides
  const below = top < 32
  // centred on the point, but never past the plot's left/right edge (tooltip is ~110px; plot ≈ 676px → 8% half-width)
  const tx = left > 92 ? '-100%' : left < 8 ? '0%' : '-50%'
  const ty = below ? '14px' : 'calc(-100% - 10px)'
  const move = (ev: React.MouseEvent<HTMLDivElement>) => {
    const r = ev.currentTarget.getBoundingClientRect()
    setHover(Math.max(0, Math.min(9, Math.round(((ev.clientX - r.left) / r.width) * 9))))
  }
  const glide = 'left .2s cubic-bezier(.3,.7,.2,1), top .2s cubic-bezier(.3,.7,.2,1), transform .2s cubic-bezier(.3,.7,.2,1)'
  return (
    <div className="flex flex-[1_0_0] gap-[10px] items-start min-h-px w-full">
      {/* each label sits on its grid line; mb = the date row under the plot (15px + gap 8) */}
      <div className="font-normal leading-[15px] mb-[23px] relative self-stretch shrink-0 text-[#8b8b8b] text-[12px] w-[36px] whitespace-nowrap">
        {[3, 2, 1, 0].map(n => <p key={n} className="absolute right-0 -translate-y-1/2" style={{ top: `${((BASE - n * STEP) / H) * 100}%` }}>{short(n * step)}</p>)}
      </div>
      {/* not clipped: the edge marker may sit half outside the plot (inside the card padding) */}
      <div className="flex flex-[1_0_0] flex-col gap-[8px] h-full items-start min-w-px">
        <div className="flex-[1_0_0] min-h-px relative w-full cursor-crosshair" onMouseMove={move} onMouseLeave={() => setHover(null)}>
          <svg className="absolute inset-0 size-full overflow-visible pointer-events-none" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden>
            <defs>
              <linearGradient id="earn-fill" x1="0" x2="0" y1="0" y2="1">
                <stop stopColor="#352BCA" stopOpacity="0.18" />
                <stop offset="1" stopColor="#352BCA" stopOpacity="0" />
              </linearGradient>
            </defs>
            {[0, 1, 2, 3].map(n => (
              <line key={n} x1="0" x2={W} y1={BASE - n * STEP} y2={BASE - n * STEP} stroke="#E4E4E4" strokeDasharray="4 4" vectorEffect="non-scaling-stroke" />
            ))}
            <path d={`${line}L${W} ${BASE}L0 ${BASE}Z`} fill="url(#earn-fill)" />
            <path d={line} fill="none" stroke="#352BCA" strokeWidth="2.5" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          </svg>
          {/* marker, drop line and tooltip are HTML so they glide (CSS transitions) and don't stretch with the plot */}
          <span className="absolute w-0 border-l border-dotted border-[#352BCA] pointer-events-none"
            style={{ left: `${left}%`, top: `${top}%`, bottom: `${((H - BASE) / H) * 100}%`, transition: glide }} />
          <span className="absolute bg-white border-[2.5px] border-[#352BCA] rounded-full size-[11px] -translate-x-1/2 -translate-y-1/2 pointer-events-none"
            style={{ left: `${left}%`, top: `${top}%`, transition: glide }} />
          <div className="absolute z-10 bg-white border border-[#e4e4e4] flex flex-col items-start px-[10px] py-[6px] rounded-[10px] shadow-[0px_2px_8px_0px_rgba(0,0,0,0.16)] whitespace-nowrap pointer-events-none"
            style={{ left: `${left}%`, top: `${top}%`, transform: `translate(${tx}, ${ty})`, transition: glide }}>
            <p className="font-normal leading-[12.6px] text-[#767676] text-[10px]">{e.range.at(at)}</p>
            <p className="font-medium leading-[16.8px] text-[#111] text-[14px]">{inr(values[at])}</p>
          </div>
        </div>
        <div className="flex font-normal items-start justify-between leading-[normal] overflow-clip shrink-0 text-[#8b8b8b] text-[12px] w-full whitespace-nowrap">
          {e.range.x.map(l => <p key={l}>{l}</p>)}
        </div>
      </div>
    </div>
  )
}
