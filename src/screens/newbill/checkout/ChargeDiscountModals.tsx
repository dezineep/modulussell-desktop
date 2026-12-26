// 03q Additional charges · 03r Discount — Checkout pop-ups (Figma 5289:120459, 5289:120896).
import { useEffect, useRef, useState } from 'react'
import Button from '../../../components/ui/Button'
import { TextField } from '../../../components/ui/Field'
import PopupFooter from '../../../components/ui/PopupFooter'
import Kbd, { KBD_ENTER, KbdHint } from '../../../components/ui/Kbd'
import { Modal, ModalHeader, useKeys } from '../parts'
import { rupees } from '../data'

const chip = (on: boolean) => `press rounded-[30px] border px-[16px] py-[8px] text-body-small leading-[1.2] transition-colors ${on ? 'border-transparent bg-brand/10 font-medium text-brand' : 'border-default bg-surface text-default hover:border-strong'}`
const LABEL = 'text-body-medium font-medium leading-[1.2] text-secondary'
const num = (v: string) => v.replace(/[^0-9.]/g, '')

/** `selected`: opens with the amount selected, so typing replaces it */
export function AmountBox({ value, onChange, selected, invalid, children }: { value: string; onChange: (v: string) => void; selected?: boolean; invalid?: boolean; children?: React.ReactNode }) {
  const ref = useRef<HTMLInputElement>(null)
  useEffect(() => { ref.current?.focus(); if (selected) ref.current?.select() }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <label className={`flex w-full items-center gap-[8px] rounded-[14px] border-2 bg-surface py-[8px] pl-[16px] pr-[8px] transition-[border-color,box-shadow] duration-150 ${invalid ? 'border-input-border-error' : 'border-strong focus-within:border-brand'}`}>
      <span className="text-heading-h1 font-medium text-placeholder">₹</span>
      <input ref={ref} inputMode="decimal" value={value} placeholder="0" onChange={e => onChange(num(e.target.value))}
        className="min-w-0 flex-1 bg-transparent py-[4px] text-heading-h1 font-medium text-default caret-brand outline-none placeholder:text-placeholder" />
      {children}
    </label>
  )
}

const TYPES = [['Delivery', 'Delivery charges'], ['Packaging', 'Packaging charges'], ['Service', 'Service charges'], ['Installation', 'Installation charges']] as const

type ChargeTypes = readonly (readonly [string, string])[]

/** `types`, `subtitle` and `note`: a purchase order has its own */
export function AddChargeModal({ onClose, onAdd, types = TYPES, subtitle = 'Delivery, packaging or any other charge on this bill', note = 'Added after discount · GST at the rate of the items' }: { types?: ChargeTypes; subtitle?: string; note?: string; onClose: () => void; onAdd: (name: string, amount: number) => void }) {
  const [type, setType] = useState(0)
  const [name, setName] = useState<string>(types[0][1])
  const [amount, setAmount] = useState('')
  const n = Number(amount) || 0
  const add = () => { if (n > 0) onAdd(name.trim() || types[type][1], n) }
  useKeys({ Escape: onClose, 'Ctrl+Enter': add, Enter: add })
  const pickType = (i: number) => { setType(i); setName(types[i][1]) }
  // Alt 1–4 pick the charge type even while typing (physical keys, so Mac ⌥ works)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const i = Number(e.code.replace(/^(Digit|Numpad)/, '')) - 1
      if (!e.altKey || e.ctrlKey || e.metaKey || !/^(Digit|Numpad)[1-4]$/.test(e.code)) return
      e.preventDefault(); e.stopPropagation(); pickType(i)
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [])
  // ↑ ↓ move between Name on bill and Amount
  const onArrows = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return
    const inputs = [...e.currentTarget.querySelectorAll('input')]
    const i = inputs.indexOf(e.target as HTMLInputElement)
    const next = inputs[i + (e.key === 'ArrowDown' ? 1 : -1)]
    if (i < 0 || !next) return
    e.preventDefault(); next.focus(); next.select()
  }
  return (
    <Modal width={560} gap={24} onClose={onClose} className="!p-[24px]">
      <ModalHeader title="Additional charges" subtitle={subtitle} onClose={onClose} />
      <div className="flex w-full flex-col gap-[16px]" onKeyDown={onArrows}>
        <div className="flex flex-col gap-[4px]">
          <div className="label-row flex items-center justify-between"><p className={LABEL}>Charge type</p><KbdHint k={['Alt', '1–4']} label="Choose" /></div>
          <div className="flex flex-wrap gap-[8px]">
            {types.map(([t], i) => (
              <button key={t} type="button" className={`${chip(type === i)} flex items-center gap-[8px]`} onClick={() => pickType(i)}>
                {t}<Kbd>{String(i + 1)}</Kbd>
              </button>
            ))}
          </div>
        </div>
        <label className="flex flex-col gap-[4px]"><span className={LABEL}>Name on bill</span><TextField value={name} onChange={setName} placeholder="e.g. Delivery charges" /></label>
        <div className="flex flex-col gap-[4px]">
          <p className={LABEL}>Amount <span className="text-danger">*</span></p>
          <AmountBox value={amount} onChange={setAmount} />
          <p className="text-body-small text-placeholder">{note}</p>
        </div>
      </div>
      <PopupFooter hints={[{ k: ['↑', '↓'], label: 'Field' }, { k: 'Ctrl', icon: KBD_ENTER, label: 'Add charge' }]}
        actions={<><Button size="md" variant="secondary" onClick={onClose}>Cancel</Button><Button size="md" disabled={!n} onClick={add}>{n ? `Add charge · ${rupees(n)}` : 'Add charge'}</Button></>} />
    </Modal>
  )
}

