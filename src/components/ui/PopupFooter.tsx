// Pop-up footer: 1px #E4E4E4 divider, then keyboard hints (left) and an actions slot (right).
// Figma: Separator LINE (0 layout height, 1px stroke) + Footer row (gap 16, divider→row gap 24, actions gap 8).
// Hints wrap to a second line rather than run under the buttons.
import type { ReactNode } from 'react'
import { KbdHint } from './Kbd'

export type FooterHint = { k?: ReactNode | ReactNode[]; icon?: string; label: ReactNode }

type PopupFooterProps = {
  hints: FooterHint[]
  /** right-hand PG/Buttons */
  actions?: ReactNode
  /** hide the top divider (e.g. 03c checkout where the hints sit under the body) */
  divider?: boolean
  className?: string
}

export default function PopupFooter({ hints, actions, divider = true, className = '' }: PopupFooterProps) {
  return (
    <div className={`flex flex-col gap-[24px] w-full ${className}`}>
      {divider && <div className="relative h-0 w-full"><div className="absolute inset-x-0 top-[-1px] h-px bg-[#e4e4e4]" /></div>}
      <div className="flex gap-[16px] items-center w-full">
        <div data-kbd className="flex flex-[1_0_0] flex-wrap gap-x-[16px] gap-y-[8px] items-center min-w-px py-[2px]">
          {hints.map((h, i) => <KbdHint key={i} {...h} />)}
        </div>
        {actions && <div className="flex gap-[8px] items-center shrink-0">{actions}</div>}
      </div>
    </div>
  )
}
