// 03k2 · Pick from stock (pop-up · Space) — Figma 5659:56641. Picks how many come from each batch of the selected row;
// billing without it takes the oldest expiry first. ↑↓ batch, ← → (or + −) quantity, Enter one more from the batch, Ctrl Enter adds to bill, Esc cancels.
import { useState } from 'react'
import Button from '../../../components/ui/Button'
import { KbdHint, KBD_ENTER } from '../../../components/ui/Kbd'
import QtyInput from '../../../components/ui/QtyInput'
import { Modal, ModalHeader, useKeys } from '../parts'
import { batchKey, fmtWeight, rupees, type Cart } from '../data'
import type { Row } from './rows'

const HEAD = 'text-[13px] leading-[16px] text-[#737380]'
const COLS = ['w-[112px]', 'w-[176px]', 'w-[80px]', 'w-[72px]']

export default function BatchModal({ row, cart, onClose, onAdd, onWeigh }: {
  row: Row; cart: Cart; onClose: () => void
  /** batch no → quantity to keep in the bill (0 removes that batch line) */
  onAdd: (qty: Record<string, number>) => void
  /** loose item: weigh the picked batch in Enter quantity */
  onWeigh: (no: string) => void
}) {
  const batches = row.batches ?? []
  const loose = row.p.kind === 'weight' && !row.unit
  const [at, setAt] = useState(0)
  const [qty, setQty] = useState(() => Object.fromEntries(batches.map(b => [b.no, cart[batchKey(row.key, b.no)]?.qty ?? 0])))
  const step = (no: string, d: number) => setQty(q => ({ ...q, [no]: Math.max(0, Math.min(batches.find(b => b.no === no)!.stock, q[no] + d)) }))
  const count = Object.values(qty).reduce((s, n) => s + n, 0)
  const total = batches.reduce((s, b) => s + qty[b.no] * b.price, 0)
  const cur = batches[at]
  // batch lines already in the bill: setting them all to 0 removes them; otherwise Enter on an empty pick takes one from the row
  const had = batches.some(b => cart[batchKey(row.key, b.no)])
  const add = () => (loose ? onWeigh(cur.no) : onAdd(count || had ? qty : { ...qty, [cur.no]: 1 }))
  useKeys({
    // Enter only adds one more (like the New Order rows), so it never closes the pop-up by surprise; Ctrl Enter adds to the bill.
    // Loose items have no count here, so Enter weighs the batch.
    Escape: onClose, 'Ctrl+Enter': e => { e.preventDefault(); add() },
    Enter: e => { if (!(e.target instanceof HTMLButtonElement)) { e.preventDefault(); if (loose) add(); else step(cur.no, 1) } },
    ArrowDown: e => { e.preventDefault(); setAt(i => Math.min(i + 1, batches.length - 1)) },
    ArrowUp: e => { e.preventDefault(); setAt(i => Math.max(i - 1, 0)) },
    '+': () => !loose && step(cur.no, 1), '=': () => !loose && step(cur.no, 1), '-': () => !loose && step(cur.no, -1),
    ArrowRight: e => { if (!loose) { e.preventDefault(); step(cur.no, 1) } }, ArrowLeft: e => { if (!loose) { e.preventDefault(); step(cur.no, -1) } },
  })

  const unit = loose ? ' kg' : ''
  const inStock = batches.reduce((s, b) => s + b.stock, 0)
  const newMrp = batches.find(b => b.mrp !== batches[0].mrp)
  const what = [row.name, ...(row.unit ? row.badges.map(b => b[0]) : row.p.kind === 'single' ? [row.badges[0][0]] : [])].join(' · ')
  return (
    <Modal width={640} gap={24} onClose={onClose}>
      <ModalHeader title="Pick from stock" subtitle={`${what} · ${inStock}${unit} in ${batches.length} batches · ${batches[0].exp ? 'oldest expiry' : 'oldest batch'} is billed first`} onClose={onClose} />
      <div className="flex w-full flex-col gap-[4px]">
        <div className="flex h-[32px] items-center px-[16px]">
          {['Batch no.', 'Expiry', 'In stock', loose ? 'Per kg' : 'MRP'].map((h, i) => <span key={h} className={`${COLS[i]} ${HEAD}`}>{h}</span>)}
          <span className={`flex-1 text-right ${HEAD}`}>{loose ? 'Weight' : 'Qty'}</span>
        </div>
        {batches.map((b, i) => {
          const on = i === at
          const line = cart[batchKey(row.key, b.no)]
          return (
            <div key={b.no} onMouseEnter={() => setAt(i)}
              className={`flex h-[56px] items-center px-[16px] ${on ? 'rounded-[12px] bg-[#eeedfb] shadow-[inset_0_0_0_2px_#261f8e]' : 'border-b border-dashed border-[#e4e4e4]'}`}>
              <span className={`${COLS[0]} text-[16px] font-medium text-[#2b2b2b]`}>{b.no}</span>
              <span className={`${COLS[1]} flex items-center gap-[8px] text-[16px] text-[#2b2b2b]`}>
                {b.exp ?? <span className="text-[#8c8c8c]">No expiry</span>}{b.days != null && b.days <= 7 && <span className="text-[12px] font-medium text-[#e07a00]">{b.days}d left</span>}
              </span>
              <span className={`${COLS[2]} text-[16px] text-[#2b2b2b]`}>{b.stock}{unit}</span>
              <span className={`${COLS[3]} text-[16px] text-[#2b2b2b]`}>{rupees(loose ? b.price : b.mrp)}</span>
              <span className="flex flex-1 justify-end">
                {loose
                  ? <QtyInput weight={line?.grams != null ? (fmtWeight(line.grams).split(' ') as [string, string]) : undefined} active={on} onAdd={() => onWeigh(b.no)} />
                  : <QtyInput qty={qty[b.no]} active={on} onAdd={() => step(b.no, 1)} onInc={() => step(b.no, 1)} onDec={() => step(b.no, -1)}
                      onSet={n => setQty(q => ({ ...q, [b.no]: Math.max(0, Math.min(b.stock, n)) }))} />}
              </span>
            </div>
          )
        })}
        {newMrp && <p className="px-[16px] pt-[8px] text-[12px] leading-[14px] text-[#8c8c8c]">{newMrp.no} has a new MRP {rupees(newMrp.mrp)} · each batch sells at its own price</p>}
      </div>
      <div className="h-px w-full border-t border-dashed border-[#e4e4e4]" />
      <div className="flex w-full flex-col gap-[16px]">
        <div className="flex flex-wrap items-center gap-[16px]">
          <KbdHint k="Esc" label="Cancel" />
          {loose ? <KbdHint icon={KBD_ENTER} label="Weigh" /> : <KbdHint k="Ctrl" icon={KBD_ENTER} label="Add to bill" />}
          <KbdHint k={['↑', '↓']} label="Pick batch" />
          {!loose && <KbdHint k={['Enter', '←', '→']} label="Quantity" />}
        </div>
        <div className="flex w-full gap-[8px]">
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button fill className="flex-1" onClick={add}>
            {loose ? `Weigh from ${cur.no}` : count ? `Add ${count} to bill · ${rupees(total)}` : had ? 'Remove from bill' : `Add 1 from ${cur.no} · ${rupees(cur.price)}`}
          </Button>
        </div>
      </div>
    </Modal>
  )
}
