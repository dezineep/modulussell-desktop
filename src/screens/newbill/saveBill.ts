// Saves a paid bill once: Orders gets a row, Products loses the stock, and Reports and Home add it to the day on the bill.
// Edit, return and cancel change the same bill, so every figure follows. Replace with POST /orders and PATCH /orders/:id.
import { bills, billById, type Pay, type ReturnNote, type SavedBill, type SoldLine } from '../../data/bills'
import { moveStock, type StockMove } from '../products/store'
import { batchesIn } from '../products/stock'
import { creditBill, creditEntry, owedOn } from '../customers/customersState'
import { counterOrders } from '../orders/store'
import { ORDER_ICONS } from '../orders/data'
import { CATEGORIES, byId, type Cart, type CartLine } from './data'
import { productOf } from './gst'
import { TEAM } from '../../data/team'
import { clock, hasTime, longDay } from '../../data/today'
import type { PaidBill } from './checkout/BillPaid'
import type { BillCustomer } from './SelectCustomerModal'
import { SPLIT_WAYS, isOther, payLabel, type PayId, type SplitParts } from './payments'

/** Items with no purchase price (Quick bill, by amount, missing in Products) are taken to cost this share of their price. */
const USUAL_COST = 0.75

const units = (l: CartLine) => (l.grams != null ? l.grams / 1000 : l.qty)
const worth = (l: CartLine) => units(l) * l.unit

const unitCost = (key: string) => {
  const { p, variant } = productOf(key)
  return (variant != null ? p?.variants?.[variant].cost : undefined) ?? p?.costNum
}
const costOf = (key: string, l: CartLine) => units(l) * (unitCost(key) ?? l.unit * USUAL_COST)

