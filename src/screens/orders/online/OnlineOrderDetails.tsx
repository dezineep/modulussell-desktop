// 05b · Orders · Online · Order details (pop-up) — Figma 3222:34550 "Modal · Order details" (980 wide at 230,204)
// over the Overlay (#000 60%). Status stepper / Update status advance the status locally; Change opens 05d.
import { useState, type ReactNode } from 'react'
import UiCloseButton from '../../../components/ui/CloseButton'
import Overlay from '../../../components/ui/Overlay'
import Button from '../../../components/ui/Button'
import PopupFooter from '../../../components/ui/PopupFooter'
import { KBD_ENTER } from '../../../components/ui/Kbd'
import { IMG } from '../../newbill/checkout/parts'
import AssignPartnerFlow from './AssignPartnerFlow'
import { OnlineModal, Divider, useKeys } from './parts'
import { OI } from './assets'
import { PARTNERS, clock, hashId } from './data'

/** `step`: 0 placed · 1 packed · 2 dispatched · 3 delivered (defaults to Figma's Packed). */
export type OnlineOrderSummary = { id: string; customer: string; amount: string; step?: number }

// --- static order data (Figma) ---------------------------------------------------
const PHONE = '+91 98765 43210'
const ADDRESS = ['Flat 201, Sunrise Apartments, 12th Main Road,', 'Indiranagar, Bengaluru, Karnataka 560038']
const ITEMS = [
  { qty: 1, name: 'Prestige Mixer Grinder PG 500' },
  { qty: 2, name: 'Elite Coffee Brewer EC 200' },
  { qty: 1, name: 'Sleek Toaster ST 1000' },
]
const MORE_ITEMS = 4
const PARTNER = { name: 'Suresh yadav', phone: '+91 98765 22211', assignedAt: '1:45 PM' }

type Step = { label: string; icon: string; navy: boolean }
/** Stepper steps; `navy` = the library icon is already drawn in navy (others are grey and get recoloured when reached). */
const STEPS: Step[] = [
  { label: 'Order Placed', icon: OI.stepPlaced, navy: true },
  { label: 'Packed', icon: OI.stepPacked, navy: true },
  { label: 'Dispatched', icon: OI.stepDispatched, navy: false },
  { label: 'Delivered', icon: OI.stepDelivered, navy: false },
]
const FIGMA_STATUS = 1 // Packed

const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]!.toUpperCase()).join('')

// --- small pieces -----------------------------------------------------------------
function CallButton({ phone, who }: { phone: string; who: string }) {
  return (
    <a href={`tel:${phone.replace(/\s+/g, '')}`} aria-label={`Call ${who}`}
      className="bg-[rgba(38,31,142,0.1)] flex items-center px-[16px] py-[8px] rounded-[35px] shrink-0">
      <img alt="" className="block size-[24px]" src={OI.call} />
    </a>
  )
}

function Chip({ children, strong }: { children: ReactNode; strong?: boolean }) {
  return (
    <span className={`bg-[#edecec] flex px-[8px] py-[4px] rounded-[16px] shrink-0 text-[#7a7a7a] text-[12px] tracking-[-0.12px] whitespace-nowrap ${strong ? 'font-medium leading-none' : 'font-normal leading-[1.1]'}`}>
      {children}
    </span>
  )
}

function SectionTitle({ children }: { children: ReactNode }) {
  return <p className="font-medium leading-[1.1] text-[#2c2c2c] text-[14px] tracking-[-0.14px] w-full">{children}</p>
}

function Header({ id, onClose }: { id: string; onClose: () => void }) {
  return (
    <div className="flex gap-[12px] items-center w-full">
      <div className="flex flex-[1_0_0] flex-col gap-[4px] items-start leading-[1.1] min-w-px whitespace-nowrap">
        <p className="font-medium text-[20px] text-black tracking-[-0.4px]">Order Details</p>
        <div className="flex gap-[5px] items-center">
          <span className="border border-[#261f8e] px-[8px] py-[4px] rounded-[5px] font-normal text-[#261f8e] text-[10px] tracking-[-0.25px]">Online</span>
          <span className="font-normal text-[#777] text-[12px] tracking-[-0.24px]">{hashId(id)}</span>
        </div>
      </div>
      <button aria-label="Order options" className="bg-[rgba(33,27,126,0.02)] flex items-center justify-center p-[8px] rounded-[50px] shrink-0 size-[42px] cursor-pointer">
        <img alt="" className="block size-[24px]" src={OI.more} />
      </button>
      <UiCloseButton onClick={onClose} />
    </div>
  )
}

