// Shared Orders page blocks used by both tabs — 05 · Online (Figma 3157:28103) and 06 · Offline (3157:28962):
// page shell (top bar + tabs/search toolbar), filter chips, bulk-action bar (05c / 06d), column-configured
// orders table, status pill and table footer (pagination + keyboard hints).
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { SearchField } from '../../components/ui/Field'
import FilterChips from '../../components/ui/FilterChips'
import SharedBulkBar, { type BulkActionDef } from '../../components/ui/BulkBar'
import SharedCheckbox from '../../components/ui/Checkbox'
import TopBar from '../../components/TopBar'
import Kbd, { Keys } from '../../components/ui/Kbd'
import DateRangeModal, { fmtDate, type DateRange } from '../../components/ui/DateRangeModal'
import TabSwitcher from '../../components/ui/TabSwitcher'
import { ICON } from './assets'
import { TOTAL_BILLS } from './data'

/* ---------- page shell ---------- */

/** Main column of the Orders page: top bar, tabs toolbar, filters/bulk bar, scrolling table, footer pinned to the bottom. */
export function OrdersPage({ toolbar, bar, footer, children, title = 'Orders', subtitle = 'View and manage online and counter orders', calculator = true }: {
  toolbar: ReactNode; bar: ReactNode; footer: ReactNode; children: ReactNode; title?: string; subtitle?: string; calculator?: boolean
}) {
  return (
    <main className="absolute left-[var(--content-left,290px)] transition-[left] duration-300 ease-[cubic-bezier(.3,.7,.2,1)] right-[16px] top-[16px] bottom-[16px] flex flex-col gap-[20px] pt-[12px] pb-[24px]">
      <TopBar title={title} subtitle={subtitle} calculator={calculator} />
      {toolbar}
      {bar}
      <div className="flex flex-1 flex-col min-h-0 w-full">
        <div className="min-h-0 overflow-y-auto no-scrollbar animate-[fadeIn_220ms_ease-out]">{children}</div>
        <div className="flex-1" />
        {footer}
      </div>
    </main>
  )
}

/* ---------- toolbar: Online / Offline tabs + order search + calendar ---------- */

export type Channel = 'Online' | 'Offline'

const CHANNELS = ['Online', 'Offline'] as const

export function Toolbar({ channel, onChannel }: { channel: Channel; onChannel: (c: Channel) => void }) {
  const [calOpen, setCalOpen] = useState(false)
  const [range, setRange] = useState<DateRange | null>(null)
  // Alt 1 / Alt 2 switch Online / Offline, Alt C opens the calendar (physical keys, so Mac ⌥ works); / is handled by the list keys
  const chRef = useRef(onChannel)
  chRef.current = onChannel
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!e.altKey || e.ctrlKey || e.metaKey || document.querySelector('[aria-modal], [data-overlay]')) return
      const ch = ({ Digit1: 'Online', Numpad1: 'Online', Digit2: 'Offline', Numpad2: 'Offline' } as Record<string, Channel>)[e.code]
      if (ch) { e.preventDefault(); chRef.current(ch) }
      else if (e.code === 'KeyC') { e.preventDefault(); setCalOpen(true) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  return (
    <div className="flex gap-[16px] items-center w-full">
      {/* each tab page renders its own toolbar, so remember the tab to let the pill slide across the remount */}
      <TabSwitcher tabs={CHANNELS} value={channel} onChange={onChannel} className="w-[380px]" memory="orders-channel"
        label={c => <span className="flex items-center justify-center gap-[8px]">{c}<Keys k={['Alt', c === 'Online' ? '1' : '2']} /></span>} />
      <div className="flex-1" />
      <div className="flex gap-[8px] h-[50px] shrink-0 w-[440px]">
        <SearchField placeholder="Search by Order ID, Pin Code" className="min-w-px flex-[1_0_0]" trailing={<Kbd>/</Kbd>} />
        <button type="button" aria-label="Pick date" title={range ? `${fmtDate(range.start)} – ${fmtDate(range.end)}` : 'Pick date (Alt C)'} onClick={() => setCalOpen(true)}
          className={`press flex items-center gap-[8px] px-[16px] rounded-[15px] shrink-0 hover:border-[#261f8e] ${range ? 'border-2 border-[#261f8e] bg-[#eeedfb]' : 'border border-[#ddd]'}`}>
          <img alt="" className="block size-[19px]" src={ICON.calendar} />
          {range ? <span className="whitespace-nowrap text-[12px] font-medium text-[#261f8e]">{range.start.getDate()}–{fmtDate(range.end).split(',')[0]}</span> : <Keys k={['Alt', 'C']} />}
        </button>
      </div>
      {calOpen && <DateRangeModal value={range} onClose={() => setCalOpen(false)} onApply={r => { setRange(r); setCalOpen(false) }} />}
    </div>
  )
}

