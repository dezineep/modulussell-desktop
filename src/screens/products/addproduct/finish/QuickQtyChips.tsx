// Quick quantity chips (More details · Product Info). One set for the counter (New Order · Enter quantity) and BUY.
import { useState } from 'react'
import { Toggle } from '../stock/parts'
import type { AddProductDraft } from '../addProductState'

const imgTrash = '/icons/trash.svg'
const imgUnit = '/figma/apbuy-unit-chevron.svg'

export default function QuickQtyChips({ draft, onChange }: { draft?: AddProductDraft; onChange?: (patch: Partial<AddProductDraft>) => void }) {
  const [on, setOn] = useState(draft?.quickChipsOn ?? true)
  const [chips, setChips] = useState<string[]>(draft?.buyQuickChips ?? ['500 g', '1 kg', '2 kg'])
  const [fresh, setFresh] = useState<number | null>(null)
  const [text, setText] = useState('')
  const [unit, setUnit] = useState<'kg' | 'g'>('kg')

  const save = (next: string[]) => { setChips(next); onChange?.({ buyQuickChips: next }) }
  const add = () => {
    const n = Number(text.trim())
    if (!n) return
    const next = [...chips, `${n.toLocaleString('en-IN')} ${unit}`]
    save(next); setFresh(next.length - 1); setText('')
  }

  return (
    <div className="flex flex-col gap-[8px] w-full">
      <div className="flex gap-[16px] items-center w-full">
        <div className="flex flex-1 flex-col gap-[4px] leading-[1.2] min-w-0">
          <p className="font-medium text-[14px] text-black">Quick quantity chips</p>
          <p className="font-normal text-[#8a8989] text-[12px]">Tap one to add that amount · on the counter (Alt 1–5) and on BUY</p>
        </div>
        <Toggle on={on} onChange={v => { setOn(v); onChange?.({ quickChipsOn: v }) }} />
      </div>
      {on && (
        <div className="row-in flex flex-col gap-[8px] w-full">
          {chips.length > 0 && (
            <div className="flex gap-[8px] items-center w-full">
              {chips.map((c, i) => (
                <div key={`${c}-${i}`}
                  className={`${fresh === i ? 'row-in ' : ''}flex flex-1 min-w-0 gap-[8px] h-[44px] items-center justify-between p-[8px] pl-[16px] rounded-[16px] border border-[#e4e4e4] bg-white`}>
                  <p className="font-medium leading-none text-[#2b2b2b] text-[16px] tracking-[-0.48px] whitespace-nowrap truncate">{c}</p>
                  <button type="button" aria-label={`Remove ${c}`} onClick={() => { save(chips.filter((_, j) => j !== i)); setFresh(null) }} className="press shrink-0">
                    <img alt="" className="block size-[18px]" src={imgTrash} />
                  </button>
                </div>
              ))}
            </div>
          )}
          {chips.length < 5 && (
            <label className="bg-white border-2 border-[#c4c4c4] focus-within:border-[#261f8e] flex gap-[8px] h-[44px] items-center p-[8px] pl-[16px] rounded-[16px] w-[253px]">
              <input value={text} placeholder="Enter quantity"
                onChange={e => setText(e.target.value.replace(/[^0-9.]/g, ''))}
                onKeyDown={e => { if (e.key === 'Enter' && text) { e.preventDefault(); add() } }}
                className="flex-1 min-w-0 bg-transparent outline-none font-normal leading-[1.2] text-[#2b2b2b] text-[16px] placeholder:text-[#8c8c8c]" />
              <button type="button" onClick={() => setUnit(u => (u === 'kg' ? 'g' : 'kg'))} className="press flex gap-[4px] items-center shrink-0" aria-label="Change unit">
                <span className="font-medium leading-[1.2] text-[#261f8e] text-[14px]">{unit}</span>
                <img alt="" className="block size-[18px]" src={imgUnit} />
              </button>
            </label>
          )}
        </div>
      )}
    </div>
  )
}
