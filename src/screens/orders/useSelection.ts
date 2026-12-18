// Row selection for the Orders tables (checkbox per row + header select-all over the visible rows).
import { useState } from 'react'

export function useSelection(visibleIds: string[]) {
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const toggle = (id: string) => setSelected(s => {
    const next = new Set(s)
    if (!next.delete(id)) next.add(id)
    return next
  })
  const toggleAll = () => setSelected(s => (visibleIds.every(id => s.has(id)) ? new Set() : new Set(visibleIds)))
  const clear = () => setSelected(new Set())
  return { selected, toggle, toggleAll, clear }
}
