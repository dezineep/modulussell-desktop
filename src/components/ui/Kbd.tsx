// Web/Kbd key cap (Figma 3118:19733). Text ("Esc", "Ctrl", "P"), an icon, or both (Ctrl + ↵ icon).
import type { ReactNode } from 'react'

/** pg-icon "enter / return" glyph used inside key caps. */
export const KBD_ENTER = "/figma/40466e2c-09e7-4133-a783-02909df5acf6.svg"

export type KbdProps = {
  /** key label, e.g. "Esc" */
  children?: ReactNode
  /** icon src (e.g. KBD_ENTER), rendered 11×11 after the label */
  icon?: string
  className?: string
}

export default function Kbd({ children, icon, className = '' }: KbdProps) {
  return (
    <span className={`bg-white border border-[#ececec] flex gap-[2px] items-center justify-center min-w-[20px] px-[6px] py-[4px] rounded-[28px] shrink-0 ${className}`}>
      {children != null && <span className="font-medium leading-[11px] text-[#5f5f5f] text-[10px] whitespace-nowrap">{children}</span>}
      {icon && <img alt="" className="block size-[11px]" src={icon} />}
    </span>
  )
}

/** Kbd + grey label pair, as used in pop-up footers ("Esc Back to items"). */
export function KbdHint({ k, icon, label }: { k?: ReactNode; icon?: string; label: ReactNode }) {
  return (
    <span className="flex gap-[6px] items-center shrink-0">
      <Kbd icon={icon}>{k}</Kbd>
      <span className="font-normal leading-[normal] text-[#8b8b8b] text-[12px] whitespace-nowrap">{label}</span>
    </span>
  )
}
