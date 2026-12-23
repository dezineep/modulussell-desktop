// Sidebar expanded ⇄ collapsed (rail) state, shared by every screen and remembered across reloads.
// It also drives the CSS variable --content-left, which every page's <main> and the toasts use for their left edge
// (24 after the sidebar: 16 + 258 + 24 = 298 expanded, 16 + 72 + 24 = 112 collapsed; tablet rail 8 + 88 + 16 = 112, the open menu lies over the page).
import { useSyncExternalStore } from 'react'
import { isTablet, onDevice } from './device'

const KEY = 'sell.sidebar.collapsed'
let collapsed = (() => { try { return localStorage.getItem(KEY) === '1' } catch { return false } })()
const subs = new Set<() => void>()

const apply = () => document.documentElement.style.setProperty('--content-left', isTablet() ? '112px' : collapsed ? '112px' : '298px')
apply()
onDevice(apply)

export function setSidebarCollapsed(v: boolean) {
  collapsed = v
  try { localStorage.setItem(KEY, v ? '1' : '0') } catch { /* private mode */ }
  apply()
  subs.forEach(f => f())
}

export function useSidebarCollapsed() {
  return useSyncExternalStore(f => { subs.add(f); return () => { subs.delete(f) } }, () => collapsed)
}
