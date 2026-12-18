// 03b · Pick items · Enter quantity (pop-up) — Figma 3233:35534 (modal 3233:36224). For loose / by-weight items.
import { useState } from 'react'
import Button from '../../components/ui/Button'
import { SlidingPill, useSlidingPill } from '../../components/ui/SlidingPill'
import { KbdHint, KBD_ENTER } from '../../components/ui/Kbd'
import { ICON } from './assets'
import { Modal, ModalHeader, useKeys } from './parts'
import { rupees, type Product } from './data'

type Unit = 'g' | 'kg'

function RoundIcon({ src, label, onClick }: { src: string; label: string; onClick: () => void }) {
  return (
    <button onClick={onClick} aria-label={label} className="bg-white flex h-[43px] items-center px-[16px] py-[8px] rounded-[20px] shrink-0">
      <img alt="" className="block size-[20px]" src={src} />
    </button>
  )
}

function UnitSwitch({ unit, onChange }: { unit: Unit; onChange: (u: Unit) => void }) {
  const { track, box, animate } = useSlidingPill(unit)
  return (
    <div ref={track} className="relative border border-[rgba(38,31,142,0.1)] flex items-center rounded-[24px] w-[132px]">
      <SlidingPill box={box} animate={animate} className="bg-[rgba(38,31,142,0.1)] rounded-[20px]" />
      {(['g', 'kg'] as Unit[]).map(u => (
        <button key={u} data-pill={u} onClick={() => onChange(u)}
          className={`relative flex flex-[1_0_0] items-center justify-center min-w-px px-[16px] py-[8px] rounded-[20px] font-medium leading-[1.2] text-[10px] tracking-[-0.2px] whitespace-nowrap transition-colors duration-200 ${u === unit ? 'text-[#261f8e]' : 'text-[#848484]'}`}>
          {u === 'g' ? 'Gram' : 'Kg'}
        </button>
      ))}
    </div>
  )
}

export default function EnterQuantityModal({ p, grams, onClose, onAdd }: { p: Product & { kind: 'weight' }; grams?: number; onClose: () => void; onAdd: (grams: number) => void }) {
  const [unit, setUnit] = useState<Unit>(grams && grams >= 1000 ? 'kg' : 'g')
  const [val, setVal] = useState(grams ? String(unit === 'kg' ? grams / 1000 : grams) : '')
  const g = Math.round((parseFloat(val) || 0) * (unit === 'kg' ? 1000 : 1))
  const ok = g >= p.minG
  const step = (d: number) => {
    const next = Math.max(0, g + d * 100)
    setVal(String(unit === 'kg' ? next / 1000 : next))
  }
  const switchUnit = (u: Unit) => { if (u !== unit) { setUnit(u); if (g) setVal(String(u === 'kg' ? g / 1000 : g)) } }
  const add = () => ok && onAdd(g)
  useKeys({ Escape: onClose, Enter: add })
  const rate = unit === 'kg' ? `₹${p.perKg}/kg` : `₹${+(p.perKg / 1000).toFixed(3)}/g`

  return (
    <Modal width={480} cy={517.5} gap={20} onClose={onClose}>
      <div className="flex flex-col gap-[24px] items-start w-full">
        <ModalHeader title="Enter Quantity" subtitle={`Minimum Qty: ${p.minG}g`} onClose={onClose} />
        <div className="flex flex-col gap-[16px] items-center w-full">
          <div className="flex items-center justify-between w-full">
            <div className="flex flex-col gap-[4px] items-start">
              <p className="font-medium leading-[1.1] text-[#261f8e] text-[12px] tracking-[-0.24px]">Total Price</p>
              <p className="font-semibold leading-[1.2] text-[20px] text-black tracking-[-0.5px] whitespace-nowrap">{rupees(Math.round((g / 1000) * p.perKg))}</p>
            </div>
            <div className="flex flex-col gap-[4px] items-end text-right">
              <p className="font-normal leading-[1.1] text-[#979696] text-[12px] tracking-[-0.24px] whitespace-nowrap">Rate per weight</p>
              <p className="font-medium leading-[1.2] text-[#858585] text-[16px] tracking-[-0.4px] whitespace-nowrap">{rate}</p>
            </div>
          </div>
          <div className="flex flex-col gap-[8px] items-center">
            <div className="flex items-center">
              <RoundIcon src={ICON.minus} label="Less" onClick={() => step(-1)} />
              <div className="bg-white border border-[#c4c3c3] flex items-center p-[16px] rounded-[25px] shrink-0 w-[150px]">
                <input autoFocus value={val} placeholder="0" inputMode="decimal"
                  onChange={e => /^\d*\.?\d{0,3}$/.test(e.target.value) && setVal(e.target.value)}
                  className="w-full min-w-px h-[30px] p-0 bg-transparent outline-none font-semibold leading-none text-[#454545] placeholder:text-[#8c8c8c] text-[30px] text-center tracking-[-0.9px]" />
              </div>
              <RoundIcon src={ICON.plus} label="More" onClick={() => step(1)} />
            </div>
            <UnitSwitch unit={unit} onChange={switchUnit} />
          </div>
        </div>
      </div>
      <Button size="md" className="w-full" disabled={!ok} onClick={add}>Add to Bill</Button>
      <div className="flex gap-[16px] items-center py-[2px]">
        <KbdHint k="0–9" label="Type quantity" />
        <KbdHint icon={KBD_ENTER} label="Add to bill" />
        <KbdHint k="Esc" label="Close" />
      </div>
    </Modal>
  )
}