/* ---------- filter chips + total ---------- */

/** `title` puts a heading on the left and the chips on the right (Expenses "Recent expenses" header). */
export function FiltersRow<F extends string>({ options, value, onChange, right, title }: { options: readonly (F | { id: F; label: string })[]; value: F; onChange: (f: F) => void; right?: ReactNode; title?: string }) {
  return (
    <div className={`flex items-center w-full ${title ? 'gap-[12px]' : 'gap-[16px]'}`}>
      {title && <><p className="font-medium leading-[normal] text-[16px] text-black whitespace-nowrap">{title}</p><div className="flex-1" /></>}
      <FilterChips options={options} value={value} onChange={onChange} />
      {!title && <>
        <div className="flex-1" />
        {right ?? <p className="font-medium leading-[normal] text-[14px] text-black whitespace-nowrap">{TOTAL_BILLS} Orders · Today</p>}
      </>}
    </div>
  )
}

/* ---------- 05c / 06d: selection count + bulk actions ---------- */


/** `noun` is the capitalised plural in the count line ("Bills" offline, "Orders" online). */
export function BulkBar({ count, noun, onClear, actions }: { count: number; noun: string; onClear: () => void; actions: BulkActionDef[] }) {
  return <SharedBulkBar total={`${TOTAL_BILLS} ${noun}`} count={count} onClear={onClear} actions={actions} />
}

/* ---------- table cells ---------- */

type CheckState = boolean | 'mixed'
function Checkbox({ value, onToggle }: { value: CheckState; onToggle: () => void }) {
  return <SharedCheckbox value={value} onChange={onToggle} />
}

function Separator({ src }: { src: string }) {
  return (
    <div className="h-0 relative w-full shrink-0">
      <img alt="" className="absolute left-0 top-[-1px] block w-full h-px" src={src} />
    </div>
  )
}

/** Two-line cell: 14px main line + 12px grey sub line, both ellipsised. */
export function TwoLine({ main, sub, mainClass = 'text-black' }: { main: ReactNode; sub: ReactNode; mainClass?: string }) {
  return (
    <div className="flex flex-col gap-[2px] min-w-0 flex-1 font-normal leading-[normal] whitespace-nowrap [&>p]:overflow-hidden [&>p]:text-ellipsis">
      <p className={`text-[14px] ${mainClass}`}>{main}</p>
      <p className="text-[#8b8b8b] text-[12px]">{sub}</p>
    </div>
  )
}

/** Leading glyph/avatar + two-line text (Customer column). */
export function WithLead({ lead, children }: { lead: ReactNode; children: ReactNode }) {
  return <div className="flex flex-1 gap-[10px] items-center min-w-0">{lead}{children}</div>
}

/** Order id + time (first data column, navy id). */
export const IdCell = ({ id, time }: { id: string; time: string }) => <TwoLine main={id} sub={time} mainClass="text-[#261f8e]" />

