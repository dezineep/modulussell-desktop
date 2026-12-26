// Pop-up footer: 1px #E4E4E4 divider, then keyboard hints (left) and an actions slot (right).
// Figma: Separator LINE (0 layout height, 1px stroke) + Footer row (gap 16, divider→row gap 24, actions gap 8).
// Hints stay on one line, level with the buttons: only the ones that fit are shown (like HintRow under a table).
import { Children, Fragment, cloneElement, isValidElement, type ReactElement, type ReactNode } from 'react'
import Button, { SheetButtons } from './Button'
import { KBD_ENTER, KbdHint } from './Kbd'

export type FooterHint = { k?: ReactNode | ReactNode[]; icon?: string; label: ReactNode }

type PopupFooterProps = {
  hints: FooterHint[]
  /** left-hand buttons, in place of the hints' empty space (All items: Add items, Scan & add) */
  left?: ReactNode
  /** right-hand PG/Buttons */
  actions?: ReactNode
  /** hide the top divider (e.g. 03c checkout where the hints sit under the body) */
  divider?: boolean
  className?: string
}

/** A hint's keys as text: "Esc", "Ctrl Enter" (the ↵ icon reads as Enter). */
const hintKeys = (h: FooterHint) => {
  const k = h.k == null ? [] : Array.isArray(h.k) ? h.k : [h.k]
  if (!k.every(x => typeof x === 'string')) return null
  return [...(k as string[]), ...(h.icon === KBD_ENTER ? ['Enter'] : [])].join(' ') || null
}

/** A footer button whose text starts with a hint's label takes that shortcut as caps inside it, and the hint is dropped.
 *  Esc is already on the pop-up's × (or the page's back button), so it is never shown a second time. */
export function keysIntoButtons(allHints: FooterHint[], actions: ReactNode) {
  const hints = allHints.filter(h => hintKeys(h) !== 'Esc')
  const used = new Set<FooterHint>()
  const walk = (n: ReactNode): ReactNode => Children.map(n, c => {
    if (!isValidElement(c)) return c
    const el = c as ReactElement<{ children?: ReactNode; keys?: string }>
    if (el.type === Fragment) return <>{walk(el.props.children)}</>
    const keyable = el.type === Button || (el.type as { keyable?: boolean }).keyable // Button, or a wrapper that passes `keys` on
    if (!keyable || el.props.keys || typeof el.props.children !== 'string') return c
    const text = el.props.children
    const h = hints.find(x => !used.has(x) && typeof x.label === 'string' && text.startsWith(x.label) && hintKeys(x))
    if (!h) return c
    used.add(h)
    return cloneElement(el, { keys: hintKeys(h)! })
  })
  const out = walk(actions)
  return { actions: out, hints: hints.filter(h => !used.has(h)) }
}

export default function PopupFooter({ hints: allHints, actions: rawActions, left, divider = true, className = '' }: PopupFooterProps) {
  const { hints, actions } = keysIntoButtons(allHints, rawActions)
  return (
    <div className={`flex flex-col gap-[24px] w-full ${className}`}>
      {divider && <div className="relative h-0 w-full"><div className="absolute inset-x-0 top-[-1px] h-px bg-neutral-200" /></div>}
      <div className="flex gap-[16px] items-center w-full">
        {left && <div className="flex shrink-0 gap-[8px] self-stretch">{left}</div>}
        {hints.length > 0 && <div data-kbd className="flex h-[28px] flex-[1_0_0] flex-wrap gap-x-[16px] gap-y-[8px] items-center min-w-px overflow-hidden py-[2px]">
          {hints.map((h, i) => <KbdHint key={i} {...h} />)}
        </div>}
        {hints.length === 0 && <div className="flex-[1_0_0]" />}
        {actions && <div className="ml-auto flex gap-[8px] items-center shrink-0"><SheetButtons>{actions}</SheetButtons></div>}
      </div>
    </div>
  )
}
