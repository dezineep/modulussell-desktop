// Products-specific primitives: BUY feature toggle, status tag. (Button/Kbd/Overlay live in src/components/ui.)
import type { ReactNode } from 'react'

export { BuyToggle } from '../../../../components/ui/Toggle'

/** Small rounded status tag (In Stock / Out of Stock / On BUY). */
export function Tag({ children, tone }: { children: ReactNode; tone: 'green' | 'red' | 'buy' }) {
  const c = tone === 'green' ? 'bg-success/10 text-success'
    : tone === 'red' ? 'bg-buy-600/8 text-buy-600' : 'bg-buy/10 text-buy'
  return (
    <div className={`${c} flex items-center justify-center px-[8px] py-[4px] rounded-[33px] shrink-0`}>
      <p className="font-medium leading-[1.1] text-caption tracking-[-0.2px] whitespace-nowrap">{children}</p>
    </div>
  )
}
