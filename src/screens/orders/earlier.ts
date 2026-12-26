// Sample data: every order of today. As many as Reports counts, and their amounts add up to today's sales (reports/sample.ts).
// Goes away with GET /orders?date=today.
import { orderNo } from '../../data/orderNo'
import { ONLINE_ORDERS, ORDERS, ORDER_ICONS, itemsText, type OnlineOrder, type Order } from './data'

/** what was bought: [how many, item, price of one] */
const BASKETS: [number, string, number][][] = [
  [[2, 'A2 Gir Cow Full Cream Milk', 95], [1, 'Set Homestyle Curd', 75]],
  [[2, 'Filter Coffee', 15]],
  [[5, 'Chakki Fresh Whole Wheat Atta', 58]],
  [[1, 'Benne Masala Dosa', 90], [2, 'Filter Coffee', 15]],
  [[1, 'A2 Gir Cow Full Cream Milk', 95]],
  [[1, 'Aged Basmati Royal Grain', 185], [2, 'Chakki Fresh Whole Wheat Atta', 58], [1, 'Set Homestyle Curd', 75]],
  [[1, 'Cultured Farmhouse Butter', 280]],
  [[2, 'Chicken Donne Biryani', 180]],
  [[1, 'Vegan Almond Milk', 150], [3, 'Filter Coffee', 15]],
]
const PAID_BY = ['UPI', 'Cash', 'UPI', 'UPI', 'Cash', 'Card', 'UPI']
/** every 4th bill has a name on it */
const NAMED = ['Rahul Kumar', 'Anita Singh', 'Gupta Traders', 'Rajesh Kumar', 'Sharma & Sons']
const BUSINESS = new Set(['Gupta Traders', 'Sharma & Sons'])

/** the `i`th order going back from 11:05 AM, one every 4 minutes */
const timeOf = (i: number) => { const m = 665 - i * 4; return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')} AM` }
const bought = (i: number) => {
  const b = BASKETS[i % BASKETS.length], lines = b.map(([qty, name]) => ({ qty, name }))
  return { lines, items: lines.length, itemsDetail: itemsText(lines), amount: b.reduce((a, [n, , price]) => a + n * price, 0), prices: b.map(x => x[2]) }
}

/** The bigger orders share what is left of `sales`, each in proportion to its amount in Figma. */
function fit<T extends { amount: number }>(big: T[], small: T[], sales: number): T[] {
  const sum = (l: T[]) => l.reduce((a, o) => a + o.amount, 0)
  const scaled = big.filter(o => o.amount >= 1000), last = scaled[scaled.length - 1]
  let left = sales - sum(small) - sum(big.filter(o => o.amount < 1000))
  const share = left / sum(scaled)
  return [...big.map(o => {
    if (o.amount < 1000) return o
    const amount = o === last ? left : Math.round(o.amount * share)
    left -= amount
    return { ...o, amount }
  }), ...small]
}

/** `total` counter bills worth `sales`, newest first. */
export const allCounter = (total: number, sales: number) => fit(ORDERS.slice(0, total), Array.from({ length: Math.max(0, total - ORDERS.length) }, (_, i): Order => {
  const customer = i % 4 === 0 ? NAMED[(i >> 2) % NAMED.length] : 'Walk-in Customer'
  const kind = i % 4 ? 'Walk-in' : BUSINESS.has(customer) ? 'Business' : 'Individual'
  return { id: orderNo(1042 - i), time: timeOf(i), customer, kind, icon: ORDER_ICONS[kind], payment: PAID_BY[i % PAID_BY.length], ...bought(i) }
}), sales)

const BUYERS = [
  ['Priya Nair', '+91 98860 15274', 'Indiranagar, Bangalore - 560038'], ['Arjun Shetty', '+91 99801 63947', 'Malleshwaram, Bangalore - 560003'],
  ['Farah Ali', '+91 97318 20586', 'Frazer Town, Bangalore - 560005'], ['Deepak Joshi', '+91 96118 74039', 'Banashankari, Bangalore - 560070'],
]
/** `total` BUY orders worth `sales`; the morning's are all delivered. */
export const allOnline = (total: number, sales: number) => fit(ONLINE_ORDERS.slice(0, total), Array.from({ length: Math.max(0, total - ONLINE_ORDERS.length) }, (_, i): OnlineOrder => {
  const [customer, phone, address] = BUYERS[i % BUYERS.length]
  return { id: `#2026-0${66 - i * 4} • F67`, time: timeOf(6 + i * 7), customer, phone, address, delivery: i % 2 ? 'External Delivery' : 'Own Delivery', status: 'Delivered', pay: i % 2 ? 'COD' : 'Paid', ...bought(i * 2 + 5) }
}), sales)
