// Orders on hold (03t / 03u): kept for the day while the New Order screen comes and goes.
import type { Cart } from './data'
export type HeldOrder = { id: string; cart: Cart; total: number; items: number; at: string }
export const HELD: HeldOrder[] = []
let seq = 3
export const nextBillNo = () => `#20261213000${String(seq++).padStart(2, '0')}`
