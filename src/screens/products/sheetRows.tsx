// Row parts shared by the sheets that edit many products at once (Edit prices, Add new stock).
import type { FocusEvent, KeyboardEvent, ReactNode } from 'react'
import { Thumb, ValueChips } from './addproduct/variants/bits'

/** A field is selected whole on arrival, so typing replaces it; ← → then go straight to the field beside it (arrowFields moves from the edge of the text). */
export const selectKeys = {
  onFocus: (e: FocusEvent<HTMLInputElement>) => e.currentTarget.select(),
  onKeyDown: (e: KeyboardEvent<HTMLInputElement>) => {
    const el = e.currentTarget, end = e.key === 'ArrowRight' ? el.value.length : e.key === 'ArrowLeft' ? 0 : null
    if (end !== null && !e.shiftKey && el.selectionStart === 0 && el.selectionEnd === el.value.length) el.setSelectionRange(end, end)
  },
}

/** "3 variants ›": unfolds the rows under it */
export function UnfoldButton({ open, onClick, children }: { open: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" aria-expanded={open} onClick={onClick} className="flex items-center gap-[4px] self-start whitespace-nowrap text-body-small font-medium text-brand">
      {children}<img alt="" src="/figma/ap-chevron-right.svg" className={`size-[16px] transition-transform duration-300 ${open ? 'rotate-90' : ''}`} />
    </button>
  )
}

/** Photo, then the product's name or the variant's chips, with one small line under it */
export function ItemCell({ img, photo, name, values, children }: { img?: string | null; /** in place of the plain photo */ photo?: ReactNode; name: string; values?: string[]; children?: ReactNode }) {
  return (
    <div className="flex min-w-0 items-center gap-[8px]">
      {photo ?? <Thumb src={img ?? undefined} />}
      <div className="flex min-w-0 flex-col gap-[4px]">
        {values ? <ValueChips values={values} /> : <p className="truncate text-body-medium text-ink">{name}</p>}
        {children}
      </div>
    </div>
  )
}
