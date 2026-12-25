// 03v Checkout · All items (Figma 5299:121134): every bill line with its stepper, plus "Add by amount".
import Button from '../../../components/ui/Button'
import PopupFooter from '../../../components/ui/PopupFooter'
import { KBD_ENTER } from '../../../components/ui/Kbd'
import { Modal, ModalHeader, ProductRow, useKeys } from '../parts'
import { AddItemButtons } from './LeftColumn'
import { byId, lineTotal, rupees, type Cart } from '../data'

export default function AllItemsModal({ cart, onInc, onDec, onByAmount, onItems, onScan, onClose }: {
  cart: Cart; onInc: (id: string) => void; onDec: (id: string) => void; onByAmount: () => void; onItems: () => void; onScan: () => void; onClose: () => void
}) {
  const ids = Object.keys(cart).reverse() // newest line on top
  const qty = ids.reduce((t, id) => t + cart[id].qty, 0)
  const total = ids.reduce((t, id) => t + lineTotal(cart[id]), 0)
  const go = (f: () => void) => (e: KeyboardEvent) => { e.preventDefault(); f() }
  useKeys({ Escape: onClose, Enter: onClose, 'Alt+m': go(onItems), 'Alt+s': go(onScan) })
  return (
    <Modal width={720} gap={16} onClose={onClose} className="!p-[24px]">
      <ModalHeader title={`All items · ${ids.length}`} subtitle={`${qty} qty · Items total ${rupees(total)}`} onClose={onClose} />
      <button type="button" onClick={onByAmount} className="press flex w-full items-center gap-[16px] rounded-[16px] border border-default px-[16px] py-[8px] text-left transition-colors hover:border-brand">
        <svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--color-brand)" strokeWidth="1.8" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg>
        <span className="flex flex-1 flex-col gap-[4px]">
          <span className="text-body-medium font-medium leading-[1.2] text-brand">Item not in list? Add by amount</span>
          <span className="text-body-small text-placeholder">Type a name and price · no need to save it</span>
        </span>
        <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--color-neutral-490)" strokeWidth="2" strokeLinecap="round"><path d="m9 6 6 6-6 6" /></svg>
      </button>
      <div className="flex max-h-[420px] w-full flex-col overflow-y-auto slim-scrollbar edge-bar">
        {ids.map((id, i) => (
          <div key={id} className={`py-[8px] ${i ? 'border-t border-dashed border-default' : ''}`}>
            <ProductRow inCart p={byId[id]} line={cart[id]} onAdd={() => onInc(id)} onInc={() => onInc(id)} onDec={() => onDec(id)} />
          </div>
        ))}
      </div>
      <PopupFooter hints={[{ k: 'Esc', label: 'Close' }, { icon: KBD_ENTER, label: 'Done' }]}
        left={<AddItemButtons onItems={onItems} onScan={onScan} />}
        actions={<><Button size="md" variant="secondary" onClick={onClose}>Close</Button><Button size="md" onClick={onClose}>Done</Button></>} />
    </Modal>
  )
}
