// 06f · Cancel N bills (pop-up) — Figma 3435:60762 "Modal · Cancel bills" (600 wide at 420,261) over the Overlay.
import { useEffect, useState, type ReactNode } from 'react'
import UiCloseButton from '../../components/ui/CloseButton'
import { FrameBox, StagePortal } from '../../nav'
import Overlay from '../../components/ui/Overlay'
import Button from '../../components/ui/Button'
import PopupFooter from '../../components/ui/PopupFooter'
import { ICON } from './assets'
import { rupees, type Order } from './data'

const REASONS = ['Customer changed mind', 'Wrong bill', 'Duplicate bill', 'Other']

type Method = 'upi' | 'cash'
const METHODS: { id: Method; icon: string; title: string; detail: (amt: string) => string }[] = [
  { id: 'upi', icon: ICON.qr, title: 'UPI · 7578145126@ybl', detail: () => 'Send from your UPI app, then mark refunded' },
  { id: 'cash', icon: ICON.cash, title: 'Cash', detail: amt => `Give ${amt} from the counter` },
]

/** Section label row: black 12 Medium title + grey hint on the right. */
function SectionLabel({ title, hint }: { title: ReactNode; hint: ReactNode }) {
  return (
    <div className="flex gap-[8px] items-center leading-[normal] text-[12px] w-full">
      <p className="flex-[1_0_0] font-medium min-w-px text-black">{title}</p>
      <p className="font-normal shrink-0 text-[#939292] whitespace-nowrap">{hint}</p>
    </div>
  )
}

function ReasonChip({ label, selected, onClick }: { label: string; selected: boolean; onClick: () => void }) {
  return (
    <button onClick={onClick}
      className={`flex items-center justify-center rounded-[30px] shrink-0 font-medium leading-[1.2] text-[14px] tracking-[-0.28px] whitespace-nowrap ${selected
        ? 'bg-[rgba(38,31,142,0.1)] px-[12px] py-[8px] text-[#261f8e]'
        : 'bg-white border border-[#e4e4e4] px-[13px] py-[9px] text-[#424242]'}`}>
      {label}
    </button>
  )
}

function Radio({ on }: { on: boolean }) {
  return on
    ? <span className="border border-[#261f8e] flex items-center justify-center p-[2px] rounded-[25px] shrink-0 w-[24px]"><img alt="" className="block size-[18px]" src={ICON.radioOn} /></span>
    : <span className="border border-[#878787] flex h-[22px] rounded-[25px] shrink-0 w-[24px]" />
}

export default function CancelBillsPopup({ bills, onKeep, onConfirm }: { bills: Order[]; onKeep: () => void; onConfirm: () => void }) {
  const [reason, setReason] = useState(REASONS[0])
  const [method, setMethod] = useState<Method>('upi')
  const n = bills.length
  const total = rupees(bills.reduce((s, b) => s + b.amount, 0))
  const items = bills.reduce((s, b) => s + b.items, 0)
  const noun = n === 1 ? 'bill' : 'bills'
  const who = n === 1 ? 'The bill is' : n === 2 ? 'Both bills are' : `All ${n} bills are`

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onKeep() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onKeep])

  return (
    <StagePortal>
      <Overlay onClick={onKeep} className="fade-in" />
      <FrameBox>
        <div role="dialog" aria-modal="true"
          className="pop-in absolute bg-white flex flex-col gap-[24px] items-start left-[420px] top-[261px] overflow-clip p-[28px] rounded-[28px] w-[600px]">
          <div className="flex gap-[12px] items-center w-full">
            <div className="flex flex-[1_0_0] flex-col gap-[4px] min-w-px leading-[1.1] whitespace-nowrap">
              <p className="font-medium text-[20px] text-black tracking-[-0.4px]">Cancel {n} {noun}?</p>
              <p className="font-normal text-[#777] text-[12px] tracking-[-0.24px]">
                {bills.map(b => `${b.id} ${b.customer}`).join(' · ')} · {total} paid
              </p>
            </div>
            <UiCloseButton onClick={onKeep} />
          </div>

          <div className="flex flex-col gap-[20px] w-full">
            <p className="bg-[rgba(64,64,64,0.05)] p-[8px] rounded-[15px] w-full font-normal leading-[1.4] text-[12px] text-[rgba(64,64,64,0.68)] tracking-[-0.3px]">
              {who} marked cancelled and all {items} items go back to stock. You can’t undo this.
            </p>
            <div className="flex flex-col gap-[8px] w-full">
              <SectionLabel title="Reason" hint="Shown in order history" />
              <div className="flex flex-wrap gap-[8px_4px] w-full">
                {REASONS.map(r => <ReasonChip key={r} label={r} selected={r === reason} onClick={() => setReason(r)} />)}
              </div>
            </div>
            <div className="flex flex-col gap-[8px] w-full">
              <SectionLabel title={`Refund ${total} by`} hint="You pay · Sell records it" />
              <div role="radiogroup" className="bg-white border border-[#e4e4e4] flex flex-col gap-[16px] p-[16px] rounded-[20px] w-full">
                {METHODS.map((m, i) => (
                  <div key={m.id} className="contents">
                    {i > 0 && <div className="h-0 relative w-full"><img alt="" className="absolute left-0 top-[-1px] block w-full h-px" src={ICON.dashLine} /></div>}
                    <button role="radio" aria-checked={method === m.id} onClick={() => setMethod(m.id)} className="flex items-center justify-between w-full">
                      <span className="flex flex-[1_0_0] gap-[12px] items-center min-w-px">
                        <img alt="" className="block size-[32px] shrink-0" src={m.icon} />
                        <span className="flex flex-col gap-[3px] leading-[normal] whitespace-nowrap">
                          <span className="font-medium text-[#4d4d4d] text-[14px]">{m.title}</span>
                          <span className="font-normal text-[#939292] text-[10px]">{m.detail(total)}</span>
                        </span>
                      </span>
                      <Radio on={method === m.id} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <PopupFooter
            hints={[{ k: 'Esc', label: 'Keep bills' }]}
            actions={<>
              <Button variant="secondary" onClick={onKeep}>Keep bills</Button>
              <Button variant="danger" onClick={onConfirm}>{`Cancel ${n} ${noun} & refund ${total}`}</Button>
            </>}
          />
        </div>
      </FrameBox>
    </StagePortal>
  )
}
