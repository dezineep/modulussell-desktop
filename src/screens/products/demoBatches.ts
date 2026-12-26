// Sample shop only: these products already keep their stock batch by batch, so Add new stock has batches to show.
import { fmtExpiry, type Batch } from './addproduct/stock/data'
import type { Product } from './data'
import { setOwnStock } from './stock'

/** days until the older and the newer batch expire */
const DEMO: Record<string, [number, number]> = { p3: [48, 160], p6: [9, 24], p22: [5, 12] }

const inDays = (n: number) => { const d = new Date(); d.setDate(d.getDate() + n); return fmtExpiry(d) }
const cameIn = (daysAgo: number) => new Date(Date.now() - daysAgo * 864e5).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
const two = (stock: number, cost: number, [soon, later]: [number, number]): Batch[] => {
  const old = Math.round(stock * 0.3)
  return [
    { id: 'b1', no: 'B-0001', qty: String(old), expiry: inDays(soon), price: String(cost), added: cameIn(20) },
    { id: 'b2', no: 'B-0002', qty: String(stock - old), expiry: inDays(later), price: String(cost), added: cameIn(6) },
  ]
}

export function withDemoBatches(p: Product): Product {
  const days = DEMO[p.id], cost = p.costNum ?? 0
  if (!days || !p.stock) return p
  if (p.variants) return { ...p, variants: p.variants.map(v => ({ ...v, batches: two(v.stock, v.cost ?? cost, days) })) }
  return setOwnStock(p, { stock: p.stock, cost, lowAlert: p.lowAlert, batches: two(p.stock, cost, days) })
}