/** Purchase price of one item (or 1 kg), lowest and highest: they differ when the batches in stock were bought at different prices. */
export function purchasePrice(key: string): [number, number] | null {
  const { p, variant } = productOf(key)
  if (!p || (p.variants?.length && variant == null)) return null // no such product, or which variant is not known
  const paid = batchesIn(p, variant != null ? p.variants?.[variant] : undefined).filter(b => Number(b.qty) > 0).map(b => Number(b.price)).filter(n => n > 0)
  if (paid.length) return [Math.min(...paid), Math.max(...paid)]
  const cost = unitCost(key)
  return cost ? [cost, cost] : null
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

const add = (a: Pay, b: Pay, k = 1): Pay => ({ cash: a.cash + b.cash * k, upi: a.upi + b.upi * k, card: a.card + b.card * k, other: a.other + b.other * k, later: a.later + b.later * k })
const payOf = (method: PayId, amount: number, split?: SplitParts | null): Pay => {
  const none = { cash: 0, upi: 0, card: 0, other: 0, later: 0 }
  if (method !== 'split' || !split) return { ...none, [method === 'split' ? 'upi' : isOther(method) ? 'other' : method]: amount }
  // the bill may have changed after it was split: keep the shares, match the amount
  const k = amount / (SPLIT_WAYS.reduce((t, w) => t + split[w], 0) || 1)
  return add(none, split, k)
}

const NONE: SavedBill['returned'] = { amount: 0, cost: 0, cart: {}, log: [] }

export function saveBill({ receipt, cart, method, split, customer, by }: {
  receipt: PaidBill; cart: Cart; method: PayId; split?: SplitParts | null; customer: BillCustomer | null; by: SavedBill['by']
}) {
  const { id, amount } = receipt
  if (billById(id)) return // Enter pressed twice: the bill is already saved
  const known = customer && !customer.isNew, pay = payOf(method, amount, split)
  bills.set(list => [{
    id, amount, pay, by, buyer: customer ? (known ? 'returning' : 'first') : null,
    lines: soldLines(cart, amount), returned: NONE, cart, receipt,
  }, ...list])
  moveStock(moves(cart), 1)
  if (pay.later) creditBill(customer?.phone, { id, at: receipt.at, amount: pay.later, sub: itemsText(cart, receipt).itemsDetail })
  const kind = !customer ? 'Walk-in' : customer.business ? 'Business' : 'Individual'
  counterOrders.set(list => [{
    id, time: hasTime(receipt.at) ? clock(receipt.at) : longDay(receipt.at),
    customer: customer?.name ?? 'Walk-in Customer', kind, icon: ORDER_ICONS[kind], payment: receipt.method, amount, ...itemsText(cart, receipt),
  }, ...list])
}

/** A sample order about to be edited or returned: kept as a bill, so the change shows everywhere. Its sale is already in the day's figures. */
export function keepSample(receipt: PaidBill, cart: Cart) {
  const { id, amount } = receipt
  if (billById(id)) return
  const pay = payOf(receipt.method === 'Cash' ? 'cash' : receipt.method === 'Card' ? 'card' : 'upi', amount)
  bills.set(list => [...list, { id, amount, pay, sample: pay, by: { name: TEAM[0].name, role: TEAM[0].role }, buyer: null, lines: soldLines(cart, amount), returned: NONE, cart, receipt }])
}

/** An order from BUY, already paid online. Orders keeps its row under Online; cancelBill puts it back like any other bill. */
export function saveOnlineBill(receipt: PaidBill, cart: Cart, known: boolean) {
  const { id, amount } = receipt
  bills.set(list => [{
    id, amount, pay: payOf(receipt.method === 'Cash' ? 'cash' : 'upi', amount), by: { name: 'Online orders', role: 'Customers ordering online', online: true }, buyer: known ? 'returning' : 'first',
    lines: soldLines(cart, amount), returned: NONE, cart, receipt,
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

/** Edit order: `diff` was collected (+), or taken off the bill (−): first off what is still due, the rest given back by `method`. */
export function editBill(id: string, cart: Cart, diff: number, method: PayId, receipt: (amount: number) => PaidBill, split?: SplitParts | null) {
  const b = billById(id)
  if (!b || b.cancelled) return
  moveStock(moves(b.cart), -1)
  moveStock(moves(cart), 1)
  const amount = b.amount + diff, off = Math.min(owedOn(b), Math.max(0, -diff)), extra = payOf(method, diff + off, split), next = receipt(amount)
  extra.later -= off
  const pay = add(b.pay, extra), onCredit = creditEntry(b)?.billAmount ?? 0
  // a ₹0 bill had no payment: it takes the one it is paid by now
  const ways = SPLIT_WAYS.filter(k => pay[k] > 0), paid = !b.amount ? next.method : ways.length > 1 || b.receipt.split ? payLabel('split', pay) : b.receipt.method
  const customer = b.receipt.customer ?? next.customer // a part put on credit now needs whom it is for
  patch(id, x => ({
    ...x, amount, cart, lines: soldLines(together(cart, x.returned.cart), amount), receipt: { ...next, at: x.receipt.at, method: paid, billedBy: x.receipt.billedBy, customer, split: ways.length > 1 ? pay : undefined, payRef: x.receipt.payRef ?? next.payRef }, pay,
  }))
  if (onCredit || extra.later) creditBill(customer?.phone, { id, at: b.receipt.at, amount: onCredit + extra.later, sub: itemsText(cart, next).itemsDetail })
  counterOrders.set(list => list.map(o => (o.id === id ? { ...o, amount: amount - b.returned.amount, payment: paid, ...itemsText(cart, next) } : o)))
}

/** Return items: `back` holds only what came back, worth `refund`. What is still due on the bill goes down first. */
export function returnItems(id: string, back: Cart, refund: number, note: ReturnNote) {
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
  const off = Math.min(owedOn(b), refund)
  if (off) creditBill(b.receipt.customer?.phone, { id, at: b.receipt.at, amount: (creditEntry(b)?.billAmount ?? 0) - off, sub: itemsText(cart, b.receipt).itemsDetail })
  patch(id, x => ({ ...x, cart, returned: { amount: x.returned.amount + refund, cost: x.returned.cost + cost, cart: together(x.returned.cart, back), log: [...x.returned.log, note] } }))
  // the row in Orders: what they kept and paid for it; a bill returned whole still says what was on it
  const all = !Object.keys(cart).length
  counterOrders.set(list => list.map(o => (o.id === id ? { ...o, returned: true, amount: b.amount - b.returned.amount - refund, ...(!all && !b.receipt.quick && itemsText(cart, b.receipt)) } : o)))
}

/** Cancel: the bill leaves every total and its items go back to stock. */
export function cancelBill(id: string) {
  const b = billById(id)
  if (b && !b.cancelled) {
    moveStock(moves(b.cart), -1)
    if (b.pay.later) creditBill(b.receipt.customer?.phone, { id, at: b.receipt.at, amount: 0, sub: '' })
    patch(id, x => ({ ...x, cancelled: true }))
  }
  counterOrders.set(list => list.map(o => (o.id === id ? { ...o, cancelled: true } : o)))
}
