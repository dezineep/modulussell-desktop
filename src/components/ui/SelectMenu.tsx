// Dropdown field: the shared SelectField with a small option menu under it.
// Click, Enter or Space opens it (closed, ↑ ↓ move on to the next field); ↑ ↓ move, Enter picks, Esc or a click outside closes only the menu.
// `data-menu` tells useKeys to leave the keys to the open menu, so Esc / Enter never reach the pop-up underneath.
import { useEffect, useRef, useState } from 'react'
import { SelectField } from './Field'

/** a menu opened near the bottom of a scrolling pop-up scrolls up until all of it shows */
const intoView = (el: HTMLElement | null) => el?.scrollIntoView({ block: 'nearest' })

export default function SelectMenu<T extends string>({ value, options, onChange, label, plain, muted, prefix = '', className = 'w-full' }: {
  value: T; options: readonly T[]; onChange: (v: T) => void; label: string; className?: string
  /** ordinary form field: the value in normal text instead of navy */
  plain?: boolean
  /** grey value, like the other fields around it */
  muted?: boolean
  /** shown before every value ("/ Kg") */
  prefix?: string
}) {
  const [open, setOpen] = useState(false)
  const [hi, setHi] = useState(0)
  const box = useRef<HTMLDivElement>(null)
  const field = () => box.current?.querySelector('button')
  const show = () => { setHi(Math.max(0, options.indexOf(value))); setOpen(true) }
  const close = () => { setOpen(false); field()?.focus() }
  const pick = (v: T) => { onChange(v); close() }

  useEffect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false) }
    const onKey = (e: KeyboardEvent) => {
      const d = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0
      if (e.key === 'Tab') return setOpen(false)
      const letter = /^[a-z]$/i.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey
      if (d) setHi(i => (i + d + options.length) % options.length)
      // a letter goes to the next option starting with it
      else if (letter) setHi(i => { const n = options.findIndex((_, j) => options[(i + 1 + j) % options.length].toLowerCase().startsWith(e.key.toLowerCase())); return n < 0 ? i : (i + 1 + n) % options.length })
      else if (e.key === 'Enter' || e.key === ' ') pick(options[hi])
      else if (e.key === 'Escape') close()
      else return
      e.preventDefault(); e.stopImmediatePropagation()
    }
    window.addEventListener('pointerdown', onDown, true)
    window.addEventListener('keydown', onKey, true)
    return () => { window.removeEventListener('pointerdown', onDown, true); window.removeEventListener('keydown', onKey, true) }
  })

  return (
    <div ref={box} role="group" aria-label={label} className={`relative shrink-0 ${className}`}>
      <SelectField muted={muted} value={plain || muted ? prefix + value : <span className="whitespace-nowrap font-medium text-brand">{value}</span>} onClick={() => (open ? setOpen(false) : show())}
        className={open ? 'border-brand!' : ''} />
      {open && (
        <div ref={intoView} data-menu role="listbox" aria-label={label} className="pop-in absolute left-0 top-[calc(100%+4px)] z-30 w-full rounded-[16px] border border-default bg-surface p-[4px] shadow-[0_8px_24px_--alpha(var(--color-black)/12%)]">
          {/* a long list scrolls inside the menu */}
          <div className={`flex max-h-[232px] flex-col overflow-y-auto ${options.length > 7 ? 'slim-scrollbar' : ''}`}>
          {options.map((o, i) => (
            <button key={o} ref={i === hi ? el => el?.scrollIntoView({ block: 'nearest' }) : undefined} type="button" role="option" aria-selected={o === value} onMouseEnter={() => setHi(i)} onClick={() => pick(o)}
              className={`shrink-0 rounded-[12px] px-[8px] py-[8px] text-left text-body-large leading-[1.2] whitespace-nowrap ${i === hi ? 'bg-brand-tint' : ''} ${o === value ? 'font-medium text-brand' : 'text-default'}`}>{prefix}{o}</button>
          ))}
          </div>
        </div>
      )}
    </div>
  )
}
