// Stock that just came in, added outside the Add product form (Add new stock, for one product or for many ticked ones).
// Batch-wise stock (a variant's, or the product's own) gets a new batch; anything else just goes up.
import type { PoItem } from '../expenses/data'
import { addedToday, nextBatchNo } from './addproduct/stock/data'
import type { Product, VariantOption } from './data'
import { applyPrices, ownBatches } from './prices'

/** what came in for one place; `price` is left out when the purchase price stays */
type StockIn = { qty: number; price?: number; expiry?: string }
/** by variant id, or '' for a product without variants */
export type StockEdits = Record<string, StockIn>

const round = (n: number) => Math.round(n * 1000) / 1000
/** batches as the variants keep them, whichever way this place is stored */
export const batchesIn = (p: Product, v?: VariantOption) =>
  v ? v.batches ?? [] : ownBatches(p).map(b => ({ id: b.id, no: b.batch, qty: b.qty, expiry: b.expiry, price: b.purchasePrice, added: '' }))
/** purchase price it was last bought at */
export const lastCost = (p: Product, v?: VariantOption) => {
  const batches = batchesIn(p, v)
  return Number(batches[batches.length - 1]?.price) || v?.cost || p.costNum || null
}

export function addStock(p: Product, edits: StockEdits): Product {
  const cost: Record<string, number> = {}
  /** the new batch of a batch-wise place, or nothing; its price goes in with the others below */
  const batchFor = (key: string, v?: VariantOption) => {
    const e = edits[key], have = batchesIn(p, v), price = e?.price ?? lastCost(p, v)
    if (!e) return
    if (!have.length || !(e.qty > 0)) { if (e.price && !have.length) cost[key] = e.price; return }
    const id = `b${Date.now()}${key}`
    if (price) cost[`${key}|${id}`] = price
    return { id, no: nextBatchNo(have), qty: String(e.qty), expiry: e.expiry ?? '', price: String(price ?? ''), added: addedToday() }
  }
  let next: Product
  if (p.variants?.length) {
    const variants = p.variants.map(v => {
      const b = batchFor(v.id, v)
      return { ...v, stock: round(v.stock + (edits[v.id]?.qty ?? 0)), ...(b && { batches: [...v.batches!, b] }) }
    })
    next = { ...p, variants, stock: round(variants.reduce((n, v) => n + v.stock, 0)) }
  } else {
    const b = batchFor('')
    next = { ...p, stock: round((p.stock ?? 0) + (edits['']?.qty ?? 0)),
      ...(b && p.draft && { draft: { ...p.draft, batches: [...p.draft.batches, { id: b.id, batch: b.no, qty: b.qty, expiry: b.expiry, purchasePrice: b.price }] } }) }
  }
  return Object.keys(cost).length ? applyPrices(next, { cost }) : next
}

/** The same stock as one purchase order line: variants count together, at their average price. */
export function stockAsPurchase(p: Product, edits: StockEdits): PoItem | null {
  const lines = Object.entries(edits).filter(([, e]) => e.qty > 0).map(([key, e]) => {
    const v = p.variants?.find(x => x.id === key)
    return { v, qty: e.qty, price: e.price ?? lastCost(p, v) ?? 0 }
  })
  const qty = round(lines.reduce((n, l) => n + l.qty, 0))
  if (!qty) return null
  // a few variants are named; many are only counted
  const alike = lines.every(l => l.qty === lines[0].qty) ? ` × ${lines[0].qty}` : ''
  const price = Math.round(lines.reduce((n, l) => n + l.qty * l.price, 0) / qty * 100) / 100
  return {
    id: p.id, name: p.name, sub: lines.length > 3 ? `${lines.length} variants${alike}` : lines[0].v ? lines.map(l => `${l.v!.attrs.join(' / ')} × ${l.qty}`).join(' · ') : 'Stock added',
    qty: String(qty), unit: p.unit, price: price ? String(price) : '', per: `/${p.unit}`, inStock: true,
  }
}
