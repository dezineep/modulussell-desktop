// Orders on hold (03t / 03u): kept for the day while the New Order screen comes and goes.
import type { Cart } from './data'
export type HeldOrder = { id: string; cart: Cart; total: number; items: number; at: string }
export const HELD: HeldOrder[] = []
let seq = 3
const nextBillNo = () => `#20261213000${String(seq++).padStart(2, '0')}`
/** Park a bill on hold (newest first) and return it. */
export const park = (cart: Cart, total: number): HeldOrder => {
  const h = { id: nextBillNo(), cart, total, items: Object.keys(cart).length, at: new Date().toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }).toUpperCase() }
  HELD.unshift(h)
  return h
}
