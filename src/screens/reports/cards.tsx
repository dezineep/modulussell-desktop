// Report building blocks (Figma "Web/Data Card · v3" + "Web/Card Header · v3"): card shell with title and period pill,
// headline amount + badge, mini stats, line chart, stacked bars, progress rows, donut + legend, ranked products,
// alert rows, status chip and a flat table. Shared by the three Reports tabs (20 / 20b / 20c).
import ProductPhoto from '../../components/ui/ProductPhoto'
import BuyImg from '../../components/ui/BuyImg'
import type { ReactNode } from 'react'
import Rolling from '../../components/ui/Rolling'
import DottedLine from '../../components/ui/DottedLine'

export const IMG = {
  down: '/figma/7905ddf2-c59d-427c-9c6e-8eedd8e72f12.svg',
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
const DOT = {
  brand: '/figma/rep-dot-brand.svg',
  buy: '/figma/rep-dot-buy.svg',
  blue: '/figma/rep-dot-blue.svg',
  green: '/figma/rep-dot-green.svg',
  amber: '/figma/rep-dot-amber.svg',
  lavender: '/figma/rep-dot-lavender.svg',
  grey: '/figma/rep-dot-grey.svg',
}
export type Dot = keyof typeof DOT
const DOT_COLOR: Record<Dot, string> = { brand: 'var(--color-brand)', buy: 'var(--color-buy)', blue: 'var(--color-primary-490)', green: 'var(--color-success-680)', amber: 'var(--color-warning-400)', lavender: 'var(--color-primary-360)', grey: 'var(--color-neutral-300)' }

/** Data card. `bare` = no border, p8 (the big trend cards); `fixed` = width in px. */
export function Card({ title, action, bare, fixed, className = '', children }: {
  title: string; action?: ReactNode; bare?: boolean; fixed?: number; className?: string; children: ReactNode
}) {
  return (
    <section style={fixed ? { width: fixed } : undefined}
      className={`row-in flex flex-col gap-[16px] items-start rounded-[15px] self-stretch ${fixed ? 'shrink-0' : 'flex-[1_0_0] min-w-px'} ${bare ? 'p-[8px]' : 'bg-surface border border-default p-[16px]'} ${className}`}>
      <div className="flex w-full items-center gap-[8px]">
        <p className="flex-1 min-w-0 font-medium leading-[19.2px] text-primary text-body-large">{title}</p>
        {action}
      </div>
      {children}
    </section>
  )
}

type Tone = 'success' | 'info'
const BADGE: Record<Tone, string> = { success: 'bg-success-subtle text-success-700', info: 'bg-brand-soft text-brand' }

const Badge = ({ children, tone = 'success' }: { children: ReactNode; tone?: Tone }) => (
  <span className={`flex h-[24px] items-center px-[8px] rounded-[999px] shrink-0 font-medium leading-[13.2px] text-body-small whitespace-nowrap ${BADGE[tone]}`}>{children}</span>
)

/** "₹3,84,220 [↑ 12%] vs October" */
export function Headline({ value, badge, tone, note }: { value: string; badge?: string; tone?: Tone; note?: string }) {
  return (
    <div className="flex gap-[10px] items-center">
      <p className="font-semibold leading-[38.4px] text-primary text-display tracking-[-0.5px] whitespace-nowrap"><Rolling>{value}</Rolling></p>
      {badge && <Badge tone={tone}>{badge}</Badge>}
      {note && <p className="font-normal leading-[13.2px] text-tertiary text-body-small whitespace-nowrap">{note}</p>}
    </div>
  )
}

/** Mini stat: 16 medium value over a 10px caption. */
export const MiniStat = ({ value, label, fill = true }: { value: string; label: string; fill?: boolean }) => (
  <div className={`flex flex-col gap-[4px] items-start min-w-0 whitespace-nowrap ${fill ? 'flex-1' : ''}`}>
    <p className="font-medium leading-[19.2px] text-primary text-body-large"><Rolling>{value}</Rolling></p>
    <p className="font-normal leading-[1.2] text-tertiary text-body-small">{label}</p>
  </div>
)

/** "₹0", "0", "0%", "0 orders": nothing to show, so reports leave the figure out */
const isZero = (v: string) => /^₹?0(\D|$)/.test(v) && !/^0\./.test(v)

export const MiniStats = ({ items }: { items: [string, string][] }) => (
  <div className="flex gap-[16px] items-start w-full">{items.filter(([v]) => !isZero(v)).map(([v, l]) => <MiniStat key={l} value={v} label={l} />)}</div>
)

/** Hairline divider (Figma "Line" assets). */
/** row separator: the global dotted line; the plain solid rule only for IMG.line */
export const Rule = ({ src = IMG.line }: { src?: string }) => src === IMG.line ? <img alt="" className="block h-px w-full shrink-0" src={src} /> : <DottedLine />

/** Legend entry: dot · label · value. */
export const LegendItem = ({ dot, label, value, w }: { dot: Dot; label: string; value: string; w?: number }) => (
  <div style={w ? { width: w } : undefined} className={`flex gap-[8px] items-center overflow-clip shrink-0 ${w ? '' : 'w-full'}`}>
    <BuyImg className="block size-[10px] shrink-0" src={DOT[dot]} />
    <p className="flex-1 min-w-0 font-normal leading-[13.2px] text-neutral-700 text-body-small">{label}</p>
    <p className="font-medium leading-[16.8px] text-primary text-body-medium whitespace-nowrap">{value}</p>
  </div>
)

/** Payment method row: label · amount over an 8px track. */
export function ProgressRow({ label, value, pct, color, track }: { label: string; value: string; pct: number; color: string; track: string }) {
  if (isZero(value)) return null
  return (
    <div className="flex flex-col gap-[8px] items-start w-full">
      <div className="flex items-start justify-between w-full whitespace-nowrap">
        <p className="font-normal leading-[13.2px] text-neutral-700 text-body-small">{label}</p>
        <p className="font-medium leading-[16.8px] text-primary text-body-medium"><Rolling>{value}</Rolling></p>
      </div>
      <div className="h-[8px] w-full overflow-clip rounded-[999px]" style={{ background: track }}>
        <div className="bar-fill h-full rounded-[999px] transition-[width] duration-300" style={{ width: `${pct}%`, background: color }} />
      </div>
    </div>
  )
}

/** Navy "See all" link + chevron for a card header (same look as Home's "View all orders"). */
export const SeeAll = ({ onClick, label = 'See all' }: { onClick: () => void; label?: string }) => (
  <button onClick={onClick} className="flex items-center shrink-0 hover:underline">
    <span className="font-medium leading-[normal] text-brand text-body-medium whitespace-nowrap">{label}</span>
    <img alt="" className="block shrink-0 size-[18px]" src="/figma/6bdbee54-4242-462e-bf7a-0348cfc5234e.svg" />
  </button>
)

/** Ring of shares (any amounts; each part takes its share of the whole) with a centred value + caption. */
export function Donut({ parts, size, value, caption }: { parts: { dot: Dot; amount: number }[]; size: number; value: string; caption: string }) {
  const total = parts.reduce((a, p) => a + p.amount, 0), R = 42, C = 2 * Math.PI * R
  // a small gap between parts, none when one part is the whole ring
  const gap = parts.filter(p => p.amount > 0).length > 1 ? 2 : 0
  let at = 0
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg aria-hidden viewBox="0 0 100 100" className="donut-in absolute inset-0 block size-full -rotate-90" fill="none" strokeWidth="11">
        <circle cx="50" cy="50" r={R} stroke="var(--color-neutral-120)" />
        {total > 0 && parts.map(p => {
          const len = (p.amount / total) * C, from = at
          at += len
          return len > 0 && <circle key={p.dot} cx="50" cy="50" r={R} stroke={DOT_COLOR[p.dot]} className="transition-[stroke-dasharray,stroke-dashoffset] duration-500"
            strokeDasharray={`${Math.max(0.5, len - gap)} ${C}`} strokeDashoffset={-from} />
        })}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center whitespace-nowrap">
        <p className="font-medium leading-[22px] text-primary text-heading-h2">{value}</p>
        <p className="font-normal leading-[12.6px] text-tertiary text-caption">{caption}</p>
      </div>
    </div>
  )
}

