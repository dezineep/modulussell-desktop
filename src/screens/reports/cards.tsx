// Report building blocks (Figma "Web/Data Card · v3" + "Web/Card Header · v3"): card shell with title and period pill,
// headline amount + badge, mini stats, line chart, stacked bars, progress rows, donut + legend, ranked products,
// alert rows, status chip and a flat table. Shared by the three Reports tabs (20 / 20b / 20c).
import { useState, type CSSProperties, type ReactNode } from 'react'

export const IMG = {
  down: '/figma/7905ddf2-c59d-427c-9c6e-8eedd8e72f12.svg',
  plot: '/figma/rep-plot.svg',
  donutExpenses: '/figma/rep-donut-exp.svg',
  donutCategory: '/figma/rep-donut-cat.svg',
  donutRepeat: '/figma/rep-donut-repeat.svg',
  line: '/figma/rep-line.svg',
  dash: '/figma/rep-line-dash.svg',
  dash2: '/figma/rep-line-dash2.svg',
  right: '/figma/rep-right.svg',
  check: '/figma/rep-check.svg',
  alert: '/figma/rep-alert.svg',
  cash: '/figma/rep-cash.svg',
  time: '/figma/rep-time.svg',
}

/** Legend dots, by colour (Figma ellipses). */
export const DOT = {
  brand: '/figma/rep-dot-brand.svg',
  buy: '/figma/rep-dot-buy.svg',
  blue: '/figma/rep-dot-blue.svg',
  green: '/figma/rep-dot-green.svg',
  amber: '/figma/rep-dot-amber.svg',
  lavender: '/figma/rep-dot-lavender.svg',
  grey: '/figma/rep-dot-grey.svg',
}
export type Dot = keyof typeof DOT

const PERIODS = ['Today', 'Last 7 days', 'This month', 'Last 6 months', 'This year']

/** Period pill: cycles through the periods on click (prototype stand-in for the period menu). */
export function Period({ value }: { value: string }) {
  const [v, setV] = useState(value)
  return (
    <button onClick={() => setV(p => PERIODS[(PERIODS.indexOf(p) + 1) % PERIODS.length])}
      className="press bg-white border border-[#e4e4e4] hover:bg-[#fafafa] transition-colors flex gap-[4px] items-center overflow-clip pl-[12px] pr-[8px] py-[5px] rounded-[999px] shrink-0">
      <span key={v} className="fade-in font-normal leading-[13.2px] text-[#5f5f5f] text-[12px] whitespace-nowrap">{v}</span>
      <img alt="" className="block size-[14px]" src={IMG.down} />
    </button>
  )
}

/** Data card. `bare` = no border, p8 (the big trend cards); `fixed` = width in px. */
export function Card({ title, period, bare, fixed, headerH, className = '', children }: {
  title: string; period?: string; bare?: boolean; fixed?: number; headerH?: boolean; className?: string; children: ReactNode
}) {
  return (
    <section style={fixed ? { width: fixed } : undefined}
      className={`row-in flex flex-col gap-[16px] items-start rounded-[15px] self-stretch ${fixed ? 'shrink-0' : 'flex-[1_0_0] min-w-px'} ${bare ? 'p-[8px]' : 'bg-white border border-[#e4e4e4] p-[16px]'} ${className}`}>
      <div className={`flex gap-[10px] items-center w-full ${headerH ? 'h-[42px]' : ''}`}>
        <p className="flex-1 min-w-0 font-medium leading-[19.2px] text-[#111] text-[16px]">{title}</p>
        {period && <Period value={period} />}
      </div>
      {children}
    </section>
  )
}

type Tone = 'success' | 'info'
const BADGE: Record<Tone, string> = { success: 'bg-[#e6f7e7] text-[#00800a]', info: 'bg-[#e9e9f4] text-[#261f8e]' }

export const Badge = ({ children, tone = 'success' }: { children: ReactNode; tone?: Tone }) => (
  <span className={`flex h-[24px] items-center px-[8px] rounded-[999px] shrink-0 font-medium leading-[13.2px] text-[12px] whitespace-nowrap ${BADGE[tone]}`}>{children}</span>
)

/** "₹3,84,220 [↑ 12%] vs October" */
export function Headline({ value, badge, tone, note }: { value: string; badge?: string; tone?: Tone; note?: string }) {
  return (
    <div className="flex gap-[10px] items-center">
      <p className="font-semibold leading-[38.4px] text-[#111] text-[32px] tracking-[-0.5px] whitespace-nowrap">{value}</p>
      {badge && <Badge tone={tone}>{badge}</Badge>}
      {note && <p className="font-normal leading-[13.2px] text-[#767676] text-[12px] whitespace-nowrap">{note}</p>}
    </div>
  )
}

