// Customer details pop-up (Figma 18b Insights 3187:33029 · 18c Orders 3226:33835 · 18d Business 3818:85455 · 18e Dues 5441:127501 · 18f Record payment · 18g Credit settings).
import { lazy, Suspense, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { ordinalDay, type CreditConfig } from '../../components/ui/CreditSettingsFields'
import { SearchField } from '../../components/ui/Field'
import FilterChips from '../../components/ui/FilterChips'
import Overlay from '../../components/ui/Overlay'
import TabSwitcher from '../../components/ui/TabSwitcher'
import CloseButton from '../../components/ui/CloseButton'
import { useExit } from '../../components/ui/useExit'
import { FrameBox, useNav } from '../../nav'
import { StatusPill } from '../orders/OrdersViews'
import { ICON } from '../orders/assets'
import { updateCustomerCredit, updateCustomerNotes, recordCustomerPayment } from './customersState'
import { CUSTOMER_ORDERS, IMG, firstName, inr, type Customer } from './data'
import { PotentialChip, TypeChip } from './parts'

const RecordPaymentModal = lazy(() => import('./RecordPaymentModal'))
const CreditSettingsModal = lazy(() => import('./CreditSettingsModal'))

const TABS = ['Insights', 'Orders', 'Dues'] as const
type Tab = (typeof TABS)[number]

const DUES_FILTERS = ['All', 'Unpaid bills', 'Payments'] as const
type DuesFilter = (typeof DUES_FILTERS)[number]

/* ---------- helpers ---------- */

const Fact = ({ label, children, className = '' }: { label: string; children: ReactNode; className?: string }) => (
  <div className={`flex flex-col gap-[4px] items-start ${className}`}>
    <p className="font-medium leading-[1.2] text-[12px] text-black tracking-[-0.24px]">{label}</p>
    <div className="font-normal leading-[1.4] text-[#6b6b6b] text-[13px]">{children}</div>
  </div>
)

function DuesStatusChip({ label, tone }: { label: string; tone: 'amber' | 'red' | 'green' }) {
  const cls =
    tone === 'red'
      ? 'bg-[#fdecee] text-[#d92d20]'
      : tone === 'amber'
        ? 'bg-[#fef4e6] text-[#b56c00]'
        : 'bg-[#e6f7e7] text-[#00800a]'
  return (
    <span className={`inline-flex items-center px-[8px] py-[2px] rounded-full text-[11px] font-medium leading-[1.4] whitespace-nowrap ${cls}`}>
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
    <div className="border border-[#ededed] flex flex-col gap-[12px] px-[16px] py-[12px] rounded-[15px] shrink-0 w-full bg-white">
      <div className="flex items-center gap-[16px] w-full">
        <a
          href={`tel:${c.phone.replace(/\s/g, '')}`}
          className="flex items-center gap-[6px] text-[13px] text-[#6b6b6b] hover:text-[#261f8e] whitespace-nowrap shrink-0"
        >
          <img alt="" src={IMG.call} className="block size-[14px] opacity-70" />
          {c.phone.replace('+91 ', '+91-')}
        </a>
        <div className="flex items-center gap-[6px] flex-1 min-w-0">
          <img alt="" src={IMG.pin} className="block size-[14px] opacity-60 shrink-0" />
          <p className="truncate text-[13px] text-[#6b6b6b]">{c.address}</p>
        </div>
        <button
          type="button"
          onClick={() => setNoteOpen(o => !o)}
          className="press flex items-center gap-[4px] text-[13px] font-medium text-[#261f8e] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
        >
          <img alt="" src={IMG.plus} className="block size-[13px]" />
          {notes.trim() ? 'Note added' : 'Add note'}
        </button>
        <button
          type="button"
          onClick={() => setDetailsOpen(o => !o)}
          className="press flex items-center gap-[4px] text-[13px] font-medium text-[#261f8e] whitespace-nowrap shrink-0 cursor-pointer"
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
        <div className="row-in flex items-center gap-[8px] pt-[4px] border-t border-[#f0f0f0]">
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
            className="flex-1 bg-[#f5f5f5] rounded-[12px] px-[12px] py-[8px] text-[13px] text-[#2b2b2b] outline-none focus:bg-[#efeff8]"
          />
          <button
            type="button"
            onClick={() => {
              onSaveNotes(draftNote)
              setNoteOpen(false)
            }}
            className="press bg-[#261f8e] text-white px-[14px] py-[7px] rounded-full text-[12px] font-medium cursor-pointer"
          >
            Save note
          </button>
        </div>
      )}

      {detailsOpen && (
        <div className="row-in flex flex-wrap gap-x-[36px] gap-y-[12px] pt-[10px] border-t border-[#f0f0f0]">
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
              <p className="text-[#2b2b2b]">{notes}</p>
            </Fact>
          )}
        </div>
      )}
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

  if (!credit.enabled && dueAmt === 0) {
    return (
      <div className="border border-[#e4e4e4] rounded-[16px] px-[20px] py-[14px] flex items-center justify-between gap-[16px] w-full shrink-0 bg-[#fafafa]">
        <div className="flex flex-col gap-[2px]">
          <p className="font-medium text-[14px] text-[#2b2b2b]">Sell on credit is turned off</p>
          <p className="text-[12px] text-[#737373]">Turn on credit to set a monthly limit and due date for {firstName(c.name)}.</p>
        </div>
        <button
          type="button"
          onClick={onOpenCreditSettings}
          className="press border border-[#261f8e] text-[#261f8e] hover:bg-[#261f8e0a] px-[16px] py-[8px] rounded-full text-[13px] font-medium whitespace-nowrap cursor-pointer"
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
    <div className="border border-[#e4e4e4] rounded-[16px] px-[20px] py-[14px] flex items-center justify-between gap-[20px] w-full shrink-0 bg-white">
      <div className="flex flex-col gap-[4px] min-w-0 flex-1">
        <p className="font-normal text-[12px] text-[#636363] leading-[1.2]">Credit due</p>
        <div className="flex items-center gap-[10px]">
          <p className={`font-semibold text-[28px] leading-[1.1] tracking-[-0.4px] ${c.due?.overdue ? 'text-[#d92d20]' : 'text-[#111]'}`}>
            {inr(dueAmt)}
          </p>
          {c.due ? (
            <DuesStatusChip label={c.due.note} tone={c.due.overdue ? 'red' : 'amber'} />
          ) : (
            <DuesStatusChip label="No dues" tone="green" />
          )}
        </div>
        <p className="text-[12px] text-[#737373]">
          {unpaidCount > 0 ? `${unpaidCount} unpaid ${unpaidCount === 1 ? 'bill' : 'bills'}` : 'All bills paid'}
          {lastPay ? ` · last payment ${inr(lastPay.paidAmount ?? 0)} on ${lastPay.date.replace(', 2026', '')}` : ''}
        </p>
        <div className="flex items-center gap-[10px] pt-[4px] flex-wrap">
          {limit != null && (
            <div className="w-[100px] h-[5px] rounded-full bg-[#ececec] overflow-hidden shrink-0">
              <div
                className={`h-full rounded-full transition-all ${c.due?.overdue ? 'bg-[#d92d20]' : 'bg-[#261f8e]'}`}
                style={{ width: `${pct}%` }}
              />
            </div>
          )}
          <p className="text-[12px] text-[#737373]">
            {left != null
              ? `${inr(left)} of ${inr(limit!)} limit left · settles on the ${ord} of every month`
              : `No limit · settles on the ${ord} of every month`}
          </p>
          <button
            type="button"
            onClick={onOpenCreditSettings}
            className="text-[12px] font-medium text-[#261f8e] underline cursor-pointer hover:text-[#1b156b]"
          >
            Change
          </button>
        </div>
      </div>

      <div className="flex items-center gap-[10px] shrink-0">
        <button
          type="button"
          onClick={onSendReminder}
          className="press bg-white border border-[#e4e4e4] hover:border-[#261f8e] flex items-center gap-[8px] px-[18px] py-[10px] rounded-full text-[14px] font-medium text-[#261f8e] transition-colors cursor-pointer whitespace-nowrap"
        >
          <img alt="" src={IMG.whatsapp} className="block size-[18px]" />
          Send reminder
        </button>
        <button
          type="button"
          disabled={dueAmt <= 0}
          onClick={onRecordPayment}
          className={`press flex items-center gap-[8px] px-[20px] py-[10px] rounded-full text-[14px] font-medium text-white transition-colors whitespace-nowrap ${
            dueAmt > 0 ? 'bg-[#261f8e] hover:bg-[#1e1873] cursor-pointer' : 'bg-[#c5c4d6] cursor-not-allowed'
          }`}
        >
          <img alt="" src={IMG.rupeeAdd} className="block size-[18px] brightness-0 invert" />
          Record payment
        </button>
      </div>
    </div>
  )
}

