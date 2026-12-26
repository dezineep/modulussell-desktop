// 03b · Pick items · Enter quantity (pop-up) — Figma 3233:35534 (modal 3233:36224). For loose / by-weight items.
import { useState } from 'react'
import Button from '../../components/ui/Button'
import { SlidingPill, useSlidingPill } from '../../components/ui/SlidingPill'
import { KbdHint } from '../../components/ui/Kbd'
import { ICON } from './assets'
import { Modal, ModalHeader, useKeys } from './parts'
import { byId, rupees, type CartLine, type Product } from './data'

type Unit = 'g' | 'kg' | 'rs'
const UNIT_LABEL: Record<Unit, string> = { g: 'Gram', kg: 'Kg', rs: '₹ Rupees' }

function RoundIcon({ src, label, onClick }: { src: string; label: string; onClick: () => void }) {
  return (
    <button onClick={onClick} aria-label={label} className="bg-surface flex h-[43px] items-center px-[16px] py-[8px] rounded-[20px] shrink-0">
      <img alt="" className="block size-[20px]" src={src} />
    </button>
  )
}

function UnitSwitch({ unit, onChange, active }: { unit: Unit; onChange: (u: Unit) => void; active?: boolean }) {
  const { track, box, animate } = useSlidingPill(unit)
  return (
    <div ref={track} className={`relative flex items-center rounded-[24px] w-[216px] transition-shadow ${active ? 'shadow-[0_0_0_2px_var(--color-brand)]' : 'shadow-[inset_0_0_0_1px_--alpha(var(--color-brand)/10%)]'}`}>
      <SlidingPill box={box} animate={animate} className="bg-brand/10 rounded-[20px]" />
      {(Object.keys(UNIT_LABEL) as Unit[]).map(u => (
        <button key={u} type="button" tabIndex={-1} data-pill={u} onClick={() => onChange(u)}
          className={`relative flex flex-[1_0_0] items-center justify-center min-w-px px-[16px] py-[8px] rounded-[20px] font-medium leading-[1.2] text-caption tracking-[-0.2px] whitespace-nowrap transition-colors duration-200 ${u === unit ? 'text-brand' : 'text-neutral-530'}`}>
          {UNIT_LABEL[u]}
        </button>
      ))}
    </div>
  )
}

