// Offline orders shown in 06 · Orders · Offline (Figma 3182:32338).
import { ICON } from './assets'
import { orderNo } from '../../data/orderNo'

export type CustomerKind = 'Walk-in' | 'Business' | 'Individual'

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
}

const ICONS: Record<CustomerKind, string> = { 'Walk-in': ICON.walkin, Business: ICON.business, Individual: ICON.individual }

const row = (id: string, time: string, customer: string, kind: CustomerKind, items: number, itemsDetail: string, payment: string, amount: number, icon = ICONS[kind]): Order =>
  ({ id, time, customer, kind, icon, items, itemsDetail, payment, amount })

export const ORDERS: Order[] = [
  row(orderNo(1045), '1:30 PM', 'Walk-in Customer', 'Walk-in', 4, '2x Parle G Biscuits, 1x GoodDay +3 more', 'UPI', 2200),
  row(orderNo(1044), '12:45 PM', 'Gupta Traders', 'Business', 28, '50x Milk packets, 20x Bread +8 more', 'Bank transfer', 10200),
  row(orderNo(1043), '11:15 AM', 'Anita Singh', 'Individual', 28, '50x Milk packets, 20x Bread +8 more', 'Cash', 10200),
  row(orderNo(1046), '3:00 PM', 'Rajesh Kumar', 'Individual', 6, '30x Juice Packs, 15x Chips +4 more', 'UPI', 5500, ICON.individual2),
  row(orderNo(1047), '4:15 PM', 'Sharma & Sons', 'Business', 8, '100x Eggs, 50x Butter +6 more', 'Card', 12000),
  row(orderNo(1048), '4:40 PM', 'Sharma & Sons', 'Business', 8, '100x Eggs, 50x Butter +6 more', 'UPI', 12000),
  row(orderNo(1049), '5:05 PM', 'Walk-in Customer', 'Walk-in', 2, '1x Amul Taaza Milk 1L, 1x Bread', 'Cash', 96),
  row(orderNo(1050), '5:20 PM', 'Rahul Kumar', 'Individual', 8, '2x Amul Taaza Milk, 2x Amul Masti Dahi +5 more', 'UPI', 1700),
]

export const TOTAL_BILLS = 56

/** ₹ with Indian digit grouping, e.g. ₹10,200 */
export const rupees = (n: number) => `₹${n.toLocaleString('en-IN')}`

/* ---------- 05 · Orders · Online (Figma 3157:28103) ---------- */

export type OnlineStatus = 'Awaiting' | 'Packed' | 'On the way' | 'Delivered' | 'Cancelled'
export type DeliveryType = 'External Delivery' | 'Own Delivery'
/** BUY orders are either paid online (Razorpay) or Cash on delivery */
export type OnlinePay = 'Paid' | 'COD'

export type OnlineOrder = {
  id: string
  time: string
  customer: string
  address: string
  items: number
  itemsDetail: string
  delivery: DeliveryType
  status: OnlineStatus
  amount: number
  pay: OnlinePay
}

const online = (id: string, time: string, customer: string, address: string, items: number, itemsDetail: string, delivery: DeliveryType, status: OnlineStatus, amount: number, pay: OnlinePay = 'Paid'): OnlineOrder =>
  ({ id, time, customer, address, items, itemsDetail, delivery, status, amount, pay })

export const ONLINE_ORDERS: OnlineOrder[] = [
  online('#2026-092 • F67', '2:40 PM', 'Manoj Kumar Mahato', 'MG Road, Bangalore - 560001', 4, 'Prestige Mixer Grinder PG 500 +3', 'External Delivery', 'Awaiting', 3100),
  online('#2026-015 • F67', '2:22 PM', 'Manisha Dubey', 'Marathalli, Bangalore - 560074', 2, 'Prestige Mixer Grinder, Sleek Toaster', 'External Delivery', 'Awaiting', 7500, 'COD'),
  online('#2026-792 • F67', '1:50 PM', 'Nisha Rao', 'Tavarekere, BTM Layout, Bangalore - 560041', 1, 'Prestige Mixer Grinder PG 500', 'Own Delivery', 'Packed', 4500),
  online('#2026-451 • 15A4', '1:10 PM', 'Nishant Rao', 'Flat 201, Sunrise Apartments, Indiranagar - 560038', 6, 'Prestige Mixer Grinder PG 500 +5', 'Own Delivery', 'On the way', 2199, 'COD'),
  online('#2026-088 • F67', '12:40 PM', 'Rohan Iyer', 'Koramangala 5th Block, Bangalore - 560095', 3, 'Elite Coffee Brewer EC 200 +2', 'External Delivery', 'On the way', 2640),
  online('#2026-084 • F67', '12:05 PM', 'Kavya Menon', 'HSR Layout Sector 2, Bangalore - 560102', 2, 'Sleek Toaster ST 1000 +1', 'Own Delivery', 'Delivered', 1980, 'COD'),
  online('#2026-079 • F67', '11:30 AM', 'Aditya Verma', 'Whitefield, Bangalore - 560066', 5, 'Prestige Mixer Grinder PG 500 +4', 'External Delivery', 'Delivered', 5200),
  online('#2026-071 • F67', '10:55 AM', 'Sana Khan', 'Jayanagar 4th Block, Bangalore - 560011', 1, 'Elite Coffee Brewer EC 200', 'Own Delivery', 'Packed', 1150, 'COD'),
]

/** "Manoj Kumar Mahato" → "MK" (first letters of the first two words). */
export const initials = (name: string) => name.split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase()

/** Line items + totals of one bill (receipt, bill details). Mock: replace with GET /orders/:id. */
export type BillLine = { qty: number; name: string; rate: string; price: string; was?: string }
export type BillTotal = { label: string; value: string; green?: boolean }
export const SAMPLE_BILL: { items: BillLine[]; totals: BillTotal[] } = {
  items: [
    { qty: 2, name: 'Amul Taaza Milk · 1 L', rate: '₹68 / L', price: '₹136' },
    { qty: 2, name: 'Amul Masti Dahi · 400 g', rate: '₹112.50 / kg', price: '₹90', was: '₹120' },
    { qty: 1, name: 'Amul Butter · 100 g', rate: '₹580 / kg', price: '₹58' },
  ],
  totals: [
    { label: 'Items total', value: '₹1,745' },
    { label: 'Product Discount', value: '−₹30', green: true },
    { label: 'Flat Discount', value: '−₹15', green: true },
    { label: 'GST included', value: '₹6.21' },
  ],
}
