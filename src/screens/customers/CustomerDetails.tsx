// Customer details pop-up (Figma "Modal · Customer details", 1000 × 728 at 220,142):
// 18b Insights (3225:33830) · 18c Orders (3226:34176) · 18d Business customer — adds GST / PAN (3818:85781).
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { SearchField } from '../../components/ui/Field'
import { FrameBox, useNav } from '../../nav'
import Overlay from '../../components/ui/Overlay'
import TabSwitcher from '../../components/ui/TabSwitcher'
import { useExit } from '../../components/ui/useExit'
import { CloseButton } from '../products/addproduct/parts/popup'
import { StatusPill } from '../orders/OrdersViews'
import { ICON } from '../orders/assets'
import { CUSTOMER_ORDERS, IMG, firstName, inr, type Customer } from './data'
import { PotentialChip, TypeChip } from './parts'

const TABS = ['Insights', 'Orders'] as const
type Tab = (typeof TABS)[number]

/* ---------- header + details card ---------- */

const Fact = ({ label, children, className = '' }: { label: string; children: ReactNode; className?: string }) => (
  <div className={`flex flex-col gap-[4px] items-start ${className}`}>
    <p className="font-medium leading-[1.2] text-[12px] text-black tracking-[-0.36px]">{label}</p>
    <div className="font-normal leading-[1.2] text-[#a0a0a0] text-[14px] tracking-[-0.42px]">{children}</div>
  </div>
)

function DetailsCard({ c, notes, onNotes }: { c: Customer; notes: string; onNotes: (v: string) => void }) {
  return (
    <div className="border border-[#ededed] flex gap-[32px] items-start px-[20px] py-[16px] rounded-[15px] shrink-0 w-full">
      <div className="flex flex-wrap gap-x-[40px] gap-y-[16px] items-start shrink-0 w-[520px]">
        <Fact label="Phone"><span className="whitespace-nowrap">{c.phone.replace('+91 ', '+91-')}</span></Fact>
        {c.type === 'Business' && (
          <>
            <Fact label="GST Number"><span className="whitespace-nowrap">{c.gst}</span></Fact>
            <Fact label="PAN Number"><span className="whitespace-nowrap">{c.pan}</span></Fact>
          </>
        )}
        <Fact label="Saved Address" className="w-[300px]"><p className="leading-[1.6]">{c.address}</p></Fact>
      </div>
      <label className="bg-[#f5f5f5] flex flex-1 min-h-[80px] min-w-0 p-[8px] rounded-[15px] self-stretch focus-within:bg-[#efeff5] transition-colors">
        <textarea value={notes} onChange={e => onNotes(e.target.value)} placeholder="Add Notes" maxLength={240}
          className="flex-1 bg-transparent outline-none resize-none font-medium leading-[1.2] text-[12px] text-[#2b2b2b] tracking-[-0.36px] placeholder:text-[#8c8c8c]" />
      </label>
    </div>
  )
}

/* ---------- 18b · Insights ---------- */

const PeriodPill = ({ children }: { children: ReactNode }) => (
  <button className="bg-[#f2f2f2] hover:bg-[#e9e9e9] transition-colors flex gap-[4px] items-center px-[8px] py-[4px] rounded-[30px] shrink-0">
    <span className="font-medium leading-[normal] text-[#505050] text-[12px] tracking-[-0.12px] whitespace-nowrap">{children}</span>
    <img alt="" className="block size-[14px]" src={IMG.down} />
  </button>
)

const Stat = ({ label, value, w = 'w-[150px]' }: { label: string; value: string; w?: string }) => (
  <div className={`flex flex-col gap-[4px] items-start leading-[1.2] shrink-0 ${w}`}>
    <p className="font-normal text-[#636363] text-[12px] tracking-[-0.36px]">{label}</p>
    <p className="font-medium text-[#261f8e] text-[20px] tracking-[-0.6px] whitespace-nowrap">{value}</p>
  </div>
)

const MONTHS = ['Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov']

