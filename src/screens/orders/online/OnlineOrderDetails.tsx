// 05b · Orders · Online · Order details (pop-up) — Figma 3222:34550 "Modal · Order details" (980 wide at 230,204)
// over the Overlay (#000 60%). Status stepper / Update status advance the status locally; Change opens 05d.
import Avatar from '../../../components/ui/Avatar'
import { useState, type ReactNode } from 'react'
import UiCloseButton from '../../../components/ui/CloseButton'
import Overlay from '../../../components/ui/Overlay'
import Button from '../../../components/ui/Button'
import PopupFooter from '../../../components/ui/PopupFooter'
import Kbd, { KBD_ENTER } from '../../../components/ui/Kbd'
import IconButton from '../../../components/ui/IconButton'
import AssignPartnerFlow from './AssignPartnerFlow'
import { CancelPopup, ONLINE_CANCEL_REASONS } from '../CancelPopup'
import { rupees, type Assigned, type OnlineOrder } from '../data'
import { OnlineModal, Divider, useKeys } from './parts'
import { OI } from './assets'
import { clock, hashId, partnerOf, stepOf, stepTime, usePartners } from './data'


// --- static order data (Figma) ---------------------------------------------------
/** items shown before '+N More' */
const SHOWN = 3

type Step = { label: string; icon: string; navy: boolean }
/** Stepper steps; `navy` = the library icon is already drawn in navy (others are grey and get recoloured when reached). */
const STEPS: Step[] = [
  { label: 'Order Placed', icon: OI.stepPlaced, navy: true },
  { label: 'Packed', icon: OI.stepPacked, navy: true },
  { label: 'Dispatched', icon: OI.stepDispatched, navy: false },
  { label: 'Delivered', icon: OI.stepDelivered, navy: false },
]

// --- small pieces -----------------------------------------------------------------
/** A tick for 1.5s after a quick action (copy number, download receipt). */
function useDone() {
  const [done, setDone] = useState(false)
  const flash = () => { setDone(true); setTimeout(() => setDone(false), 1500) }
  return [done, flash] as const
}

function useCopy() {
  const [copied, flash] = useDone()
  const copy = (value: string) => { navigator.clipboard?.writeText(value.replace(/\s+/g, '')).catch(() => undefined); flash() }
  return [copied, copy] as const
}

const RECEIPT_ICON = '/figma/51055767-ccd3-4282-af51-ebd94855110f.svg'
const CANCEL_ICON = '/figma/opt-cancel.svg'

