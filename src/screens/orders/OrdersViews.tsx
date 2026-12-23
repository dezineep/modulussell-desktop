// Shared Orders page blocks used by both tabs — 05 · Online (Figma 3157:28103) and 06 · Offline (3157:28962):
// page shell (top bar + tabs/search toolbar), filter chips, bulk-action bar (05c / 06d), column-configured
// orders table, status pill and table footer (pagination + keyboard hints).
import SearchFilters, { FoldOnSelect } from '../../components/ui/SearchFilters'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ROW_ON, ROW_HOVER } from '../../components/ui/rowStyles'
import { SearchField } from '../../components/ui/Field'
import FilterChips from '../../components/ui/FilterChips'
import SharedBulkBar, { type BulkActionDef } from '../../components/ui/BulkBar'
import SharedCheckbox from '../../components/ui/Checkbox'
import { DeleteIconButton } from '../../components/ui/IconButton'
import TopBar from '../../components/TopBar'
import Kbd, { Keys } from '../../components/ui/Kbd'
import DateRangeButton from '../../components/ui/DateRangeButton'
import type { DateRange } from '../../components/ui/DateRangeModal'
import TabSwitcher from '../../components/ui/TabSwitcher'
import { ICON } from './assets'
import { lastDays, totalsFor, useLedger } from '../reports/ledger'
import { Fade, SelectSwap } from '../../components/ui/SelectMotion'
import DottedLine from '../../components/ui/DottedLine'
import { useTablet } from '../../components/device'

/* ---------- page shell ---------- */

/** Main column of the Orders page: top bar, tabs toolbar, filters/bulk bar, scrolling table, footer pinned to the bottom. */
export function OrdersPage({ toolbar, bar, footer, children, title = 'Orders', subtitle = 'View and manage online and counter orders', selecting = false }: {
  toolbar: ReactNode; bar: ReactNode; footer: ReactNode; children: ReactNode; title?: string; subtitle?: string
  /** rows ticked: the toolbar's Excel button folds away (the bulk bar has its own Download Excel sheet) */
  selecting?: boolean
}) {
  return (
    <main className="absolute left-[var(--content-left,298px)] transition-[left] duration-300 ease-[cubic-bezier(.3,.7,.2,1)] right-[16px] top-[16px] bottom-[16px] flex flex-col gap-[20px] pt-[12px] pb-[24px]">
      <TopBar title={title} subtitle={subtitle} />
      <SearchFilters selecting={selecting}>{toolbar}<SelectSwap on={selecting}>{bar}</SelectSwap></SearchFilters>
      <div className="flex flex-1 flex-col min-h-0 w-full">
        <div className="min-h-0 overflow-y-auto slim-scrollbar edge-bar animate-[fadeIn_220ms_ease-out]">{children}</div>
        <div className="flex-1" />
        {footer}
      </div>
    </main>
  )
}

/* ---------- toolbar: Online / Offline tabs + order search + calendar ---------- */

export type Channel = 'Online' | 'Offline'

const CHANNELS = ['Online', 'Offline'] as const

