// Label, field and helper line for the form pages in Settings (Store address, Contact details…): 4px between each.
import type { ReactNode } from 'react'

export default function LabeledField({ label, helper, helperTone = 'muted', children }: {
  label: string; helper?: string; helperTone?: 'muted' | 'success' | 'error'; children: ReactNode
}) {
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-[4px]">
      <label className="text-[12px] font-medium leading-[1.2] tracking-[-0.24px] text-[#646464]">{label}</label>
      {children}
      {helper && (
        <p role={helperTone === 'error' ? 'alert' : undefined}
          className={`text-[12px] leading-[1.2] tracking-[-0.24px] ${helperTone === 'success' ? 'text-[#008e2f]' : helperTone === 'error' ? 'text-[#e20013]' : 'text-[#8a8989]'}`}>
          {helper}
        </p>
      )}
    </div>
  )
}
