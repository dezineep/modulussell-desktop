// Stays under every list: how many are shown, the page numbers (when there is more than one page), the keys.
import Kbd, { HintRow } from './Kbd'
import Pagination from './Pagination'
import { PAGE_SIZE, type Paging } from './usePages'

export type Hint = { keys: { text?: string; icon?: string }[]; label: string }
const PAGE_KEYS: Hint = { keys: [{ text: '←' }, { text: '→' }], label: 'Page' }

/** `noun`: lowercase plural in "Showing 1–60 of 156 …"; `total`: everything there is, when filters show fewer. */
export default function TableFooter({ noun, paging, total = paging.count, keys, className = 'pt-[16px]' }: {
  noun: string; paging: Paging; total?: number; keys: Hint[]; className?: string
}) {
  const { page, pages, from, count, setPage } = paging
  const many = pages > 1
  return (
    <div className={`flex w-full shrink-0 items-center gap-[16px] ${className}`}>
      <p className="min-w-fit flex-1 font-normal leading-[normal] text-placeholder text-body-small whitespace-nowrap">
        {many ? `Showing ${from + 1}–${Math.min(from + PAGE_SIZE, count)} of ${count} ${noun}` : `Showing ${count} of ${total} ${noun}`}
      </p>
      {many && <Pagination page={page} pages={pages} onPage={setPage} />}
      <HintRow>
        {(many ? [PAGE_KEYS, ...keys] : keys).map(h => (
          <div key={h.label} className="flex gap-[4px] items-center shrink-0">
            {h.keys.map((k, i) => <Kbd key={i} icon={k.icon}>{k.text}</Kbd>)}
            <p className="font-normal leading-[normal] text-placeholder text-body-small whitespace-nowrap">{h.label}</p>
          </div>
        ))}
      </HintRow>
    </div>
  )
}