export const PlainCell = ({ children }: { children: ReactNode }) =>
  <p className="font-normal leading-[normal] text-[14px] text-black whitespace-nowrap overflow-hidden">{children}</p>

export const AmountCell = ({ children }: { children: ReactNode }) =>
  <p className="font-medium leading-[normal] text-[15px] text-black whitespace-nowrap">{children}</p>

/** Status pill: icon 14 + 12px medium label; `tone` carries the bg / text colour / padding of each status. */
export function StatusPill({ icon, label, tone }: { icon: string; label: string; tone: string }) {
  return (
    <div className={`flex gap-[4px] items-center rounded-[25px] ${tone}`}>
      <img alt="" className="block size-[14px]" src={icon} />
      <p className="font-medium leading-[1.1] text-[12px] tracking-[-0.12px] whitespace-nowrap">{label}</p>
    </div>
  )
}

/* ---------- table (column-configured) ---------- */

/** One column between the checkbox and the trailing chevron. `width` is a CSS grid track (e.g. '130px', 'minmax(0,1fr)'). */
export type Column<T> = { head: string; width: string; end?: boolean; cell: (row: T) => ReactNode }

type Row = { id: string }

function TableRow<T extends Row>({ row, cols, grid, selected, selectable, active, dim, onToggle, onOpen }: {
  row: T; cols: Column<T>[]; grid: string; selected: boolean; selectable: boolean; active?: boolean; dim?: boolean; onToggle: () => void; onOpen: () => void
}) {
  return (
    <div onClick={onOpen} style={{ gridTemplateColumns: grid }} data-active={active || undefined}
      className={`grid gap-[12px] items-center -mx-[8px] px-[8px] py-[16px] cursor-pointer transition-colors duration-150 ${active ? 'rounded-[12px] bg-[#eeedfb] shadow-[inset_0_0_0_2px_#261f8e]' : 'hover:bg-[rgba(38,31,142,0.04)]'} ${dim ? '[&>*:not(:first-child)]:opacity-50' : ''}`}>
      {selectable && (
        <span className="relative flex">
          <Checkbox value={selected} onToggle={onToggle} />
          {active && <span aria-hidden className="pointer-events-none absolute left-[1px] -top-[14px] flex h-[16px] min-w-[16px] items-center justify-center rounded-[4px] bg-[#261f8e] px-[4px] text-[10px] font-medium leading-none text-white">X</span>}
        </span>
      )}
      {cols.map(c => <div key={c.head} className={`flex min-w-0 ${c.end ? 'justify-self-end' : ''}`}>{c.cell(row)}</div>)}
      <img alt="" className="justify-self-end block size-[18px]" src={ICON.chevron} />
    </div>
  )
}

/** Figma table: cb 18 · columns · action 18; gap 12; 12px header row, 16px data rows, hairline separators.
 *  Without `selected` (Expenses) the checkbox column is dropped. */
export function OrdersTable<T extends Row>({ rows, cols, selected, active, dim, onToggle, onToggleAll, onOpen }: {
  rows: T[]; cols: Column<T>[]; selected?: Set<string>; active?: string; dim?: (row: T) => boolean
  onToggle?: (id: string) => void; onToggleAll?: () => void; onOpen: (row: T) => void
}) {
  const selectable = !!selected
  const grid = `${selectable ? '18px ' : ''}${cols.map(c => c.width).join(' ')} 18px`
  const n = rows.filter(r => selected?.has(r.id)).length
  const all: CheckState = n === 0 ? false : n === rows.length ? true : 'mixed'
  return (
    <div className="flex flex-col w-full">
      <div className="grid gap-[12px] items-center py-[12px]" style={{ gridTemplateColumns: grid }}>
        {selectable && <Checkbox value={all} onToggle={() => onToggleAll?.()} />}
        {cols.map(c => <p key={c.head} className={`font-medium leading-[normal] text-[#8b8b8b] text-[12px] whitespace-nowrap ${c.end ? 'justify-self-end' : ''}`}>{c.head}</p>)}
        <span />
      </div>
      <Separator src={ICON.sepHead} />
      {rows.map(r => (
        <div key={r.id}>
          <TableRow row={r} cols={cols} grid={grid} selected={!!selected?.has(r.id)} selectable={selectable} active={r.id === active} dim={dim?.(r)} onToggle={() => onToggle?.(r.id)} onOpen={() => onOpen(r)} />
          <Separator src={ICON.sepRow} />
        </div>
      ))}
    </div>
  )
}

