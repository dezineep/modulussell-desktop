// Products-specific primitives: multi-key hint, BUY feature toggle, status tag. (Button/Kbd/Overlay live in src/components/ui.)
import type { ReactNode } from 'react'
import Kbd from '../../../../components/ui/Kbd'


/** Keyboard hint with one or more keys (e.g. ↑ ↓ Move). Single-key hints can use the shared KbdHint. */
export function KbdHint({ keys, label }: { keys: { text?: string; icon?: string }[]; label: string }) {
  return (
    <div className="flex gap-[6px] items-center shrink-0">
      <div className="flex gap-[2px] items-center">{keys.map((k, i) => <Kbd key={i} icon={k.icon}>{k.text}</Kbd>)}</div>
      <p className="leading-[normal] font-normal text-[#8b8b8b] text-[12px] whitespace-nowrap">{label}</p>
    </div>
  )
}

export { BuyToggle } from '../../../../components/ui/Toggle'

/** Small rounded status tag (In Stock / Out of Stock / On BUY). */
export function Tag({ children, tone }: { children: ReactNode; tone: 'green' | 'red' | 'buy' }) {
  const c = tone === 'green' ? 'bg-[rgba(1,174,15,0.1)] text-[#01ae0f]'
    : tone === 'red' ? 'bg-[rgba(165,34,38,0.08)] text-[#a52226]' : 'bg-[rgba(165,34,38,0.1)] text-[#a52226]'
  return (
    <div className={`${c} flex items-center justify-center px-[8px] py-[4px] rounded-[33px] shrink-0`}>
      <p className="font-medium leading-[1.1] text-[10px] tracking-[-0.2px] whitespace-nowrap">{children}</p>
    </div>
  )
}