/** Top products: image · name / amount · bar · caption, dashed separators. */
export function RankedList({ items }: { items: { img: string | null; name: string; value: string; pct: number; note: string }[] }) {
  return (
    <>
      {items.map((p, i) => (
        <div key={p.name} className="contents">
          {i > 0 && <Rule src={IMG.dash} />}
          <div className="flex gap-[12px] items-center w-full">
            <ProductPhoto src={p.img} className="size-[40px] rounded-[10px]" />
            <div className="flex flex-1 flex-col gap-[6px] items-start min-w-0">
              <div className="flex items-start justify-between w-full font-medium leading-[16.8px] text-primary text-body-medium whitespace-nowrap">
                <p>{p.name}</p><p>{p.value}</p>
              </div>
              <div className="bg-brand-soft h-[6px] w-full overflow-clip rounded-[999px]">
                <div className="bar-fill bg-brand h-full rounded-[999px]" style={{ width: `${p.pct}%` }} />
              </div>
              <p className="font-normal leading-[12.6px] text-tertiary text-caption whitespace-nowrap">{p.note}</p>
            </div>
          </div>
        </div>
      ))}
    </>
  )
}

const ALERT_TONE = { success: 'bg-success-subtle', warning: 'bg-warning-subtle', brand: 'bg-brand-soft' }

