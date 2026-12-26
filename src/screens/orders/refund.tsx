// Shared by 06f Cancel bills, 06l Cancel this order, 06k Return items and the 06h Edit order refund:
// section label, reason chips, the "Refund ₹X by" UPI / Cash picker.
import type { ReactNode } from 'react'
import { Radio } from '../newbill/parts'
import { Keys } from '../../components/ui/Kbd'
import { ICON } from './assets'
import { useSettingsState } from '../settings/settingsState'
import { inr } from '../newbill/payments'
import DottedLine from '../../components/ui/DottedLine'

export type RefundBy = 'upi' | 'cash'
export const REFUND_BY: { id: RefundBy; icon: string; title: string; detail: (amt: string) => string }[] = [
  { id: 'upi', icon: ICON.qr, title: 'UPI', detail: () => 'Send from your UPI app, then mark refunded' },
  { id: 'cash', icon: ICON.cash, title: 'Cash', detail: amt => `Give ${amt} from the counter` },
]
export const refundName = (m: RefundBy): 'UPI' | 'Cash' => (m === 'upi' ? 'UPI' : 'Cash')

/** Section label row: black 12 Medium title (+ the keys that change it) and a grey hint on the right. */
export function SectionLabel({ title, hint, keys }: { title: ReactNode; hint: ReactNode; keys?: string[] }) {
  return (
    <div className="flex gap-[8px] items-center leading-[normal] text-body-small w-full">
      <p className="flex flex-[1_0_0] items-center gap-[8px] font-medium min-w-px text-ink">{title}{keys && <Keys k={keys} />}</p>
      <p className="font-normal shrink-0 text-neutral-470 whitespace-nowrap">{hint}</p>
    </div>
  )
}

export function ReasonChips({ reasons, value, onChange }: { reasons: string[]; value: string; onChange: (r: string) => void }) {
  return (
    <div className="flex flex-wrap gap-[8px_4px] w-full">
      {reasons.map(r => (
        <button key={r} type="button" onClick={() => onChange(r)}
          className={`press flex items-center justify-center rounded-[30px] shrink-0 border px-[12px] py-[8px] font-medium leading-[1.2] text-body-medium tracking-[-0.28px] whitespace-nowrap ${r === value
            ? 'border-transparent bg-brand/10 text-brand'
            : 'bg-surface border-default text-label'}`}>
          {r}
        </button>
      ))}
    </div>
  )
}

/** "Refund ₹X by": UPI ID or cash, one card with a dashed divider. */
export function RefundPicker({ amount, value, onChange, keys }: { amount: string; value: RefundBy; onChange: (m: RefundBy) => void; keys?: string[] }) {
  const { upiId } = useSettingsState().storeDetails
  return (
    <div className="flex flex-col gap-[4px] w-full">
      <SectionLabel title={`Refund ${amount} by`} hint="You pay · Sell records it" keys={keys} />
      <div role="radiogroup" className="bg-surface border border-default flex flex-col gap-[16px] p-[16px] rounded-[20px] w-full">
        {REFUND_BY.map((m, i) => (
          <div key={m.id} className="contents">
            {i > 0 && <DottedLine />}
            <button type="button" role="radio" aria-checked={value === m.id} onClick={() => onChange(m.id)} className="flex items-center justify-between w-full">
              <span className="flex flex-[1_0_0] gap-[8px] items-center min-w-px text-left">
                <img alt="" className="block size-[32px] shrink-0" src={m.icon} />
                <span className="flex flex-col gap-[4px] leading-[normal] whitespace-nowrap">
                  <span className="font-medium text-neutral-760 text-body-medium">{m.id === 'upi' && upiId ? `UPI · ${upiId}` : m.title}</span>
                  <span className="font-normal text-neutral-470 text-caption">{m.detail(amount)}</span>
                </span>
              </span>
              <Radio on={value === m.id} />
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}

/** what comes back is first taken off what the customer still owes on that bill */
export const OffDues = ({ amount }: { amount: number }) => <p className="w-full rounded-[16px] bg-brand/5 p-[8px] text-body-small leading-[1.4] text-brand">{inr(amount)} comes off their dues. No money to give back for it.</p>

/** ← → step through a list (wraps): reason chips, refund rows. */
export const cycle = <T,>(list: T[], v: T, d: number) => list[(list.indexOf(v) + d + list.length) % list.length]
