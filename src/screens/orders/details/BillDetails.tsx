// 06b · Orders · Order details pop-up: the global paid-bill sheet (same as Checkout's Bill paid), filled from this order.
import { useState } from 'react'
import OrderOptions from '../../../components/ui/OrderOptions'
import { shareLink } from '../../../components/ui/shareLink'
import { PaidBillSheet, billFromCart, billNow, type PaidBill } from '../../newbill/checkout/BillPaid'
import { CUSTOMERS } from '../../customers/data'
import { paidTitle } from '../../newbill/payments'
import { bills, billById } from '../../../data/bills'
import { PRODUCTS, byId, type Cart, type Product } from '../../newbill/data'
import { keepSample } from '../../newbill/saveBill'
import { rupees, type Order } from '../data'

const NO_PHOTO = '/figma/nb-thumb-placeholder.svg'
const PRICE = 45 // a sample item whose price isn't known

/** Mock: a sample order's list row only has "2x Parle G, 1x GoodDay +3 more" and what was paid. The "+3 more" are filled from the shop's
 *  products, with prices that add up to that amount; GET /orders/:id would send every item with its own price. */
function sampleCart(o: Order): Cart {
  const [listed, rest] = o.itemsDetail.split(/\s*\+(?=\d+\s*more)/)
  const named = listed.split(/,\s*/).map(s => s.match(/^(\d+)x\s*(.+)$/)).filter(m => m != null).map((m, i) => ({ qty: +m[1], name: m[2], img: NO_PHOTO, price: o.prices?.[i] ?? PRICE }))
  const more = PRODUCTS.filter((p): p is Product & { kind: 'single' } => p.kind === 'single' && !p.variants && !named.some(l => l.name.startsWith(p.name)))
    .slice(0, parseInt(rest ?? '0') || 0).map(p => ({ qty: 1, name: p.name, img: p.img, price: p.unit }))
  const lines = [...named, ...more], sum = lines.reduce((t, l) => t + l.qty * l.price, 0)
  const units = lines.map(l => Math.max(1, Math.round((l.price * o.amount) / sum)))
  const left = o.amount - lines.reduce((t, l, i) => t + l.qty * units[i], 0)
  // what rounding left over goes on the dearest item bought once
  const last = lines.reduce((best, l, i) => (l.qty === 1 && (best < 0 || units[i] > units[best]) ? i : best), -1)
  if (last >= 0) units[last] = Math.max(1, units[last] + left)
  return Object.fromEntries(lines.map((l, i) => {
    const id = `${o.id}-${i}`
    byId[id] = { id, name: l.name, img: l.img, tags: [['1 pc', 'navy']], price: rupees(units[i]), kind: 'single', unit: units[i] }
    return [id, { qty: l.qty, unit: units[i] }]
  }))
}

function sampleBill(o: Order): { cart: Cart; receipt: PaidBill } {
  const cart = sampleCart(o), at = new Date()
  const [h, m, pm] = o.time.match(/(\d+):(\d+)\s*(AM|PM)/)?.slice(1) ?? []
  if (h) at.setHours((+h % 12) + (pm === 'PM' ? 12 : 0), +m, 0, 0)
  const customer = o.kind === 'Walk-in' ? null : { name: o.customer, phone: CUSTOMERS.find(c => c.name === o.customer)?.phone ?? '' }
  return { cart, receipt: { ...billFromCart(cart, { id: o.id, method: o.payment, customer: null, discount: 0, charges: [], amount: o.amount }), customer, at } }
}

/** The bill behind a row in Orders, as it stands now (also what prints). */
export const orderBill = (o: Order): PaidBill => { const saved = billById(o.id); return saved ? billNow(saved) : sampleBill(o).receipt }

export default function BillDetails({ order, onClose, onPrint }: { order: Order; onClose: () => void; onPrint: () => void }) {
  const saved = bills.use().find(b => b.id === order.id) // made (or changed) on this computer
  const [sample] = useState(() => (saved ? null : sampleBill(order)))
  const bill = saved ? billNow(saved) : sample!.receipt
  const state = order.cancelled ? 'Cancelled' : bill.back ? (bill.back.all ? 'All items returned' : 'Part returned') : bill.settled ? 'Bill paid' : paidTitle(bill.method)
  const share = () => shareLink(`Bill ${order.id}`, `https://buy.sell.app/bill/${order.id.slice(1)}`, `${order.customer} · ${rupees(bill.amount)}`)
  return (
    <PaidBillSheet title="Order details" subtitle={`${order.customer} · ${state}`} onClose={onClose}
      options={<OrderOptions amount={order.amount} orderNo={order.id} paidBy={order.payment} cart={sample?.cart} onChange={() => { if (sample) keepSample(sample.receipt, sample.cart) }} />}
      bill={bill} onPrint={onPrint} onShare={share} />
  )
}
