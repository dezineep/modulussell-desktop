// Customer details page, full screen beside the sidebar (Figma 18b Insights 3187:33029 · 18c Orders 3226:33835 · 18d Business 3818:85455 · 18e Dues 5441:127501 · 18f Record payment · 18g Credit settings).
import { melt } from '../../components/ui/fade'
import Expand from '../../components/ui/Expand'
import PeriodMenu from '../../components/ui/PeriodMenu'
import { lazy, Suspense, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { ordinalDay, type CreditConfig } from '../../components/ui/CreditSettingsFields'
import { SearchField } from '../../components/ui/Field'
import FilterChips from '../../components/ui/FilterChips'
import TabSwitcher from '../../components/ui/TabSwitcher'
import { useNav } from '../../nav'
import TopBar from '../../components/TopBar'
import { StatusPill } from '../orders/OrdersViews'
import { ICON } from '../orders/assets'
import { updateCustomerCredit, updateCustomerNotes, recordCustomerPayment } from './customersState'
import { bills, type SavedBill } from '../../data/bills'
import { clock, hasTime, longDay } from '../../data/today'
import { billsOf } from './customersState'
import { CUSTOMER_ORDERS, IMG, firstName, inr, type Customer, type CustomerOrder } from './data'
import { BuysOnChips, PotentialChip, TypeChip } from './parts'
import DottedLine from '../../components/ui/DottedLine'
import Button from '../../components/ui/Button'

const RecordPaymentModal = lazy(() => import('./RecordPaymentModal'))
const CreditSettingsModal = lazy(() => import('./CreditSettingsModal'))

const TABS = ['Orders', 'Dues'] as const
type Tab = (typeof TABS)[number]

const DUES_FILTERS = ['All', 'Unpaid bills', 'Payments'] as const
type DuesFilter = (typeof DUES_FILTERS)[number]

/* ---------- helpers ---------- */

const Fact = ({ label, children, className = '' }: { label: string; children: ReactNode; className?: string }) => (
  <div className={`flex flex-col gap-[4px] items-start ${className}`}>
    <p className="font-medium leading-[1.2] text-body-small text-ink tracking-[-0.24px]">{label}</p>
    <div className="font-normal leading-[1.4] text-neutral-650 text-body-small-plus">{children}</div>
  </div>
)

function DuesStatusChip({ label, tone }: { label: string; tone: 'amber' | 'red' | 'green' }) {
  const cls =
    tone === 'red'
      ? 'bg-danger-subtle text-danger-570'
      : tone === 'amber'
        ? 'bg-warning-70 text-warning-650'
        : 'bg-success-subtle text-success-700'
  return (
    <span className={`inline-flex items-center px-[8px] py-[2px] rounded-full text-caption-plus font-medium leading-[1.4] whitespace-nowrap ${cls}`}>
      {label}
    </span>
  )
}

/* ---------- 18b · Compact Info Bar + Expandable Details / Note ---------- */

function InfoStrip({
  c,
  notes,
  onSaveNotes,
}: {
  c: Customer
  notes: string
  onSaveNotes: (v: string) => void
}) {
  const [detailsOpen, setDetailsOpen] = useState(false)
  const [noteOpen, setNoteOpen] = useState(false)
  const [draftNote, setDraftNote] = useState(notes)

  useEffect(() => { setDraftNote(notes) }, [notes])

  return (
    <div className="border border-subtle flex flex-col gap-[12px] px-[16px] py-[12px] rounded-[15px] shrink-0 w-full bg-surface">
      <div className="flex items-center gap-[16px] w-full">
        <a
          href={`tel:${c.phone.replace(/\s/g, '')}`}
          className="flex items-center gap-[6px] text-body-small-plus text-neutral-650 hover:text-brand whitespace-nowrap shrink-0"
        >
          <img alt="" src={IMG.call} className="block size-[14px] opacity-70" />
          {c.phone.replace('+91 ', '+91-')}
        </a>
        <div className="flex items-center gap-[6px] flex-1 min-w-0">
          <img alt="" src={IMG.pin} className="block size-[14px] opacity-60 shrink-0" />
          <p className="truncate text-body-small-plus text-neutral-650">{c.address}</p>
        </div>
        <button
          type="button"
          onClick={() => setNoteOpen(o => !o)}
          className="press flex items-center gap-[4px] text-body-small-plus font-medium text-brand hover:underline whitespace-nowrap shrink-0 cursor-pointer"
        >
          <img alt="" src={IMG.plus} className="block size-[13px]" />
          {notes.trim() ? 'Note added' : 'Add note'}
        </button>
        <button
          type="button"
          onClick={() => setDetailsOpen(o => !o)}
          className="press flex items-center gap-[4px] text-body-small-plus font-medium text-brand whitespace-nowrap shrink-0 cursor-pointer"
        >
          Details
          <img
            alt=""
            src={IMG.down}
            className={`block size-[14px] transition-transform duration-150 ${detailsOpen ? 'rotate-180' : ''}`}
          />
        </button>
      </div>

      {noteOpen && (
        <div className="row-in flex items-center gap-[8px] pt-[4px] border-t border-neutral-100">
          <input
            autoFocus
            value={draftNote}
            onChange={e => setDraftNote(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter') {
                onSaveNotes(draftNote)
                setNoteOpen(false)
              }
            }}
            placeholder="Write a note about this customer..."
            className="flex-1 bg-neutral-50 rounded-[12px] px-[12px] py-[8px] text-body-small-plus text-default outline-none focus:bg-primary-70"
          />
          <button
            type="button"
            onClick={() => {
              onSaveNotes(draftNote)
              setNoteOpen(false)
            }}
            className="press bg-brand text-inverse px-[14px] py-[7px] rounded-full text-body-small font-medium cursor-pointer"
          >
            Save note
          </button>
        </div>
      )}

      {/* -mt when closed: takes back the card's gap so the closed card has no extra space */}
      <Expand open={detailsOpen} className={detailsOpen ? '' : '-mt-[12px]'}>
        <div className="flex flex-wrap gap-x-[36px] gap-y-[12px] pt-[10px] border-t border-neutral-100">
          <Fact label="Phone"><span className="whitespace-nowrap">{c.phone.replace('+91 ', '+91-')}</span></Fact>
          {c.type === 'Business' && (
            <>
              <Fact label="GST Number"><span className="whitespace-nowrap">{c.gst || 'Not added'}</span></Fact>
              <Fact label="PAN Number"><span className="whitespace-nowrap">{c.pan || 'Not added'}</span></Fact>
            </>
          )}
          <Fact label="Saved Address" className="min-w-[260px] flex-1">
            <p className="leading-[1.45]">{c.address}</p>
          </Fact>
          {notes.trim() && (
            <Fact label="Notes">
              <p className="text-default">{notes}</p>
            </Fact>
          )}
        </div>
      </Expand>
    </div>
  )
}

