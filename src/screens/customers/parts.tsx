// Customers chips: type (Individual / Business, lavender) and the "Potential" tag (green). Figma pill: px8 py4 r25, 14px icon.
import { StatusPill } from '../orders/OrdersViews'
import { IMG, type BuysOn, type CustomerType } from './data'

/** Where a customer buys: a BUY chip, an Offline chip, or both. */
export const BuysOnChips = ({ on }: { on: BuysOn[] }) => (
  <span className="flex items-center gap-[4px] text-[12px] font-medium leading-[16px]">
    {on.map(o => <span key={o} className={`whitespace-nowrap rounded-[37px] px-[8px] py-[4px] ${o === 'BUY' ? 'bg-buy/10 text-buy' : 'bg-[#f1f1f1] text-[#5f5f5f]'}`}>{o}</span>)}
    {!on.length && <span className="text-[#8c8c8c]">—</span>}
  </span>
)

export const TypeChip = ({ type }: { type: CustomerType }) => (
  <StatusPill icon={type === 'Business' ? IMG.business : IMG.individual} label={type} tone="px-[8px] py-[4px] bg-[#eae9f4] text-[#261f8e]" />
)

export const PotentialChip = () => (
  <StatusPill icon={IMG.potential} label="Potential" tone="px-[8px] py-[4px] bg-[rgba(0,189,16,0.1)] text-[#01ae0f]" />
)
