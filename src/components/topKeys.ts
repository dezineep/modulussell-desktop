// The photo sheet and the crop pop-up open over pop-ups of every kind, each with its own keys. While one of them is open it
// gets every key first; a key it uses (returns true) goes no further. Listens from the start, so it always comes first.
import { useEffect, useRef } from 'react'

type Handler = { current: (e: KeyboardEvent) => boolean }
const stack: Handler[] = []
window.addEventListener('keydown', e => {
  if (!stack.length || document.querySelector('[data-menu]') || !stack[stack.length - 1].current(e)) return
  e.preventDefault()
  e.stopImmediatePropagation()
}, true)

export function useTopKeys(on: boolean, handler: (e: KeyboardEvent) => boolean) {
  const live = useRef(handler)
  live.current = handler
  useEffect(() => {
    if (!on) return
    stack.push(live)
    return () => { stack.splice(stack.indexOf(live), 1) }
  }, [on])
}
