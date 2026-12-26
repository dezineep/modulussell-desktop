// Offline orders shown in 06 · Orders · Offline (Figma 3182:32338).
import { ICON } from './assets'
import { orderNo } from '../../data/orderNo'

type CustomerKind = 'Walk-in' | 'Business' | 'Individual'

export type Order = {
  id: string
  time: string
  customer: string
  kind: CustomerKind
  /** customer glyph (Figma uses a slightly different individual glyph on Rajesh Kumar's row) */
  icon: string
  items: number
  itemsDetail: string
  payment: string
  amount: number
  cancelled?: boolean
  /** some or all of it came back: `amount` is what they paid for the rest */
  returned?: boolean
  /** sample orders: the price of one, for each item in `itemsDetail` */
  prices?: number[]
}

export const ORDER_ICONS: Record<CustomerKind, string> = { 'Walk-in': ICON.walkin, Business: ICON.business, Individual: ICON.individual }

const row = (id: string, time: string, customer: string, kind: CustomerKind, items: number, itemsDetail: string, payment: string, amount: number, icon = ORDER_ICONS[kind]): Order =>
  ({ id, time, customer, kind, icon, items, itemsDetail, payment, amount })

export const ORDERS: Order[] = [
  row(orderNo(1045), '1:30 PM', 'Walk-in Customer', 'Walk-in', 4, '1x Sunflower Oil 1 L, 2x Milk 500 ml +2 more', 'UPI', 2200),
  row(orderNo(1044), '12:45 PM', 'Gupta Traders', 'Business', 28, '6x Milk 500 ml, 4x Bread +26 more', 'UPI', 10200),
  row(orderNo(1043), '11:15 AM', 'Anita Singh', 'Individual', 28, '1x Atta 5 kg, 2x Sugar 1 kg +26 more', 'Cash', 10200),
  row(orderNo(1046), '3:00 PM', 'Rajesh Kumar', 'Individual', 6, '1x Rice 5 kg, 1x Toor Dal 1 kg +4 more', 'UPI', 5500, ICON.individual2),
  row(orderNo(1047), '4:15 PM', 'Sharma & Sons', 'Business', 8, '30x Eggs, 4x Butter 100 g +6 more', 'Card', 12000),
  row(orderNo(1048), '4:40 PM', 'Sharma & Sons', 'Business', 8, '10x Milk 500 ml, 5x Curd 400 g +6 more', 'UPI', 12000),
  row(orderNo(1049), '5:05 PM', 'Walk-in Customer', 'Walk-in', 2, '1x Amul Taaza Milk 1L, 1x Bread', 'Cash', 96),
  row(orderNo(1050), '5:20 PM', 'Rahul Kumar', 'Individual', 8, '2x Amul Taaza Milk, 2x Amul Masti Dahi +6 more', 'UPI', 1700),
]

/** ₹ with Indian digit grouping, e.g. ₹10,200 */
export const rupees = (n: number) => `₹${n.toLocaleString('en-IN')}`

/* ---------- 05 · Orders · Online (Figma 3157:28103) ---------- */

export type OnlineStatus = 'Awaiting' | 'Packed' | 'On the way' | 'Delivered' | 'Cancelled'
type DeliveryType = 'External Delivery' | 'Own Delivery'
/** BUY orders are either paid online (Razorpay) or Cash on delivery */
type OnlinePay = 'Paid' | 'COD'

/** one product in an order */
type OrderLine = { qty: number; name: string }

/** "2x Milk 500 ml, 1x Bread +3 more" */
export const itemsText = (lines: OrderLine[]) =>
  lines.slice(0, 2).map(l => `${l.qty}x ${l.name}`).join(', ') + (lines.length > 2 ? ` +${lines.length - 2} more` : '')

/** who delivers an order, and when they got it: "1:45 PM" */
export type Assigned = { name: string; phone: string; at: string }

