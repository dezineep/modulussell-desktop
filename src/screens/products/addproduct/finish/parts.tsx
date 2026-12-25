// Small pieces shared by the finish tabs (More details, BUY settings, Product added).
import type { ReactNode } from 'react'

/** Dotted row divider: #E4E4E4, dash 8 / gap 8 (house rule; Figma "Line"). */
export function DashedLine({ className = '' }: { className?: string }) {
  return (
    <div aria-hidden className={`h-[1px] w-full shrink-0 ${className}`}
      style={{ backgroundImage: 'linear-gradient(to right, var(--border-color-default) 50%, transparent 50%)', backgroundSize: '16px 1px', backgroundRepeat: 'repeat-x' }} />
  )
}

/** Grey helper line under a field (12px #8a8989). */
export function Helper({ children }: { children: ReactNode }) {
  return <p className="font-normal leading-[1.2] text-muted text-body-small">{children}</p>
}
