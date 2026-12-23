// Keyboard mode (key caps + hint bars shown) or Mouse mode (a plain point-and-click page). Ctrl + / switches anywhere; so does Settings › Show shortcuts.
// Stored on <html data-input>, so CSS hides every [data-kbd] in mouse mode; shortcuts keep working in both.
import { useSyncExternalStore } from 'react'
import { TOUCH } from './device'

export type InputMode = 'keys' | 'mouse'
const KEY = 'sell-input-mode'
const subs = new Set<() => void>()
// a touch screen starts without key caps
let mode: InputMode = (localStorage.getItem(KEY) as InputMode | null) ?? (TOUCH.matches ? 'mouse' : 'keys')
document.documentElement.dataset.input = mode

export function toggleInputMode() {
  mode = mode === 'keys' ? 'mouse' : 'keys'
  localStorage.setItem(KEY, mode)
  document.documentElement.dataset.input = mode
  subs.forEach(f => f())
}

export const useInputMode = () => useSyncExternalStore(f => (subs.add(f), () => subs.delete(f)), () => mode)