export function Toolbar({ channel, onChannel, onExport }: { channel: Channel; onChannel: (c: Channel) => void; onExport: () => void }) {
  const [range, setRange] = useState<DateRange | null>(null)
  // Alt 1 / Alt 2 switch Online / Offline (physical keys, so Mac ⌥ works); Alt C is the date button's; / is handled by the list keys
  const chRef = useRef(onChannel)
  chRef.current = onChannel
  const exportRef = useRef(onExport)
  exportRef.current = onExport
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || document.querySelector('[aria-modal], [data-overlay]')) return
      // Shift E exports to Excel (no browser or OS uses it); skipped while typing, where it is a capital E
      const typing = (e.target as HTMLElement | null)?.closest?.('input, textarea, select, [contenteditable="true"]')
      if (e.shiftKey && !e.altKey && e.code === 'KeyE' && !typing && !document.querySelector('[data-selecting]')) { e.preventDefault(); exportRef.current(); return }
      if (!e.altKey) return
      const ch = ({ Digit1: 'Online', Numpad1: 'Online', Digit2: 'Offline', Numpad2: 'Offline' } as Record<string, Channel>)[e.code]
      if (ch) { e.preventDefault(); chRef.current(ch) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  return (
    <div className="flex gap-[16px] items-center w-full">
      {/* each tab page renders its own toolbar, so remember the tab to let the pill slide across the remount */}
      <TabSwitcher tabs={CHANNELS} value={channel} onChange={onChannel} className="w-[380px] tall:w-[300px]" memory="orders-channel"
        label={c => <span className="flex items-center justify-center gap-[8px]">{c}<Keys k={['Alt', c === 'Online' ? '1' : '2']} /></span>} />
      <div className="flex-1" />
      <div className="flex gap-[8px] h-[50px] shrink-0">
        <SearchField placeholder="Search by Order ID, Pin Code" className="w-[360px] tall:w-[300px]" />
        <DateRangeButton value={range} onChange={setRange} />
        <FoldOnSelect>
          <button type="button" onClick={onExport} title="Download all orders in this list as an Excel sheet"
            className="press flex h-[50px] shrink-0 items-center gap-[8px] whitespace-nowrap rounded-[15px] border border-[#ddd] bg-white px-[16px] text-[14px] text-[#2b2b2b] hover:border-[#261f8e]">
            <img alt="" className="block size-[16px]" src={ICON.download} />Excel<Keys k={['Shift', 'E']} />
          </button>
        </FoldOnSelect>
      </div>
    </div>
  )
}

/* ---------- filter chips + total ---------- */

/** `title` puts a heading on the left and the chips on the right (Expenses "Recent expenses" header). */
export function FiltersRow<F extends string>({ options, value, onChange, right, title }: { options: readonly (F | { id: F; label: string })[]; value: F; onChange: (f: F) => void; right?: ReactNode; title?: string }) {
  return (
    <div className={`flex items-center w-full ${title ? 'gap-[12px] tablet:flex-wrap tablet:gap-y-[8px]' : 'gap-[16px]'}`}>
      {title && <><p className="font-medium leading-[normal] text-[16px] text-black whitespace-nowrap">{title}</p><div className="flex-1" /></>}
      <FilterChips options={options} value={value} onChange={onChange} />
      {!title && <>
        <div className="flex-1" />
        {right ?? <OrdersToday />}
      </>}
    </div>
  )
}

/** "56 Orders · Today": counter bills and BUY orders */
function OrdersToday() {
  useLedger()
  return <p className="font-medium leading-[normal] text-[14px] text-black whitespace-nowrap">{totalsFor(lastDays(1)).bills} Orders · Today</p>
}

/* ---------- 05c / 06d: selection count + bulk actions ---------- */


/** `noun` is the capitalised plural in the count line ("Bills" offline, "Orders" online). */
export function BulkBar({ count, noun, onClear, actions }: { count: number; noun: string; onClear: () => void; actions: BulkActionDef[] }) {
  return <SharedBulkBar noun={noun} count={count} onClear={onClear} actions={actions} />
}

/* ---------- table cells ---------- */

type CheckState = boolean | 'mixed'
function Checkbox({ value, onToggle }: { value: CheckState; onToggle: () => void }) {
  return <SharedCheckbox value={value} onChange={onToggle} />
}


