/** @jsxImportSource react */ // key names stay as printed on the keyboard
// Web/Kbd key cap (Figma 3118:19733). Text ("Esc", "Ctrl", "P"), an icon, or both (Ctrl + ↵ icon).
import type { ReactNode } from 'react'
import { macKeys } from '../platform'
import { tr } from '../../i18n/i18n'

/** pg-icon "enter / return" glyph used inside key caps. */
export const KBD_ENTER = "/figma/40466e2c-09e7-4133-a783-02909df5acf6.svg"

type KbdProps = {
  /** key label, e.g. "Esc" */
  children?: ReactNode
  /** icon src (e.g. KBD_ENTER), rendered 11×11 after the label */
  icon?: string
  className?: string
}

// ⌘ / ⌥ and the arrows ← → ↑ ↓ are hard to read at 10px in the brand font (arrows looked like dashes): drawn 12px in the system font
const MAC_GLYPH = /^[⌘⌥←→↑↓]$/

export default function Kbd({ children: kids, icon: ic, className = '' }: KbdProps) {
  // the ↵ glyph read as unclear, so the Enter key is spelled out: alone it becomes "Enter", after a key (Ctrl) it is its own cap
  if (ic === KBD_ENTER) {
    if (kids == null) return <Kbd className={className}>Enter</Kbd>
    return <><Kbd className={className}>{kids}</Kbd><Kbd className={className}>Enter</Kbd></>
  }
  const children = kids, icon = ic
  const label = typeof children === 'string' ? macKeys(children) : children
  return (
    <span data-kbd className={`bg-surface border border-subtle flex gap-[2px] items-center justify-center min-w-[20px] px-[6px] py-[4px] rounded-[28px] shrink-0 ${className}`}>
      {children != null && <span className={`font-medium leading-[11px] text-neutral-700 whitespace-nowrap ${typeof label === 'string' && MAC_GLYPH.test(label) ? 'font-[system-ui] text-body-small' : 'text-caption'}`}>{label}</span>}
      {icon && <img alt="" className="block size-[11px]" src={icon} />}
    </span>
  )
}

/** Kbd + grey label pair, as used in footers ("Esc Back to items"). `k` may list several keys ("Alt", "H"). */
/** Key caps + label. With onClick it is also a button for mouse users; the -4px margin keeps it the same size in the row. */
export function KbdHint({ k, icon, label, onClick, disabled }: {
  k?: ReactNode | ReactNode[]; icon?: string; label: ReactNode; onClick?: () => void; disabled?: boolean
}) {
  const keys = Array.isArray(k) ? k : k == null && !icon ? [] : [k]
  const body = (
    <>
      {keys.map((x, i) => <Kbd key={i} icon={i === keys.length - 1 ? icon : undefined}>{x}</Kbd>)}
      <span className="font-normal leading-[16px] text-slate-540 text-body-small-plus whitespace-nowrap">{typeof label === 'string' ? tr(label) : label}</span>
    </>
  )
  if (!onClick) return <span data-kbd className="flex gap-[4px] items-center shrink-0">{body}</span>
  return (
    <button type="button" onClick={onClick} disabled={disabled}
      className="press -m-[4px] flex shrink-0 items-center gap-[4px] rounded-[8px] p-[4px] enabled:cursor-pointer enabled:hover:bg-brand/4 disabled:opacity-50">
      {body}
    </button>
  )
}

/** Several key caps in a row, gap 4 ("Alt" "X"). */
export function Keys({ k }: { k: string | string[] }) {
  return <span data-kbd className="flex shrink-0 gap-[4px]">{(Array.isArray(k) ? k : [k]).map(x => <Kbd key={x}>{x}</Kbd>)}</span>
}

/** Key caps on a navy CTA (New Order, Add product, New Customer): white 20% fill + white text. `k` like "Alt N". */
export function NavyKeys({ k }: { k: string }) {
  return (
    <span data-kbd className="flex gap-[4px] shrink-0">
      {macKeys(k).split(' ').map(x => (
        <span key={x} className="flex items-center justify-center min-w-[20px] px-[6px] py-[4px] rounded-[28px] bg-white/20 font-medium leading-[11px] text-inverse text-caption tracking-normal whitespace-nowrap">
          {x === '+' ? <PlusIcon /> : x}
        </span>
      ))}
    </span>
  )
}

/** Hugeicons add-01 (stroke 2, currentColor): the "+" key reads far clearer than a 10px text plus. */
function PlusIcon() {
  return (
    <svg aria-label="+" className="block size-[11px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 4V20M20 12H4" />
    </svg>
  )
}

/** The key hints below a table: one line, with only the hints that fit on it. */
export const HintRow = ({ children }: { children: ReactNode }) => (
  <div data-kbd className="flex h-[28px] min-w-0 flex-1 flex-wrap items-center justify-end gap-x-[16px] gap-y-[8px] overflow-hidden py-[2px]">{children}</div>
)
