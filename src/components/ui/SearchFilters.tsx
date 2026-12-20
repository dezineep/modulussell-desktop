// List-page header block: the search/toolbar row, then the filter pills (or the selection bar), 8px apart.
// The search row stays visible while rows are ticked; the selection bar takes the filter row's place.
// `selecting` sets data-selecting so toolbar parts wrapped in FoldOnSelect fold away in CSS.
import type { ReactNode } from 'react'

export default function SearchFilters({ children, selecting = false }: { children: ReactNode; selecting?: boolean }) {
  return <div data-selecting={selecting || undefined} className="group/sf flex w-full shrink-0 flex-col gap-[8px]">{children}</div>
}

/** A toolbar part that clashes with bulk actions while rows are ticked (Orders' Excel, Products' List/Grid):
 *  folds to zero width and fades; the -8px margin eats the toolbar's 8px gap. Must sit inside SearchFilters. */
export function FoldOnSelect({ children }: { children: ReactNode }) {
  return (
    <div className="grid shrink-0 grid-cols-[1fr] transition-[grid-template-columns,opacity,margin,visibility] duration-300 ease-[cubic-bezier(.3,.7,.2,1)] group-data-[selecting]/sf:grid-cols-[0fr] group-data-[selecting]/sf:opacity-0 group-data-[selecting]/sf:invisible group-data-[selecting]/sf:-ml-[8px]">
      <div className="min-w-0 overflow-hidden whitespace-nowrap">{children}</div>
    </div>
  )
}