/** Two-line cell: 14px main line + 12px grey sub line, both ellipsised. */
export function TwoLine({ main, sub, mainClass = 'text-black' }: { main: ReactNode; sub: ReactNode; mainClass?: string }) {
  return (
    <div className="flex flex-col gap-[2px] min-w-0 flex-1 font-normal leading-[normal] whitespace-nowrap [&>p]:overflow-hidden [&>p]:text-ellipsis">
      <p className={`text-[14px] ${mainClass}`}>{main}</p>
      {sub != null && <p className="text-[#8b8b8b] text-[12px]">{sub}</p>}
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
export type Column<T> = { /** left out on a tablet, or only when it is held upright (the row still opens to show it) */ skip?: 'tablet' | 'tall'; head: string; width: string; end?: boolean; cell: (row: T) => ReactNode }

type Row = { id: string }

function TableRow<T extends Row>({ row, cols, grid, selected, selectable, active, dim, selecting, onToggle, onOpen, onDelete }: {
  selecting: boolean; row: T; cols: Column<T>[]; grid: string; selected: boolean; selectable: boolean; active?: boolean; dim?: boolean; onToggle: () => void; onOpen: () => void; onDelete?: () => void
}) {
  return (
    <div onClick={onOpen} style={{ gridTemplateColumns: grid }} data-active={active || undefined}
      className={`grid gap-[12px] items-center -mx-[8px] px-[8px] py-[16px] cursor-pointer transition-colors duration-150 ${active ? ROW_ON : ROW_HOVER} ${dim ? '[&>*:not(:first-child)]:opacity-50' : ''}`}>
      {selectable && (
        <span className="relative flex">
          <Checkbox value={selected} onToggle={onToggle} />
          {active && <span aria-hidden className="pointer-events-none absolute left-[1px] -top-[14px] flex h-[16px] min-w-[16px] items-center justify-center rounded-[4px] bg-[#261f8e] px-[4px] text-[10px] font-medium leading-none text-white">X</span>}
        </span>
      )}
      {cols.map(c => <div key={c.head} className={`flex min-w-0 ${c.end ? 'justify-self-end' : ''}`}>{c.cell(row)}</div>)}
      {onDelete ? (
        <div className="flex items-center justify-self-end gap-[16px] pl-[4px]" onClick={e => e.stopPropagation()}>
          <Fade show={!selecting}><DeleteIconButton onClick={onDelete} shortcut="Del" shortcutOn={active} /></Fade>
          <img alt="" className="block size-[18px] shrink-0" src={ICON.chevron} />
        </div>
      ) : (
        <img alt="" className="justify-self-end block size-[18px]" src={ICON.chevron} />
      )}
    </div>
  )
}

/** Figma table: cb 18 · columns · [delete 32 + 16px gaps] · action 18; gap 12; 12px header row, 16px data rows, hairline separators.
 *  Without `selected` (Expenses) the checkbox column is dropped. Row delete fades once selection starts; its room stays, so no column moves. */
export function OrdersTable<T extends Row>({ rows, cols: allCols, selected, active, dim, onToggle, onToggleAll, onOpen, onDelete }: {
  rows: T[]; cols: Column<T>[]; selected?: Set<string>; active?: string; dim?: (row: T) => boolean
  onToggle?: (id: string) => void; onToggleAll?: () => void; onOpen: (row: T) => void; onDelete?: (row: T) => void
}) {
  const tablet = useTablet()
  const cols = allCols.filter(c => !tablet || !(c.skip === 'tablet' || (c.skip && tablet === 'tall')))
  const selectable = !!selected
  const showDelete = !!onDelete, selecting = !!selected?.size
  const grid = `${selectable ? '18px ' : ''}${cols.map(c => c.width).join(' ')}${showDelete ? ' 70px' : ' 18px'}`
  const n = rows.filter(r => selected?.has(r.id)).length
  const all: CheckState = n === 0 ? false : n === rows.length ? true : 'mixed'
  return (
    <div className="flex flex-col w-full">
      <div className="grid gap-[12px] items-center py-[12px]" style={{ gridTemplateColumns: grid }}>
        {selectable && <Checkbox value={all} onToggle={() => onToggleAll?.()} />}
        {cols.map(c => <p key={c.head} className={`font-medium leading-[normal] text-[#8b8b8b] text-[12px] whitespace-nowrap ${c.end ? 'justify-self-end' : ''}`}>{c.head}</p>)}
        <span />
      </div>
      <DottedLine />
      {rows.map(r => (
        <div key={r.id}>
          <TableRow selecting={selecting} row={r} cols={cols} grid={grid} selected={!!selected?.has(r.id)} selectable={selectable} active={r.id === active} dim={dim?.(r)} onToggle={() => onToggle?.(r.id)} onOpen={() => onOpen(r)} onDelete={showDelete ? () => onDelete!(r) : undefined} />
          <DottedLine />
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
export function TableFooter({ noun, openLabel, total = 0, lastPage, keys, all }: {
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
      <div data-kbd className="flex gap-[16px] items-center py-[2px]">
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
