// Selling price with the MRP cut: "₹56 ~~₹58~~ 3% OFF". Used by New Order, the bill, and the scanner.
// `stack`: MRP and discount sit on a second line under the price (list columns, photo tiles).
import type { ReactNode } from 'react'
import type { PriceView } from '../../data/pricing'

/** A bill line's price with a small pencil: a click changes it for this bill. The click area is larger than the text. */
export const EditPrice = ({ onEdit, children }: { onEdit: () => void; children: ReactNode }) => (
  <button type="button" title="Edit price (E)" onClick={onEdit} className="press relative flex shrink-0 items-center gap-[4px] whitespace-nowrap after:absolute after:-inset-[8px] hover:text-brand">
    {children}<img alt="" className="block size-[12px]" src="/figma/opt-edit.svg" />
  </button>
)

export default function Price({ price, was, off, stack, className = '', onEdit }: PriceView & { stack?: 'left' | 'right'; className?: string; onEdit?: () => void }) {
  const cut = (was || off) && (
    <span className="flex items-center gap-[4px] whitespace-nowrap text-body-small leading-[15px]">
      {was && <span className="font-normal text-placeholder line-through">{was}</span>}
      {off && <span className={stack ? 'font-medium text-success-640' : 'rounded-[33px] bg-success/10 px-[8px] py-[4px] font-medium leading-[14px] text-success'}>{off}</span>}
    </span>
  )
  const text = <span className={`whitespace-nowrap ${className}`}>{price}</span>
  return (
    <span className={`flex shrink-0 ${stack ? `flex-col ${stack === 'right' ? 'items-end' : 'items-start'}` : 'items-center gap-[4px]'}`}>
      {onEdit ? <EditPrice onEdit={onEdit}>{text}</EditPrice> : text}
      {cut}
    </span>
  )
}
