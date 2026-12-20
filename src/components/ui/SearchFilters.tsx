// Search bar row + filter pills row on list pages (Orders, Customers, Products, Offers): always 8px apart.
import type { ReactNode } from 'react'

export default function SearchFilters({ children }: { children: ReactNode }) {
  return <div className="flex w-full shrink-0 flex-col gap-[8px]">{children}</div>
}