function Insights({ c }: { c: Customer }) {
  return (
    <div className="flex gap-[32px] items-start w-full">
      <div className="flex flex-col gap-[24px] items-start self-stretch shrink-0 w-[400px]">
        <div className="flex flex-col gap-[16px] items-start w-full">
          <div className="flex items-center justify-between w-full">
            <p className="font-normal leading-[1.1] text-[16px] text-black tracking-[-0.32px]">Financial</p>
            <PeriodPill>This Year</PeriodPill>
          </div>
          <div className="flex items-start justify-between w-full">
            <Stat label="Purchased Amount" value={inr(c.purchased)} />
            <Stat label="Order Count" value={String(c.orders)} />
          </div>
          <Stat label="Avg. Order Value Range" value={c.aov} />
        </div>
        <img alt="" className="block h-px w-[376px]" src={IMG.dash} />
        <div className="flex flex-col gap-[4px] items-start leading-[1.2] whitespace-nowrap">
          <p className="font-normal text-[#636363] text-[14px] tracking-[-0.42px]">Order frequency</p>
          <p className="font-medium text-[#261f8e] text-[20px] tracking-[-0.6px]">Every {c.every} days</p>
          <p className="font-normal text-[#636363] text-[10px] tracking-[-0.3px]">Average time between Orders</p>
        </div>
      </div>
      {/* Web/Data Card · v3 — purchase trend */}
      <div className="bg-white border border-[#e4e4e4] flex flex-1 flex-col gap-[16px] items-start min-w-0 p-[16px] rounded-[15px]">
        <div className="flex gap-[10px] items-center w-full">
          <p className="flex-1 font-medium leading-[19.2px] text-[#111] text-[16px]">Purchase trend</p>
          <button className="bg-white border border-[#e4e4e4] hover:bg-[#fafafa] transition-colors flex gap-[4px] items-center pl-[12px] pr-[8px] py-[5px] rounded-[999px] shrink-0">
            <span className="font-normal leading-[13.2px] text-[#5f5f5f] text-[12px] whitespace-nowrap">Last 6 months</span>
            <img alt="" className="block size-[14px]" src={IMG.periodDown} />
          </button>
        </div>
        <div className="flex gap-[10px] items-center">
          <p className="font-semibold leading-[38.4px] text-[#111] text-[32px] tracking-[-0.5px] whitespace-nowrap">{inr(c.purchased)}</p>
          <span className="bg-[#e6f7e7] flex h-[24px] items-center px-[8px] rounded-[999px] font-medium leading-[13.2px] text-[#00800a] text-[12px] whitespace-nowrap">↑ 18%</span>
          <p className="font-normal leading-[13.2px] text-[#767676] text-[12px] whitespace-nowrap">purchased by {firstName(c.name)}</p>
        </div>
        <div className="relative h-[171.933px] w-[439px] shrink-0">
          <img alt="" className="chart-draw absolute left-0 top-0 h-[150px] w-[439px] max-w-none" src={IMG.trend} />
          <div className="absolute left-0 top-[155.93px] flex h-[16px] w-[439px] justify-between font-normal leading-[12.6px] text-[#767676] text-[10px]">
            {MONTHS.map(m => <p key={m}>{m}</p>)}
          </div>
          <div className="pop-in absolute left-[310.6px] top-[-0.65px] bg-white border border-[#e4e4e4] flex flex-col px-[10px] py-[6px] rounded-[10px] shadow-[0px_2px_8px_0px_rgba(0,0,0,0.16)] whitespace-nowrap">
            <p className="font-normal leading-[12.6px] text-[#767676] text-[10px]">October</p>
            <p className="font-medium leading-[16.8px] text-[#111] text-[14px]">₹8,600</p>
          </div>
        </div>
      </div>
    </div>
  )
}

/* ---------- 18c · Orders ---------- */

const GRID = { gridTemplateColumns: '110px minmax(0,1fr) 170px 110px 100px 18px' } as CSSProperties

