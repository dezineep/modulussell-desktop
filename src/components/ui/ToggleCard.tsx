// Bordered row with a title / caption and a switch; extra content slides open while it is on (Add expense, Add customer, Add vendor).
import type { ReactNode } from 'react'
import Expand from './Expand'
import { Keys } from './Kbd'
import Toggle from './Toggle'

export default function ToggleCard({ title, sub, on, onChange, keys, children }: {
  title: string; sub: string; on: boolean; onChange: (v: boolean) => void; /** shortcut, beside the title */ keys?: string[]; children?: ReactNode
}) {
  return (
    <div className="bg-surface border border-neutral-240 flex flex-col items-start px-[16px] py-[12px] rounded-[15px] shrink-0 w-full">
      <div className="flex gap-[12px] items-center w-full">
        <div className="flex flex-1 flex-col gap-[2px] items-start leading-[normal] min-w-px whitespace-nowrap">
          <p className="flex items-center gap-[8px] font-medium text-body-medium text-ink">{title}{keys && <Keys k={keys} />}</p>
          <p className="font-normal text-neutral-590 text-body-small">{sub}</p>
        </div>
        <Toggle on={on} onChange={onChange} label={title} />
      </div>
      {children && (
        <Expand open={on}>{children}</Expand>
      )}
    </div>
  )
}
