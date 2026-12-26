// An order placed on the BUY preview phone comes to the shop like a customer's own: Orders, stock, Home, Reports,
// Customers and Notifications. Replace with the order feed from the BUY server.
import { billById } from '../../data/bills'
import { clock } from '../../data/today'
import { addNotification } from '../../components/notificationsState'
import { addCustomer, customerWith } from '../customers/customersState'
import type { CartLine } from '../newbill/data'
import { gstHalves } from '../newbill/gst'
import { saveOnlineBill } from '../newbill/saveBill'
import { variantsOf } from '../products/data'
import { products } from '../products/store'
import { itemsText } from './data'
import { onlineOrders } from './store'

/** An order as the BUY app keeps it. `units`: pieces or Kg in one pack; `gives`: product id → how many are in the free gift. */
export type BuyOrder = {
  id: string; placedAt: Date
  /** pays in cash when it arrives */ cod?: boolean
  items: { pid: string; name: string; label: string; qty: number; price: number; sel?: Record<string, string>; units?: number; gives?: Record<string, number> }[]
  bill: { sub: number; delivery: number; disc: number; gst: number; total: number }
  user: { name: string; phone: string }
  addr: { street: string; road: string; area: string; city: string; pin: string }
}

const rupee = (n: number) => `₹${n.toLocaleString('en-IN')}`

/** what leaves the shelf, as New Order keeps it: product, or product~variant */
function cartOf(items: BuyOrder['items']) {
  const cart: Record<string, CartLine> = {}
  const put = (key: string, qty: number, amount: number) => {
    const had = cart[key], all = (had?.qty ?? 0) + qty
    cart[key] = { qty: all, unit: ((had ? had.qty * had.unit : 0) + amount) / all }
  }
  for (const i of items) {
    if (i.gives) { for (const [id, n] of Object.entries(i.gives)) put(id, n, 0); continue }
    const p = products.get().find(x => x.id === i.pid)
    const at = p ? variantsOf(p).findIndex(v => v.attrs.every((a, k) => a === i.sel?.[p.attrRows?.[k]?.name ?? 'Option'])) : -1
    put(at < 0 ? i.pid : `${i.pid}~${at}`, i.qty * (i.units ?? 1), i.qty * i.price)
  }
  return cart
}

/** False when it is already here. */
export function takeBuyOrder(o: BuyOrder) {
  const id = `#${o.id}`, at = new Date(+o.placedAt), { bill } = o
  if (billById(id)) return false
  const phone = `+91 ${o.user.phone}`, address = `${o.addr.street}, ${o.addr.road}, ${o.addr.area}, ${o.addr.city} - ${o.addr.pin}`
  const known = customerWith(phone)
  if (!known) addCustomer({ phone, name: o.user.name, type: 'Individual', address })
  const lines = o.items.map(i => ({ qty: i.qty, name: [i.name, i.label].filter(Boolean).join(' · ') }))
  onlineOrders.set(list => [{
    id, time: clock(at), customer: o.user.name, phone, address, lines, items: lines.length, itemsDetail: itemsText(lines),
    delivery: 'Own Delivery', status: 'Awaiting', amount: bill.total, pay: o.cod ? 'COD' : 'Paid',
  }, ...list])
  saveOnlineBill({
    id, amount: bill.total, method: o.cod ? 'Cash' : 'UPI', at, customer: { name: o.user.name, phone },
    lines: o.items.map((i, k) => ({ chip: `${i.qty}x`, name: lines[k].name, rate: rupee(i.price), price: i.price ? rupee(i.price * i.qty) : 'Free' })),
    items: lines.length, qty: o.items.reduce((n, i) => n + i.qty, 0),
    rows: [
      { label: 'Gross Amount', value: rupee(bill.sub) },
      ...(bill.disc ? [{ label: 'Discount', value: `-${rupee(bill.disc)}`, green: true }] : []),
      { label: 'Delivery', value: bill.delivery ? rupee(bill.delivery) : 'Free', green: !bill.delivery },
      ...gstHalves(bill.gst),
    ],
  }, cartOf(o.items), !!known)
  addNotification({ category: 'Orders', title: `New order · ${rupee(bill.total)}`, meta: [o.user.name, `${lines.length} item${lines.length === 1 ? '' : 's'}`, o.addr.area], time: clock(at), icon: 'shopping-bag', target: 'orders' })
  return true
}
