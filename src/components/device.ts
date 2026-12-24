// Tablet or desktop. The tablet layout is for a tablet (screen up to 1500px) and for a
// computer whose window is about half the screen or narrower than 1100px. Tablet layout =
// a slim labelled rail with a slide-over menu (Sidebar), and a smaller canvas, so text and buttons stay big (nav.tsx).
import { useSyncExternalStore } from 'react'

const TOUCH = matchMedia('(pointer: coarse)')
/** A real tablet or phone: the main pointer is a finger, or it is an iPad or Android one. Those two also count with a keyboard and
 *  trackpad attached, when the finger is no longer the main pointer (an iPad then calls itself a Mac, a tablet asks for computer pages). */
export const isTouch = () => TOUCH.matches || /iPad|Android/.test(navigator.userAgent)
  || (navigator.maxTouchPoints > 1 && /^(Mac|Linux (arm|aarch))/.test(navigator.platform))
type Tablet = 'wide' | 'tall' | false // tall: held upright
/** Below 1100 the desktop layout would shrink to under three quarters. Half of a big screen (up to 1280) counts too; a small laptop's full window doesn't. */
const narrow = (w: number) => w <= 1100 || w <= Math.min(1280, window.screen.width * 0.55)
const read = (): Tablet => {
  const { w, h } = view
  return w > 0 && (isTouch() ? w <= 1500 : narrow(w)) && (w > h ? 'wide' : 'tall')
}

/** a phone, either way up: finger as the main pointer and a screen under 600px on its short side */
export const IS_PHONE = isTouch() && Math.min(window.screen.width, window.screen.height) < 600

/** The window (px), and how much of its bottom a tablet's on-screen keyboard hides. `gliding`: the keyboard just came or went,
 *  so the page moves with it instead of jumping (nav.tsx). */
type View = { w: number; h: number; keyboard: number; gliding: boolean }
let view: View = { w: window.innerWidth, h: window.innerHeight, keyboard: 0, gliding: false }
export const GLIDE = '.25s cubic-bezier(.2,.8,.2,1)'
const typing = () => { const el = document.activeElement; return el instanceof HTMLElement && (el.matches('input, textarea') || el.isContentEditable) }
/** Most browsers lay the keyboard over the page and only make the visible part (visualViewport) shorter; some make the window itself shorter. */
function look(): View {
  const { innerWidth: w, innerHeight, visualViewport: v } = window
  const may = isTouch() && !IS_PHONE && w === view.w && (view.keyboard > 0 || typing())
  const h = may && innerHeight < view.h - 100 ? view.h : innerHeight
  if (v && v.scale > 1.01) return { ...view, w, h } // zoomed in with two fingers: that hides a part too
  const hidden = Math.round(h - Math.min(innerHeight, v?.height ?? innerHeight))
  return { w, h, keyboard: may && hidden > 40 ? hidden : 0, gliding: view.gliding }
}
// Safari zooms into a small text box when it is tapped; the page already makes room for the keyboard
if (isTouch() && /^(Mac|iP)/.test(navigator.platform)) document.querySelector('meta[name=viewport]')?.setAttribute('content', 'width=device-width, initial-scale=1, maximum-scale=1')

let tablet = read()
const subs = new Set<() => void>()
const apply = () => {
  // the `tablet:` and `tall:` class prefixes read this (index.css)
  if (tablet) document.documentElement.dataset.tablet = tablet
  else delete document.documentElement.dataset.tablet
}
apply()
const tell = () => subs.forEach(f => f())
let rest = 0
const update = () => {
  const next = look()
  if (next.keyboard !== view.keyboard) {
    next.gliding = next.w === view.w && next.h === view.h
    if (window.scrollY) window.scrollTo(0, 0) // Safari pushes the page up itself
    clearTimeout(rest)
    rest = window.setTimeout(() => {
      view = { ...view, gliding: false }
      tell()
      if (view.keyboard && typing()) document.activeElement!.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
    }, 300)
  }
  if ((Object.keys(next) as (keyof View)[]).some(k => next[k] !== view[k])) view = next
  tablet = read()
  apply()
  tell()
}
window.addEventListener('resize', update)
window.visualViewport?.addEventListener('resize', update)
TOUCH.addEventListener('change', update)

export const isTablet = () => tablet
export const onDevice = (f: () => void) => { subs.add(f); return () => { subs.delete(f) } }
export const useTablet = () => useSyncExternalStore(onDevice, isTablet)
export const useView = () => useSyncExternalStore(onDevice, () => view)
