// Tablet or desktop. Only a tablet itself (finger is the main pointer, screen up to 1500px) gets the tablet layout;
// a computer keeps the desktop one however narrow its window is, touch laptops included (their main pointer is the mouse).
// Tablet layout =
// a slim labelled rail with a slide-over menu (Sidebar), and a smaller canvas, so text and buttons stay big (nav.tsx).
import { useSyncExternalStore } from 'react'

/** the main pointer is a finger */
export const TOUCH = matchMedia('(pointer: coarse)')
type Tablet = 'wide' | 'tall' | false // tall: held upright
const read = (): Tablet => {
  const w = window.innerWidth
  return w > 0 && TOUCH.matches && w <= 1500 && (w > window.innerHeight ? 'wide' : 'tall')
}
let tablet = read()
const subs = new Set<() => void>()
const apply = () => {
  // the `tablet:` and `tall:` class prefixes read this (index.css)
  if (tablet) document.documentElement.dataset.tablet = tablet
  else delete document.documentElement.dataset.tablet
}
apply()
const update = () => { tablet = read(); apply(); subs.forEach(f => f()) }
window.addEventListener('resize', update)
TOUCH.addEventListener('change', update)

/** a phone, either way up: finger as the main pointer and a screen under 600px on its short side */
export const IS_PHONE = TOUCH.matches && Math.min(window.screen.width, window.screen.height) < 600

export const isTablet = () => tablet
export const onDevice = (f: () => void) => { subs.add(f); return () => { subs.delete(f) } }
export const useTablet = () => useSyncExternalStore(onDevice, isTablet)
