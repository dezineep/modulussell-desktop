// PR2 · Edit price (mobile Figma 6212:57707): a new selling price for one item, on this bill only.
// The discount shows inside the box as you type; what the shop paid for it, and the profit left, right under it.
import { useState } from 'react'
import Button from '../../components/ui/Button'
import PopupFooter from '../../components/ui/PopupFooter'
import { KBD_ENTER, Keys } from '../../components/ui/Kbd'
import { AmountBox } from './checkout/ChargeDiscountModals'
import { Modal, ModalHeader, useKeys } from './parts'
import { byId, linePrice, rupees, topPrice, usualPrice, type Cart } from './data'
import { purchasePrice } from './saveBill'

const money = (n: number) => rupees(Math.round(n * 100) / 100)
const range = (a: number, b: number) => (a === b ? money(a) : `${money(a)}–${money(b).slice(1)}`)

/** "Profit ₹15", "Loss ₹5": what selling at `price` leaves, when it was bought at `lo` to `hi`. */
function gain(price: number, lo: number, hi: number): { text: string; loss?: boolean } {
  if (price >= hi) return { text: price === lo ? 'No profit' : `Profit ${range(price - hi, price - lo)}` }
  return { text: price >= lo ? `Loss up to ${money(hi - price)}` : `Loss ${range(lo - price, hi - price)}`, loss: true }
}

export default function EditPriceModal({ cart, id, onClose, onSave }: { cart: Cart; id: string; onClose: () => void; /** null: back to the usual price */ onSave: (price: number | null) => void }) {
  const l = cart[id], p = byId[id], usual = usualPrice(cart, id), top = topPrice(p), cost = purchasePrice(id)
  const [value, setValue] = useState(String(l.unit))
  const n = Number(value) || 0, over = n > top, ok = n > 0 && !over
  const { was, off } = linePrice(p, { ...l, unit: n || l.unit })
  const left = cost && ok ? gain(n, ...cost) : null
  const reset = () => setValue(String(usual))
  const on = (f: () => void) => (e: KeyboardEvent) => { e.preventDefault(); e.stopPropagation(); f() } // the page behind has its own Enter and Esc
  const save = () => { if (ok) onSave(n === usual ? null : n) }
  useKeys({ Escape: on(onClose), Enter: on(save), 'Ctrl+Enter': on(save), 'Alt+b': on(reset) })
  const tags = id.includes('~') ? p.tags.map(t => t[0]) : []

  return (
    <Modal width={560} gap={24} onClose={onClose} className="!p-[24px]">
      <ModalHeader title="Edit price" subtitle={[p.name, ...tags].join(' · ')} onClose={onClose} />
      <div className="flex w-full flex-col gap-[4px]">
        <div className="flex items-center justify-between gap-[16px] text-body-medium leading-[1.2]">
          <p className="font-medium text-secondary">{l.grams != null ? 'Price for 1 kg' : 'Price for 1 item'}</p>
          <p className="text-placeholder">Only for this bill</p>
        </div>
        <AmountBox value={value} onChange={v => setValue(/^\d*\.?\d{0,2}/.exec(v)![0])} selected invalid={over}>
          <span className="flex shrink-0 items-center gap-[8px] pr-[8px] text-body-medium">
            {was && <span className="text-placeholder line-through">{was}</span>}
            {off && ok && <span className="font-medium text-success">{off}</span>}
          </span>
        </AmountBox>
        <div className="flex min-h-[24px] items-center justify-between gap-[16px] text-body-medium leading-[1.2]">
          {over ? <p role="alert" className="text-danger">More than MRP {rupees(top)}</p>
            : cost ? <p role="status" className="flex flex-wrap gap-x-[4px] text-tertiary">
                <span>Purchase price</span><span className="font-medium text-default">{range(...cost)}</span>
                {left && <><span>·</span><span className={`font-medium ${left.loss ? 'text-warning-710' : 'text-success'}`}>{left.text}</span></>}
              </p>
            : <span />}
          {n !== usual && <button type="button" onClick={reset} className="press flex shrink-0 items-center gap-[8px] font-medium text-brand hover:underline">Back to {rupees(usual)}<Keys k={['Alt', 'B']} /></button>}
        </div>
      </div>
      <PopupFooter hints={[{ k: 'Esc', label: 'Cancel' }, { icon: KBD_ENTER, label: 'Save' }]}
        actions={<><Button size="md" variant="secondary" onClick={onClose}>Cancel</Button><Button size="md" disabled={!ok} onClick={save}>Save price</Button></>} />
    </Modal>
  )
}
