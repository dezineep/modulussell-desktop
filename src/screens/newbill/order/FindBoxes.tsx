// "Find item · 4 boxes" (Figma 03a 5599:55392 / 03n 5600:55390): 1 · Product, then 2–4 · the picked product's options.
import type { RefObject } from 'react'
import { Keys } from '../../../components/ui/Kbd'

const SEARCH = '/figma/nb-search.svg'
const CLEAR = '/figma/huge-cancel-01.svg'

export type BoxSpec = { label: string; placeholder: string; disabled: boolean }

export default function FindBoxes({ specs, values, focus, refs, onChange, onFocus, onClear, onDeselect, onReselect }: {
  specs: BoxSpec[]
  values: string[]
  focus: number
  refs: RefObject<(HTMLInputElement | null)[]>
  onChange: (i: number, v: string) => void
  onFocus: (i: number) => void
  onClear?: (i: number) => void
  /** Alt C key cap in the outlined product box (before ✕): drops the outline, keeps the text */
  onDeselect?: () => void
  /** "/ Search" key cap in the product box once nothing is selected: puts the cursor back */
  onReselect?: () => void
}) {
  return (
    <div className="flex w-full shrink-0 gap-[8px]">
      {specs.map((s, i) => {
        const on = focus === i && !s.disabled
        const hasVal = !s.disabled && values[i].length > 0
        return (
          <label key={i} className={`flex min-w-0 flex-col gap-[8px] ${i === 0 ? 'flex-[456_1_0]' : 'flex-[176_1_0]'}`}>
            <span className={`truncate text-[13px] font-medium leading-[16px] ${s.disabled ? 'text-[#8c8c8c]' : 'text-[#424242]'}`}>{s.label}</span>
            <span className={`flex h-[51px] items-center gap-[4px] rounded-[20px] pl-[16px] ${hasVal ? 'pr-[8px]' : 'pr-[16px]'} transition-[box-shadow,background-color] duration-150 ${
              s.disabled ? 'bg-[#f5f5f5] shadow-[inset_0_0_0_1.5px_#e4e4e4]' : on ? 'bg-white shadow-[inset_0_0_0_2px_#261f8e]' : 'bg-white shadow-[inset_0_0_0_1px_#dddddd]'}`}>
              {i === 0 && <img alt="" className="block size-[18px] shrink-0" src={SEARCH} />}
              <input ref={el => { refs.current![i] = el }} value={values[i]} disabled={s.disabled} placeholder={s.placeholder}
                onChange={e => onChange(i, e.target.value)} onFocus={() => onFocus(i)} spellCheck={false} autoComplete="off"
                className={`min-w-0 flex-1 bg-transparent outline-none text-[#2b2b2b] ${s.disabled ? 'text-[14px] placeholder:text-[#a8a8a8]' : 'text-[16px] placeholder:text-[#aba7a7]'}`} />
              {on && i === 0 && onDeselect && (
                <button type="button" tabIndex={-1} data-kbd title="Remove the box outline (Alt C)" aria-label="Remove the box outline"
                  onMouseDown={e => e.preventDefault()} onClick={e => { e.preventDefault(); onDeselect() }}
                  className="press -m-[4px] flex shrink-0 items-center gap-[4px] rounded-[8px] p-[4px] text-[13px] leading-[16px] text-[#737380] hover:bg-[#261f8e0a] cursor-pointer">
                  <Keys k={['Alt', 'C']} />Deselect
                </button>
              )}
              {i === 0 && focus < 0 && onReselect && (
                <button type="button" tabIndex={-1} data-kbd title="Back to search (/)" aria-label="Back to search"
                  onMouseDown={e => e.preventDefault()} onClick={e => { e.preventDefault(); onReselect() }}
                  className="press -m-[4px] flex shrink-0 items-center gap-[4px] rounded-[8px] p-[4px] text-[13px] leading-[16px] text-[#737380] hover:bg-[#261f8e0a] cursor-pointer">
                  <Keys k="/" />Search
                </button>
              )}
              {hasVal && onClear && (
                <button
                  type="button"
                  tabIndex={-1}
                  aria-label={`Clear ${s.label}`}
                  title="Clear (Esc)"
                  onMouseDown={e => e.preventDefault()}
                  onClick={e => { e.stopPropagation(); onClear(i) }}
                  className="group/clear press flex size-[26px] shrink-0 items-center justify-center rounded-full hover:bg-[#f0f0f6] cursor-pointer"
                >
                  <img alt="" className="block size-[14px] opacity-65 transition-opacity group-hover/clear:opacity-100" src={CLEAR} />
                </button>
              )}
            </span>
          </label>
        )
      })}
    </div>
  )
}
