// "Find item · 4 boxes" (Figma 03a 5599:55392 / 03n 5600:55390): 1 · Product, then 2–4 · the picked product's options.
import type { RefObject } from 'react'

const SEARCH = '/figma/nb-search.svg'

export type BoxSpec = { label: string; placeholder: string; disabled: boolean }

export default function FindBoxes({ specs, values, focus, refs, onChange, onFocus }: {
  specs: BoxSpec[]
  values: string[]
  focus: number
  refs: RefObject<(HTMLInputElement | null)[]>
  onChange: (i: number, v: string) => void
  onFocus: (i: number) => void
}) {
  return (
    <div className="flex w-full shrink-0 gap-[8px]">
      {specs.map((s, i) => {
        const on = focus === i && !s.disabled
        return (
          <label key={i} className={`flex min-w-0 flex-col gap-[8px] ${i === 0 ? 'flex-[456_1_0]' : 'flex-[176_1_0]'}`}>
            <span className={`truncate text-[13px] font-medium leading-[16px] ${s.disabled ? 'text-[#8c8c8c]' : 'text-[#424242]'}`}>{s.label}</span>
            <span className={`flex h-[51px] items-center gap-[4px] rounded-[20px] px-[16px] transition-[box-shadow,background-color] duration-150 ${
              s.disabled ? 'bg-[#f5f5f5] shadow-[inset_0_0_0_1.5px_#e4e4e4]' : on ? 'bg-white shadow-[inset_0_0_0_2px_#261f8e]' : 'bg-white shadow-[inset_0_0_0_1px_#dddddd]'}`}>
              {i === 0 && <img alt="" className="block size-[18px] shrink-0" src={SEARCH} />}
              <input ref={el => { refs.current![i] = el }} value={values[i]} disabled={s.disabled} placeholder={s.placeholder}
                onChange={e => onChange(i, e.target.value)} onFocus={() => onFocus(i)} spellCheck={false} autoComplete="off"
                className={`min-w-0 flex-1 bg-transparent outline-none text-[#2b2b2b] ${s.disabled ? 'text-[14px] placeholder:text-[#a8a8a8]' : 'text-[16px] placeholder:text-[#aba7a7]'}`} />
            </span>
          </label>
        )
      })}
    </div>
  )
}
