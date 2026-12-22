// Dropdown field: the shared SelectField with a small option menu under it.
// Click, Enter or Space opens it (closed, ↑ ↓ move on to the next field); ↑ ↓ move, Enter picks, Esc or a click outside closes only the menu.
// `data-menu` tells useKeys to leave the keys to the open menu, so Esc / Enter never reach the pop-up underneath.
import { useEffect, useRef, useState } from 'react'
import { SelectField } from './Field'

export default function SelectMenu<T extends string>({ value, options, onChange, label, plain, className = 'w-full' }: {
  value: T; options: readonly T[]; onChange: (v: T) => void; label: string; className?: string
  /** ordinary form field: the value in normal text instead of navy */
  plain?: boolean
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
      if (d) setHi(i => (i + d + options.length) % options.length)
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
      <SelectField value={plain ? value : <span className="whitespace-nowrap font-medium text-[#261f8e]">{value}</span>} onClick={() => (open ? setOpen(false) : show())}
        className={open ? 'border-[#261f8e]!' : ''} />
      {open && (
        <div data-menu role="listbox" aria-label={label} className="pop-in absolute left-0 top-[calc(100%+4px)] z-30 flex w-full flex-col rounded-[16px] border border-[#e4e4e4] bg-white p-[4px] shadow-[0_8px_24px_rgba(0,0,0,0.12)]">
          {options.map((o, i) => (
            <button key={o} type="button" role="option" aria-selected={o === value} onMouseEnter={() => setHi(i)} onClick={() => pick(o)}
              className={`rounded-[12px] px-[8px] py-[8px] text-left text-[16px] leading-[1.2] whitespace-nowrap ${i === hi ? 'bg-[#eeedfb]' : ''} ${o === value ? 'font-medium text-[#261f8e]' : 'text-[#2b2b2b]'}`}>{o}</button>
          ))}
        </div>
      )}
    </div>
  )
}
