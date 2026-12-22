// Selling price with the MRP cut: "₹56 ~~₹58~~ 3% OFF". Used by New Order, the bill, and the scanner.
// `stack`: MRP and discount sit on a second line under the price (list columns, photo tiles).
import type { PriceView } from '../../data/pricing'

export default function Price({ price, was, off, stack, className = '' }: PriceView & { stack?: 'left' | 'right'; className?: string }) {
  const cut = (was || off) && (
    <span className="flex items-center gap-[4px] whitespace-nowrap text-[12px] leading-[15px]">
      {was && <span className="font-normal text-[#8c8c8c] line-through">{was}</span>}
      {off && <span className={stack ? 'font-medium text-[#1e8e3e]' : 'rounded-[33px] bg-[rgba(1,174,15,0.1)] px-[8px] py-[4px] font-medium leading-[14px] text-[#01ae0f]'}>{off}</span>}
    </span>
  )
  return (
    <span className={`flex shrink-0 ${stack ? `flex-col ${stack === 'right' ? 'items-end' : 'items-start'}` : 'items-center gap-[4px]'}`}>
      <span className={`whitespace-nowrap ${className}`}>{price}</span>
      {cut}
    </span>
  )
}
