// Orders · Offline pop-ups (Figma section 3465:62418): 06b Order details → Print invoice → 06c Print bill.
// Overlay covers the whole stage; each pop-up sits in a centred <FrameBox> at its Figma frame coordinates (1440×1032).
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import Overlay from '../../../components/ui/Overlay'
import Button, { SheetButtons } from '../../../components/ui/Button'
import PopupFooter from '../../../components/ui/PopupFooter'
import { KBD_ENTER } from '../../../components/ui/Kbd'
import { FrameBox } from '../../../nav'
import { ModalHeader } from '../../newbill/checkout/parts'
import PrintBillBody from '../../newbill/checkout/PrintBill'
import { billById } from '../../../data/bills'
import type { ReceiptInfo } from '../../newbill/checkout/Receipt'
import BillDetails from './BillDetails'
import '../../newbill/checkout/checkout.css' // .co-root line-height rounding (matches Figma text boxes)

import { rupees, type Order } from '../data'

export type OrderSummary = Order
type Step = 'details' | 'print'

/** Pop-up frame position/size per step, straight from the Figma frames. */
const FRAME: Record<Step, CSSProperties> = {
  details: { left: 230, top: 211, width: 980 }, // 06b 3223:33830
  print: { left: 280, top: 131, width: 880 },   // 06c 3278:38316
}

/** 06c receipt values that differ from the checkout 04c receipt. */
const RECEIPT: Omit<ReceiptInfo, 'billNo' | 'customer' | 'total'> = {
  dateTime: '11/11/2026 · 10:42 am',
  lines: [
    ['Amul Taaza Milk 1 L', 2, 68], ['Amul Masti Dahi 400 g', 2, 60], ['Local Butter', 1, 58], ['Tata Tea Gold 1 kg', 1, 590],
    ['Bengali Rasgulla 1 kg', 1, 340], ['Sugar 5 kg', 1, 245], ['Parle-G 100 g', 3, 10], ['Fortune Sunflower Oil 1 L', 1, 226],
  ],
}

function Modal({ step, children }: { step: Step; children: ReactNode }) {
  return (
    <FrameBox>
      <div role="dialog" aria-modal className="co-root absolute bg-surface flex flex-col gap-[24px] items-start overflow-clip p-[24px] rounded-[28px]" style={FRAME[step]}>
        <SheetButtons>{children}</SheetButtons>
      </div>
    </FrameBox>
  )
}

export default function OrderDetailsFlow({ order, onClose, initialStep = 'details' }: {
  order: OrderSummary; onClose: () => void
  /** dev/preview only */
  initialStep?: Step
}) {
  const [step, setStep] = useState<Step>(initialStep)
  const back = () => setStep('details')

  // keyboard: Esc closes 06b / cancels 06c; Ctrl+Enter = Save and print
  const keys = useRef<(e: KeyboardEvent) => void>(() => {})
  keys.current = (e: KeyboardEvent) => {
    if (document.querySelector('[data-popup]')) return // Edit order / Return items / Cancel order on top
    if (e.key === 'Escape') (step === 'print' ? back : onClose)()
    else if (step === 'print' && e.key === 'Enter' && (e.ctrlKey || e.metaKey)) onClose()
    else return
    e.preventDefault()
  }
  useEffect(() => {
    const h = (e: KeyboardEvent) => keys.current(e)
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [])

  return (
    <>
      <Overlay onClick={step === 'print' ? back : onClose} />
      {step === 'details' ? (
        <Modal step="details">
          <BillDetails order={order} onClose={onClose} onPrint={() => setStep('print')} />
        </Modal>
      ) : (
        <Modal step="print">
          <ModalHeader size="sm" title="Print bill" subtitle={`Order ID ${order.id} · ${order.customer} · ${rupees(order.amount)}`} onClose={back} />
          <PrintBillBody bill={billById(order.id)?.receipt} receipt={{ ...RECEIPT, billNo: order.id, customer: order.customer, total: rupees(order.amount) }} />
          <PopupFooter
            hints={[{ k: 'Esc', label: 'Cancel' }, { k: ['↑', '↓'], label: 'Choose' }, { k: 'Ctrl', icon: KBD_ENTER, label: 'Save and print' }]}
            actions={<>
              <Button variant="secondary" onClick={back}>Cancel</Button>
              <Button onClick={onClose}>Save and print</Button>
            </>}
          />
        </Modal>
      )}
    </>
  )
}
