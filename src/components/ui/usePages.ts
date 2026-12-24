// Long lists, 60 rows a page. Every list page uses this with <TableFooter>, so only the rows of one page are ever drawn.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

export const PAGE_SIZE = 60

export type Paging = {
  page: number; pages: number
  /** how many rows the page before this one ends at, and how many there are in all */
  from: number; count: number
  setPage: (page: number) => void
  /** turns to the page a row is on (one just added or edited) */
  showRow: (id: string) => void
}

/** `listed`: the search, filters and order, as one text. Another one starts again at page 1.
 *  `scroller` goes on the box that scrolls: a new page starts at its top. */
export function usePages<T extends { id: string }>(rows: T[], listed: string) {
  const [asked, setPage] = useState(1)
  const [was, setWas] = useState(listed)
  if (was !== listed) { setWas(listed); setPage(1) }
  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE))
  const page = Math.min(asked, pages), from = (page - 1) * PAGE_SIZE
  const shown = useMemo(() => rows.slice(from, from + PAGE_SIZE), [rows, from])

  const scroller = useRef<HTMLDivElement>(null)
  useEffect(() => { scroller.current?.scrollTo(0, 0) }, [page, listed])

  const latest = useRef(rows)
  latest.current = rows
  const showRow = useCallback((id: string) => {
    const i = latest.current.findIndex(r => r.id === id)
    if (i >= 0) setPage(Math.floor(i / PAGE_SIZE) + 1)
  }, [])
  const paging: Paging = { page, pages, from, count: rows.length, setPage, showRow }
  return { shown, scroller, paging }
}
