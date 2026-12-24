// Keyboard mode (key caps + hint bars shown) or Mouse mode (a plain point-and-click page). Ctrl + / switches anywhere; so does Settings › Show shortcuts.
// Stored on <html data-input>, so CSS hides every [data-kbd] in mouse mode; shortcuts keep working in both.
import { useSyncExternalStore } from 'react'
import { isTablet, isTouch, onDevice } from './device'

type InputMode = 'keys' | 'mouse'
const subs = new Set<() => void>()
// A tablet, and a computer window narrow enough for the tablet layout, start without shortcuts: Ctrl + / brings them out. They have their own memory, so a choice made in a wide window doesn't count there.
const isCompact = () => isTouch() || !!isTablet()
let compact = isCompact()
const key = () => (compact ? 'sell-input-mode-tablet' : 'sell-input-mode')
const saved = () => (localStorage.getItem(key()) as InputMode | null) ?? (compact ? 'mouse' : 'keys')
let mode = saved()
const use = (next: InputMode) => {
  mode = next
  document.documentElement.dataset.input = mode
  subs.forEach(f => f())
}
use(mode)
onDevice(() => { if (compact !== isCompact()) { compact = !compact; use(saved()) } })

export function toggleInputMode() {
  use(mode === 'keys' ? 'mouse' : 'keys')
  localStorage.setItem(key(), mode)
}

export const useInputMode = () => useSyncExternalStore(f => (subs.add(f), () => subs.delete(f)), () => mode)
