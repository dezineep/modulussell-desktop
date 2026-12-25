// Unsaved-changes guard for every pop-up and sheet, and for full pages with a Save button (useUnsaved).
// Typing into a sheet marks it dirty. If it is then closed by mistake (X, a click outside, or Esc),
// a "Discard changes?" warning opens in the middle instead. Save / Done buttons close as usual.
// Search boxes don't count (SearchField inputs carry data-nodirty).
import { useEffect, useRef, useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'
import Button, { SheetButtons } from './Button'
import CloseButton from './CloseButton'
import { SCAN_GAP } from '../barcodeScanner'

const dirty = new WeakSet<Element>()
let pending: null | (() => void) = null
const subs = new Set<() => void>()
const emit = () => subs.forEach(f => f())

/** the pop-up layer an element sits in: the nearest ancestor that holds the layer's dim overlay */
function layerOf(el: Element | null): Element | null {
  for (let a = el?.parentElement ?? null; a; a = a.parentElement) {
    // the layer root holds the overlay (or its fade wrapper) next to the pop-up itself, so 2+ children
    if (a.childElementCount > 1 && a.querySelector(':scope > [data-overlay], :scope > * > [data-overlay]')) return a
  }
  return null
}
/** the top-most open pop-up */
function topLayer() {
  const all = document.querySelectorAll('[data-overlay]')
  return all.length ? layerOf(all[all.length - 1]) : null
}

const TEXTY = new Set(['', 'text', 'number', 'tel', 'email', 'url', 'password'])
if (typeof document !== 'undefined') {
  document.addEventListener('input', e => {
    const t = e.target as HTMLElement
    if (!(t instanceof HTMLTextAreaElement || (t instanceof HTMLInputElement && TEXTY.has(t.type)) || t.isContentEditable)) return
    if (t.closest('[data-nodirty]')) return
    const layer = layerOf(t)
    if (layer) dirty.add(layer)
  }, true)

  // Registered before any pop-up's own Esc listener, so it can hold the close back.
  let digitAt = 0
  window.addEventListener('keydown', e => {
    if (/^\d$/.test(e.key)) digitAt = performance.now()
    // while the warning is up: Esc keeps editing, Enter discards (nothing behind it hears either key)
    if (pending && (e.key === 'Escape' || e.key === 'Enter')) {
      e.preventDefault(); e.stopImmediatePropagation()
      if (e.key === 'Enter' && performance.now() - digitAt < SCAN_GAP) return // a barcode scanner's Enter, not a person's
      if (e.key === 'Enter' && !e.repeat) discard(); else if (e.key === 'Escape') keepEditing()
      return
    }
    if (e.key !== 'Escape' || e.defaultPrevented) return
    const layer = topLayer()
    if (!layer || !dirty.has(layer) || layer.querySelector('[data-esc-first], [data-menu]')) return // Esc has a smaller job first (clear the ticks, close an open list)
    e.preventDefault()
    e.stopImmediatePropagation()
    pending = () => document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })) // from the body, like a real key: only the top pop-up takes it
    emit()
  }, true)
}

/** For values changed by a key or button instead of typing. */
export function markDirty(el: Element | null) {
  const layer = layerOf(el)
  if (layer) dirty.add(layer)
}

/** Close the pop-up, unless it has typed data: then ask first. `from` = an element inside the pop-up (default: the top-most one). */
export function guardClose(from: Element | null, close: () => void) {
  const layer = from ? layerOf(from) : topLayer()
  if (layer && dirty.has(layer)) { pending = () => { dirty.delete(layer); close() }; emit() }
  else close()
}

// ── full pages ──
const unsaved = new Set<object>()
/** A full page that is lost unless saved: give it everything the owner can change. While that differs from how the page
 *  opened, Back, Esc and the menu ask first (leavePage). `off`: a step of onboarding, which keeps its own draft. */
export function useUnsaved(values: unknown, off = false) {
  const now = JSON.stringify(values), first = useRef(now).current
  const changed = !off && now !== first
  useEffect(() => {
    if (!changed) return
    const me = {}
    unsaved.add(me)
    return () => { unsaved.delete(me) }
  }, [changed])
}
/** Leave the page, unless it has unsaved changes: then ask first. `from` = the button pressed: one inside a pop-up isn't leaving the page. */
export function leavePage(run: () => void, from: Element | null = null) {
  if (unsaved.size && !layerOf(from)) { pending = run; emit() } else run()
}
export const pageUnsaved = () => unsaved.size > 0

function keepEditing() { pending = null; emit() }
function discard() {
  const run = pending
  const layer = topLayer()
  if (layer) dirty.delete(layer)
  else unsaved.clear()
  pending = null
  emit()
  run?.()
}

/** Mounted once in App. */
export function DiscardWarning() {
  const open = useSyncExternalStore(f => { subs.add(f); return () => { subs.delete(f) } }, () => pending !== null)
  const portals = open ? document.querySelectorAll('[data-stage-portal]') : null
  const target = open ? (portals?.length ? portals[portals.length - 1] : document.getElementById('stage-portal')) : null
  if (!open || !target) return null
  return createPortal(
    <div className="absolute inset-0 z-[90] flex items-center justify-center" data-discard-warning>
      <div className="absolute inset-0 bg-black/40 fade-in" onClick={keepEditing} />
      <div role="alertdialog" aria-modal="true" aria-labelledby="discard-title"
        className="pop-in relative flex w-[400px] flex-col gap-[24px] rounded-[28px] bg-surface p-[24px] shadow-[0_24px_60px_--alpha(var(--color-black)/20%)]">
        <div className="flex items-start gap-[8px]">
          <div className="flex min-w-0 flex-1 flex-col gap-[4px]">
            <h2 id="discard-title" className="text-heading-h2 font-medium leading-[1.15] tracking-[-0.4px] text-primary">Discard changes?</h2>
            <p className="text-body-medium leading-[1.3] text-tertiary">You've typed details here. Closing now will lose them.</p>
          </div>
          <CloseButton onClick={keepEditing} />
        </div>
        <SheetButtons>
          <div className="flex gap-[8px]">
            <Button variant="secondary" fill keys="Esc" onClick={keepEditing}>Keep editing</Button>
            <Button variant="danger" fill keys="Enter" onClick={discard}>Discard</Button>
          </div>
        </SheetButtons>
      </div>
    </div>,
    target,
  )
}
