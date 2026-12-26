// 06b · Orders · Order details pop-up: the global paid-bill sheet (same as Checkout's Bill paid), filled from this order.
import OrderOptions from '../../../components/ui/OrderOptions'
import { shareLink } from '../../../components/ui/shareLink'
import { PaidBillSheet, type PaidBill } from '../../newbill/checkout/BillPaid'
import { owedOn } from '../../customers/customersState'
import { CUSTOMERS } from '../../customers/data'
import { paidTitle } from '../../newbill/payments'
import { bills } from '../../../data/bills'
import { rupees, type Order } from '../data'

/** The saved order as a paid bill. Mock: the list row only has a short items line ("2x Parle G, 1x GoodDay +3 more"),
 *  so the receipt lists those items and their qty; GET /orders/:id would add rates and prices. */
function orderBill(o: Order): PaidBill {
  const [listed, rest] = o.itemsDetail.split(/\s*\+(?=\d+\s*more)/)
  const lines = listed.split(/,\s*/).map(s => s.match(/^(\d+)x\s*(.+)$/)).filter(Boolean).map(m => ({ chip: `${m![1]}x`, name: m![2] }))
  const [h, m, pm] = o.time.match(/(\d+):(\d+)\s*(AM|PM)/)?.slice(1) ?? []
  const at = new Date(); if (h) at.setHours((+h % 12) + (pm === 'PM' ? 12 : 0), +m, 0, 0)
  return {
    id: o.id, amount: o.amount, method: o.payment, at,
    customer: o.kind === 'Walk-in' ? null : { name: o.customer, phone: CUSTOMERS.find(c => c.name === o.customer)?.phone },
    lines, more: parseInt(rest ?? '0') || 0, items: o.items, qty: lines.reduce((t, l) => t + parseInt(l.chip), 0) + Math.max(0, o.items - lines.length),
    rows: [{ label: 'Gross Amount', value: rupees(o.amount) }],
  }
}

export default function BillDetails({ order, onClose, onPrint }: { order: Order; onClose: () => void; onPrint: () => void }) {
  const saved = bills.use().find(b => b.id === order.id) // made on this computer: the full receipt
  const settled = !!saved?.pay.later && !owedOn(saved)
  const share = () => shareLink(`Bill ${order.id}`, `https://buy.sell.app/bill/${order.id.slice(1)}`, `${order.customer} · ${rupees(order.amount)}`)
  return (
    <PaidBillSheet title="Order details" subtitle={`${order.customer} · ${order.cancelled ? 'Cancelled' : settled ? 'Bill paid' : paidTitle(order.payment)}`} onClose={onClose}
      options={<OrderOptions amount={order.amount} orderNo={order.id} paidBy={order.payment} />}
      bill={saved ? { ...saved.receipt, settled } : orderBill(order)} onPrint={onPrint} onShare={share} />
  )
}
