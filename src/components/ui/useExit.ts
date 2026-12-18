import { useEffect, useRef, useState } from 'react'

/**
 * Play an exit animation before running `onClose`. Returns [closing, close].
 * `closing` resets after `onClose`, so a toggled element (popover) can open again.
 */
export function useExit(onClose: () => void, ms = 160): [boolean, () => void] {
  const [closing, setClosing] = useState(false)
  const t = useRef(0)
  useEffect(() => () => clearTimeout(t.current), [])
  const close = () => {
    if (closing) return
    setClosing(true)
    t.current = window.setTimeout(() => { onClose(); setClosing(false) }, ms)
  }
  return [closing, close]
}
