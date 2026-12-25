// Saves a paid bill once: Orders gets a row, Products loses the stock, and Reports and Home add it to today.
// Edit, return and cancel change the same bill, so every figure follows. Replace with POST /orders and PATCH /orders/:id.
import { bills, billById, type Pay, type SavedBill, type SoldLine } from '../../data/bills'
import { moveStock, type StockMove } from '../products/store'
import { creditBill } from '../customers/customersState'
import { counterOrders } from '../orders/store'
import { ORDER_ICONS } from '../orders/data'
import { CATEGORIES, byId, type Cart, type CartLine } from './data'
import { productOf } from './gst'
import type { PaidBill } from './checkout/BillPaid'
import type { BillCustomer } from './SelectCustomerModal'
import type { PayId, SplitParts } from './SelectPaymentModal'

/** Items with no purchase price (Quick bill, by amount, missing in Products) are taken to cost this share of their price. */
const USUAL_COST = 0.75

const units = (l: CartLine) => (l.grams != null ? l.grams / 1000 : l.qty)
const worth = (l: CartLine) => units(l) * l.unit

const costOf = (key: string, l: CartLine) => {
  const { p, variant } = productOf(key)
  return units(l) * ((variant != null ? p?.variants?.[variant].cost : undefined) ?? p?.costNum ?? l.unit * USUAL_COST)
}
function moves(cart: Cart): StockMove[] {
  return Object.entries(cart).flatMap(([key, l]) => {
    const { p, variant } = productOf(key)
    // a variant product whose exact variant is not in Products has no stock to take from
    return p && !(p.variants?.length && variant == null) ? [{ id: p.id, variant, qty: units(l) }] : []
  })
}

/** One line a product, sharing out discounts and charges so the lines add up to the bill. */
function soldLines(cart: Cart, amount: number): SoldLine[] {
  const total = Object.values(cart).reduce((a, l) => a + worth(l), 0)
  const out: Record<string, SoldLine> = {}
  for (const [key, l] of Object.entries(cart)) {
    const { p } = productOf(key), rootId = key.split(/[~@]/)[0], sold = byId[key] ?? byId[rootId]
    const typed = rootId.startsWith('amt-') // an amount, not a product
    const id = typed ? 'amount' : p?.id ?? rootId
    const line = (out[id] ??= {
      id, name: typed ? 'Bills by amount' : p?.name ?? sold?.name ?? 'Item', img: typed ? null : p?.img ?? sold?.img ?? null,
      category: (typed ? '' : p?.categoryLeaf || Object.keys(CATEGORIES).find(c => CATEGORIES[c].includes(rootId))) || 'Others',
      unit: typed ? 'pc' : p?.unit ?? (l.grams != null ? 'Kg' : 'pc'), qty: 0, amount: 0, cost: 0,
    })
    line.qty += units(l)
    line.amount += total ? (worth(l) / total) * amount : 0
    line.cost += costOf(key, l)
  }
  return Object.values(out)
}

const payOf = (method: PayId, amount: number, split?: SplitParts | null): Pay => {
  const none = { cash: 0, upi: 0, card: 0, later: 0 }
  if (method !== 'split' || !split) return { ...none, [method === 'split' ? 'upi' : method]: amount }
  // the bill may have changed after it was split: keep the shares, match the amount
  const k = amount / ((split.cash + split.upi + split.card) || 1)
  return { ...none, cash: split.cash * k, upi: split.upi * k, card: split.card * k }
}

export function saveBill({ receipt, cart, method, split, customer, by }: {
  receipt: PaidBill; cart: Cart; method: PayId; split?: SplitParts | null; customer: BillCustomer | null; by: SavedBill['by']
}) {
  const { id, amount } = receipt
  if (billById(id)) return // Enter pressed twice: the bill is already saved
  const known = customer && !customer.isNew
  bills.set(list => [{
    id, amount, pay: payOf(method, amount, split), by, buyer: customer ? (known ? 'returning' : 'first') : null,
    lines: soldLines(cart, amount), returned: { amount: 0, cost: 0, cart: {} }, cart, receipt,
  }, ...list])
  moveStock(moves(cart), 1)
  if (method === 'later') creditBill(customer?.phone, { id, amount, sub: itemsText(cart, receipt).itemsDetail })
  const kind = !customer ? 'Walk-in' : customer.business ? 'Business' : 'Individual'
  counterOrders.set(list => [{
    id, time: receipt.at.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }),
    customer: customer?.name ?? 'Walk-in Customer', kind, icon: ORDER_ICONS[kind], payment: receipt.method, amount, ...itemsText(cart, receipt),
  }, ...list])
}

