// Row selection for the Orders tables (checkbox per row + header select-all over the visible rows).
import { useState } from 'react'

/** `visibleIds`: every row the filters show (Ctrl A). `pageIds`: the ones on this page (the tick on top of the list). */
export function useSelection(visibleIds: string[], pageIds: string[] = visibleIds) {
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const toggle = (id: string) => setSelected(s => {
    const next = new Set(s)
    if (!next.delete(id)) next.add(id)
    return next
  })
  const toggleAll = () => setSelected(s => (visibleIds.every(id => s.has(id)) ? new Set() : new Set(visibleIds)))
  const togglePage = () => setSelected(s => {
    const next = new Set(s), all = pageIds.every(id => s.has(id))
    pageIds.forEach(id => (all ? next.delete(id) : next.add(id)))
    return next
  })
  const clear = () => setSelected(new Set())
  return { selected, toggle, toggleAll, togglePage, clear }
}
