// 03v · New bill · Add item by amount (pop-up) — Figma 5291:119693.
// A one-off line for this bill only (not saved to products): amount per item, quantity, optional name.
import { useEffect, useRef, useState } from 'react'
import Button from '../../components/ui/Button'
import { TextField } from '../../components/ui/Field'
import { KbdHint } from '../../components/ui/Kbd'
import { Modal, ModalHeader, Stepper, useKeys } from './parts'
import { rupees } from './data'
import DottedLine from '../../components/ui/DottedLine'

export default function AddByAmountModal({ onClose, onAdd }: { onClose: () => void; onAdd: (amount: number, qty: number, name: string) => void }) {
  const [amount, setAmount] = useState('')
  const [qty, setQty] = useState(1)
  const [name, setName] = useState('')
  const ref = useRef<HTMLInputElement>(null)
  const qtyRef = useRef<HTMLDivElement>(null)
  const nameRef = useRef<HTMLInputElement>(null)
  // 0 Amount · 1 Quantity · 2 Item name — ↑ ↓ move between them, Tab and clicks keep it in sync via focus
  const [at, setAt] = useState(0)
  const go = (i: number) => [ref, qtyRef, nameRef][i].current?.focus()
  useEffect(() => ref.current?.focus(), [])
  const n = Number(amount) || 0
  const ok = n > 0
  const add = () => { if (ok) onAdd(n, qty, name.trim()) }
  // on the outlined stepper: + / → one more, − / ← one less
  const step = (d: number) => (e: KeyboardEvent) => { if (at === 1) { e.preventDefault(); setQty(q => Math.max(1, q + d)) } }
  useKeys({
    Escape: onClose, Enter: e => { if (!(e.target instanceof HTMLButtonElement)) add() },
    ArrowDown: e => { e.preventDefault(); go(Math.min(at + 1, 2)) }, ArrowUp: e => { e.preventDefault(); go(Math.max(at - 1, 0)) },
    '+': step(1), '=': step(1), ArrowRight: step(1), '-': step(-1), ArrowLeft: step(-1),
  })

  return (
    <Modal width={560} gap={24} onClose={onClose}>
      <ModalHeader title="Add item by amount" subtitle="Only for this bill · not added to your products" onClose={onClose} />
      <div className="flex w-full flex-col gap-[24px]">
        <div className="flex w-full flex-col gap-[8px]">
          <p className="text-body-medium font-medium leading-[1.2] tracking-[-0.24px] text-secondary">Amount <span className="text-danger">*</span></p>
          <label onFocus={() => setAt(0)} className="flex w-full items-center gap-[8px] rounded-[14px] border-2 border-strong bg-surface px-[16px] py-[8px] transition-[border-color,box-shadow] duration-150 focus-within:border-brand">
            <span className="text-heading-h1 font-medium leading-[1.2] text-placeholder">₹</span>
            <input ref={ref} inputMode="decimal" value={amount} placeholder="0"
              onChange={e => setAmount(e.target.value.replace(/[^0-9.]/g, ''))}
              className="min-w-0 flex-1 bg-transparent text-heading-h1 font-medium leading-[1.2] text-default caret-brand outline-none placeholder:text-placeholder" />
          </label>
          <p className="text-body-small-plus leading-[1.2] text-placeholder">Price for 1 item</p>
        </div>
        <div className="flex w-full items-center justify-between">
          <p className="text-body-medium font-medium leading-[1.2] text-ink">Quantity</p>
          <div ref={qtyRef} tabIndex={-1} onFocus={() => setAt(1)} className={`rounded-[30px] outline-none transition-shadow duration-150 ${at === 1 ? 'shadow-[0_0_0_2px_var(--color-brand)]' : ''}`}>
            <Stepper qty={qty} onDec={() => setQty(q => Math.max(1, q - 1))} onInc={() => setQty(q => q + 1)} onSet={setQty} min={1} />
          </div>
        </div>
        <div className="flex w-full flex-col gap-[8px]">
          <p className="text-body-medium font-medium leading-[1.2] tracking-[-0.24px] text-secondary">Item name in bill <span className="font-normal text-placeholder">(Optional)</span></p>
          <TextField value={name} onChange={setName} placeholder="e.g. Maggi masala" inputRef={nameRef} inputProps={{ onFocus: () => setAt(2) }} />
        </div>
      </div>
      <DottedLine />
      {/* key hints on their own row, so the two buttons always fit inside the pop-up */}
      <div className="flex w-full flex-col gap-[16px]">
        <div className="flex flex-wrap items-center gap-[16px]">
          <KbdHint k={['↑', '↓']} label="Move" />
          <KbdHint k={['←', '→']} label="Quantity" />
        </div>
        <div className="flex w-full gap-[8px]">
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button fill className="flex-1" disabled={!ok} onClick={add} keys="Enter">{ok ? `Add to bill · ${rupees(Math.round(n * qty))}` : 'Add to bill'}</Button>
        </div>
      </div>
    </Modal>
  )
}
