// Products-specific primitives: BUY feature toggle, status tag. (Button/Kbd/Overlay live in src/components/ui.)
import type { ReactNode } from 'react'

export { BuyToggle } from '../../../../components/ui/Toggle'

/** Small rounded status tag (In Stock / Out of Stock / On BUY). */
export function Tag({ children, tone }: { children: ReactNode; tone: 'green' | 'red' | 'buy' }) {
  const c = tone === 'green' ? 'bg-[rgba(1,174,15,0.1)] text-[#01ae0f]'
    : tone === 'red' ? 'bg-[rgba(165,34,38,0.08)] text-[#a52226]' : 'bg-buy/10 text-buy'
  return (
    <div className={`${c} flex items-center justify-center px-[8px] py-[4px] rounded-[33px] shrink-0`}>
      <p className="font-medium leading-[1.1] text-[10px] tracking-[-0.2px] whitespace-nowrap">{children}</p>
    </div>
  )
}
