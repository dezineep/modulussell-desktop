// Customers chips: type (Individual / Business, lavender) and the "Potential" tag (green). Figma pill: px8 py4 r25, 14px icon.
import { StatusPill } from '../orders/OrdersViews'
import { IMG, firstName, type BuysOn, type Customer, type CustomerType } from './data'

/** Where a customer buys: a BUY chip, an Offline chip, or both. */
export const BuysOnChips = ({ on }: { on: BuysOn[] }) => (
  <span className="flex items-center gap-[4px] text-body-small font-medium leading-[16px]">
    {on.map(o => <span key={o} className={`whitespace-nowrap rounded-[37px] px-[8px] py-[4px] ${o === 'BUY' ? 'bg-buy/10 text-buy' : 'bg-neutral-100 text-neutral-700'}`}>{o}</span>)}
    {!on.length && <span className="text-placeholder">—</span>}
  </span>
)

export const TypeChip = ({ type }: { type: CustomerType }) => (
  <StatusPill icon={type === 'Business' ? IMG.business : IMG.individual} label={type} tone="px-[8px] py-[4px] bg-brand-soft text-brand" />
)

export const PotentialChip = () => (
  <StatusPill icon={IMG.potential} label="Potential" tone="px-[8px] py-[4px] bg-success-420/10 text-success" />
)

/** the toast after a reminder */
export const reminderSent = (l: Customer[]) => `WhatsApp reminder sent to ${l.length === 1 ? firstName(l[0].name) : `${l.length} customers`}`