/** Desktop can't place calls, so numbers get a Copy button instead. */
function CopyButton({ phone, copied, onCopy, keys }: { phone: string; copied: boolean; onCopy: () => void; keys?: string }) {
  return <IconButton label={copied ? 'Number copied' : `Copy ${phone}`} icon={copied ? '/icons/tick.svg' : '/icons/copy.svg'} keys={keys} onClick={onCopy} />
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

function Header({ id, onClose, onCancel, onReceipt, receiptDone, idCopied, onCopyId }: { id: string; onClose: () => void; onCancel?: () => void; onReceipt?: () => void; receiptDone: boolean; idCopied: boolean; onCopyId: () => void }) {
  return (
    <div className="flex gap-[8px] items-center w-full">
      <div className="flex flex-[1_0_0] flex-col gap-[4px] items-start leading-[1.1] min-w-px whitespace-nowrap">
        <p className="font-medium text-[20px] text-black tracking-[-0.4px]">Order Details</p>
        <div className="flex gap-[5px] items-center">
          <span className="border border-[#261f8e] px-[8px] py-[4px] rounded-[5px] font-normal text-[#261f8e] text-[10px] tracking-[-0.25px]">Online</span>
          {/* tap or press O to copy the Order ID */}
          <button type="button" onClick={onCopyId} title="Copy Order ID (O)" aria-label={idCopied ? 'Order ID copied' : `Copy Order ID ${hashId(id)}`}
            className="press flex items-center gap-[4px] rounded-[8px] px-[4px] py-[4px] hover:bg-[rgba(38,31,142,0.06)]">
            <span className="font-normal text-[#777] text-[12px] tracking-[-0.24px]">{idCopied ? 'Order ID copied' : hashId(id)}</span>
            <img alt="" className="block size-[16px]" src={idCopied ? '/icons/tick.svg' : '/icons/copy.svg'} />
            <Kbd>O</Kbd>
          </button>
        </div>
      </div>
      {/* destructive action always comes first, left of the other header buttons */}
      {onCancel && <IconButton danger label="Cancel order" icon={CANCEL_ICON} keys="Alt X" onClick={onCancel} />}
      {onReceipt && <IconButton label={receiptDone ? 'Receipt downloaded' : 'Download receipt'} icon={receiptDone ? '/icons/tick.svg' : RECEIPT_ICON} keys="D" onClick={onReceipt} />}
      <UiCloseButton onClick={onClose} />
    </div>
  )
}

// --- left column --------------------------------------------------------------------
function CustomerItemsPayment({ order, allItems, onMore }: { order: OnlineOrder; allItems: boolean; onMore: () => void }) {
  const [copied, copy] = useCopy()
  const items = allItems ? order.lines : order.lines.slice(0, SHOWN)
  const more = order.lines.length - items.length
  return (
    <div className="flex flex-[1_0_0] flex-col gap-[24px] items-start min-w-px overflow-clip">
      <div className="flex flex-col gap-[16px] items-start w-full">
        <div className="flex items-center justify-between w-full">
          <div className="flex gap-[8px] items-center">
            <Avatar name={order.customer} size="md" />
            <div className="flex flex-col gap-[4px] items-start leading-[1.2] whitespace-nowrap">
              <p className="font-medium text-[#3b3b3b] text-[16px] tracking-[-0.16px]">{order.customer}</p>
              <p className="font-normal text-[#9f9f9f] text-[12px] tracking-[-0.12px]">{order.phone}</p>
            </div>
          </div>
          <CopyButton phone={order.phone} copied={copied} onCopy={() => copy(order.phone)} />
        </div>
        <div className="flex gap-[4px] items-start">
          <span className="flex h-[26px] items-center"><img alt="" className="block size-[18px]" src={OI.pin} /></span>
          <p className="font-normal leading-[1.6] text-[#827f7f] text-[14px] tracking-[-0.14px]">{order.address}</p>
        </div>
      </div>

      <div className="flex flex-col gap-[8px] items-start w-full">
        <SectionTitle>Items Ordered</SectionTitle>
        <div className="border border-[#ececec] flex flex-col gap-[8px] items-start p-[8px] rounded-[15px] w-full">
          {items.map((it, i) => (
            <div key={it.name} className="flex gap-[8px] items-center">
              <div className="flex gap-[4px] items-center">
                <Chip strong>{it.qty}x</Chip>
                <span className="font-normal leading-[1.1] text-[#7a7a7a] text-[12px] tracking-[-0.12px] whitespace-nowrap">{it.name}</span>
              </div>
              {i === items.length - 1 && more > 0 && (
                <button type="button" onClick={onMore} className="press flex items-center gap-[4px] cursor-pointer" aria-label={`Show ${more} more items`}>
                  <Chip>{more} More</Chip><Kbd>M</Kbd>
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-[16px] items-start w-full">
        <SectionTitle>Payment Details</SectionTitle>
        <div className="bg-white border border-[#e2e2e2] flex flex-col gap-[8px] items-start p-[8px] rounded-[15px] w-full">
          <div className="flex items-center justify-between w-full">
            <p className="font-medium leading-[1.1] text-[16px] text-black tracking-[-0.32px] whitespace-nowrap">{order.pay === 'COD' ? 'Order Amount' : 'Order Amount Paid'}</p>
            <img alt="" className="block size-[20px]" src={OI.chevronDown} />
          </div>
          <p className="font-semibold leading-[1.2] text-[25px] text-black whitespace-nowrap">{rupees(order.amount)}</p>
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

function PartnerCard({ partner, note, onChange, copied, onCopy }: { partner?: Assigned; note: string; onChange?: () => void; copied: boolean; onCopy: () => void }) {
  return (
    <div className="bg-gradient-to-r from-[rgba(38,31,142,0.05)] to-[rgba(38,31,142,0.02)] border border-[rgba(38,31,142,0.02)] flex flex-col gap-[16px] items-start justify-center p-[8px] rounded-[15px] w-full">
      <div className="flex gap-[8px] items-center w-full">
        <div className={`h-[75.233px] overflow-hidden relative shrink-0 w-[55px] ${partner ? '' : 'opacity-40'}`}>
          <img alt="" className="absolute h-[162.4%] left-0 max-w-none top-[-29.87%] w-full" src={OI.partner} />
        </div>
        <div className="flex flex-[1_0_0] flex-col gap-[16px] items-start min-w-px">
          <div className="flex gap-[8px] items-start w-full">
            <div className="flex flex-[1_0_0] flex-col gap-[4px] items-start min-w-px">
              <p className="font-medium leading-[1.1] text-[#2c2c2c] text-[16px] tracking-[-0.16px] w-full">{partner?.name ?? 'Not assigned'}</p>
              {partner && <p className="font-normal leading-[1.6] text-[#827f7f] text-[12px] tracking-[-0.12px] w-full">{partner.phone}</p>}
            </div>
            {partner && <CopyButton phone={partner.phone} copied={copied} onCopy={onCopy} keys="C" />}
          </div>
          <div className="flex items-start justify-between w-full">
            {partner && <p className="font-medium leading-[1.3] text-[#00a900] text-[12px] tracking-[-0.12px] whitespace-nowrap">Assigned at {partner.at}</p>}
            {onChange && <button onClick={onChange} className="ml-auto flex items-center gap-[8px] cursor-pointer">
              <span className="flex flex-col gap-[2px] items-start">
                <span className="font-medium leading-[1.1] text-[#261f8e] text-[12px] tracking-[-0.12px] whitespace-nowrap">{partner ? 'Change' : 'Assign'}</span>
                <span className="relative h-0 w-full"><img alt="" className="absolute inset-[-1px_0_0_0] block max-w-none h-px w-full" src={OI.underline} /></span>
              </span>
              <Kbd>A</Kbd>
            </button>}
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
export default function OnlineOrderDetails({ order, onClose, onStep, onCancel }: { order: OnlineOrder; onClose: () => void; onStep?: (step: number, partner: Assigned | undefined, stepAt: string) => void; onCancel?: () => void }) {
  const [status, setStatus] = useState(() => stepOf(order))
  const [stepAt, setStepAt] = useState(() => stepTime(order))
  const partners = usePartners()
  const [partner, setPartner] = useState(() => partnerOf(order, partners))
  const [assigning, setAssigning] = useState(false)
  const [cancelling, setCancelling] = useState(false)
  const [receiptDone, flashReceipt] = useDone()
  const prepaid = order.pay !== 'COD'
  const receipt = prepaid ? flashReceipt : undefined
  const [copied, copyNumber] = useCopy()
  const copy = () => { if (partner) copyNumber(partner.phone) }
  const [idCopied, flashId] = useDone()
  const copyId = () => { navigator.clipboard?.writeText(hashId(order.id)).catch(() => undefined); flashId() } // copied as shown, spaces kept
  const [allItems, setAllItems] = useState(false)
  const last = STEPS.length - 1

  const save = (i: number, p: Assigned | undefined, at: string) => { setStatus(i); setPartner(p); setStepAt(at); onStep?.(i, p, at) }
  const setTo = (i: number) => {
    if (i <= status || i > last) return
    if (i >= 2 && !partner && partners.length) setAssigning(true) // someone has to deliver it first
    else save(i, partner, clock())
  }
  const advance = () => setTo(status + 1)
  const note = ['Awaiting Confirmation', `Packed at ${stepAt}`, `Out for delivery since ${stepAt}`, `Delivered at ${stepAt}`][status]
  const canAssign = status < last

  useKeys(e => {
    if (assigning || cancelling) return // their pop-ups handle their own keys
    if (e.key === 'Escape') onClose()
    else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) advance()
    else if (e.altKey && e.code === 'KeyX' && onCancel) setCancelling(true)
    else if (e.ctrlKey || e.metaKey || e.altKey) return
    else if ((e.key === 'd' || e.key === 'D') && receipt) receipt()
    else if ((e.key === 'a' || e.key === 'A') && canAssign) setAssigning(true)
    else if (e.key === 'c' || e.key === 'C') copy()
    else if (e.key === 'o' || e.key === 'O') copyId()
    else if (e.key === 'm' || e.key === 'M') setAllItems(true)
    else return
    e.preventDefault()
  })

  return (
    <>
      <Overlay onClick={onClose} className="fade-in" />
      <OnlineModal left={230} top={204} width={980} label="Order details">
        <Header id={order.id} onClose={onClose} onCancel={onCancel && (() => setCancelling(true))} onReceipt={receipt} receiptDone={receiptDone} idCopied={idCopied} onCopyId={copyId} />
        <Divider />
        <div className="flex gap-[32px] items-start overflow-clip w-full">
          <CustomerItemsPayment order={order} allItems={allItems} onMore={() => setAllItems(true)} />
          <div className="flex flex-[1_0_0] flex-col gap-[20px] items-start min-w-px overflow-clip">
            <div className="border border-[#e6e6e6] flex flex-col gap-[16px] items-start p-[8px] rounded-[15px] w-full">
              <div className="flex flex-col gap-[16px] h-[98px] items-start w-full">
                <SectionTitle>Order Status</SectionTitle>
                <Stepper status={status} onPick={setTo} />
              </div>
              <p className="font-medium leading-[1.4] text-[#9a9a9a] text-[10px] text-center tracking-[-0.1px] w-full">
                {prepaid ? 'Payment received via Razorpay · verified automatically' : 'Cash on delivery'}
              </p>
            </div>
            <PartnerCard partner={partner} note={note} onChange={canAssign ? () => setAssigning(true) : undefined} copied={copied} onCopy={copy} />
          </div>
        </div>
        <PopupFooter
          hints={[{ k: 'Esc', label: 'Close' }, ...(canAssign ? [{ k: 'A', label: partner ? 'Change partner' : 'Assign delivery partner' }] : []), ...(partner ? [{ k: 'C', label: 'Copy number' }] : []), ...(status < last ? [{ k: 'Ctrl', icon: KBD_ENTER, label: 'Update status' }] : [])]}
          actions={<Button onClick={advance} disabled={status === last}>{status === last ? 'Delivered' : 'Update status'}</Button>}
        />
      </OnlineModal>
      {cancelling && onCancel && (
        <CancelPopup reasons={ONLINE_CANCEL_REASONS} title="Cancel this order?" subtitle={`${hashId(order.id)} · ${order.customer}`} keepLabel="Keep order" total={order.amount}
          note="The customer gets a cancellation message and the items go back to stock. You can’t undo this."
          refundNote={prepaid ? `${rupees(order.amount)} goes back to the customer automatically via Razorpay.` : 'This order is cash on delivery, so there is nothing to refund.'}
          confirmLabel={prepaid ? `Cancel & refund ${rupees(order.amount)}` : 'Cancel order'}
          onKeep={() => setCancelling(false)} onConfirm={onCancel} />
      )}
      {assigning && (
        <AssignPartnerFlow
          orders={[order]}
          onAssigned={p => { const at = clock(); save(Math.max(status, 2), { name: p.name, phone: p.phone, at }, status < 2 ? at : stepAt) }} // assigning sends it out
          onClose={() => setAssigning(false)}
        />
      )}
    </>
  )
}
