// Order options (Figma 06g 3463:62060 chip + 3463:62392 menu): "Options ▾" in the Bill paid / Order details header.
// O (or a click) opens it; ↑ ↓ move, Enter picks, Esc closes just the menu.
// Edit order, Return items and Cancel order (06h–06l) are not built yet, so the rows say "Coming soon".
import { useEffect, useRef, useState } from 'react'

const ICON = {
  options: '/figma/e6526cc7-807b-42bc-8b27-56480b0b644e.svg',
  chevron: '/figma/e02c4c52-f4a4-476b-abe8-7456585f2a89.svg',
  edit: '/figma/opt-edit.svg',
  ret: '/figma/opt-return.svg',
  cancel: '/figma/opt-cancel.svg',
}

export default function OrderOptions({ amount }: { amount: string }) {
  const [open, setOpen] = useState(false)
  const [hi, setHi] = useState(0)
  const rows = [
    { icon: ICON.edit, title: 'Edit order', sub: 'Change qty, weight, customer or discount' },
    { icon: ICON.ret, title: 'Return items', sub: 'Take back some items and refund' },
    { icon: ICON.cancel, title: 'Cancel order', sub: `Cancel the whole bill and refund ${amount}`, red: true },
  ]
  // capture phase + stopImmediatePropagation: while open, the pop-up underneath never sees these keys
  const keys = useRef<(e: KeyboardEvent) => void>(() => {})
  keys.current = e => {
    if (e.target instanceof HTMLInputElement || e.ctrlKey || e.metaKey || e.altKey) return
    const k = e.key.toLowerCase()
    const act: Record<string, () => void> = open
      ? { escape: () => setOpen(false), o: () => setOpen(false), arrowdown: () => setHi(h => Math.min(h + 1, rows.length - 1)), arrowup: () => setHi(h => Math.max(h - 1, 0)), enter: () => {} } // Enter does nothing while open (the rows are not built yet), so it never starts a new order underneath
      : { o: () => { setHi(0); setOpen(true) } }
    if (!act[k]) return
    e.preventDefault(); e.stopImmediatePropagation()
    act[k]()
  }
  useEffect(() => {
    const h = (e: KeyboardEvent) => keys.current(e)
    window.addEventListener('keydown', h, true)
    return () => window.removeEventListener('keydown', h, true)
  }, [])

  return (
    <div className="relative shrink-0">
      <button type="button" aria-haspopup="menu" aria-expanded={open} title="Options (O)" onClick={() => { setHi(0); setOpen(o => !o) }}
        className="press flex h-[42px] cursor-pointer items-center gap-[4px] rounded-[50px] border border-[#261f8e] bg-[rgba(33,27,126,0.06)] px-[16px] py-[8px] outline-none">
        <img alt="" className="block size-[20px]" src={ICON.options} />
        <span className="whitespace-nowrap text-[13px] font-medium leading-[normal] text-[#261f8e]">Options</span>
        <img alt="" className={`block size-[16px] transition-transform duration-150 ${open ? 'rotate-180' : ''}`} src={ICON.chevron} />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-[1]" onClick={() => setOpen(false)} />
          <div role="menu" className="pop-in absolute right-0 top-[50px] z-[2] flex w-[400px] flex-col rounded-[15px] border border-[#e4e4e4] bg-white px-[8px] py-[4px] shadow-[0_8px_24px_#00000014]">
            {rows.map((r, i) => (
              <div key={r.title} role="menuitem" aria-disabled onMouseEnter={() => setHi(i)}
                className={`flex items-center gap-[8px] rounded-[12px] p-[8px] my-[4px] ${i === hi ? 'bg-[#eeedfb]' : ''} ${i > 0 ? 'relative before:absolute before:inset-x-0 before:-top-[4px] before:border-t before:border-dashed before:border-[#e4e4e4]' : ''}`}>
                <img alt="" className="block size-[24px] shrink-0 opacity-50" src={r.icon} />
                <span className="flex min-w-px flex-1 flex-col gap-[4px] opacity-50">
                  <span className={`text-[16px] font-medium leading-[1.2] ${r.red ? 'text-[#d92d20]' : 'text-[#535353]'}`}>{r.title}</span>
                  <span className="text-[12px] leading-[1.3] text-[#8a8989]">{r.sub}</span>
                </span>
                <span className="shrink-0 rounded-[20px] bg-[#ecebf7] px-[8px] py-[4px] text-[12px] font-medium text-[#261f8e]">Coming soon</span>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
