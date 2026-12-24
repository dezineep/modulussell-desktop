// Page numbers of a long list: always the first and last page, with the pages around the current one: ‹ 1 … 6 7 8 … 51 ›.
// Never more than 7 numbers, and always 7 when there are that many pages, so ‹ › stay in place while clicking through.
import type { ReactNode } from 'react'

function PageBtn({ children, label, current, disabled, onClick }: { children: ReactNode; label?: string; current?: boolean; disabled?: boolean; onClick: () => void }) {
  return (
    <button type="button" aria-label={label} aria-current={current ? 'page' : undefined} disabled={disabled} onClick={onClick}
      className={`flex h-[32px] min-w-[40px] shrink-0 items-center justify-center rounded-[30px] px-[8px] text-[13px] font-medium leading-[normal] whitespace-nowrap ${
        current ? 'bg-[rgba(38,31,142,0.1)] text-[#261f8e]' : 'border border-[#e4e4e4] bg-white text-[#424242]'} ${disabled ? 'cursor-default opacity-40' : 'hover:border-[#261f8e]'}`}>
      {children}
    </button>
  )
}

const span = (from: number, to: number) => Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => from + i)

/** The numbers to show; null = "…" */
function numbers(page: number, pages: number): (number | null)[] {
  if (pages <= 7) return span(1, pages)
  if (page <= 4) return [...span(1, 5), null, pages]
  if (page >= pages - 3) return [1, null, ...span(pages - 4, pages)]
  return [1, null, ...span(page - 1, page + 1), null, pages]
}

export default function Pagination({ page, pages, onPage }: { page: number; pages: number; onPage: (page: number) => void }) {
  return (
    <nav className="flex shrink-0 items-center gap-[8px]">
      <PageBtn label="Previous page" disabled={page <= 1} onClick={() => onPage(page - 1)}><img alt="" className="block size-[18px]" src="/figma/27259a21-b7f9-4171-b1e3-e0692ea7d170.svg" /></PageBtn>
      {numbers(page, pages).map((n, i) => (n
        ? <PageBtn key={n} current={n === page} onClick={() => onPage(n)}>{n}</PageBtn>
        : <span key={`gap-${i}`} className="w-[40px] text-center text-[13px] font-medium text-[#8b8b8b]">…</span>))}
      <PageBtn label="Next page" disabled={page >= pages} onClick={() => onPage(page + 1)}><img alt="" className="block size-[18px]" src="/figma/87a14901-b7d3-4813-b814-6c515c52243c.svg" /></PageBtn>
    </nav>
  )
}
