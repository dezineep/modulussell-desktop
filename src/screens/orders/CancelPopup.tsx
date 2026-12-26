// Cancel pop-up, 600 wide over the Overlay: 06f "Cancel N bills" (Figma 3435:60762, from the Orders list) and
// 06l "Cancel this order?" (3463:62953, from the Options menu). Grey note, Reason chips, Refund ₹X by, Keep / Cancel & refund.
// Keys: ← → reason, ↑ ↓ refund by, Ctrl Enter cancel and refund, Esc keep.
import { useState } from 'react'
import UiCloseButton from '../../components/ui/CloseButton'
import { FrameBox, StagePortal } from '../../nav'
import Overlay from '../../components/ui/Overlay'
import Button from '../../components/ui/Button'
import PopupFooter from '../../components/ui/PopupFooter'
import { useKeys } from '../newbill/parts'
import { rupees, type Order } from './data'
import { owedFor } from '../customers/customersState'
import { OffDues, REFUND_BY, ReasonChips, RefundPicker, SectionLabel, cycle, type RefundBy } from './refund'

const REASONS = ['Customer changed mind', 'Wrong bill', 'Duplicate bill', 'Other']
/** online orders: "Wrong bill" / "Duplicate bill" only make sense at the counter */
export const ONLINE_CANCEL_REASONS = ['Customer asked to cancel', 'Out of stock', "Can't deliver to this address", 'Other']

export function CancelPopup({ title, subtitle, note, total, offDues = 0, keepLabel, onKeep, onConfirm, refundNote, confirmLabel, reasons = REASONS }: {
  title: string; subtitle: string; note: string; /** money to give back */ total: number; /** not paid yet: comes off the customer's dues */ offDues?: number; keepLabel: string
  /** set when the refund isn't picked by hand (online: back via Razorpay; COD: nothing to refund) */
  refundNote?: string; confirmLabel?: string
  /** reason chips, first one picked by default (counter-bill reasons when left out) */
  reasons?: string[]
  onKeep: () => void; onConfirm: (by: RefundBy, reason: string) => void
}) {
  const [reason, setReason] = useState(reasons[0])
  const [by, setBy] = useState<RefundBy>('upi')
  const amount = rupees(total)
  const confirm = () => onConfirm(by, reason)
  const go = (f: () => void) => (e: KeyboardEvent) => { e.preventDefault(); e.stopPropagation(); f() }
  const ids = REFUND_BY.map(m => m.id)
  useKeys({
    Escape: go(onKeep), 'Ctrl+Enter': go(confirm),
    ArrowLeft: go(() => setReason(r => cycle(reasons, r, -1))), ArrowRight: go(() => setReason(r => cycle(reasons, r, 1))),
    ArrowUp: go(() => setBy(m => cycle(ids, m, -1))), ArrowDown: go(() => setBy(m => cycle(ids, m, 1))),
  })

  return (
    <StagePortal>
      <div data-popup className="absolute inset-0 z-[70]">
        <Overlay onClick={onKeep} className="fade-in" />
        <FrameBox>
          <div role="dialog" aria-modal="true"
            className="pop-in absolute bg-surface flex flex-col gap-[24px] items-start left-[420px] top-[261px] overflow-clip p-[24px] rounded-[28px] w-[600px]">
            <div className="flex gap-[16px] items-center w-full">
              <div className="flex flex-[1_0_0] flex-col gap-[4px] min-w-px leading-[1.1] whitespace-nowrap">
                <p className="font-medium text-heading-h2 text-ink tracking-[-0.4px]">{title}</p>
                <p className="font-normal text-tertiary text-body-small tracking-[-0.24px] truncate">{subtitle}</p>
              </div>
              <UiCloseButton onClick={onKeep} />
            </div>

            <div className="flex flex-col gap-[16px] w-full">
              <p className="bg-neutral-800/5 p-[8px] rounded-[15px] w-full font-normal leading-[1.4] text-body-small text-label/68 tracking-[-0.3px]">{note}</p>
              <div className="flex flex-col gap-[4px] w-full">
                <SectionLabel title="Reason" hint="Shown in order history" keys={['←', '→']} />
                <ReasonChips reasons={reasons} value={reason} onChange={setReason} />
              </div>
              {refundNote
                ? <p className="w-full text-body-small text-secondary">{refundNote}</p>
                : <>
                  {offDues > 0 && <OffDues amount={offDues} />}
                  {total > 0 && <RefundPicker amount={amount} value={by} onChange={setBy} keys={['↑', '↓']} />}
                </>}
            </div>

            <PopupFooter
              hints={[]}
              actions={<>
                <Button size="md" variant="secondary" keys="Esc" onClick={onKeep}>{keepLabel}</Button>
                <Button size="md" variant="danger" keys="Ctrl Enter" onClick={confirm}>{confirmLabel ?? (total > 0 ? `Cancel & refund ${amount}` : 'Cancel order')}</Button>
              </>}
            />
          </div>
        </FrameBox>
      </div>
    </StagePortal>
  )
}

/** 06f: the bills ticked in the Orders list. */
export default function CancelBillsPopup({ bills, onKeep, onConfirm }: { bills: Order[]; onKeep: () => void; onConfirm: () => void }) {
  const n = bills.length
  const offDues = bills.reduce((s, b) => s + owedFor(b.id), 0), total = bills.reduce((s, b) => s + b.amount, 0) - offDues
  const items = bills.reduce((s, b) => s + b.items, 0)
  const who = n === 1 ? 'The bill is' : n === 2 ? 'Both bills are' : `All ${n} bills are`
  return (
    <CancelPopup title={`Cancel ${n} ${n === 1 ? 'bill' : 'bills'}?`} keepLabel="Keep bills" total={total} offDues={offDues} onKeep={onKeep} onConfirm={onConfirm}
      subtitle={`${bills.map(b => `${b.id} ${b.customer}`).join(' · ')} · ${rupees(total)} paid${offDues ? ` · ${rupees(offDues)} due` : ''}`}
      note={`${who} marked cancelled and all ${items} items go back to stock. You can’t undo this.`} />
  )
}
