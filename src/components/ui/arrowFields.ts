import { tr } from '../../i18n/i18n'
import type { KeyboardEvent as ReactKeyboardEvent } from 'react'

// ↑ / ↓ move between a form's fields by where they sit on screen: the nearest row above / below,
// keeping to the same column when it can, then the field whose left edge is closest (Name ↓ MRP, Unit ↓ Stock, Category ↑ Purchase price).
// Use as onKeyDown on the form's container. Fields that use the arrows themselves (an open list,
// a text area) or call preventDefault keep them.
const FIELDS = 'input:not([type=hidden]):not([type=checkbox]):not([type=file]):not([disabled]), select, button:not([disabled]):not([tabindex="-1"]), [tabindex="0"]'

/** Every kind of pop-up in the app; most older ones are a plain FrameBox. */
const POPUP = '[aria-modal], [role="dialog"], [data-popup], [data-framebox]'

/** Where a field sits. A switch counts as its whole row (its label is on the far left), so ↑ ↓ don't skip past it. */
function place(el: HTMLElement) {
  const r = el.getBoundingClientRect()
  const left = el.getAttribute('role') === 'switch' ? (el.parentElement ?? el).getBoundingClientRect().left : r.left
  return { left, right: r.right, top: r.top, bottom: r.bottom, height: r.height }
}

export function moveByArrow(e: ReactKeyboardEvent<HTMLElement>) {
  // React also passes on keys from a pop-up opened by this form; those belong to that pop-up
  if (e.currentTarget.contains(e.target as Node)) moveFields(e.nativeEvent, e.currentTarget)
}

