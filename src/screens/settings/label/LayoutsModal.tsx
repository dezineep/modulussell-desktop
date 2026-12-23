// 18e11 · Start from a layout. Each card is the shop's own label in that layout.
import { useState } from 'react'
import Button from '../../../components/ui/Button'
import ModalShell from '../../../components/ui/ModalShell'
import PopupFooter from '../../../components/ui/PopupFooter'
import { StagePortal } from '../../../nav'
import { FittedLabel } from './LabelSticker'
import { applyLayout, type LabelContent, type LabelDesign, type LabelLayoutId } from './labelData'

const LAYOUTS: { id: LabelLayoutId; title: string; desc: string }[] = [
  { id: 'classic', title: 'Classic', desc: 'Everything stacked in the middle' },
  { id: 'side-by-side', title: 'Side by side', desc: 'Barcode left, name and price right' },
  { id: 'big-price', title: 'Big price', desc: 'Price first, easy to see on shelves' },
  { id: 'name-first', title: 'Name first', desc: 'Big product name on top' },
]

export default function LayoutsModal({ design, content, onApply, onClose }: { design: LabelDesign; content: LabelContent; onApply: (d: LabelDesign) => void; onClose: () => void }) {
  const [picked, setPicked] = useState(design.layout)
  const apply = () => { onApply(applyLayout(design, picked)); onClose() }
  const step = (by: number) => {
    const n = LAYOUTS[Math.min(3, Math.max(0, LAYOUTS.findIndex(l => l.id === picked) + by))].id
    setPicked(n)
    document.getElementById(`layout-${n}`)?.focus()
  }
  return (
    <StagePortal>
      <ModalShell width={820} title="Start from a layout" subtitle="Your details stay. Only their order, size and place change." onClose={onClose}
        footer={<PopupFooter hints={[{ k: ['←', '→'], label: 'Pick' }]} actions={<Button keys="Enter" onClick={apply}>Use this layout</Button>} />}>
        <div role="radiogroup" className="grid grid-cols-4 gap-[8px]" onKeyDown={e => {
          if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); step(e.key === 'ArrowRight' ? 1 : -1) }
          if (e.key === 'Enter') { e.preventDefault(); apply() }
        }}>
          {LAYOUTS.map(l => (
            <button key={l.id} id={`layout-${l.id}`} type="button" role="radio" aria-checked={picked === l.id} autoFocus={design.layout === l.id} onClick={() => setPicked(l.id)}
              className={`flex flex-col gap-[16px] rounded-[15px] border p-[8px] pb-[16px] text-left outline-none transition-colors ${picked === l.id ? 'border-[#261f8e] bg-[#f4f3fc]' : 'border-[#e4e4e4] hover:border-[#261f8e]/50'}`}>
              <span className="pointer-events-none flex h-[104px] w-full items-center justify-center">
                <FittedLabel design={applyLayout(design, l.id)} content={content} maxW={168} maxH={96} />
              </span>
              <span className="flex flex-col gap-[4px] px-[8px]">
                <span className={`text-[14px] font-medium leading-[1.2] ${picked === l.id ? 'text-[#261f8e]' : 'text-black'}`}>{l.title}</span>
                <span className="text-[12px] leading-[1.3] text-[#757575]">{l.desc}</span>
              </span>
            </button>
          ))}
        </div>
      </ModalShell>
    </StagePortal>
  )
}
