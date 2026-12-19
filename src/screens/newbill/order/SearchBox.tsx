// One search box for New Order: "polo" finds the product, then ", s, maroon" narrows its options (any order).
// Outlined while typing; Alt C key cap deselects, "/ Search" key cap brings the cursor back, ✕ clears.
import { macKeys } from '../../../components/platform'
import type { Ref } from 'react'
import { Keys } from '../../../components/ui/Kbd'

const SEARCH = '/figma/nb-search.svg'
// Hugeicons cancel-01 on the same 24 grid and grey as the search icon
const CLEAR = '/figma/nb-clear.svg'
const CAP = 'press -m-[4px] flex shrink-0 items-center gap-[4px] rounded-[8px] p-[4px] text-[13px] leading-[16px] text-[#737380] hover:bg-[#261f8e0a] cursor-pointer'

export default function SearchBox({ label, value, placeholder, ghost, on, inputRef, onChange, onFocus, onClear, onDeselect, onReselect, clearLabel = 'Clear', onEsc, onClearAll }: {
  label: string; value: string; placeholder: string
  /** light example shown right after the typed text, e.g. "S, Maroon" once a product is picked */
  ghost?: string
  /** the cursor is in the box (navy outline) */
  on: boolean
  inputRef: Ref<HTMLInputElement>
  onChange: (v: string) => void
  onFocus: () => void
  onClear: () => void
  /** Alt C key cap while the box is outlined */
  onDeselect?: () => void
  /** "/ Search" key cap once nothing is selected */
  onReselect?: () => void
  /** label on the Esc key cap shown while the box has text and the cursor */
  clearLabel?: string
  /** what the Esc cap does (defaults to onClear) */
  onEsc?: () => void
  /** Shift Esc: wipe product + options in one go (shown only when Esc would take several presses) */
  onClearAll?: () => void
}) {
  // keep the cursor where it is when a key cap or ✕ is clicked
  const cap = (fn: () => void) => ({ tabIndex: -1, onMouseDown: (e: React.MouseEvent) => e.preventDefault(), onClick: (e: React.MouseEvent) => { e.preventDefault(); fn() } })
  return (
    <label className="flex w-full shrink-0 flex-col gap-[8px]">
      <span className="truncate text-[13px] font-medium leading-[16px] text-[#424242]">{label}</span>
      <span className={`flex h-[51px] items-center gap-[8px] rounded-[20px] bg-white pl-[16px] ${value ? 'pr-[8px]' : 'pr-[16px]'} transition-[box-shadow] duration-150 ${on ? 'shadow-[inset_0_0_0_2px_#261f8e]' : 'shadow-[inset_0_0_0_1px_#dddddd]'}`}>
        <img alt="" className="block size-[18px] shrink-0" src={SEARCH} />
        <span className="relative flex min-w-0 flex-1 items-center">
          {/* the ghost sits behind the input: an invisible copy of the text pushes it to just after the caret */}
          {ghost && <span aria-hidden className="pointer-events-none absolute inset-0 flex items-center overflow-hidden whitespace-pre text-[16px]"><span className="invisible">{value}</span><span className="text-[#aba7a7]">{ghost}</span></span>}
          <input ref={inputRef} value={value} placeholder={placeholder} onChange={e => onChange(e.target.value)} onFocus={onFocus}
            spellCheck={false} autoComplete="off" className="relative min-w-0 flex-1 bg-transparent text-[16px] text-[#2b2b2b] outline-none placeholder:text-[#aba7a7]" />
        </span>
        {value && (
          <button type="button" data-kbd title={`${clearLabel} (Esc)`} aria-label={clearLabel} {...cap(onEsc ?? onClear)} className={CAP}>
            <Keys k="Esc" />{clearLabel}
          </button>
        )}
        {value && onClearAll && (
          <button type="button" data-kbd title="Clear all (Shift Esc)" aria-label="Clear all" {...cap(onClearAll)} className={CAP}>
            <Keys k={['Shift', 'Esc']} />Clear all
          </button>
        )}
        {on && onDeselect && (
          <button type="button" data-kbd title={macKeys('Remove the box outline (Alt C)')} aria-label="Remove the box outline" {...cap(onDeselect)} className={CAP}>
            <Keys k={['Alt', 'C']} />Deselect
          </button>
        )}
        {!on && onReselect && (
          <button type="button" data-kbd title="Back to search (/)" aria-label="Back to search" {...cap(onReselect)} className={CAP}>
            <Keys k="/" />Search
          </button>
        )}
        {value && (
          <button type="button" aria-label="Clear search" title="Clear (Esc)" {...cap(onClear)}
            className="press flex size-[32px] shrink-0 cursor-pointer items-center justify-center rounded-full hover:bg-[#f0f0f6]">
            <img alt="" className="block size-[18px]" src={CLEAR} />
          </button>
        )}
      </span>
    </label>
  )
}
