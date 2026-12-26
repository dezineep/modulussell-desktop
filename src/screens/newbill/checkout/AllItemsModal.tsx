// 03v Checkout · All items (Figma 5299:121134): every bill line as a small card, plus "Add by amount".
import { useEffect, useRef, useState } from 'react'
import Button from '../../../components/ui/Button'
import PopupFooter from '../../../components/ui/PopupFooter'
import { KBD_ENTER, Keys } from '../../../components/ui/Kbd'
import { Modal, ModalHeader, useKeys } from '../parts'
import { AddItemButtons } from './LeftColumn'
import ItemCards, { PriceHint } from './ItemCards'
import { lineTotal, rupees, type Cart } from '../data'

export default function AllItemsModal({ cart, paused, onInc, onDec, onPrice, onWeight, onByAmount, onItems, onScan, onClose }: {
  cart: Cart; /** Edit price or the weight is open over it */ paused: boolean; onInc: (id: string) => void; onDec: (id: string) => void; onPrice: (id: string) => void; onWeight: (id: string) => void; onByAmount: () => void; onItems: () => void; onScan: () => void; onClose: () => void
}) {
  const ids = Object.keys(cart).reverse() // newest line on top
  const qty = ids.reduce((t, id) => t + cart[id].qty, 0)
  const total = ids.reduce((t, id) => t + lineTotal(cart[id]), 0)
  const go = (f: () => void) => (e: KeyboardEvent) => { e.preventDefault(); f() }
  // ↑ ↓ pick an item, ← → (or − +) change its qty, E its price; a loose item has no − + buttons
  const [hi, setHi] = useState(-1)
  const list = useRef<HTMLDivElement>(null)
  useEffect(() => { list.current?.querySelectorAll('[data-item]')[hi]?.scrollIntoView({ block: 'nearest' }) }, [hi])
  const move = (d: number) => go(() => setHi(h => Math.max(0, Math.min(ids.length - 1, h + d))))
  const at = ids[hi] as string | undefined
  const qtyBy = (f: (id: string) => void) => go(() => { if (at && cart[at].grams == null) f(at) })
  const price = go(() => ids.length && onPrice(at ?? ids[0]))
  useKeys(paused ? {} : {
    Escape: onClose, Enter: onClose, 'Alt+m': go(onItems), 'Alt+s': go(onScan), ArrowDown: move(1), ArrowUp: move(-1), e: price, E: price,
    ArrowRight: qtyBy(onInc), '+': qtyBy(onInc), '=': qtyBy(onInc), ArrowLeft: qtyBy(onDec), '-': qtyBy(onDec),
  })
  return (
    <Modal width={720} gap={16} onClose={onClose} className="!p-[24px]">
      <ModalHeader title={`All items · ${ids.length}`} subtitle={`${qty} qty · Gross Amount ${rupees(total)}`} onClose={onClose} />
      <button type="button" onClick={onByAmount} className="press flex w-full items-center gap-[16px] rounded-[16px] border border-default px-[16px] py-[8px] text-left transition-colors hover:border-brand">
        <svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--color-brand)" strokeWidth="1.8" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg>
        <span className="flex flex-1 flex-col gap-[4px]">
          <span className="text-body-medium font-medium leading-[1.2] text-brand">Item not in list? Add by amount</span>
          <span className="text-body-small text-placeholder">Type a name and price · no need to save it</span>
        </span>
        <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--color-neutral-490)" strokeWidth="2" strokeLinecap="round"><path d="m9 6 6 6-6 6" /></svg>
      </button>
      <div className="flex w-full flex-col gap-[8px]">
        <div className="flex w-full items-center justify-between"><PriceHint /><span data-kbd className="flex items-center gap-[8px] text-body-small text-placeholder"><Keys k={['↑', '↓']} />Select<Keys k={['←', '→']} />Qty</span></div>
        <div ref={list} className="max-h-[420px] w-full overflow-y-auto slim-scrollbar edge-bar">
          <ItemCards ids={ids} cart={cart} hi={hi} onInc={onInc} onDec={onDec} onPrice={onPrice} onWeight={onWeight} />
        </div>
      </div>
      <PopupFooter hints={[{ k: 'Esc', label: 'Close' }, { icon: KBD_ENTER, label: 'Done' }]}
        left={<AddItemButtons onItems={onItems} onScan={onScan} />}
        actions={<><Button size="md" variant="secondary" onClick={onClose}>Close</Button><Button size="md" onClick={onClose}>Done</Button></>} />
    </Modal>
  )
}
