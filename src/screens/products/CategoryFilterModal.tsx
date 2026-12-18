import { useEffect, useRef, useState } from 'react'
import { SearchField } from '../../components/ui/Field'
import { FrameBox, StagePortal } from '../../nav'
import Overlay from '../../components/ui/Overlay'
import CloseButton from '../../components/ui/CloseButton'
import { useExit } from '../../components/ui/useExit'
import Kbd from '../../components/ui/Kbd'
import { CATEGORY_GROUPS } from './data'

type Props = {
  selected: string | null
  onSelect: (categoryLabel: string | null) => void
  onClose: () => void
}

function CategoryTile({ label, img, active, onClick }: { label: string; img: string; active: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="flex flex-col gap-[6px] items-center rounded-[14px] shrink-0 w-[89px] group"
    >
      <div
        className={`relative bg-white flex flex-col items-center justify-center rounded-[999px] shrink-0 size-[70px] transition-colors ${
          active ? 'border-[1.5px] border-[#261f8e]' : 'border border-[#e4e4e4] group-hover:border-[#261f8e]/50'
        }`}
      >
        <img alt={label} className="size-[52px] object-contain pointer-events-none" src={img} />
        {active && (
          <img alt="" className="absolute left-[50.5px] -top-[1.5px] size-[18px]" src="/figma/prod-cat-check.svg" />
        )}
      </div>
      <p className={`font-medium leading-[1.2] text-[12px] text-center w-full ${active ? 'text-[#261f8e]' : 'text-[#424242]'}`}>
        {label}
      </p>
    </button>
  )
}

export default function CategoryFilterModal({ selected, onSelect, onClose }: Props) {
  const [closing, close] = useExit(onClose)
  const [draft, setDraft] = useState<string | null>(selected)
  const [query, setQuery] = useState('')
  const closeRef = useRef(close)
  closeRef.current = close
  const applyRef = useRef<() => void>(() => {})

  applyRef.current = () => {
    onSelect(draft)
    close()
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.stopPropagation(); closeRef.current() }
      if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); applyRef.current() }
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [])

  const q = query.trim().toLowerCase()
  const filterItems = <T extends readonly { id: string; label: string; img: string }[]>(items: T) =>
    q ? items.filter(i => i.label.toLowerCase().includes(q)) : items

  const dairy = filterItems(CATEGORY_GROUPS[0].items)
  const frozen = filterItems(CATEGORY_GROUPS[1].items)
  const dryFruits = filterItems(CATEGORY_GROUPS[2].items)
  const others = filterItems(CATEGORY_GROUPS[3].items)

  const toggle = (label: string) => {
    const next = draft === label ? null : label
    setDraft(next)
    onSelect(next)
    close()
  }

  return (
    <StagePortal>
      <div className="absolute inset-0 flex items-center justify-center">
        <div className={closing ? 'fade-out' : ''}><Overlay onClick={close} /></div>
        <FrameBox className="flex items-center justify-center">
          <div className={`relative bg-white flex flex-col gap-[24px] overflow-hidden p-[28px] rounded-[28px] w-[628px] max-h-[calc(100%-40px)] ${closing ? 'pop-out' : 'pop-in'}`}>
            <div className="flex gap-[12px] items-center w-full shrink-0">
              <div className="flex flex-1 flex-col gap-[4px] min-w-0 leading-[1.1]">
                <p className="font-medium text-[20px] text-black tracking-[-0.4px]">Filter by category</p>
                <p className="font-normal text-[#757575] text-[12px] tracking-[-0.24px]">Show products from one category</p>
              </div>
              <CloseButton onClick={close} />
            </div>

            <div className="flex flex-col gap-[24px] overflow-y-auto no-scrollbar pr-[2px] flex-1 min-h-0">
              <SearchField size="popup" value={query} onChange={setQuery} placeholder="Search categories" />

              {dairy.length > 0 && (
                <div className="flex flex-col gap-[4px] w-full">
                  <div className="flex items-start justify-between leading-[1.2] text-[12px] w-full">
                    <p className="font-medium text-black">Dairy Products</p>
                    <p className="font-normal text-[#8a8989]">{dairy.length} categories</p>
                  </div>
                  <div className="flex flex-wrap gap-[8px] items-start w-full pt-[4px]">
                    {dairy.map(c => (
                      <CategoryTile key={c.id} label={c.label} img={c.img} active={draft === c.label} onClick={() => toggle(c.label)} />
                    ))}
                  </div>
                </div>
              )}

              {(frozen.length > 0 || dryFruits.length > 0) && (
                <div className="flex gap-[32px] items-start w-full">
                  {frozen.length > 0 && (
                    <div className="flex flex-1 flex-col gap-[4px] min-w-0">
                      <div className="flex items-start justify-between leading-[1.2] text-[12px] w-full">
                        <p className="font-medium text-black">Frozen Foods</p>
                        <p className="font-normal text-[#8a8989]">{frozen.length} categories</p>
                      </div>
                      <div className="flex flex-wrap gap-[8px] items-start w-full pt-[4px]">
                        {frozen.map(c => (
                          <CategoryTile key={c.id} label={c.label} img={c.img} active={draft === c.label} onClick={() => toggle(c.label)} />
                        ))}
                      </div>
                    </div>
                  )}
                  {dryFruits.length > 0 && (
                    <div className="flex flex-1 flex-col gap-[4px] min-w-0">
                      <div className="flex items-start justify-between leading-[1.2] text-[12px] w-full">
                        <p className="font-medium text-black">Dry Fruits &amp; Spices</p>
                        <p className="font-normal text-[#8a8989]">{dryFruits.length} categories</p>
                      </div>
                      <div className="flex flex-wrap gap-[8px] items-start w-full pt-[4px]">
                        {dryFruits.map(c => (
                          <CategoryTile key={c.id} label={c.label} img={c.img} active={draft === c.label} onClick={() => toggle(c.label)} />
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {others.length > 0 && (
                <div className="flex flex-col gap-[4px] w-full">
                  <div className="flex items-start justify-between leading-[1.2] text-[12px] w-full">
                    <p className="font-medium text-black">Others</p>
                    <p className="font-normal text-[#8a8989]">1 category</p>
                  </div>
                  <div className="flex flex-wrap gap-[8px] items-start w-full pt-[4px]">
                    {others.map(c => (
                      <CategoryTile key={c.id} label={c.label} img={c.img} active={draft === c.label} onClick={() => toggle(c.label)} />
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between w-full shrink-0 pt-[2px]">
              <div className="flex gap-[16px] items-center py-[2px]">
                <div className="flex gap-[6px] items-center">
                  <Kbd>Esc</Kbd>
                  <p className="text-[#8a8989] text-[12px]">Close</p>
                </div>
                <div className="flex gap-[6px] items-center">
                  <Kbd icon="/figma/prod-kbd-enter.svg">Enter</Kbd>
                  <p className="text-[#8a8989] text-[12px]">Apply filter</p>
                </div>
              </div>
              {draft && (
                <button
                  onClick={() => { onSelect(null); close() }}
                  className="font-medium text-[#261f8e] text-[13px] hover:underline"
                >
                  Clear filter
                </button>
              )}
            </div>
          </div>
        </FrameBox>
      </div>
    </StagePortal>
  )
}