export function DiscountModal({ itemsTotal, current, note = 'Spread over every item, so GST is on the price after discount', onClose, onApply }: { note?: string; itemsTotal: number; current: number; onClose: () => void; onApply: (amount: number) => void }) {
  const [unit, setUnit] = useState<'₹' | '%'>('₹')
  const [value, setValue] = useState(current ? String(current) : '')
  const roundOff = itemsTotal % 100 === 0 ? 0 : itemsTotal % 50
  const v = Number(value) || 0
  const off = Math.min(itemsTotal, Math.round(unit === '%' ? (itemsTotal * Math.min(v, 100)) / 100 : v))
  const apply = () => onApply(off)
  useKeys({ Escape: onClose, 'Ctrl+Enter': apply, Enter: apply })
  return (
    <Modal width={560} gap={24} onClose={onClose} className="!p-[24px]">
      <ModalHeader title="Discount" subtitle={`On the whole bill · items total ${rupees(itemsTotal)}`} onClose={onClose} />
      <div className="flex w-full flex-col gap-[8px]">
        <AmountBox value={value} onChange={setValue}>
          <span className="flex rounded-[16px] bg-brand/6 p-[4px]">
            {(['₹', '%'] as const).map(u => (
              <button key={u} type="button" onClick={() => setUnit(u)} className={`press rounded-[12px] px-[8px] py-[4px] text-body-medium font-medium transition-colors ${unit === u ? 'bg-surface text-brand' : 'text-placeholder'}`}>{u}</button>
            ))}
          </span>
        </AmountBox>
        <div className="flex flex-wrap gap-[8px]">
          <button type="button" className={chip(off === 0)} onClick={() => { setUnit('₹'); setValue('') }}>None</button>
          {[20, 50].map(d => <button key={d} type="button" className={chip(unit === '₹' && v === d)} onClick={() => { setUnit('₹'); setValue(String(d)) }}>₹{d}</button>)}
          {roundOff > 0 && <button type="button" className={chip(unit === '₹' && v === roundOff)} onClick={() => { setUnit('₹'); setValue(String(roundOff)) }}>Round off −₹{roundOff}</button>}
        </div>
        {note && <p className="text-body-small text-placeholder">{note}</p>}
      </div>
      <PopupFooter hints={[{ k: 'Esc', label: 'Cancel' }, { k: 'Ctrl', icon: KBD_ENTER, label: 'Apply' }]}
        actions={<><Button size="md" variant="secondary" onClick={onClose}>Cancel</Button><Button size="md" onClick={apply}>{off ? `Apply discount · ${rupees(off)}` : 'Remove discount'}</Button></>} />
    </Modal>
  )
}