/* ---------- footer: count · pagination · keyboard hints ---------- */

function PageBtn({ children, current, disabled, label }: { children: ReactNode; current?: boolean; disabled?: boolean; label?: string }) {
  return (
    <button aria-label={label} disabled={disabled}
      className={`flex h-[32px] items-center justify-center min-w-[32px] px-[8px] rounded-[30px] shrink-0 font-medium leading-[normal] text-[13px] whitespace-nowrap ${current ? 'bg-[rgba(38,31,142,0.1)] text-[#261f8e]' : 'bg-white border border-[#e4e4e4] text-[#424242]'} ${disabled ? 'opacity-40' : ''}`}>
      {children}
    </button>
  )
}

export type Hint = { keys: { text?: string; icon?: string }[]; label: string }
const hints = (openLabel: string): Hint[] => [
  { keys: [{ icon: ICON.kUp }, { icon: ICON.kDown }], label: 'Move' },
  { keys: [{ text: 'X' }], label: 'Select' },
  { keys: [{ icon: ICON.kEnter }], label: openLabel },
  { keys: [{ text: '/' }], label: 'Search' },
]

/** `noun`: lowercase plural in "Showing 1–20 of 56 …"; `openLabel`: the ↵ hint ("Open bill" / "Open details").
 *  `total` / `lastPage` / `keys` override the Orders defaults (Customers: 750, … 38, its own hints). */
export function TableFooter({ noun, openLabel, total = TOTAL_BILLS, lastPage, keys, all }: {
  noun: string; openLabel: string; total?: number; lastPage?: number; keys?: Hint[]
  /** everything fits on one page (Offers): "Showing 10 of 10 offers", no pagination */
  all?: number
}) {
  return (
    <div className="flex items-center justify-between py-[12px] w-full">
      <p className="font-normal leading-[normal] text-[#8b8b8b] text-[12px] whitespace-nowrap">
        {all != null ? `Showing ${all} of ${total} ${noun}` : `Showing 1–20 of ${total} ${noun}`}
      </p>
      {all == null && <div className="flex gap-[6px] items-center">
        <PageBtn disabled label="Previous page"><img alt="" className="block size-[18px]" src={ICON.prev} /></PageBtn>
        {['1', '2', '3'].map((p, i) => <PageBtn key={p} current={i === 0}>{p}</PageBtn>)}
        {lastPage && <>
          <span className="flex h-[32px] items-center justify-center min-w-[32px] px-[8px] font-medium leading-[normal] text-[#8b8b8b] text-[13px]">…</span>
          <PageBtn>{lastPage}</PageBtn>
        </>}
        <PageBtn label="Next page"><img alt="" className="block size-[18px]" src={ICON.next} /></PageBtn>
      </div>}
      <div className="flex gap-[16px] items-center py-[2px]">
        {(keys ?? hints(openLabel)).map(h => (
          <div key={h.label} className="flex gap-[6px] items-center shrink-0">
            <div className="flex gap-[2px]">{h.keys.map((k, i) => <Kbd key={i} icon={k.icon}>{k.text}</Kbd>)}</div>
            <p className="font-normal leading-[normal] text-[#8b8b8b] text-[12px] whitespace-nowrap">{h.label}</p>
          </div>
        ))}
      </div>
    </div>
  )
}