/* ---------- Credit Due Card (top of CustomerDetails) ---------- */

function CreditDueCard({
  c,
  onSendReminder,
  onRecordPayment,
  onOpenCreditSettings,
}: {
  c: Customer
  onSendReminder: () => void
  onRecordPayment: () => void
  onOpenCreditSettings: () => void
}) {
  const credit = c.credit ?? { enabled: false, limit: 5000, settleDay: 5, whatsappReminder: true }
  const dueAmt = c.due?.amount ?? 0
  const unpaidCount = (c.duesLedger ?? []).filter(e => e.billAmount != null && (e.unpaidAmount ?? 0) > 0).length
  const lastPay = (c.duesLedger ?? []).find(e => (e.paidAmount ?? 0) > 0)
  // W: WhatsApp reminder · R: Record payment (only while something is owed; not while typing or under a pop-up)
  const cardRef = useRef<HTMLDivElement>(null)
  const act = useRef({ onSendReminder, onRecordPayment, dueAmt })
  act.current = { onSendReminder, onRecordPayment, dueAmt }
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const el = cardRef.current
      if (!el || act.current.dueAmt <= 0 || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey || e.repeat) return
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      // a pop-up opened later (portals mount after this page) sits on top of it
      const covered = [...document.querySelectorAll('[data-popup], [aria-modal], [role="menu"]')]
        .some(p => !p.contains(el) && !!(el.compareDocumentPosition(p) & Node.DOCUMENT_POSITION_FOLLOWING))
      if (covered) return
      const f = e.code === 'KeyW' ? act.current.onSendReminder : e.code === 'KeyR' ? act.current.onRecordPayment : null
      if (f) { e.preventDefault(); f() }
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [])

  if (!credit.enabled && dueAmt === 0) {
    return (
      <div className="border border-default rounded-[16px] px-[20px] py-[14px] flex items-center justify-between gap-[16px] w-full shrink-0 bg-neutral-25">
        <div className="flex flex-col gap-[2px]">
          <p className="font-medium text-body-medium text-default">Sell on credit is turned off</p>
          <p className="text-body-small text-tertiary">Turn on credit to set a monthly limit and due date for {firstName(c.name)}.</p>
        </div>
        <button
          type="button"
          onClick={onOpenCreditSettings}
          className="press border border-brand text-brand hover:bg-brand/4 px-[16px] py-[8px] rounded-full text-body-small-plus font-medium whitespace-nowrap cursor-pointer"
        >
          Credit settings
        </button>
      </div>
    )
  }

  const limit = credit.limit
  const pct = limit && limit > 0 ? Math.min(100, Math.round((dueAmt / limit) * 100)) : 0
  const left = limit != null ? Math.max(0, limit - dueAmt) : null
  const ord = ordinalDay(credit.settleDay)

  return (
    <div ref={cardRef} className="border border-default rounded-[16px] px-[20px] py-[14px] flex items-center justify-between gap-[20px] w-full shrink-0 bg-surface">
      <div className="flex flex-col gap-[4px] min-w-0 flex-1">
        <p className="font-normal text-body-small text-secondary leading-[1.2]">Credit due</p>
        <div className="flex items-center gap-[10px]">
          <p className={`font-semibold text-display-small leading-[1.1] tracking-[-0.4px] ${c.due?.overdue ? 'text-danger-570' : 'text-primary'}`}>
            {dueAmt ? inr(dueAmt) : 'Nothing due'}
          </p>
          {c.due ? (
            <DuesStatusChip label={c.due.note} tone={c.due.overdue ? 'red' : 'amber'} />
          ) : (
            unpaidCount === 0 && lastPay && <DuesStatusChip label="No dues" tone="green" />
          )}
        </div>
        <p className="text-body-small text-tertiary">
          {unpaidCount > 0 ? `${unpaidCount} unpaid ${unpaidCount === 1 ? 'bill' : 'bills'}` : 'All bills paid'}
          {lastPay ? ` · last payment ${inr(lastPay.paidAmount ?? 0)} on ${lastPay.date.replace(', 2026', '')}` : ''}
        </p>
        <div className="flex items-center gap-[10px] pt-[4px] flex-wrap">
          {limit != null && (
            <div className="w-[100px] h-[5px] rounded-full bg-surface-muted overflow-hidden shrink-0">
              <div
                className={`h-full rounded-full transition-all ${c.due?.overdue ? 'bg-danger-570' : 'bg-brand'}`}
                style={{ width: `${pct}%` }}
              />
            </div>
          )}
          <p className="text-body-small text-tertiary">
            {left != null
              ? `${inr(left)} of ${inr(limit!)} limit left · settles on the ${ord} of every month`
              : `No limit · settles on the ${ord} of every month`}
          </p>
          <button
            type="button"
            onClick={onOpenCreditSettings}
            className="text-body-small font-medium text-brand underline cursor-pointer hover:text-primary-800"
          >
            Change
          </button>
        </div>
      </div>

      {/* nothing owed: no reminder or payment to record */}
      {dueAmt > 0 && <div className="flex items-center gap-[8px] shrink-0">
        <Button variant="secondary" size="md" icon={IMG.whatsapp} keys="W" onClick={onSendReminder}>Send reminder</Button>
        <Button size="md" icon={IMG.rupeeAdd} keys="R" onClick={onRecordPayment} className="[&>img]:brightness-0 [&>img]:invert">Record payment</Button>
      </div>}
    </div>
  )
}

