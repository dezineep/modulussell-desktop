// Global keyboard controller for table/list views:
// ↑ / ↓ move row highlight (including down from Search, and blurring focused buttons so Space/Enter never double-fire),
// X ticks/unticks the active row checkbox, F toggles the active row's switch when no rows are ticked,
// Space ticks checkbox (or toggles switch when spaceTogglesActive is true), Ctrl/Cmd+A selects all,
// Enter opens the active row, / focuses Search, N creates, Esc drops highlight (when no selection is active).
import { useEffect, useRef, useState, type RefObject } from 'react'

export type TableKeysOptions<T extends { id: string }> = {
  rows: T[]
  onOpen?: (row: T) => void
  onToggle?: (id: string) => void
  onToggleAll?: () => void
  /** Row switch toggle (Offers Active toggle, Delivery Active toggle, Products Feature on BUY). */
  onToggleActive?: (row: T) => void
  /** Row delete action (triggered by Delete / Backspace when no rows are ticked). */
  onDelete?: (row: T) => void
  /** When true, Space triggers onToggleActive instead of onToggle (e.g. Offers, Delivery). */
  spaceTogglesActive?: boolean
  /** N key action (Create offer, New customer, Add expense). */
  onCreate?: () => void
  searchRef?: RefObject<HTMLInputElement | null>
  /** True only while a modal/sub-screen/dropdown menu is open — never gate on selected.size > 0! */
  blocked?: boolean
  /** When > 0, Escape is left to BulkBar first so Esc clears ticked rows before dropping cursor. */
  selectedCount?: number
  /** Extra screen-specific shortcuts (return true if consumed). */
  onExtraKey?: (e: KeyboardEvent, activeRow: T | undefined) => boolean | void
}

const POPUP_SELECTOR = '[aria-modal], [data-overlay], [data-popup], [role="menu"], [role="listbox"]'
const findSearch = () =>
  document.querySelector<HTMLInputElement>('main input[placeholder*="Search" i], main input[type="text"], main input:not([type])')

export function useTableKeys<T extends { id: string }>(opts: TableKeysOptions<T>) {
  const [cursor, setCursor] = useState<string | undefined>()
  const ref = useRef({ ...opts, cursor })
  ref.current = { ...opts, cursor }

  useEffect(() => {
    if (cursor) {
      requestAnimationFrame(() => document.querySelector('[data-active]')?.scrollIntoView({ block: 'nearest' }))
    }
  }, [cursor])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const {
        rows: list,
        onOpen,
        onToggle,
        onToggleAll,
        onToggleActive,
        onDelete,
        spaceTogglesActive,
        onCreate,
        searchRef,
        blocked,
        selectedCount = 0,
        onExtraKey,
        cursor: cur,
      } = ref.current

      if (blocked || e.defaultPrevented || document.querySelector(POPUP_SELECTOR)) return

      const el = e.target instanceof HTMLElement ? e.target : null
      const typing = !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable)
      const i = list.findIndex(r => r.id === cur)
      const row = i >= 0 ? list[i] : undefined
      const run = (f: () => void) => { e.preventDefault(); f() }

      if (typing) {
        if (e.altKey || e.ctrlKey || e.metaKey) {
          onExtraKey?.(e, row)
          return
        }
        if (e.key === 'Escape') {
          run(() => el.blur())
          return
        }
        const searchEl = searchRef?.current ?? findSearch()
        if ((e.key === 'ArrowDown' || e.key === 'Enter') && list.length && (!searchEl || el === searchEl)) {
          run(() => { el.blur(); setCursor(list[0].id) })
        }
        return
      }

      if (e.altKey || e.metaKey) {
        if (!e.metaKey) onExtraKey?.(e, row)
        else if ((e.metaKey && !e.altKey) && e.code === 'KeyA' && onToggleAll) run(onToggleAll)
        return
      }

      if (e.ctrlKey) {
        if (e.code === 'KeyA' && onToggleAll) run(onToggleAll)
        return
      }

      if (onExtraKey?.(e, row)) return

      // F toggles the active row's switch when no bulk selection is claiming F
      if (e.code === 'KeyF' && !e.shiftKey && selectedCount === 0 && onToggleActive && row) {
        return run(() => {
          if (el?.tagName === 'BUTTON') el.blur()
          onToggleActive(row)
        })
      }

      if (e.key === 'ArrowDown' && list.length) {
        return run(() => {
          if (el?.tagName === 'BUTTON') el.blur()
          setCursor(list[Math.min(list.length - 1, i + 1)].id)
        })
      }
      if (e.key === 'ArrowUp' && list.length) {
        return run(() => {
          if (el?.tagName === 'BUTTON') el.blur()
          setCursor(i === -1 ? list[0].id : i === 0 ? undefined : list[i - 1].id)
        })
      }

      if (e.key === '/') {
        const target = searchRef?.current ?? findSearch()
        if (target) return run(() => target.focus())
      }

      if (e.key === 'Escape') {
        if (selectedCount === 0 && cur) run(() => setCursor(undefined))
        return
      }

      if (e.code === 'KeyN' && !e.shiftKey && onCreate) {
        return run(onCreate)
      }

      if (!row) return

      if (e.key === 'Enter' && onOpen) {
        return run(() => onOpen(row))
      }

      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedCount === 0 && onDelete) {
        return run(() => {
          if (el?.tagName === 'BUTTON') el.blur()
          onDelete(row)
        })
      }

      if (e.code === 'KeyX' && !e.shiftKey && onToggle) {
        return run(() => {
          if (el?.tagName === 'BUTTON') el.blur()
          onToggle(row.id)
        })
      }

      if (e.code === 'Space' || e.key === ' ') {
        if (spaceTogglesActive && onToggleActive) {
          return run(() => {
            if (el?.tagName === 'BUTTON') el.blur()
            onToggleActive(row)
          })
        }
        if (onToggle) {
          return run(() => {
            if (el?.tagName === 'BUTTON') el.blur()
            onToggle(row.id)
          })
        }
        if (onToggleActive) {
          return run(() => {
            if (el?.tagName === 'BUTTON') el.blur()
            onToggleActive(row)
          })
        }
      }
    }

    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [])

  return { cursor, setCursor }
}
