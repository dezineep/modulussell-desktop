import type { KeyboardEvent } from 'react'

// ↑ / ↓ move between a form's fields by where they sit on screen: the nearest row above / below,
// keeping to the same column when it can, then the field whose left edge is closest (Name ↓ MRP, Unit ↓ Stock, Category ↑ Purchase price).
// Use as onKeyDown on the form's container. Fields that use the arrows themselves (an open list,
// a text area) or call preventDefault keep them.
const FIELDS = 'input:not([type=hidden]):not([type=checkbox]):not([disabled]), select, button:not([disabled]), [tabindex="0"]'

export function moveByArrow(e: KeyboardEvent<HTMLElement>) {
  if ((e.key !== 'ArrowDown' && e.key !== 'ArrowUp') || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return
  const from = e.target as HTMLElement
  if (from instanceof HTMLTextAreaElement || from.getAttribute('aria-expanded') === 'true') return
  const down = e.key === 'ArrowDown'
  const a = from.getBoundingClientRect()
  const all = [...e.currentTarget.querySelectorAll<HTMLElement>(FIELDS)]
    .filter(el => el !== from && !from.contains(el) && el.offsetParent)
    .map(el => ({ el, r: el.getBoundingClientRect() }))
    .filter(({ r }) => (down ? r.top >= a.bottom - 4 : r.bottom <= a.top + 4))
  // stay in the same column when something there lines up (Name ↓ MRP, not the side cards)
  const inColumn = all.filter(({ r }) => r.left < a.right && r.right > a.left)
  const near = inColumn.length ? inColumn : all
  if (!near.length) return
  const edge = down ? Math.min(...near.map(n => n.r.top)) : Math.max(...near.map(n => n.r.bottom))
  const row = near.filter(({ r }) => (down ? r.top < edge + 16 : r.bottom > edge - 16))
  const best = row.reduce((p, n) => (Math.abs(n.r.left - a.left) < Math.abs(p.r.left - a.left) ? n : p)) // closest left edge
  e.preventDefault()
  best.el.focus()
}