/** Same as moveByArrow for a plain DOM event, inside `root` (used app-wide for every pop-up, see installPopupArrows). */
function moveFields(e: KeyboardEvent, root: HTMLElement) {
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') return sideways(e, root)
  if ((e.key !== 'ArrowDown' && e.key !== 'ArrowUp') || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return
  const from = e.target as HTMLElement
  if (from instanceof HTMLTextAreaElement || from.getAttribute('aria-expanded') === 'true') return
  const down = e.key === 'ArrowDown'
  const a = place(from)
  const all = [...root.querySelectorAll<HTMLElement>(FIELDS)]
    .filter(el => el !== from && !from.contains(el) && el.offsetParent && getComputedStyle(el).pointerEvents !== 'none' && !el.closest('[inert]'))
    .map(el => ({ el, r: place(el) }))
    .filter(({ r }) => (down ? r.top >= a.bottom - 4 : r.bottom <= a.top + 4))
  // stay in the same column when something there lines up (Name ↓ MRP, not the side cards)
  const inColumn = all.filter(({ r }) => r.left < a.right && r.right > a.left)
  const near = inColumn.length ? inColumn : all
  if (!near.length) return
  // rows by centre line: an input sits inside a taller bordered box, so top edges don't line up (MRP vs the unit button)
  const cy = (r: ReturnType<typeof place>) => r.top + r.height / 2
  const edge = down ? Math.min(...near.map(n => cy(n.r))) : Math.max(...near.map(n => cy(n.r)))
  const row = near.filter(({ r }) => Math.abs(cy(r) - edge) < 24)
  const best = row.reduce((p, n) => (Math.abs(n.r.left - a.left) < Math.abs(p.r.left - a.left) ? n : p)) // closest left edge
  e.preventDefault()
  best.el.focus()
}

/** Puts the cursor in the field (or on the first choice of the group) with this aria-label and brings it into view:
 *  what a form does when its main button is pressed too early. */
export function focusField(label: string) {
  const at = document.querySelector<HTMLElement>(`[aria-label="${tr(label)}"]`)
  const el = at?.matches('input, button') ? at : at?.querySelector<HTMLElement>('input, button')
  if (!el) return
  el.focus({ preventScroll: true })
  if (el instanceof HTMLInputElement && el.selectionStart != null) el.setSelectionRange(el.value.length, el.value.length) // go on typing where they stopped
  el.scrollIntoView({ block: 'center', behavior: 'smooth' })
}

// ← / → at the start / end of a field's text (or on a button) move to the field beside it on the same row (Min → Discount)
function sideways(e: KeyboardEvent, root: HTMLElement) {
  if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return
  const from = e.target as HTMLElement
  if (from instanceof HTMLTextAreaElement || from.getAttribute('role') === 'tab' || from.getAttribute('aria-expanded') === 'true') return
  const right = e.key === 'ArrowRight'
  if (from instanceof HTMLInputElement && from.selectionStart != null) {
    const atEdge = right ? from.selectionEnd === from.value.length : from.selectionStart === 0
    if (!atEdge || from.selectionStart !== from.selectionEnd) return
  }
  const a = from.getBoundingClientRect(), mid = a.top + a.height / 2
  const side = [...root.querySelectorAll<HTMLElement>(FIELDS)]
    .filter(el => el !== from && !from.contains(el) && el.offsetParent && getComputedStyle(el).pointerEvents !== 'none' && !el.closest('[inert]'))
    .map(el => ({ el, r: el.getBoundingClientRect() }))
    .filter(({ r }) => r.top < mid && r.bottom > mid && (right ? r.left >= a.right - 4 : r.right <= a.left + 4))
  if (!side.length) return
  const best = side.reduce((p, n) => (right ? (n.r.left < p.r.left ? n : p) : (n.r.right > p.r.right ? n : p)))
  e.preventDefault()
  best.el.focus()
  if (best.el instanceof HTMLInputElement) best.el.select()
}

const isSearch = (n: HTMLInputElement) => n.type === 'search' || n.hasAttribute('data-nodirty')
// text fields Enter steps through: not search / scan boxes (data-nodirty), where Enter picks or adds
const isText = (n: HTMLInputElement) => !/^(hidden|checkbox|radio|file|range)$/.test(n.type) && !n.disabled && !n.readOnly && n.tabIndex >= 0
  && !isSearch(n)

// Enter in a pop-up's text field goes to the next one; from the last one to the pop-up's main button (Enter again saves).
// Runs after every other handler, and only if none of them used the key, moved the cursor or closed the pop-up.
function nextByEnter(e: KeyboardEvent) {
  const el = e.target
  if (!(el instanceof HTMLInputElement) || !isText(el) || e.repeat || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return
  const root = el.closest<HTMLElement>(POPUP)
  if (!root) return
  setTimeout(() => {
    if (e.defaultPrevented || !root.isConnected || document.activeElement !== el) return
    const usable = (n: HTMLElement) => n.offsetParent && !n.closest('[inert]')
    const fields = [...root.querySelectorAll('input')].filter(n => isText(n) && usable(n))
    const next = fields[fields.indexOf(el) + 1]
    if (next) { next.focus(); next.select() }
    else [...root.querySelectorAll<HTMLElement>('button[data-primary]:not([disabled])')].filter(usable).pop()?.focus()
  })
}

// Every pop-up: arrows move between its fields unless something in it already used the key (lists, pickers, steppers
// call preventDefault). Bubble phase on window, so all their own handlers run first. Search boxes keep ↑↓ for their list.
export function installPopupArrows() {
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Enter') return nextByEnter(e)
    if (e.defaultPrevented || !/^Arrow(Up|Down|Left|Right)$/.test(e.key)) return
    const el = e.target instanceof HTMLElement ? e.target : null
    const root = el?.closest<HTMLElement>(POPUP)
    const dialogs = document.querySelectorAll<HTMLElement>(POPUP)
    const top = dialogs[dialogs.length - 1]
    // Edit order opens over a pop-up: there the arrows pick bill items and change their quantity, like at Checkout
    const bill = document.querySelector('[data-item-keys]')
    if (top && bill && bill.compareDocumentPosition(top) & Node.DOCUMENT_POSITION_PRECEDING) return
    // nothing focused inside the top pop-up yet (e.g. opened by clicking a background trigger button): land on its first field, not on Close
    // a pop-up with a long list (bill details): ↑ ↓ scroll it, and only at its end go on to the buttons
    const down = e.key === 'ArrowDown', upDown = down || e.key === 'ArrowUp'
    const canScroll = (n?: Element | null) => !!n && upDown && (down ? n.scrollTop + n.clientHeight < n.scrollHeight - 1 : n.scrollTop > 0)
    if (el?.matches('[data-scroller]') && canScroll(el)) return // the browser scrolls it
    if (top && (!root || !el || el === root || (root !== top && !top.contains(el)))) {
      const list = top.querySelector<HTMLElement>('[data-scroller]')
      if (list && canScroll(list)) { e.preventDefault(); list.focus({ preventScroll: true }); list.scrollBy({ top: down ? 72 : -72 }); return }
      const usable = [...top.querySelectorAll<HTMLElement>(FIELDS)]
        .filter(n => n.offsetParent && getComputedStyle(n).pointerEvents !== 'none' && !n.closest('[inert]'))
      const first = usable.find(n => n.getAttribute('aria-label') !== tr('Close')) ?? usable[0]
      if (first) { e.preventDefault(); first.focus() }
      return
    }
    if (!root || !el) return
    if (el instanceof HTMLInputElement && isSearch(el) && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) return
    moveFields(e, root)
  }
  window.addEventListener('keydown', onKey)
  return () => window.removeEventListener('keydown', onKey)
}