export default function EnterQuantityModal({ p, grams, onClose, onAdd }: { p: Product & { kind: 'weight' }; grams?: number; onClose: () => void; onAdd: (grams: number) => void }) {
  // grams per typed unit; ₹ converts the amount at the product's rate (₹100 of ₹650/kg = 154 g)
  const UNITS: Unit[] = ['g', 'kg', 'rs']
  const per: Record<Unit, number> = { g: 1, kg: 1000, rs: 1000 / p.perKg }
  const show = (gr: number, u: Unit) => String(+(gr / per[u]).toFixed(u === 'rs' ? 0 : 3))
  const [unit, setUnit] = useState<Unit>(grams && grams < 1000 ? 'g' : 'kg') // opens on Kg, the middle option
  const [val, setVal] = useState(grams ? show(grams, unit) : '')
  const g = Math.round((parseFloat(val) || 0) * per[unit])
  const ok = g >= p.minG
  const step = (d: number) => {
    setVal(unit === 'rs' ? String(Math.max(0, (parseFloat(val) || 0) + d * 10)) : show(Math.max(0, g + d * 100), unit))
  }
  const switchUnit = (u: Unit) => { if (u !== unit) { setUnit(u); if (g) setVal(show(g, u)) } }
  const add = () => ok && onAdd(g)
  // the product's own Quick quantity chips (Add product · More details); Alt 1–5 picks one
  const chips = (p.chips ?? []).slice(0, 5).map(c => {
    const [n, u] = c.split(' ')
    return { c, g: Math.round(parseFloat(n) * (u === 'kg' ? 1000 : 1)) }
  })
  const pickChip = (cg: number) => { const u: Unit = cg >= 1000 ? 'kg' : 'g'; setUnit(u); setVal(show(cg, u)) }
  const altKeys = Object.fromEntries(chips.map((x, i) => [`Alt+${i + 1}`, (e: KeyboardEvent) => { e.preventDefault(); pickChip(x.g) }]))
  // ↑ ↓ move between the rows: quantity · Gram/Kg/Rupees · Quick qty chips (the input keeps focus for typing).
  // ← → then act on that row: quantity steps like − + (100 g / ₹10), the switcher changes unit, the chips move chip.
  const ROWS = chips.length ? (['qty', 'unit', 'chips'] as const) : (['qty', 'unit'] as const)
  const [row, setRow] = useState<'qty' | 'unit' | 'chips'>('qty')
  const onChip = unit === 'rs' ? -1 : chips.findIndex(x => x.g === g)
  const vert = (d: number) => (e: KeyboardEvent) => {
    e.preventDefault()
    const next = ROWS[Math.max(0, Math.min(ROWS.length - 1, ROWS.indexOf(row as never) + d))]
    if (next === 'chips' && onChip < 0) pickChip(chips[0].g) // landing on the chips picks the first one
    setRow(next)
  }
  const arrow = (d: number) => (e: KeyboardEvent) => {
    e.preventDefault()
    if (row === 'unit') switchUnit(UNITS[Math.max(0, Math.min(2, UNITS.indexOf(unit) + d))])
    else if (row === 'chips' && chips.length) pickChip(chips[Math.max(0, Math.min(chips.length - 1, (onChip < 0 ? 0 : onChip + d)))].g)
    else step(d)
  }
  // Ctrl ← / Ctrl → step through Gram · Kg · Rupees (stops at the ends)
  const unitKey = (d: number) => (e: KeyboardEvent) => { e.preventDefault(); switchUnit(UNITS[Math.max(0, Math.min(2, UNITS.indexOf(unit) + d))]) }
  useKeys({ Escape: onClose, Enter: add, ArrowLeft: arrow(-1), ArrowRight: arrow(1), ArrowUp: vert(-1), ArrowDown: vert(1), 'Ctrl+ArrowLeft': unitKey(-1), 'Ctrl+ArrowRight': unitKey(1), ...altKeys })
  const rate = unit === 'g' ? `₹${+(p.perKg / 1000).toFixed(3)}/g` : unit === 'rs' ? `${g} g at ₹${p.perKg}/kg` : `₹${p.perKg}/kg`

  return (
    <Modal width={480} cy={517.5} gap={24} onClose={onClose}>
      <div className="flex flex-col gap-[24px] items-start w-full">
        <ModalHeader title="Enter Quantity" subtitle={`Minimum Qty: ${p.minG}g`} onClose={onClose} />
        <div className="flex flex-col gap-[16px] items-center w-full">
          <div className="flex items-center justify-between w-full">
            <div className="flex flex-col gap-[4px] items-start">
              <p className="font-medium leading-[1.1] text-brand text-body-small tracking-[-0.24px]">Total Price</p>
              <p className="font-semibold leading-[1.2] text-heading-h2 text-ink tracking-[-0.5px] whitespace-nowrap">{rupees(Math.round((g / 1000) * p.perKg))}</p>
            </div>
            <div className="flex flex-col gap-[4px] items-end text-right">
              <p className="font-normal leading-[1.1] text-neutral-460 text-body-small tracking-[-0.24px] whitespace-nowrap">Rate per weight</p>
              <p className="font-medium leading-[1.2] text-neutral-530 text-body-large tracking-[-0.4px] whitespace-nowrap">{rate}</p>
            </div>
          </div>
          <div className="flex flex-col gap-[8px] items-center">
            <div className="flex items-center">
              <RoundIcon src={ICON.minus} label="Less" onClick={() => step(-1)} />
              <div className={`bg-surface flex items-center p-[16px] rounded-[25px] shrink-0 w-[150px] transition-shadow ${row === 'qty' ? 'shadow-[inset_0_0_0_2px_var(--color-brand)]' : 'shadow-[inset_0_0_0_1px_var(--color-neutral-330)]'}`}>
                <input autoFocus value={val} placeholder="0" inputMode="decimal"
                  onChange={e => { if (/^\d*\.?\d{0,3}$/.test(e.target.value)) { setVal(e.target.value); setRow('qty') } }}
                  className="w-full min-w-px h-[30px] p-0 bg-transparent outline-none font-semibold leading-none text-neutral-790 placeholder:text-placeholder text-display-medium text-center tracking-[-0.9px]" />
              </div>
              <RoundIcon src={ICON.plus} label="More" onClick={() => step(1)} />
            </div>
            <UnitSwitch unit={unit} onChange={switchUnit} active={row === 'unit'} />
          </div>
          {chips.length > 0 && (
            <div className="flex flex-wrap justify-center gap-[8px]">
              {chips.map(x => (
                <button key={x.c} type="button" tabIndex={-1} onClick={() => { pickChip(x.g); setRow('chips') }}
                  className={`press rounded-full bg-surface outline-none px-[16px] py-[8px] text-body-medium font-medium leading-[17px] transition-shadow ${x.g === g ? 'text-brand shadow-[inset_0_0_0_2px_var(--color-brand)]' : 'text-default shadow-[inset_0_0_0_1px_var(--color-neutral-200)] hover:shadow-[inset_0_0_0_1px_var(--color-brand)]'}`}>
                  {x.c}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
      <Button className="w-full" disabled={!ok} onClick={add} keys="Enter">Add to Bill</Button>
      <div className="flex flex-wrap gap-x-[16px] gap-y-[8px] items-center">
        {chips.length > 0 && <KbdHint k={['Alt', `1–${chips.length}`]} label="Quick qty" />}
        <KbdHint k={['↑', '↓']} label="Move" />
        <KbdHint k={['←', '→']} label={row === 'unit' ? 'Gram / Kg / Rupees' : row === 'chips' ? 'Switch qty' : 'Less / more'} />
      </div>
    </Modal>
  )
}

/** Weight of a loose item on the bill, at the price typed there when there is one. */
export function LineWeight({ id, line, onClose, onSave }: { id: string; line?: CartLine; onClose: () => void; onSave: (grams: number) => void }) {
  const p = byId[id] as Product & { kind: 'weight' }
  return <EnterQuantityModal p={line?.priced ? { ...p, perKg: line.unit } : p} grams={line?.grams} onClose={onClose} onAdd={onSave} />
}
