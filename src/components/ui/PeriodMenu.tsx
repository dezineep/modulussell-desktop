// The one period chip ("Today ⌄", "This month ⌄") used on cards: white pill, #e4e4e4 border, chevron. SortMenu is built on it.
// Click (or Enter / Space / ↓ when focused) opens a small menu under it; ↑ ↓ move, Enter picks, Esc or a click outside closes.
// Esc here never closes the pop-up underneath.
import { useEffect, useRef, useState, type ReactNode } from 'react'

const DOWN = '/figma/7905ddf2-c59d-427c-9c6e-8eedd8e72f12.svg'

export default function PeriodMenu<T extends string>({ value, options, onChange, names, trigger }: {
  value: T; options: readonly T[]; onChange: (v: T) => void
  /** what each option is called, when it is not its own name */ names?: Record<T, string>
  /** shown above a list instead of the white pill; once picked, the arrow keys belong to that list */ trigger?: ReactNode
}) {
  const [open, setOpen] = useState(false)
  const [hi, setHi] = useState(0)
  const box = useRef<HTMLDivElement>(null)
  const chip = useRef<HTMLButtonElement>(null)

  const nameOf = (o: T) => names?.[o] ?? o
  const show = () => { setHi(Math.max(0, options.indexOf(value))); setOpen(true) }
  const close = () => { setOpen(false); if (trigger) chip.current?.blur(); else chip.current?.focus() }
  const pick = (v: T) => { onChange(v); close() }

  useEffect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false) }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); close(); return }
      const d = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0
      if (d) { e.preventDefault(); e.stopImmediatePropagation(); setHi(i => (i + d + options.length) % options.length); return }
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopImmediatePropagation(); pick(options[hi]) }
    }
    window.addEventListener('pointerdown', onDown, true)
    window.addEventListener('keydown', onKey, true)
    return () => { window.removeEventListener('pointerdown', onDown, true); window.removeEventListener('keydown', onKey, true) }
  })

  return (
    <div ref={box} className="relative shrink-0">
      <button ref={chip} type="button" aria-haspopup="listbox" aria-expanded={open}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={e => { if (!open && !trigger && e.key === 'ArrowDown') { e.preventDefault(); show() } }}
        className={`press flex gap-[4px] items-center ${trigger ? '' : `bg-surface border border-solid overflow-clip pl-[12px] pr-[8px] py-[4px] rounded-[999px] transition-colors ${open ? 'border-brand' : 'border-default hover:bg-neutral-25'}`}`}>
        {trigger ?? <>
          <span key={value} className="fade-in font-normal leading-[16px] text-neutral-700 text-body-small whitespace-nowrap">{nameOf(value)}</span>
          <img alt="" className={`block size-[14px] transition-transform duration-200 ${open ? 'rotate-180' : ''}`} src={DOWN} />
        </>}
      </button>
      {open && (
        <div role="listbox" data-menu className="absolute top-[calc(100%+4px)] z-30 flex flex-col bg-surface border border-default rounded-[16px] p-[4px] min-w-[144px] shadow-[0_8px_24px_--alpha(var(--color-black)/12%)] pop-in right-0">
          {options.map((o, i) => (
            <button key={o} type="button" role="option" aria-selected={o === value}
              onMouseEnter={() => setHi(i)} onClick={() => pick(o)}
              className={`flex items-center justify-between gap-[8px] px-[8px] py-[8px] rounded-[12px] text-left text-body-small whitespace-nowrap ${i === hi ? 'bg-brand-tint' : ''} ${o === value ? 'font-medium text-brand' : 'font-normal text-label'}`}>
              {nameOf(o)}
              {o === value && <span aria-hidden className="size-[6px] rounded-full bg-brand" />}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