function Orders({ c, onAll }: { c: Customer; onAll: () => void }) {
  const [q, setQ] = useState('')
  const rows = CUSTOMER_ORDERS.filter(o => `${o.id} ${o.items}`.toLowerCase().includes(q.trim().toLowerCase()))
  return (
    <div className="flex flex-col gap-[16px] items-start w-full">
      <div className="flex gap-[12px] items-center w-full">
        <SearchField value={q} onChange={setQ} placeholder="Search order ID or items" className="w-[420px]" trailing={<img alt="" className="block size-[18px] shrink-0" src={IMG.mic} />} />
        <button aria-label="Filter orders" className="press border border-[#ddd] hover:bg-[rgba(38,31,142,0.04)] transition-colors flex items-center p-[16px] rounded-[15px] shrink-0">
          <img alt="" className="block size-[20px]" src={IMG.filter} />
        </button>
        <span className="size-px shrink-0" />
        <p className="font-medium leading-[normal] text-[14px] text-black whitespace-nowrap">{c.orders} orders · {inr(c.purchased)}</p>
      </div>
      <div className="flex flex-col w-full">
        <div style={GRID} className="grid gap-[12px] items-start py-[10px] font-medium leading-[normal] text-[#8b8b8b] text-[12px] whitespace-nowrap">
          <p>Order</p><p>Items</p><p>Date</p><p>Status</p><p className="justify-self-end">Amount</p><span />
        </div>
        <img alt="" className="block h-px w-full" src={ICON.sepHead} />
        {rows.map((o, i) => (
          <div key={o.id} className="row-in" style={{ animationDelay: `${i * 30}ms` }}>
            <div onClick={onAll} style={GRID} className="grid gap-[12px] items-center py-[14px] cursor-pointer hover:bg-[rgba(38,31,142,0.04)] transition-colors">
              <p className="font-normal leading-[normal] text-[#261f8e] text-[14px] whitespace-nowrap">{o.id}</p>
              <div className="flex flex-col gap-[2px] min-w-0 font-normal leading-[normal] whitespace-nowrap">
                <p className="overflow-hidden text-ellipsis text-[14px] text-black">{o.items}</p>
                {o.note && <p className="text-[#00a108] text-[12px]">{o.note}</p>}
              </div>
              <p className="font-normal leading-[normal] text-[#8b8b8b] text-[12px] whitespace-nowrap">{o.date}</p>
              <div className="flex">
                {o.status === 'Paid'
                  ? <StatusPill icon={IMG.paid} label="Paid" tone="p-[4px] bg-[rgba(0,189,16,0.1)] text-[#01ae0f]" />
                  : <StatusPill icon={IMG.pending} label="Pending" tone="p-[4px] bg-[rgba(204,154,2,0.08)] text-[#de9f00]" />}
              </div>
              <p className="justify-self-end font-medium leading-[normal] text-[15px] text-black whitespace-nowrap">{inr(o.amount)}</p>
              <img alt="" className="justify-self-end block size-[18px]" src={ICON.chevron} />
            </div>
            <img alt="" className="block h-px w-full" src={ICON.sepRow} />
          </div>
        ))}
        {!rows.length && <p className="fade-in py-[24px] text-center font-normal text-[#8b8b8b] text-[14px]">No orders match “{q}”</p>}
        <div className="flex items-start justify-between pt-[12px] leading-[normal] whitespace-nowrap">
          <p className="font-normal text-[#8b8b8b] text-[12px]">Showing {rows.length} of {c.orders} orders</p>
          <button onClick={onAll} className="font-medium text-[#352bca] text-[14px] hover:underline">View all orders</button>
        </div>
      </div>
    </div>
  )
}

/* ---------- pop-up ---------- */

export default function CustomerDetails({ customer: c, onClose }: { customer: Customer; onClose: () => void }) {
  const { go } = useNav()
  const [closing, close] = useExit(onClose)
  const [tab, setTab] = useState<Tab>('Insights')
  const [notes, setNotes] = useState('')
  const closeRef = useRef(close)
  closeRef.current = close
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); closeRef.current() } }
    window.addEventListener('keydown', k, true)
    return () => window.removeEventListener('keydown', k, true)
  }, [])
  return (
    <div className="absolute inset-0">
      <div className={closing ? 'fade-out' : ''}><Overlay onClick={close} /></div>
      <FrameBox>
        <div role="dialog" aria-modal aria-label={c.name}
          className={`absolute left-[220px] top-[142px] w-[1000px] h-[728px] bg-white flex flex-col gap-[16px] items-start overflow-clip p-[28px] rounded-[28px] ${closing ? 'pop-out' : 'pop-in'}`}>
          <div className="flex gap-[12px] items-center shrink-0 w-full">
            <div className="flex flex-1 flex-col gap-[5px] items-start min-w-0 py-[8px]">
              <p className="font-medium leading-[1.1] text-[20px] text-black tracking-[-0.4px] whitespace-nowrap">{c.name}</p>
              <div className="flex gap-[4px] items-start"><TypeChip type={c.type} /><PotentialChip /></div>
            </div>
            <a href={`tel:${c.phone.replace(/\s/g, '')}`} aria-label={`Call ${c.name}`}
              className="press bg-[rgba(38,31,142,0.1)] hover:bg-[rgba(38,31,142,0.16)] transition-colors flex h-[42px] items-center justify-center p-[8px] rounded-[50px] shrink-0 w-[60px]">
              <img alt="" className="block size-[20px]" src={IMG.call} />
            </a>
            <CloseButton onClick={close} />
          </div>
          <DetailsCard c={c} notes={notes} onNotes={setNotes} />
          <TabSwitcher tabs={TABS} value={tab} onChange={setTab} className="w-[360px]" />
          <div key={tab} style={{ '--tab-dy': tab === 'Orders' ? '14px' : '-14px' } as CSSProperties} className="tab-in w-full flex-1 min-h-0 overflow-y-auto no-scrollbar">
            {tab === 'Insights' ? <Insights c={c} /> : <Orders c={c} onAll={() => go('orders')} />}
          </div>
        </div>
      </FrameBox>
    </div>
  )
}
