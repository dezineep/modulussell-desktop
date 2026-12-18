// Customers chips: type (Individual / Business, lavender) and the "Potential" tag (green). Figma pill: px8 py4 r25, 14px icon.
import { StatusPill } from '../orders/OrdersViews'
import { IMG, type CustomerType } from './data'

export const TypeChip = ({ type }: { type: CustomerType }) => (
  <StatusPill icon={type === 'Business' ? IMG.business : IMG.individual} label={type} tone="px-[8px] py-[4px] bg-[#eae9f4] text-[#261f8e]" />
)

export const PotentialChip = () => (
  <StatusPill icon={IMG.potential} label="Potential" tone="px-[8px] py-[4px] bg-[rgba(0,189,16,0.1)] text-[#01ae0f]" />
)
