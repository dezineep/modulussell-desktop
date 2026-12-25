// Label, field and helper line for the form pages in Settings (Store address, Contact details…): 4px between each.
import type { ReactNode } from 'react'

export default function LabeledField({ label, helper, helperTone = 'muted', large, children }: {
  /** ends in " *" when it must be filled: the star shows in red */
  label: string; /** full-page forms (onboarding) */ large?: boolean; helper?: string; helperTone?: 'muted' | 'success' | 'error'; children: ReactNode
}) {
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-[4px]">
      <label className={`${large ? 'text-body-medium' : 'text-body-small'} font-medium leading-[1.2] tracking-[-0.24px] text-secondary`}>{label.replace(' *', '')}{label.endsWith(' *') && <> <span className="text-danger">*</span></>}</label>
      {children}
      {helper && (
        <p role={helperTone === 'error' ? 'alert' : undefined}
          className={`text-body-small leading-[1.2] tracking-[-0.24px] ${helperTone === 'success' ? 'text-success-650' : helperTone === 'error' ? 'text-danger' : 'text-muted'}`}>
          {helper}
        </p>
      )}
    </div>
  )
}