/** Store alerts: round tinted icon · title / caption · chevron. */
export function AlertList({ items, onOpen }: { items: { icon: string; tone: keyof typeof ALERT_TONE; title: string; note: string }[]; onOpen?: (i: number) => void }) {
  return (
    <>
      {items.map((a, i) => (
        <div key={a.title} className="contents">
          {i > 0 && <Rule src={IMG.dash2} />}
          <button onClick={() => onOpen?.(i)} className="group flex gap-[12px] items-center w-full text-left rounded-[12px] -mx-[6px] px-[6px] py-[2px] box-content hover:bg-brand/3 transition-colors">
            <span className={`flex items-center justify-center rounded-full shrink-0 size-[38px] ${ALERT_TONE[a.tone]}`}>
              <img alt="" className="block size-[18px]" src={a.icon} />
            </span>
            <span className="flex flex-1 flex-col gap-[2px] items-start min-w-0 [&>*]:w-full [&>*]:truncate">
              <span className="font-medium leading-[16.8px] text-primary text-body-medium">{a.title}</span>
              <span className="font-normal leading-[12.6px] text-tertiary text-caption">{a.note}</span>
            </span>
            <img alt="" className="block size-[18px] shrink-0 transition-transform duration-200 group-hover:translate-x-[2px]" src={IMG.right} />
          </button>
        </div>
      ))}
    </>
  )
}

const CHIP = {
  'In stock': 'bg-success-420/10 text-success-420',
  'Low stock': 'bg-warning-400/15 text-warning-610',
  'Out of stock': 'bg-danger-500/10 text-danger-600',
}
type StockStatus = keyof typeof CHIP

export const StatusChip = ({ status }: { status: StockStatus }) => (
  <span className={`flex items-center px-[8px] py-[4px] rounded-[46px] shrink-0 font-medium leading-[1.1] text-body-small tracking-[-0.12px] whitespace-nowrap ${CHIP[status]}`}>{status}</span>
)

/** Flat table: equal-width columns; `right` marks right-aligned columns. Rows get a hover tint. */
export function FlatTable({ head, right, rows, py = 16 }: { head: string[]; right: number[]; rows: ReactNode[][]; py?: number }) {
  const align = (i: number) => (right.includes(i) ? 'text-right justify-end' : '')
  return (
    <div className="flex flex-col w-full">
      <div className="flex gap-[12px] items-center py-[12px] font-medium leading-[normal] text-muted text-body-small">
        {head.map((h, i) => <p key={h} className={`flex flex-1 min-w-0 ${align(i)}`}>{h}</p>)}
      </div>
      <Rule />
      {rows.map((r, j) => (
        <div key={j} className="contents">
          {j > 0 && <Rule src={IMG.dash} />}
          <div style={{ paddingBlock: py, animationDelay: `${j * 30}ms` }} className="row-in flex gap-[12px] items-center leading-[normal] text-body-medium hover:bg-brand/3 transition-colors">
            {r.map((c, i) => <div key={i} className={`flex flex-1 min-w-0 ${align(i)}`}>{c}</div>)}
          </div>
        </div>
      ))}
    </div>
  )
}
