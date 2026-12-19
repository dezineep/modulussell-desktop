import type { KeyboardEvent } from 'react'

// ↑ / ↓ move between a form's fields by where they sit on screen: the nearest row above / below,
// keeping to the same column when it can, then the field whose left edge is closest (Name ↓ MRP, Unit ↓ Stock, Category ↑ Purchase price).
// Use as onKeyDown on the form's container. Fields that use the arrows themselves (an open list,
// a text area) or call preventDefault keep them.
const FIELDS = 'input:not([type=hidden]):not([type=checkbox]):not([disabled]), select, button:not([disabled]), [tabindex="0"]'

export function moveByArrow(e: KeyboardEvent<HTMLElement>) {
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') return sideways(e)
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
  // rows by centre line: an input sits inside a taller bordered box, so top edges don't line up (MRP vs the unit button)
  const cy = (r: DOMRect) => r.top + r.height / 2
  const edge = down ? Math.min(...near.map(n => cy(n.r))) : Math.max(...near.map(n => cy(n.r)))
  const row = near.filter(({ r }) => Math.abs(cy(r) - edge) < 24)
  const best = row.reduce((p, n) => (Math.abs(n.r.left - a.left) < Math.abs(p.r.left - a.left) ? n : p)) // closest left edge
  e.preventDefault()
  best.el.focus()
}

// ← / → at the start / end of a field's text (or on a button) move to the field beside it on the same row (Min → Discount)
function sideways(e: KeyboardEvent<HTMLElement>) {
  if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return
  const from = e.target as HTMLElement
  if (from instanceof HTMLTextAreaElement || from.getAttribute('role') === 'tab' || from.getAttribute('aria-expanded') === 'true') return
  const right = e.key === 'ArrowRight'
  if (from instanceof HTMLInputElement && from.selectionStart != null) {
    const atEdge = right ? from.selectionEnd === from.value.length : from.selectionStart === 0
    if (!atEdge || from.selectionStart !== from.selectionEnd) return
  }
  const a = from.getBoundingClientRect(), mid = a.top + a.height / 2
  const side = [...e.currentTarget.querySelectorAll<HTMLElement>(FIELDS)]
    .filter(el => el !== from && !from.contains(el) && el.offsetParent)
    .map(el => ({ el, r: el.getBoundingClientRect() }))
    .filter(({ r }) => r.top < mid && r.bottom > mid && (right ? r.left >= a.right - 4 : r.right <= a.left + 4))
  if (!side.length) return
  const best = side.reduce((p, n) => (right ? (n.r.left < p.r.left ? n : p) : (n.r.right > p.r.right ? n : p)))
  e.preventDefault()
  best.el.focus()
  if (best.el instanceof HTMLInputElement) best.el.select()
}