/* ---------- 18b / 18d · Insights ---------- */

/** Purchase summary for the side column (the old Insights tab, without the purchase-trend graph). */
function Summary({ c }: { c: Customer }) {
  const [period, setPeriod] = useState('This Year')
  if (!c.orders) return null // nothing bought yet: no card of zeros
  const factor = period === 'This Month' ? 0.14 : period === 'Last 6 months' ? 0.55 : 1
  const purchased = Math.round(c.purchased * factor)
  const orders = Math.max(c.orders === 0 ? 0 : 1, Math.round(c.orders * factor))
  const rows: [string, string, string?][] = [
    ['Purchased amount', inr(purchased)],
    ['Order count', String(orders)],
    ['Avg. order value', c.aov],
    ['Order frequency', c.every > 0 ? `Every ${c.every} days` : c.orders ? 'Only one order' : 'First order pending', 'Average time between orders'],
  ]
  return (
    <div className="flex w-full flex-col gap-[16px] rounded-[16px] border border-default bg-surface p-[16px]">
      <div className="flex items-center justify-between">
        <p className="text-body-large font-medium leading-[1.1] tracking-[-0.32px] text-ink">Summary</p>
        <PeriodMenu value={period} options={['This Year', 'Last 6 months', 'This Month']} onChange={setPeriod} />
      </div>
      <div className="flex flex-col">
        {rows.map(([label, value, hint], k) => (
          <div key={label}>
            {k > 0 && <DottedLine />}
            <div className="flex flex-col gap-[4px] py-[16px] leading-[1.2]">
              <p className="text-body-small text-secondary">{label}</p>
              <p className="whitespace-nowrap text-heading-h2 font-medium tracking-[-0.4px] text-brand">{value}</p>
              {hint && <p className="text-body-small text-placeholder">{hint}</p>}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

/* ---------- 18c · Orders ---------- */

const ORDERS_GRID = { gridTemplateColumns: '110px minmax(0,1fr) 170px 110px 100px 18px' } as CSSProperties

const orderOf = (b: SavedBill): CustomerOrder => ({
  id: b.id, amount: b.amount - b.returned.amount, channel: b.by.online ? 'Online' : 'Offline', status: b.pay.later > 0 ? 'Pending' : 'Paid', date: `${hasTime(b.receipt.at) ? `${clock(b.receipt.at)} · ` : ''}${longDay(b.receipt.at)}`,
  items: b.receipt.lines.length ? b.receipt.lines.slice(0, 2).map(l => l.name).join(', ') + (b.receipt.lines.length > 2 ? ` +${b.receipt.lines.length - 2} more` : '') : b.receipt.note ?? 'Quick bill',
})

function Orders({ c, onAll }: { c: Customer; onAll: () => void }) {
  const [q, setQ] = useState('')
  const [statusFilter, setStatusFilter] = useState<'All' | 'Paid' | 'Pending'>('All')
  const own = billsOf(c, bills.use())
  // this session's bills first; a customer added just now has no older ones
  const rows = [...own.map(orderOf), ...(c.orders > own.length ? CUSTOMER_ORDERS.filter(o => c.buysOn.includes(o.channel === 'Online' ? 'BUY' : 'Offline')) : [])].filter(o => {
    const matchText = `${o.id} ${o.items}`.toLowerCase().includes(q.trim().toLowerCase())
    const matchStatus = statusFilter === 'All' || o.status === statusFilter
    return matchText && matchStatus
  })

  return (
    <div className="flex flex-col gap-[16px] items-start w-full">
      <div className="flex gap-[12px] items-center w-full">
        <SearchField
          value={q}
          onChange={setQ}
          placeholder="Search order ID or items"
          className="w-[420px]"
          trailing={<img alt="" className="block size-[18px] shrink-0" src={IMG.mic} />}
        />
        <button
          type="button"
          onClick={() => melt(() => setStatusFilter(s => (s === 'All' ? 'Paid' : s === 'Paid' ? 'Pending' : 'All')))}
          aria-label="Filter orders"
          title={`Status filter: ${statusFilter}`}
          className={`press border transition-colors flex items-center gap-[6px] px-[16px] py-[14px] rounded-[15px] shrink-0 cursor-pointer ${
            statusFilter !== 'All' ? 'border-brand bg-brand/4' : 'border-neutral-240 hover:bg-brand/4'
          }`}
        >
          <img alt="" className="block size-[20px]" src={IMG.filter} />
          {statusFilter !== 'All' && <span className="text-body-small font-medium text-brand">{statusFilter}</span>}
        </button>
        <div className="flex-1" />
        <p className="font-medium leading-[normal] text-body-medium text-ink whitespace-nowrap">
          {c.orders > 0 && <>{c.orders} {c.orders === 1 ? 'order' : 'orders'} · {inr(c.purchased)}</>}
        </p>
      </div>
      <div className="flex flex-col w-full">
        <div style={ORDERS_GRID} className="grid gap-[16px] items-start py-[8px] font-medium leading-[normal] text-placeholder text-body-small whitespace-nowrap">
          <p>Order</p><p>Items</p><p>Date</p><p>Status</p><p className="justify-self-end">Amount</p><span />
        </div>
        <DottedLine />
        {rows.map((o, i) => (
          <div key={o.id} className="row-in" style={{ animationDelay: `${i * 30}ms` }}>
            <div
              onClick={onAll}
              style={ORDERS_GRID}
              className="grid gap-[16px] items-center py-[16px] cursor-pointer hover:bg-brand/4 transition-colors"
            >
              <div className="flex flex-col gap-[4px] leading-[normal] whitespace-nowrap">
                <p className="font-normal text-brand text-body-medium">{o.id}</p>
                <p className={`text-body-small ${o.channel === 'Online' ? 'text-buy' : 'text-placeholder'}`}>{o.channel === 'Online' ? 'Online · BUY' : 'Offline · In store'}</p>
              </div>
              <div className="flex flex-col gap-[4px] min-w-0 font-normal leading-[normal] whitespace-nowrap">
                <p className="overflow-hidden text-ellipsis text-body-medium text-ink">{o.items}</p>
                {o.note && <p className="text-success-560 text-body-small">{o.note}</p>}
              </div>
              <p className="font-normal leading-[normal] text-placeholder text-body-small whitespace-nowrap">{o.date}</p>
              <div className="flex">
                {o.status === 'Paid' ? (
                  <StatusPill icon={IMG.paid} label="Paid" tone="p-[4px] bg-success-420/10 text-success" />
                ) : (
                  <StatusPill icon={IMG.pending} label="Pending" tone="p-[4px] bg-warning-530/8 text-warning-500" />
                )}
              </div>
              <p className="justify-self-end font-medium leading-[normal] text-body-medium-plus text-ink whitespace-nowrap">
                {inr(o.amount)}
              </p>
              <img alt="" className="justify-self-end block size-[18px]" src={ICON.chevron} />
            </div>
            {i < rows.length - 1 && <DottedLine />}
          </div>
        ))}
        {!rows.length && (
          <p className="fade-in py-[24px] text-center font-normal text-placeholder text-body-medium">{q || statusFilter !== 'All' ? 'No orders match' : 'No orders yet'}</p>
        )}
        <div className="flex items-start justify-between pt-[12px] leading-[normal] whitespace-nowrap">
          <p className="font-normal text-placeholder text-body-small">Showing {rows.length} of {c.orders} {c.orders === 1 ? 'order' : 'orders'}</p>
          <button type="button" onClick={onAll} className="font-medium text-accent text-body-medium hover:underline cursor-pointer">
            View all orders
          </button>
        </div>
      </div>
    </div>
  )
}

/* ---------- 18e · Dues tab ---------- */

const DUES_GRID = { gridTemplateColumns: '120px minmax(0,1fr) 110px 110px 110px' } as CSSProperties

function DuesTab({ c }: { c: Customer }) {
  const [filter, setFilter] = useState<DuesFilter>('All')
  const ledger = c.duesLedger ?? []

  const totalGiven = useMemo(
    () => ledger.reduce((sum, e) => sum + (e.billAmount ?? 0), 0),
    [ledger],
  )
  const totalPaid = useMemo(
    () => ledger.reduce((sum, e) => sum + (e.paidAmount ?? 0), 0),
    [ledger],
  )

  const rows = ledger.filter(e => {
    if (filter === 'Unpaid bills') return (e.unpaidAmount ?? 0) > 0
    if (filter === 'Payments') return (e.paidAmount ?? 0) > 0
    return true
  })

  return (
    <div className="flex flex-col gap-[12px] items-start w-full">
      <div className="flex items-center justify-between gap-[16px] w-full">
        <FilterChips options={DUES_FILTERS} value={filter} onChange={setFilter} />
        <p className="text-body-small-plus text-tertiary whitespace-nowrap">
          Credit given so far {inr(totalGiven)} · paid back {inr(totalPaid)}
        </p>
      </div>

      <div className="flex flex-col w-full">
        <div style={DUES_GRID} className="grid gap-[12px] items-center py-[10px] font-medium text-placeholder text-body-small whitespace-nowrap">
          <p>Date</p>
          <p>Entry</p>
          <p className="justify-self-end">Credit given</p>
          <p className="justify-self-end">Paid back</p>
          <p className="justify-self-end">Balance due</p>
        </div>
        <DottedLine />

        {rows.map((e, i) => (
          <div key={e.id} className="row-in" style={{ animationDelay: `${i * 25}ms` }}>
            <div style={DUES_GRID} className="grid gap-[12px] items-center py-[12px]">
              <div className="flex flex-col gap-[2px] whitespace-nowrap">
                <p className="text-body-small-plus font-normal text-primary">{e.date}</p>
                <p className="text-caption-plus text-placeholder">{e.time}</p>
              </div>
              <div className="flex flex-col gap-[2px] min-w-0">
                <div className="flex items-center gap-[8px] flex-wrap">
                  <p className="text-body-medium font-medium text-primary">{e.title}</p>
                  {e.status && <DuesStatusChip label={e.status.label} tone={e.status.tone} />}
                </div>
                <p className="truncate text-body-small text-placeholder">{e.sub}</p>
              </div>
              <p className="justify-self-end font-medium text-body-medium text-danger-570 whitespace-nowrap">
                {e.billAmount != null ? inr(e.billAmount) : <span className="text-placeholder">—</span>}
              </p>
              <p className="justify-self-end font-medium text-body-medium text-success-700 whitespace-nowrap">
                {e.paidAmount != null ? inr(e.paidAmount) : <span className="text-placeholder">—</span>}
              </p>
              <p className="justify-self-end font-medium text-body-medium text-primary whitespace-nowrap">
                {inr(e.balanceAfter)}
              </p>
            </div>
            <DottedLine />
          </div>
        ))}

        {!rows.length && (
          <p className="fade-in py-[28px] text-center font-normal text-placeholder text-body-medium">
            {ledger.length === 0 ? 'No credit bills or payments yet' : 'No entries in this filter'}
          </p>
        )}

        <p className="font-normal text-placeholder text-body-small pt-[12px]">
          Showing {rows.length} of {ledger.length} {ledger.length === 1 ? 'entry' : 'entries'} · a payment clears the oldest unpaid bill first
        </p>
      </div>
    </div>
  )
}

/* ---------- main modal ---------- */

export default function CustomerDetails({
  customer: c,
  onClose,
  onToast,
}: {
  customer: Customer
  onClose: () => void
  onToast?: (msg: string) => void
}) {
  const { go } = useNav()
  const [tab, setTab] = useState<Tab>('Orders')
  const [recordPayOpen, setRecordPayOpen] = useState(false)
  const [creditSettingsOpen, setCreditSettingsOpen] = useState(false)

  // Esc goes back to the customer list (pop-ups opened from here answer Esc first)
  const closeRef = useRef(onClose)
  closeRef.current = onClose
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented || document.querySelector('[aria-modal], [data-overlay]')) return
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) { (e.target as HTMLElement).blur(); return }
      e.preventDefault()
      closeRef.current()
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [])

  return (
    <>
      <main aria-label={c.name} className="fade-in absolute left-[var(--content-left,298px)] transition-[left] duration-300 ease-[cubic-bezier(.3,.7,.2,1)] right-[16px] top-[16px] bottom-[16px] flex flex-col gap-[16px] pt-[16px] pb-[24px]">
        <TopBar title={c.name} onBack={onClose}
          subtitle={<div className="flex items-center gap-[8px] pt-[4px]"><TypeChip type={c.type} />{c.buysOn.length > 0 && <BuysOnChips on={c.buysOn} />}<PotentialChip /></div>} />

        <div className="flex min-h-0 flex-1 flex-col gap-[16px] overflow-y-auto slim-scrollbar edge-bar">
          {/* Phone / Address / + Add note / Details */}
          <InfoStrip
            c={c}
            notes={c.notes ?? ''}
            onSaveNotes={v => {
              updateCustomerNotes(c.id, v)
              onToast?.('Customer note updated')
            }}
          />

          {/* Credit due + Reminder + Record payment + Change credit settings */}
          <CreditDueCard
            c={c}
            onSendReminder={() =>
              onToast?.(`WhatsApp reminder sent to ${firstName(c.name)} (${inr(c.due?.amount ?? 0)})`)
            }
            onRecordPayment={() => setRecordPayOpen(true)}
            onOpenCreditSettings={() => setCreditSettingsOpen(true)}
          />

          <div className="flex w-full items-start gap-[24px]">
            <div className="flex min-w-0 flex-1 flex-col gap-[16px]">
              <TabSwitcher tabs={TABS} value={tab} onChange={setTab} className="w-[320px]" />
              <div key={tab} style={{ '--tab-dy': '14px' } as CSSProperties} className="tab-in w-full">
                {tab === 'Orders' ? <Orders c={c} onAll={() => go('orders')} /> : <DuesTab c={c} />}
              </div>
            </div>
            <aside className="sticky top-0 w-[320px] shrink-0"><Summary c={c} /></aside>
          </div>
        </div>
      </main>

      {recordPayOpen && (
        <Suspense fallback={null}>
          <RecordPaymentModal
            customer={c}
            onClose={() => setRecordPayOpen(false)}
            onSave={payload => {
              recordCustomerPayment(c.id, payload)
              setRecordPayOpen(false)
              setTab('Dues')
              onToast?.(
                `Recorded ${inr(payload.amount)} payment${payload.sendWhatsapp ? ` · WhatsApp receipt sent to ${firstName(c.name)}` : ''}`,
              )
            }}
          />
        </Suspense>
      )}

      {creditSettingsOpen && (
        <Suspense fallback={null}>
          <CreditSettingsModal
            customer={c}
            onClose={() => setCreditSettingsOpen(false)}
            onSave={(next: CreditConfig) => {
              updateCustomerCredit(c.id, next)
              setCreditSettingsOpen(false)
              onToast?.(
                next.enabled
                  ? `Credit limit saved (${next.limit != null ? inr(next.limit) : 'No limit'})`
                  : 'Credit turned off for this customer',
              )
            }}
          />
        </Suspense>
      )}
    </>
  )
}
