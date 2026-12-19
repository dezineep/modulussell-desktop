// Keyboard for an Orders-style list: ↑↓ move the row cursor, Enter opens it, X / Space tick its checkbox,
// Ctrl A ticks every row, / jumps to search, Esc drops the cursor. Off while typing or while a pop-up is open.
import { useEffect, useRef, useState } from 'react'

export function useRowKeys<T extends { id: string }>({ rows, onOpen, onToggle, onToggleAll, blocked }: {
  rows: T[]; onOpen: (row: T) => void; onToggle?: (id: string) => void; onToggleAll?: () => void; blocked?: boolean
}) {
  const [cursor, setCursor] = useState<string | undefined>()
  const ref = useRef({ rows, onOpen, onToggle, onToggleAll, blocked, cursor })
  ref.current = { rows, onOpen, onToggle, onToggleAll, blocked, cursor }
  useEffect(() => {
    if (cursor) document.querySelector('[data-active]')?.scrollIntoView({ block: 'nearest' })
  }, [cursor])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const { rows: list, onOpen: open, onToggle: tick, onToggleAll: tickAll, blocked: off, cursor: cur } = ref.current
      if (off || e.defaultPrevented || e.altKey || e.metaKey || document.querySelector('[aria-modal], [data-overlay]')) return
      const el = e.target instanceof HTMLElement ? e.target : null
      const typing = !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA')
      const run = (f: () => void) => { e.preventDefault(); f() }
      if (typing) { if (e.key === 'ArrowDown' && list.length) run(() => { el!.blur(); setCursor(list[0].id) }); return }
      if (e.ctrlKey) { if (e.key.toLowerCase() === 'a' && tickAll) run(tickAll); return }
      const i = list.findIndex(r => r.id === cur)
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key
      if (k === 'ArrowDown' && list.length) return run(() => setCursor(list[Math.min(list.length - 1, i + 1)].id))
      if (k === 'ArrowUp') return run(() => setCursor(i <= 0 ? undefined : list[i - 1].id))
      if (k === '/') return run(() => document.querySelector<HTMLInputElement>('main input[type="text"], main input:not([type])')?.focus())
      if (k === 'Escape' && cur) return run(() => setCursor(undefined))
      const row = list[i]
      if (!row) return
      if (k === 'Enter') return run(() => open(row))
      if ((k === 'x' || k === ' ') && tick) return run(() => tick(row.id))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  return cursor
}