export type OnlineOrder = {
  id: string
  time: string
  customer: string
  phone: string
  address: string
  lines: OrderLine[]
  items: number
  itemsDetail: string
  delivery: DeliveryType
  status: OnlineStatus
  amount: number
  pay: OnlinePay
  /** set once the status or the delivery partner is changed here; before that, both come from the order time (online/data.ts) */
  partner?: Assigned
  stepAt?: string
}

const online = (id: string, time: string, customer: string, phone: string, address: string, lines: OrderLine[], delivery: DeliveryType, status: OnlineStatus, amount: number, pay: OnlinePay = 'Paid'): OnlineOrder =>
  ({ id, time, customer, phone, address, lines, items: lines.length, itemsDetail: itemsText(lines), delivery, status, amount, pay })

export const ONLINE_ORDERS: OnlineOrder[] = [
  online('#2026-092 • F67', '2:40 PM', 'Manoj Kumar Mahato', '+91 98301 24576', 'MG Road, Bangalore - 560001', [{ qty: 1, name: 'Toor Dal 1 kg' }, { qty: 1, name: 'Paneer 200 g' }, { qty: 1, name: 'Atta 1 kg' }, { qty: 1, name: 'Curd 400 g' }], 'External Delivery', 'Awaiting', 3100),
  online('#2026-015 • F67', '2:22 PM', 'Manisha Dubey', '+91 97411 60283', 'Marathalli, Bangalore - 560074', [{ qty: 1, name: 'Sunflower Oil 5 L' }, { qty: 1, name: 'Chakki Atta 5 kg' }], 'External Delivery', 'Awaiting', 7500, 'COD'),
  online('#2026-792 • F67', '1:50 PM', 'Nisha Rao', '+91 99020 71845', 'Tavarekere, BTM Layout, Bangalore - 560041', [{ qty: 1, name: 'Sona Masoori Rice 10 kg' }], 'Own Delivery', 'Packed', 4500),
  online('#2026-451 • 15A4', '1:10 PM', 'Nishant Rao', '+91 98765 43210', 'Flat 201, Sunrise Apartments, Indiranagar - 560038', [{ qty: 2, name: 'Milk 500 ml' }, { qty: 1, name: 'Bread' }, { qty: 6, name: 'Eggs' }, { qty: 1, name: 'Onion 1 kg' }, { qty: 1, name: 'Tomato 1 kg' }, { qty: 1, name: 'Coriander' }], 'Own Delivery', 'On the way', 2199, 'COD'),
  online('#2026-088 • F67', '12:40 PM', 'Rohan Iyer', '+91 96322 50917', 'Koramangala 5th Block, Bangalore - 560095', [{ qty: 1, name: 'Cow Ghee 200 ml' }, { qty: 1, name: 'Paneer 200 g' }, { qty: 1, name: 'Bread' }], 'External Delivery', 'On the way', 2640),
  online('#2026-084 • F67', '12:05 PM', 'Kavya Menon', '+91 98450 36128', 'HSR Layout Sector 2, Bangalore - 560102', [{ qty: 1, name: 'Basmati Rice 1 kg' }, { qty: 1, name: 'Butter 100 g' }], 'Own Delivery', 'Delivered', 1980, 'COD'),
  online('#2026-079 • F67', '11:30 AM', 'Aditya Verma', '+91 90081 47362', 'Whitefield, Bangalore - 560066', [{ qty: 1, name: 'Rice 5 kg' }, { qty: 1, name: 'Moong Dal 500 g' }, { qty: 1, name: 'Sugar 1 kg' }, { qty: 1, name: 'Tea 100 g' }, { qty: 1, name: 'Salt 1 kg' }], 'External Delivery', 'Delivered', 5200),
  online('#2026-071 • F67', '10:55 AM', 'Sana Khan', '+91 97390 82451', 'Jayanagar 4th Block, Bangalore - 560011', [{ qty: 1, name: 'Filter Coffee Powder 200 g' }], 'Own Delivery', 'Packed', 1150, 'COD'),
]

/** "Manoj Kumar Mahato" → "MK" (first letters of the first two words). */
/** Line items + totals of one bill (receipt, bill details). Mock: replace with GET /orders/:id. */