/** Mini stat: 16 medium value over a 10px caption. */
export const MiniStat = ({ value, label, fill = true }: { value: string; label: string; fill?: boolean }) => (
  <div className={`flex flex-col gap-[2px] items-start min-w-0 whitespace-nowrap ${fill ? 'flex-1' : ''}`}>
    <p className="font-medium leading-[19.2px] text-[#111] text-[16px]">{value}</p>
    <p className="font-normal leading-[12.6px] text-[#767676] text-[10px]">{label}</p>
  </div>
)

export const MiniStats = ({ items }: { items: [string, string][] }) => (
  <div className="flex gap-[16px] items-start w-full">{items.map(([v, l]) => <MiniStat key={l} value={v} label={l} />)}</div>
)

/** Hairline divider (Figma "Line" assets). */
export const Rule = ({ src = IMG.line }: { src?: string }) => <img alt="" className="block h-px w-full shrink-0" src={src} />

/** Line chart (plot asset 640 × 150) with x labels and the Figma tooltip; stretches to the card width. */
export function LineChart({ labels, tip }: { labels: string[]; tip: { at: number; label: string; value: string } }) {
  return (
    <div className="relative h-[172px] w-full shrink-0">
      <img alt="" className="chart-draw absolute left-0 top-0 h-[150px] w-full max-w-none" src={IMG.plot} />
      <div className="absolute left-0 right-0 top-[156px] flex h-[16px] justify-between font-normal leading-[12.6px] text-[#767676] text-[10px] whitespace-nowrap">
        {labels.map(l => <p key={l}>{l}</p>)}
      </div>
      <div style={{ left: `${tip.at}%` }} className="pop-in absolute top-[23px] bg-white border border-[#e4e4e4] flex flex-col px-[10px] py-[6px] rounded-[10px] shadow-[0px_2px_8px_0px_rgba(0,0,0,0.16)] whitespace-nowrap">
        <p className="font-normal leading-[12.6px] text-[#767676] text-[10px]">{tip.label}</p>
        <p className="font-medium leading-[16.8px] text-[#111] text-[14px]">{tip.value}</p>
      </div>
    </div>
  )
}

/** Legend entry: dot · label · value. */
export const LegendItem = ({ dot, label, value, w }: { dot: Dot; label: string; value: string; w?: number }) => (
  <div style={w ? { width: w } : undefined} className={`flex gap-[8px] items-center overflow-clip shrink-0 ${w ? '' : 'w-full'}`}>
    <img alt="" className="block size-[10px] shrink-0" src={DOT[dot]} />
    <p className="flex-1 min-w-0 font-normal leading-[13.2px] text-[#5f5f5f] text-[12px]">{label}</p>
    <p className="font-medium leading-[16.8px] text-[#111] text-[14px] whitespace-nowrap">{value}</p>
  </div>
)

/** Stacked bars (BUY on top of counter), 150 tall; the highlighted label is navy. Bars grow in. */
export function StackBars({ bars, labels, hi, legend }: { bars: [buy: number, counter: number][]; labels: string[]; hi: number; legend: [string, string] }) {
  return (
    <>
      <div className="flex gap-[14px] h-[150px] items-end w-full max-w-[380px]">
        {bars.map(([b, c], i) => (
          <div key={i} style={{ animationDelay: `${i * 40}ms` } as CSSProperties} className="bar-grow flex flex-1 flex-col gap-[3px] min-w-0 origin-bottom">
            <div className="bg-[#a52226] rounded-[6px] w-full" style={{ height: b }} />
            <div className="bg-[#261f8e] rounded-[6px] w-full" style={{ height: c }} />
          </div>
        ))}
      </div>
      <div className="flex gap-[14px] w-full font-normal leading-[12.6px] text-[10px] text-center">
        {labels.map((l, i) => <p key={l} className={`flex-1 min-w-0 ${i === hi ? 'text-[#261f8e]' : 'text-[#767676]'}`}>{l}</p>)}
      </div>
      <div className="flex gap-[16px] items-start">
        <LegendItem dot="brand" label="Counter" value={legend[0]} w={101} />
        <LegendItem dot="buy" label="BUY online" value={legend[1]} w={108} />
      </div>
    </>
  )
}

/** Payment method row: label · amount over an 8px track. */
export function ProgressRow({ label, value, pct, color, track }: { label: string; value: string; pct: number; color: string; track: string }) {
  return (
    <div className="flex flex-col gap-[6px] items-start w-full">
      <div className="flex items-start justify-between w-full whitespace-nowrap">
        <p className="font-normal leading-[13.2px] text-[#5f5f5f] text-[12px]">{label}</p>
        <p className="font-medium leading-[16.8px] text-[#111] text-[14px]">{value}</p>
      </div>
      <div className="h-[8px] w-full overflow-clip rounded-[999px]" style={{ background: track }}>
        <div className="bar-fill h-full rounded-[999px]" style={{ width: `${pct}%`, background: color }} />
      </div>
    </div>
  )
}

