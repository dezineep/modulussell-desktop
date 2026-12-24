// Reusable bordered card for optional sections inside creation/edit modals (Address, Tags, GST & PAN, Credit).
import type { ReactNode } from 'react'

export default function OptionalSectionCard({
  title,
  hint,
  onRemove,
  children,
}: {
  title: string
  hint?: string
  onRemove: () => void
  children: ReactNode
}) {
  return (
    <div className="row-in border border-[#e4e4e4] rounded-[16px] p-[16px] flex flex-col gap-[12px] w-full bg-white">
      <div className="flex items-center justify-between gap-[12px] w-full">
        <p className="font-medium text-[14px] text-[#111] leading-[1.2]">{title}</p>
        <button
          type="button"
          data-remove
          onClick={onRemove}
          className="press bg-[#261f8e12] hover:bg-[#261f8e1f] text-[#261f8e] flex items-center gap-[4px] px-[10px] py-[4px] rounded-full text-[12px] font-medium transition-colors cursor-pointer"
        >
          <img alt="" src="/figma/cust-remove.svg" className="block size-[12px]" />
          Remove
        </button>
      </div>
      {children}
      {hint && <p className="font-normal text-[12px] text-[#737373] leading-[1.3]">{hint}</p>}
    </div>
  )
}
