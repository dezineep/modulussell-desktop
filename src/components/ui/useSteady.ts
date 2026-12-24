// The same functions on every draw, always running the newest ones. A long list hands them to its rows, so a row
// wrapped in memo() is drawn again only when its own product, tick or highlight changes.
import { useRef, useState } from 'react'

export function useSteady<T extends object>(fns: T): T {
  const now = useRef(fns)
  now.current = fns
  const [steady] = useState(() => Object.fromEntries(Object.keys(fns).map(k => [k, (...a: unknown[]) => (now.current[k as keyof T] as (...a: unknown[]) => unknown)(...a)])) as T)
  return steady
}