/** Donut asset with a centred value + caption. */
export function Donut({ src, size, value, caption }: { src: string; size: number; value: string; caption: string }) {
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <img alt="" className="donut-in absolute inset-0 block size-full" src={src} />
      <div className="absolute inset-0 flex flex-col items-center justify-center whitespace-nowrap">
        <p className="font-medium leading-[22px] text-[#111] text-[20px]">{value}</p>
        <p className="font-normal leading-[12.6px] text-[#767676] text-[10px]">{caption}</p>
      </div>
    </div>
  )
}

/** Top products: image · name / amount · bar · caption, dashed separators. */
export function RankedList({ items }: { items: { img: string; name: string; value: string; pct: number; note: string }[] }) {
  return (
    <>
      {items.map((p, i) => (
        <div key={p.name} className="contents">
          {i > 0 && <Rule src={IMG.dash} />}
          <div className="flex gap-[12px] items-center w-full">
            <img alt="" className="block object-contain rounded-[10px] shrink-0 size-[40px]" src={p.img} />
            <div className="flex flex-1 flex-col gap-[6px] items-start min-w-0">
              <div className="flex items-start justify-between w-full font-medium leading-[16.8px] text-[#111] text-[14px] whitespace-nowrap">
                <p>{p.name}</p><p>{p.value}</p>
              </div>
              <div className="bg-[#e9e9f4] h-[6px] w-full overflow-clip rounded-[999px]">
                <div className="bar-fill bg-[#261f8e] h-full rounded-[999px]" style={{ width: `${p.pct}%`, animationDelay: `${i * 60}ms` }} />
              </div>
              <p className="font-normal leading-[12.6px] text-[#767676] text-[10px] whitespace-nowrap">{p.note}</p>
            </div>
          </div>
        </div>
      ))}
    </>
  )
}

const ALERT_TONE = { success: 'bg-[#e6f7e7]', warning: 'bg-[#fff7e8]', brand: 'bg-[#e9e9f4]' }

/** Store alerts: round tinted icon · title / caption · chevron. */
export function AlertList({ items, onOpen }: { items: { icon: string; tone: keyof typeof ALERT_TONE; title: string; note: string }[]; onOpen?: (i: number) => void }) {
  return (
    <>
      {items.map((a, i) => (
        <div key={a.title} className="contents">
          {i > 0 && <Rule src={IMG.dash2} />}
          <button onClick={() => onOpen?.(i)} className="group flex gap-[12px] items-center w-full text-left rounded-[12px] -mx-[6px] px-[6px] py-[2px] box-content hover:bg-[rgba(38,31,142,0.03)] transition-colors">
            <span className={`flex items-center justify-center rounded-full shrink-0 size-[38px] ${ALERT_TONE[a.tone]}`}>
              <img alt="" className="block size-[18px]" src={a.icon} />
            </span>
            <span className="flex flex-1 flex-col gap-[2px] items-start min-w-0 whitespace-nowrap">
              <span className="font-medium leading-[16.8px] text-[#111] text-[14px]">{a.title}</span>
              <span className="font-normal leading-[12.6px] text-[#767676] text-[10px]">{a.note}</span>
            </span>
            <img alt="" className="block size-[18px] shrink-0 transition-transform duration-200 group-hover:translate-x-[2px]" src={IMG.right} />
          </button>
        </div>
      ))}
    </>
  )
}

const CHIP = {
  'In stock': 'bg-[rgba(0,189,16,0.1)] text-[#00bd10]',
  'Low stock': 'bg-[rgba(252,176,22,0.15)] text-[#c27c00]',
  'Out of stock': 'bg-[rgba(242,0,4,0.1)] text-[#e00004]',
}
export type StockStatus = keyof typeof CHIP

export const StatusChip = ({ status }: { status: StockStatus }) => (
  <span className={`flex items-center px-[8px] py-[4px] rounded-[46px] shrink-0 font-medium leading-[1.1] text-[12px] tracking-[-0.12px] whitespace-nowrap ${CHIP[status]}`}>{status}</span>
)

/** Flat table: equal-width columns; `right` marks right-aligned columns. Rows get a hover tint. */
export function FlatTable({ head, right, rows, py = 16 }: { head: string[]; right: number[]; rows: ReactNode[][]; py?: number }) {
  const align = (i: number) => (right.includes(i) ? 'text-right justify-end' : '')
  return (
    <div className="flex flex-col w-full">
      <div className="flex gap-[12px] items-center py-[12px] font-medium leading-[normal] text-[#8a8989] text-[12px]">
        {head.map((h, i) => <p key={h} className={`flex flex-1 min-w-0 ${align(i)}`}>{h}</p>)}
      </div>
      <Rule />
      {rows.map((r, j) => (
        <div key={j} className="contents">
          {j > 0 && <Rule src={IMG.dash} />}
          <div style={{ paddingBlock: py, animationDelay: `${j * 30}ms` }} className="row-in flex gap-[12px] items-center leading-[normal] text-[14px] hover:bg-[rgba(38,31,142,0.03)] transition-colors">
            {r.map((c, i) => <div key={i} className={`flex flex-1 min-w-0 ${align(i)}`}>{c}</div>)}
          </div>
        </div>
      ))}
    </div>
  )
}
