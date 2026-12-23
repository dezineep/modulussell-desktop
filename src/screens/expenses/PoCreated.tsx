// 19o · Purchase order created: the same pop-up as Bill paid (04b), built from its shared parts:
// Paid card + vendor on the left, the PO receipt (items, order total, stock updated, total paid) on the right.
import { useEffect, useState } from 'react'
import Toast from '../../components/ui/Toast'
import ModalShell from '../../components/ui/ModalShell'
import PopupFooter from '../../components/ui/PopupFooter'
import Button from '../../components/ui/Button'
import { KBD_ENTER } from '../../components/ui/Kbd'
import { useKeys } from '../newbill/parts'
import { ContactBlock, PAID_ICONS, PaidCard, Receipt } from '../newbill/checkout/BillPaid'
import '../newbill/checkout/checkout.css'
import { inr, num, type Expense } from './data'

export default function PoCreated({ po, onClose }: { po: Expense; onClose: () => void }) {
  const [note, setNote] = useState<string | null>(null)
  useKeys({ Enter: onClose })
  // S share · D download · P print (same keys as Bill paid)
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.target instanceof HTMLInputElement) return
      const m: Record<string, string> = { KeyS: 'PO shared on WhatsApp', KeyD: 'PO downloaded', KeyP: 'PO sent to printer' }
      if (m[e.code]) { e.preventDefault(); setNote(m[e.code]) }
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [])
  const d = po.po!
  const id = po.name.split('·').pop()!.trim()
  const n = d.items.length, items = `${n} ${n === 1 ? 'item' : 'items'}`
  const paid = po.via !== 'Unpaid'
  const qty = d.items.map(i => `${num(i.qty)} ${i.unit}`).join(' + ')
  return (
    <ModalShell title="Purchase order created" subtitle={`${id} · ${d.vendor} · ${items}`} width={940} onClose={onClose}
      footer={<PopupFooter hints={[{ icon: KBD_ENTER, label: 'Done' }, { k: 'Esc', label: 'Close' }]}
        actions={<>
          <Button variant="secondary" keys="S" onClick={() => setNote('PO shared on WhatsApp')}>Share PO</Button>
          <Button variant="secondary" icon={PAID_ICONS.download} keys="D" aria-label="Download PO" onClick={() => setNote('PO downloaded')} />
          <Button variant="secondary" icon={PAID_ICONS.print} keys="P" aria-label="Print PO" onClick={() => setNote('PO sent to printer')} />
          <Button keys="Enter" onClick={onClose}>Done</Button>
        </>} />}>
      <div className="flex gap-[24px] items-start overflow-clip w-full">
        <div className="flex flex-col gap-[24px] shrink-0 w-[340px]">
          <PaidCard amount={inr(po.amount)} status={paid ? `Paid · ${po.via}` : 'Not paid yet'} time={`${po.date} · just now`} id={`PO ID : ${id}`} />
          <ContactBlock label="Vendor" name={d.vendor} phone={d.phone} />
        </div>
        <Receipt title={`${items} · ${qty}`}
          lines={d.items.map(i => ({ chip: `${num(i.qty)} ${i.unit}`, name: i.name, rate: `₹${i.price} ${i.per}`, price: inr(num(i.qty) * num(i.price)) }))}
          rows={[{ label: 'Order total', value: inr(po.amount) }, { label: 'Stock updated', value: `${n} ${n === 1 ? 'product' : 'products'}` }]}
          totalLabel={paid ? 'Total paid' : 'To pay'} total={inr(po.amount)} paidBy={paid ? `Paid by ${po.via}` : 'Mark it paid from Expenses'} />
      </div>
      {note && <Toast key={note} title={note} onClose={() => setNote(null)} />}
    </ModalShell>
  )
}
