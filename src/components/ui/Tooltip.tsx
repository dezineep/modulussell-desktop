/** @jsxImportSource react */ // the text comes from the page, already in the app's language
// One tooltip for the whole app, in place of the browser's own. Any element with a `title` gets it: nothing else to add.
// A shortcut at the end of the title, "Calculator (C)" or "New bill · B", is drawn as key caps.
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import Kbd from './Kbd'

const DELAY = 400, WARM = 300 // ms. Moving on to the next button within WARM shows its tooltip at once
const GAP = 8
const KEY = /^(?:[A-Z0-9/?+←→↑↓⌘⌥]|Alt|Ctrl|Shift|Esc|Space|Enter|Tab|Del|Backspace|Home|End|PgUp|PgDn)$/

type Tip = { label: string; keys: string[]; el: HTMLElement; x: number }

function read(title: string): Pick<Tip, 'label' | 'keys'> {
  const [, label, a, b] = title.match(/^(.+?)\s*(?:\(([^()]+)\)|·\s*([^·]+))$/) ?? []
  const keys = (a ?? b)?.trim().split(' ')
  return keys?.every(k => KEY.test(k)) ? { label, keys } : { label: title, keys: [] }
}

/** The text is already on the element in full, so a tooltip would only repeat it. */
const saysItself = (el: HTMLElement, title: string) =>
  el.innerText.trim() === title && el.scrollWidth <= el.clientWidth && el.scrollHeight <= el.clientHeight + 1

export default function Tooltip() {
  const [tip, setTip] = useState<Tip | null>(null)
  const box = useRef<HTMLDivElement>(null)
  const [at, setAt] = useState<{ left: number; top: number } | null>(null)

  useEffect(() => {
    // The browser shows its own box for any `title` under the mouse, so they are lifted off while the mouse is there
    let held: [HTMLElement, string][] = []
    let timer = 0, closed = 0, open = false, byTab = false
    const hide = () => { clearTimeout(timer); if (open) closed = Date.now(); open = false; setTip(null) }
    const show = (el: HTMLElement, title: string, x: number) => {
      open = true
      if (!saysItself(el, title)) setTip({ ...read(title), el, x })
    }
    const renamed = new MutationObserver(list => {
      for (const { target } of list) {
        const el = target as HTMLElement, title = el.title, i = held.findIndex(h => h[0] === el)
        if (!title || i < 0) continue // our own lifting off
        held[i][1] = title
        el.removeAttribute('title')
        if (open && i === 0) setTip(t => t && { ...t, ...read(title) })
      }
    })
    const letGo = () => { renamed.disconnect(); for (const [el, title] of held) if (!el.title) el.title = title; held = [] }
    const enter = (from: EventTarget | null, x: number | null) => {
      const el = from instanceof Element ? from.closest<HTMLElement>('[title]:not(iframe)') : null
      const inside = held[0] && from instanceof Node && held[0][0].contains(from)
      if (inside && (!el || !held[0][0].contains(el))) return
      hide(); letGo()
      if (!el) return
      for (let e: HTMLElement | null = el; e; e = e.parentElement) if (e.title) { held.push([e, e.title]); e.removeAttribute('title') }
      for (const [e] of held) renamed.observe(e, { attributeFilter: ['title'] })
      const box = el.getBoundingClientRect(), wide = box.width > 320 && x != null
      timer = window.setTimeout(() => held[0] && show(el, held[0][1], wide ? x : box.left + box.width / 2), Date.now() - closed < WARM ? 0 : DELAY)
    }
    const over = (e: PointerEvent) => { if (e.pointerType === 'mouse') enter(e.target, e.clientX) }
    const out = (e: PointerEvent) => { if (!e.relatedTarget) { hide(); letGo() } }
    const press = () => { hide(); closed = 0; byTab = false }
    const key = (e: KeyboardEvent) => { press(); byTab = e.key === 'Tab' }
    const focus = (e: FocusEvent) => { if (byTab) enter(e.target, null) }
    const on: [string, (e: never) => void][] = [['pointerover', over], ['pointerout', out], ['pointerdown', press], ['keydown', key], ['focusin', focus], ['scroll', hide], ['wheel', hide]]
    for (const [n, f] of on) document.addEventListener(n, f as EventListener, { capture: true, passive: true })
    window.addEventListener('blur', press)
    return () => { for (const [n, f] of on) document.removeEventListener(n, f as EventListener, true); window.removeEventListener('blur', press); hide(); letGo() }
  }, [])

  // below the element, or above it near the bottom; beside it in the narrow sidebar, where below is the next icon
  useLayoutEffect(() => {
    if (!tip || !box.current) return setAt(null)
    const r = tip.el.getBoundingClientRect(), { offsetWidth: w, offsetHeight: h } = box.current
    const clamp = (v: number, max: number) => Math.max(GAP, Math.min(v, max - GAP))
    if (r.right < 100) return setAt({ left: r.right + GAP, top: clamp(r.top + (r.height - h) / 2, innerHeight - h) })
    const below = r.bottom + GAP
    setAt({ left: clamp(tip.x - w / 2, innerWidth - w), top: below + h + GAP > innerHeight ? Math.max(GAP, r.top - GAP - h) : below })
  }, [tip])

  if (!tip) return null
  return createPortal(
    <div ref={box} role="tooltip" data-keep-kbd style={at ?? { left: 0, top: 0, visibility: 'hidden' }}
      className="fade-in pointer-events-none fixed z-[300] flex max-w-[320px] items-center gap-[8px] rounded-[10px] border border-default bg-surface px-[16px] py-[8px] shadow-[0px_2px_8px_0px_--alpha(var(--color-black)/16%)]">
      <span className="min-w-0 text-body-small-plus font-medium leading-[18px] break-words whitespace-pre-line text-primary">{tip.label}</span>
      {tip.keys.length > 0 && <span className="flex shrink-0 gap-[4px]">{tip.keys.map(k => <Kbd key={k}>{k}</Kbd>)}</span>}
    </div>, document.body)
}
