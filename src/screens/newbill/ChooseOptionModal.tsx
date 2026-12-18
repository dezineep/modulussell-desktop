// 03a · Pick items · Choose option (pop-up) — Figma 3233:34784 (modal 3233:35474).
import { useState } from 'react'
import Button from '../../components/ui/Button'
import { KbdHint, KBD_ENTER } from '../../components/ui/Kbd'
import { ICON } from './assets'
import { Modal, ModalHeader, Tag, useKeys } from './parts'
import type { Choice, OptionGroup, Product } from './data'

function ChoiceChip({ c, selected, priced, onClick }: { c: Choice; selected: boolean; priced: boolean; onClick: () => void }) {
  const out = priced && c.stock === 0
  const look = out
    ? 'bg-[#f6f6f9] border border-[#ebebed] cursor-default'
    : selected
      ? 'bg-[rgba(38,31,142,0.06)] border-[1.5px] border-[#261f8e] text-[#261f8e]'
      : 'bg-white border border-[#dedede]'
  return (
    <button onClick={out ? undefined : onClick}
      className={`flex flex-col items-center px-[16px] rounded-[10px] shrink-0 leading-[normal] whitespace-nowrap ${priced ? 'gap-[2px] py-[8px]' : 'py-[10px]'} ${look}`}>
      <span className={`text-[15px] ${selected && !out ? 'font-semibold' : 'font-medium'} ${out ? 'text-[#b8b8bd]' : selected ? '' : 'text-[#424242]'}`}>{c.label}</span>
      {priced && (
        <span className={`text-[11px] ${out ? 'font-normal text-[#cc5959]' : selected ? 'font-medium' : 'font-normal text-[#7a7a7a]'}`}>
          {out ? 'Out of stock' : `₹${c.price}`}
        </span>
      )}
    </button>
  )
}

function Group({ g, sel, onPick }: { g: OptionGroup; sel: number; onPick: (i: number) => void }) {
  const priced = g.choices.some(c => c.price != null)
  return (
    <div className="flex flex-col gap-[10px] items-start w-full">
      <div className="flex items-center justify-between w-full leading-[normal] whitespace-nowrap">
        <p className="font-medium text-[#212126] text-[14px]">{g.name}</p>
        {g.hint && <p className="font-normal text-[#7a7a7a] text-[12px]">{g.hint}</p>}
      </div>
      <div className={`flex flex-wrap items-start w-full ${priced ? 'gap-[10px_8px]' : 'gap-[8px]'}`}>
        {g.choices.map((c, i) => <ChoiceChip key={c.label} c={c} priced={priced} selected={i === sel} onClick={() => onPick(i)} />)}
      </div>
    </div>
  )
}

export default function ChooseOptionModal({ p, onClose, onAdd }: { p: Product & { kind: 'options' }; onClose: () => void; onAdd: (label: string, price: number) => void }) {
  const [sel, setSel] = useState(() => p.groups.map(g => g.def))
  const picked = p.groups.map((g, i) => g.choices[sel[i]])
  const priced = picked.find(c => c.price != null)!
  const canAdd = (priced.stock ?? 1) > 0
  const add = () => canAdd && onAdd(picked.map(c => c.label).join(' · '), priced.price!)
  useKeys({ Escape: onClose, Enter: add })

  return (
    <Modal width={480} cy={517} gap={20} onClose={onClose}>
      <div className="flex flex-col gap-[20px] items-start w-full">
        <ModalHeader title={p.name} subtitle={p.subtitle} onClose={onClose} gap={6} tint={0.11} />
        {p.groups.map((g, gi) => (
          <Group key={g.name} g={g} sel={sel[gi]} onPick={i => setSel(s => s.map((v, k) => (k === gi ? i : v)))} />
        ))}
        <p className={`font-normal leading-[normal] text-[12px] w-full ${canAdd ? 'text-[#01ae0f]' : 'text-[#cc5959]'}`}>
          {picked.map(c => c.label).join(' · ')} · {canAdd ? `${priced.stock} in stock` : 'Out of stock'}
        </p>
        <img alt="" className="block h-px w-full" src={ICON.dashLine} />
      </div>
      <div className="flex gap-[16px] items-center py-[2px]">
        <KbdHint icon={KBD_ENTER} label="Add to bill" />
        <KbdHint k="Esc" label="Close" />
      </div>
      <div className="flex gap-[12px] items-center w-full">
        <div className="flex flex-[1_0_0] flex-col gap-[4px] items-start min-w-px">
          <div className="flex gap-[6px] items-baseline leading-none whitespace-nowrap">
            <span className="font-semibold text-[25px] text-black">₹{priced.price}</span>
            {priced.mrp && <span className="font-normal line-through text-[#b0b0b0] text-[14px]">₹{priced.mrp}</span>}
          </div>
          {priced.mrp && <Tag tag={[`${Math.round(((priced.mrp - priced.price!) / priced.mrp) * 100)}% OFF`, 'green']} />}
        </div>
        <Button className="w-[190px]" disabled={!canAdd} onClick={add}>Add to bill</Button>
      </div>
    </Modal>
  )
}