/** An order from BUY, already paid online. Orders keeps its row under Online; cancelBill puts it back like any other bill. */
export function saveOnlineBill(receipt: PaidBill, cart: Cart, known: boolean) {
  const { id, amount } = receipt
  bills.set(list => [{
    id, amount, pay: payOf('upi', amount), by: { name: 'Online orders', role: 'Customers ordering online', online: true }, buyer: known ? 'returning' : 'first',
    lines: soldLines(cart, amount), returned: { amount: 0, cost: 0, cart: {} }, cart, receipt,
  }, ...list])
  moveStock(moves(cart), 1)
}

const itemsText = (cart: Cart, receipt: PaidBill) => {
  const keys = Object.keys(cart), names = keys.map(k => `${cart[k].grams != null ? 1 : cart[k].qty}x ${byId[k]?.name ?? 'Item'}`)
  return { items: keys.length, itemsDetail: receipt.quick ? receipt.note ?? 'Quick bill' : names.slice(0, 2).join(', ') + (names.length > 2 ? ` +${names.length - 2} more` : '') }
}

/** the lines of two carts together (what stayed + what came back = what was sold) */
const together = (a: Cart, b: Cart): Cart => Object.entries(b).reduce<Cart>((c, [k, l]) => ({
  ...c, [k]: c[k] ? { ...c[k], qty: c[k].qty + (l.grams != null ? 0 : l.qty), ...(l.grams != null && { grams: (c[k].grams ?? 0) + l.grams }) } : l,
}), { ...a })

const patch = (id: string, f: (b: SavedBill) => SavedBill) => bills.set(list => list.map(b => (b.id === id ? f(b) : b)))

/** Edit order: `diff` was collected (+) or given back (−) by `by`; the amount on credit stays on credit. */
export function editBill(id: string, cart: Cart, diff: number, method: PayId, receipt: (amount: number) => PaidBill, split?: SplitParts | null) {
  const b = billById(id)
  if (!b || b.cancelled) return
  moveStock(moves(b.cart), -1)
  moveStock(moves(cart), 1)
  const amount = b.amount + diff, extra = payOf(b.pay.later ? 'later' : method, diff, split), next = receipt(amount)
  // a ₹0 bill had no payment: it takes the one it is paid by now
  const paid = b.amount ? b.receipt.method : next.method
  patch(id, x => ({
    ...x, amount, cart, lines: soldLines(together(cart, x.returned.cart), amount), receipt: { ...next, at: x.receipt.at, method: paid, billedBy: x.receipt.billedBy, customer: x.receipt.customer },
    pay: { cash: x.pay.cash + extra.cash, upi: x.pay.upi + extra.upi, card: x.pay.card + extra.card, later: x.pay.later + extra.later },
  }))
  if (b.pay.later) creditBill(b.receipt.customer?.phone, { id, amount: amount - b.returned.amount, sub: itemsText(cart, next).itemsDetail })
  counterOrders.set(list => list.map(o => (o.id === id ? { ...o, amount, payment: paid, ...itemsText(cart, next) } : o)))
}

/** Return items: `back` holds only what came back. */
export function returnItems(id: string, back: Cart, refund: number) {
  const b = billById(id)
  if (!b || b.cancelled) return
  moveStock(moves(back), -1)
  const cost = Object.entries(back).reduce((a, [k, l]) => a + costOf(k, l), 0)
  // what is left can still be returned, edited or cancelled
  const cart = Object.fromEntries(Object.entries(b.cart).flatMap(([k, l]): [string, CartLine][] => {
    const r = back[k]
    if (!r) return [[k, l]]
    const left = l.grams != null ? { ...l, grams: l.grams - (r.grams ?? 0) } : { ...l, qty: l.qty - r.qty }
    return (left.grams ?? left.qty) > 0 ? [[k, left]] : []
  }))
  if (b.pay.later) creditBill(b.receipt.customer?.phone, { id, amount: b.amount - b.returned.amount - refund, sub: itemsText(cart, b.receipt).itemsDetail })
  patch(id, x => ({ ...x, cart, returned: { amount: x.returned.amount + refund, cost: x.returned.cost + cost, cart: together(x.returned.cart, back) } }))
}

/** Cancel: the bill leaves every total and its items go back to stock. */
export function cancelBill(id: string) {
  const b = billById(id)
  if (b && !b.cancelled) {
    moveStock(moves(b.cart), -1)
    if (b.pay.later) creditBill(b.receipt.customer?.phone, { id, amount: 0, sub: '' })
    patch(id, x => ({ ...x, cancelled: true }))
  }
  counterOrders.set(list => list.map(o => (o.id === id ? { ...o, cancelled: true } : o)))
}