// --- left column --------------------------------------------------------------------
function CustomerItemsPayment({ order }: { order: OnlineOrderSummary }) {
  return (
    <div className="flex flex-[1_0_0] flex-col gap-[24px] items-start min-w-px overflow-clip">
      <div className="flex flex-col gap-[16px] items-start w-full">
        <div className="flex items-center justify-between w-full">
          <div className="flex gap-[8px] items-center">
            <span className="bg-[rgba(38,31,142,0.1)] flex h-[42px] items-center justify-center p-[10px] rounded-[50px] shrink-0 font-medium leading-none text-[#261f8e] text-[15px] tracking-[-0.15px]">
              {initials(order.customer)}
            </span>
            <div className="flex flex-col gap-[4px] items-start leading-[1.2] whitespace-nowrap">
              <p className="font-medium text-[#3b3b3b] text-[16px] tracking-[-0.16px]">{order.customer}</p>
              <p className="font-normal text-[#9f9f9f] text-[12px] tracking-[-0.12px]">{PHONE}</p>
            </div>
          </div>
          <CallButton phone={PHONE} who={order.customer} />
        </div>
        <div className="flex gap-[4px] items-start">
          <span className="flex h-[26px] items-center"><img alt="" className="block size-[18px]" src={OI.pin} /></span>
          <p className="font-normal leading-[1.6] text-[#827f7f] text-[14px] tracking-[-0.14px] whitespace-nowrap">
            {ADDRESS.map((l, i) => <span key={i} className="block">{l}</span>)}
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-[8px] items-start w-full">
        <SectionTitle>Items Ordered</SectionTitle>
        <div className="border border-[#ececec] flex flex-col gap-[8px] items-start p-[8px] rounded-[15px] w-full">
          {ITEMS.map((it, i) => (
            <div key={it.name} className="flex gap-[8px] items-center">
              <div className="flex gap-[4px] items-center">
                <Chip strong>{it.qty}x</Chip>
                <span className="font-normal leading-[1.1] text-[#7a7a7a] text-[12px] tracking-[-0.12px] whitespace-nowrap">{it.name}</span>
              </div>
              {i === ITEMS.length - 1 && MORE_ITEMS > 0 && <Chip>{MORE_ITEMS} More</Chip>}
            </div>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-[16px] items-start w-full">
        <SectionTitle>Payment Details</SectionTitle>
        <div className="bg-white border border-[#e2e2e2] flex flex-col gap-[8px] items-start p-[8px] rounded-[15px] w-full">
          <div className="flex items-center justify-between w-full">
            <p className="font-medium leading-[1.1] text-[16px] text-black tracking-[-0.32px] whitespace-nowrap">Order Amount Paid</p>
            <img alt="" className="block size-[20px]" src={OI.chevronDown} />
          </div>
          <p className="font-semibold leading-[1.2] text-[25px] text-black whitespace-nowrap">{order.amount}</p>
        </div>
      </div>
    </div>
  )
}

// --- right column -----------------------------------------------------------------
/** Step icon: library asset as-is, or (grey asset on a reached step) the same glyph recoloured navy via mask. */
function StepIcon({ step, reached }: { step: Step; reached: boolean }) {
  if (step.navy || !reached) return <img alt="" className="block size-[24px]" src={step.icon} />
  const mask = `url("${step.icon}") center / contain no-repeat`
  return <span aria-hidden className="block size-[24px] bg-[#261f8e]" style={{ mask, WebkitMask: mask }} />
}

const STEP_BOX = {
  done: 'border-[#261f8e] bg-gradient-to-b from-[rgba(38,31,142,0.1)] to-[rgba(38,31,142,0.05)]',
  current: 'border-[#261f8e] bg-gradient-to-b from-[rgba(38,31,142,0.05)] to-[rgba(38,31,142,0.02)] to-[57.692%]',
  pending: 'border-[#ececec]',
}

function Stepper({ status, onPick }: { status: number; onPick: (i: number) => void }) {
  return (
    <div className="flex gap-[4px] items-start h-[57px] w-full" role="list" aria-label="Order status">
      {STEPS.map((s, i) => {
        const state = i < status ? 'done' : i === status ? 'current' : 'pending'
        return (
          <div key={s.label} className="contents" role="listitem">
            {i > 0 && (
              <div className="relative flex-[1_0_0] h-0 mt-[21px] min-w-px">
                <div className="absolute inset-[-3.68px_-0.88%]"><img alt="" className="block max-w-none size-full" src={i <= status ? OI.lineDone : OI.linePending} /></div>
              </div>
            )}
            <button onClick={() => onPick(i)} disabled={i <= status} aria-current={i === status ? 'step' : undefined}
              className="flex flex-col gap-[2px] items-center shrink-0 w-[58px] cursor-pointer disabled:cursor-default">
              <span className={`border flex items-center px-[16px] py-[8px] rounded-[35px] w-full ${STEP_BOX[state]}`}>
                <StepIcon step={s} reached={i <= status} />
              </span>
              <span className={`font-medium leading-[1.3] text-[10px] text-center tracking-[-0.1px] w-full ${i <= status ? 'text-[#261f8e]' : 'text-[#5e5e5e]'}`}>{s.label}</span>
            </button>
          </div>
        )
      })}
    </div>
  )
}

function PartnerCard({ partner, note, onChange }: { partner: { name: string; phone: string; assignedAt: string }; note: string; onChange: () => void }) {
  return (
    <div className="bg-gradient-to-r from-[rgba(38,31,142,0.05)] to-[rgba(38,31,142,0.02)] border border-[rgba(38,31,142,0.02)] flex flex-col gap-[16px] items-start justify-center p-[8px] rounded-[15px] w-full">
      <div className="flex gap-[8px] items-center w-full">
        <div className="h-[75.233px] overflow-hidden relative shrink-0 w-[55px]">
          <img alt="" className="absolute h-[162.4%] left-0 max-w-none top-[-29.87%] w-full" src={OI.partner} />
        </div>
        <div className="flex flex-[1_0_0] flex-col gap-[16px] items-start min-w-px">
          <div className="flex gap-[8px] items-start w-full">
            <div className="flex flex-[1_0_0] flex-col gap-[4px] items-start min-w-px">
              <p className="font-medium leading-[1.1] text-[#2c2c2c] text-[16px] tracking-[-0.16px] w-full">{partner.name}</p>
              <p className="font-normal leading-[1.6] text-[#827f7f] text-[12px] tracking-[-0.12px] w-full">{partner.phone}</p>
            </div>
            <CallButton phone={partner.phone} who={partner.name} />
          </div>
          <div className="flex items-start justify-between w-full">
            <p className="font-medium leading-[1.3] text-[#00a900] text-[12px] tracking-[-0.12px] whitespace-nowrap">Assigned at {partner.assignedAt}</p>
            <button onClick={onChange} className="flex flex-col gap-[2px] items-start cursor-pointer">
              <span className="font-medium leading-[1.1] text-[#261f8e] text-[12px] tracking-[-0.12px] whitespace-nowrap">Change</span>
              <span className="relative h-0 w-full"><img alt="" className="absolute inset-[-1px_0_0_0] block max-w-none h-px w-full" src={OI.underline} /></span>
            </button>
          </div>
        </div>
      </div>
      <div className="bg-[#e5e4f1] flex gap-[8px] items-center p-[8px] rounded-[10px] w-full">
        <img alt="" className="block size-[16px]" src={OI.truck} />
        <p className="font-normal leading-[1.1] text-[#3a3a3a] text-[12px] tracking-[-0.12px] whitespace-nowrap">{note}</p>
      </div>
    </div>
  )
}

// --- pop-up -------------------------------------------------------------------------
export default function OnlineOrderDetails({ order, onClose, onStep }: { order: OnlineOrderSummary; onClose: () => void; onStep?: (step: number) => void }) {
  const [status, setStatus] = useState(order.step ?? FIGMA_STATUS)
  const [statusAt, setStatusAt] = useState<string | null>(null)
  const [partner, setPartner] = useState(PARTNER)
  const [assigning, setAssigning] = useState(false)
  const last = STEPS.length - 1

  const setTo = (i: number) => {
    if (i <= status || i > last) return
    setStatus(i)
    setStatusAt(clock())
    onStep?.(i)
  }
  const advance = () => setTo(status + 1)
  const note = status === last ? `Delivered at ${statusAt}` : status === 2 && statusAt ? `Out for delivery since ${statusAt}` : 'Out for delivery since 11:20 AM'

  useKeys(e => {
    if (assigning) return // 05d handles its own keys
    if (e.key === 'Escape') onClose()
    else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) advance()
    else return
    e.preventDefault()
  })

  return (
    <>
      <Overlay onClick={onClose} className="fade-in" />
      <OnlineModal left={230} top={204} width={980} label="Order details">
        <Header id={order.id} onClose={onClose} />
        <Divider />
        <div className="flex gap-[32px] items-start overflow-clip w-full">
          <CustomerItemsPayment order={order} />
          <div className="flex flex-[1_0_0] flex-col gap-[20px] items-start min-w-px overflow-clip">
            <div className="border border-[#e6e6e6] flex flex-col gap-[16px] items-start p-[8px] rounded-[15px] w-full">
              <div className="flex flex-col gap-[16px] h-[98px] items-start w-full">
                <SectionTitle>Order Status</SectionTitle>
                <Stepper status={status} onPick={setTo} />
              </div>
              <p className="font-medium leading-[1.4] text-[#9a9a9a] text-[10px] text-center tracking-[-0.1px] w-full">
                Payment received via Razorpay · verified automatically
              </p>
            </div>
            <PartnerCard partner={partner} note={note} onChange={() => setAssigning(true)} />
          </div>
        </div>
        <PopupFooter
          hints={[{ k: 'Esc', label: 'Close' }, { k: 'Ctrl', icon: KBD_ENTER, label: 'Update status' }]}
          actions={<Button onClick={advance} disabled={status === last}>{status === last ? 'Delivered' : 'Update status'}</Button>}
        />
      </OnlineModal>
      {assigning && (
        <AssignPartnerFlow
          orders={[order]}
          onAssigned={name => setPartner({ name, phone: PARTNERS.find(p => p.name === name)?.phone ?? '', assignedAt: clock() })}
          onClose={() => setAssigning(false)}
        />
      )}
    </>
  )
}