/* ---------- 18b / 18d · Insights ---------- */

const MONTHS = ['Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov']

function PeriodDropdown({
  value,
  options,
  onChange,
  variant = 'soft',
}: {
  value: string
  options: readonly string[]
  onChange: (v: string) => void
  variant?: 'soft' | 'outline'
}) {
  const [open, setOpen] = useState(false)
  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        className={
          variant === 'soft'
            ? 'bg-[#f2f2f2] hover:bg-[#e9e9e9] transition-colors flex gap-[4px] items-center px-[10px] py-[5px] rounded-[30px] shrink-0 cursor-pointer'
            : 'bg-white border border-[#e4e4e4] hover:bg-[#fafafa] transition-colors flex gap-[4px] items-center pl-[12px] pr-[8px] py-[5px] rounded-[999px] shrink-0 cursor-pointer'
        }
      >
        <span className="font-medium leading-[normal] text-[#505050] text-[12px] tracking-[-0.12px] whitespace-nowrap">
          {value}
        </span>
        <img alt="" className="block size-[14px]" src={variant === 'soft' ? IMG.down : IMG.periodDown} />
      </button>
      {open && (
        <div className="absolute right-0 top-[calc(100%+4px)] z-20 bg-white border border-[#e4e4e4] rounded-[12px] py-[4px] min-w-[132px] shadow-[0_10px_28px_rgba(0,0,0,0.12)] pop-in">
          {options.map(opt => (
            <button
              key={opt}
              type="button"
              onClick={() => {
                onChange(opt)
                setOpen(false)
              }}
              className={`w-full px-[12px] py-[7px] text-left text-[12px] cursor-pointer hover:bg-[#f4f4fa] ${
                opt === value ? 'font-semibold text-[#261f8e]' : 'font-normal text-[#424242]'
              }`}
            >
              {opt}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

const Stat = ({ label, value, w = 'w-[150px]' }: { label: string; value: string; w?: string }) => (
  <div className={`flex flex-col gap-[4px] items-start leading-[1.2] shrink-0 ${w}`}>
    <p className="font-normal text-[#636363] text-[12px] tracking-[-0.24px]">{label}</p>
    <p className="font-medium text-[#261f8e] text-[20px] tracking-[-0.4px] whitespace-nowrap">{value}</p>
  </div>
)

function Insights({ c }: { c: Customer }) {
  const [finPeriod, setFinPeriod] = useState('This Year')
  const [trendPeriod, setTrendPeriod] = useState('Last 6 months')

  const factor = finPeriod === 'This Month' ? 0.14 : finPeriod === 'Last 6 months' ? 0.55 : 1
  const shownPurchased = Math.round(c.purchased * factor)
  const shownOrders = Math.max(c.orders === 0 ? 0 : 1, Math.round(c.orders * factor))

  return (
    <div className="flex gap-[24px] items-start w-full">
      <div className="border border-[#e4e4e4] rounded-[15px] p-[16px] flex flex-col gap-[20px] items-start self-stretch shrink-0 w-[400px]">
        <div className="flex flex-col gap-[16px] items-start w-full">
          <div className="flex items-center justify-between w-full">
            <p className="font-medium leading-[1.1] text-[16px] text-black tracking-[-0.32px]">Financial</p>
            <PeriodDropdown value={finPeriod} options={['This Year', 'Last 6 months', 'This Month']} onChange={setFinPeriod} />
          </div>
          <div className="flex items-start justify-between w-full">
            <Stat label="Purchased Amount" value={inr(shownPurchased)} />
            <Stat label="Order Count" value={String(shownOrders)} />
          </div>
          <Stat label="Avg. Order Value Range" value={c.aov} />
        </div>
        <img alt="" className="block h-px w-full" src={IMG.dash} />
        <div className="flex flex-col gap-[4px] items-start leading-[1.2] whitespace-nowrap">
          <p className="font-normal text-[#636363] text-[13px] tracking-[-0.26px]">Order frequency</p>
          <p className="font-medium text-[#261f8e] text-[20px] tracking-[-0.4px]">
            {c.every > 0 ? `Every ${c.every} days` : 'First order pending'}
          </p>
          <p className="font-normal text-[#636363] text-[11px]">Average time between Orders</p>
        </div>
      </div>

      {/* Purchase trend card */}
      <div className="bg-white border border-[#e4e4e4] flex flex-1 flex-col gap-[16px] items-start min-w-0 p-[16px] rounded-[15px]">
        <div className="flex gap-[10px] items-center w-full">
          <p className="flex-1 font-medium leading-[19.2px] text-[#111] text-[16px]">Purchase trend</p>
          <PeriodDropdown
            variant="outline"
            value={trendPeriod}
            options={['Last 6 months', 'Last 12 months']}
            onChange={setTrendPeriod}
          />
        </div>
        <div className="flex gap-[10px] items-center flex-wrap">
          <p className="font-semibold leading-[36px] text-[#111] text-[30px] tracking-[-0.5px] whitespace-nowrap">
            {inr(trendPeriod === 'Last 12 months' ? c.purchased : Math.round(c.purchased * (c.orders ? 1 : 0)))}
          </p>
          <span className="bg-[#e6f7e7] flex h-[24px] items-center px-[8px] rounded-[999px] font-medium leading-[13.2px] text-[#00800a] text-[12px] whitespace-nowrap">
            ↑ 18%
          </span>
          <p className="font-normal leading-[13.2px] text-[#767676] text-[12px] whitespace-nowrap">
            purchased by {firstName(c.name)}
          </p>
        </div>
        <div className="relative h-[168px] w-full max-w-[460px] shrink-0">
          <img alt="" className="chart-draw absolute left-0 top-0 h-[146px] w-full object-fill" src={IMG.trend} />
          <div className="absolute left-0 top-[152px] flex h-[16px] w-full justify-between font-normal leading-[12.6px] text-[#767676] text-[10px]">
            {MONTHS.map(m => <p key={m}>{m}</p>)}
          </div>
          <div className="pop-in absolute left-[64%] top-0 bg-white border border-[#e4e4e4] flex flex-col px-[10px] py-[6px] rounded-[10px] shadow-[0px_2px_8px_0px_rgba(0,0,0,0.16)] whitespace-nowrap">
            <p className="font-normal leading-[12.6px] text-[#767676] text-[10px]">October</p>
            <p className="font-medium leading-[16.8px] text-[#111] text-[14px]">₹8,600</p>
          </div>
        </div>
      </div>
    </div>
  )
}

/* ---------- 18c · Orders ---------- */

const ORDERS_GRID = { gridTemplateColumns: '110px minmax(0,1fr) 170px 110px 100px 18px' } as CSSProperties

function Orders({ c, onAll }: { c: Customer; onAll: () => void }) {
  const [q, setQ] = useState('')
  const [statusFilter, setStatusFilter] = useState<'All' | 'Paid' | 'Pending'>('All')
  const rows = CUSTOMER_ORDERS.filter(o => {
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
          onClick={() => setStatusFilter(s => (s === 'All' ? 'Paid' : s === 'Paid' ? 'Pending' : 'All'))}
          aria-label="Filter orders"
          title={`Status filter: ${statusFilter}`}
          className={`press border transition-colors flex items-center gap-[6px] px-[16px] py-[14px] rounded-[15px] shrink-0 cursor-pointer ${
            statusFilter !== 'All' ? 'border-[#261f8e] bg-[#261f8e0a]' : 'border-[#ddd] hover:bg-[rgba(38,31,142,0.04)]'
          }`}
        >
          <img alt="" className="block size-[20px]" src={IMG.filter} />
          {statusFilter !== 'All' && <span className="text-[12px] font-medium text-[#261f8e]">{statusFilter}</span>}
        </button>
        <div className="flex-1" />
        <p className="font-medium leading-[normal] text-[14px] text-black whitespace-nowrap">
          {c.orders} orders · {inr(c.purchased)}
        </p>
      </div>
      <div className="flex flex-col w-full">
        <div style={ORDERS_GRID} className="grid gap-[12px] items-start py-[10px] font-medium leading-[normal] text-[#8b8b8b] text-[12px] whitespace-nowrap">
          <p>Order</p><p>Items</p><p>Date</p><p>Status</p><p className="justify-self-end">Amount</p><span />
        </div>
        <img alt="" className="block h-px w-full" src={ICON.sepHead} />
        {rows.map((o, i) => (
          <div key={o.id} className="row-in" style={{ animationDelay: `${i * 30}ms` }}>
            <div
              onClick={onAll}
              style={ORDERS_GRID}
              className="grid gap-[12px] items-center py-[14px] cursor-pointer hover:bg-[rgba(38,31,142,0.04)] transition-colors"
            >
              <p className="font-normal leading-[normal] text-[#261f8e] text-[14px] whitespace-nowrap">{o.id}</p>
              <div className="flex flex-col gap-[2px] min-w-0 font-normal leading-[normal] whitespace-nowrap">
                <p className="overflow-hidden text-ellipsis text-[14px] text-black">{o.items}</p>
                {o.note && <p className="text-[#00a108] text-[12px]">{o.note}</p>}
              </div>
              <p className="font-normal leading-[normal] text-[#8b8b8b] text-[12px] whitespace-nowrap">{o.date}</p>
              <div className="flex">
                {o.status === 'Paid' ? (
                  <StatusPill icon={IMG.paid} label="Paid" tone="p-[4px] bg-[rgba(0,189,16,0.1)] text-[#01ae0f]" />
                ) : (
                  <StatusPill icon={IMG.pending} label="Pending" tone="p-[4px] bg-[rgba(204,154,2,0.08)] text-[#de9f00]" />
                )}
              </div>
              <p className="justify-self-end font-medium leading-[normal] text-[15px] text-black whitespace-nowrap">
                {inr(o.amount)}
              </p>
              <img alt="" className="justify-self-end block size-[18px]" src={ICON.chevron} />
            </div>
            <img alt="" className="block h-px w-full" src={ICON.sepRow} />
          </div>
        ))}
        {!rows.length && (
          <p className="fade-in py-[24px] text-center font-normal text-[#8b8b8b] text-[14px]">No orders match “{q}”</p>
        )}
        <div className="flex items-start justify-between pt-[12px] leading-[normal] whitespace-nowrap">
          <p className="font-normal text-[#8b8b8b] text-[12px]">Showing {rows.length} of {c.orders} orders</p>
          <button type="button" onClick={onAll} className="font-medium text-[#352bca] text-[14px] hover:underline cursor-pointer">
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
        <p className="text-[13px] text-[#737373] whitespace-nowrap">
          Credit given so far {inr(totalGiven)} · paid back {inr(totalPaid)}
        </p>
      </div>

      <div className="flex flex-col w-full">
        <div style={DUES_GRID} className="grid gap-[12px] items-center py-[10px] font-medium text-[#8b8b8b] text-[12px] whitespace-nowrap">
          <p>Date</p>
          <p>Entry</p>
          <p className="justify-self-end">Credit given</p>
          <p className="justify-self-end">Paid back</p>
          <p className="justify-self-end">Balance due</p>
        </div>
        <img alt="" className="block h-px w-full" src={ICON.sepHead} />

        {rows.map((e, i) => (
          <div key={e.id} className="row-in" style={{ animationDelay: `${i * 25}ms` }}>
            <div style={DUES_GRID} className="grid gap-[12px] items-center py-[12px]">
              <div className="flex flex-col gap-[2px] whitespace-nowrap">
                <p className="text-[13px] font-normal text-[#111]">{e.date}</p>
                <p className="text-[11px] text-[#8b8b8b]">{e.time}</p>
              </div>
              <div className="flex flex-col gap-[2px] min-w-0">
                <div className="flex items-center gap-[8px] flex-wrap">
                  <p className="text-[14px] font-medium text-[#111]">{e.title}</p>
                  {e.status && <DuesStatusChip label={e.status.label} tone={e.status.tone} />}
                </div>
                <p className="truncate text-[12px] text-[#8b8b8b]">{e.sub}</p>
              </div>
              <p className="justify-self-end font-medium text-[14px] text-[#d92d20] whitespace-nowrap">
                {e.billAmount != null ? inr(e.billAmount) : <span className="text-[#8b8b8b]">—</span>}
              </p>
              <p className="justify-self-end font-medium text-[14px] text-[#00800a] whitespace-nowrap">
                {e.paidAmount != null ? inr(e.paidAmount) : <span className="text-[#8b8b8b]">—</span>}
              </p>
              <p className="justify-self-end font-medium text-[14px] text-[#111] whitespace-nowrap">
                {inr(e.balanceAfter)}
              </p>
            </div>
            <img alt="" className="block h-px w-full" src={ICON.sepRow} />
          </div>
        ))}

        {!rows.length && (
          <p className="fade-in py-[28px] text-center font-normal text-[#8b8b8b] text-[14px]">
            {ledger.length === 0 ? 'No credit bills or payments yet' : 'No entries in this filter'}
          </p>
        )}

        <p className="font-normal text-[#8b8b8b] text-[12px] pt-[12px]">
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
  const [closing, close] = useExit(onClose)
  const [tab, setTab] = useState<Tab>('Insights')
  const [recordPayOpen, setRecordPayOpen] = useState(false)
  const [creditSettingsOpen, setCreditSettingsOpen] = useState(false)

  const closeRef = useRef(close)
  closeRef.current = close
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !e.defaultPrevented) {
        e.preventDefault()
        e.stopPropagation()
        closeRef.current()
      }
    }
    window.addEventListener('keydown', k, true)
    return () => window.removeEventListener('keydown', k, true)
  }, [])

  return (
    <div className="absolute inset-0">
      <div className={closing ? 'fade-out' : ''}>
        <Overlay onClick={close} />
      </div>
      <FrameBox className="flex items-center justify-center">
        <div
          role="dialog"
          aria-modal="true"
          aria-label={c.name}
          className={`relative z-10 w-[1000px] h-[728px] max-h-[calc(100%-32px)] bg-white flex flex-col gap-[16px] items-start overflow-clip p-[28px] rounded-[28px] shadow-[0_24px_60px_rgba(0,0,0,0.2)] ${closing ? 'pop-out' : 'pop-in'}`}
        >
          {/* Header */}
          <div className="flex gap-[12px] items-center shrink-0 w-full">
            <div className="flex flex-1 flex-col gap-[6px] items-start min-w-0">
              <p className="font-medium leading-[1.1] text-[20px] text-black tracking-[-0.4px] whitespace-nowrap">
                {c.name}
              </p>
              <div className="flex flex-wrap gap-[6px] items-center">
                <TypeChip type={c.type} />
                <PotentialChip />
              </div>
            </div>
            <CloseButton onClick={close} />
          </div>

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

          {/* Tabs */}
          <TabSwitcher tabs={TABS} value={tab} onChange={setTab} className="w-[420px]" />

          <div
            key={tab}
            style={{ '--tab-dy': tab === 'Orders' ? '14px' : tab === 'Dues' ? '14px' : '-14px' } as CSSProperties}
            className="tab-in w-full flex-1 min-h-0 overflow-y-auto no-scrollbar"
          >
            {tab === 'Insights' ? (
              <Insights c={c} />
            ) : tab === 'Orders' ? (
              <Orders c={c} onAll={() => go('orders')} />
            ) : (
              <DuesTab c={c} />
            )}
          </div>
        </div>
      </FrameBox>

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
    </div>
  )
}
