// Stock that just came in, added outside the Add product form (Add new stock, for one product or for many ticked ones).
// Batch-wise stock (a variant's, or the product's own) goes into a new batch, or the batches picked for it; anything else just goes up.
import type { PoItem } from '../expenses/data'
import type { BatchItem } from './addproduct/addProductState'
import { addedToday, nextBatchNo, type Batch } from './addproduct/stock/data'
import type { Product, VariantOption } from './data'
import { round, sameNo, type LotIn } from './incoming'
import { draftFromProduct } from './fromDraft'
import { applyPrices, isBatchWise, perOf } from './prices'
import type { VariantStockPatch } from './VariantStockModal'

/** what came in for one place; `price` is left out when the purchase price stays */
export type StockIn = { qty: number; price?: number; /** left out: one new batch */ lots?: LotIn[] }
/** by variant id, or '' for a product without variants */
export type StockEdits = Record<string, StockIn>

/** batches as the variants keep them, whichever way this place is stored */
export const batchesIn = (p: Product, v?: VariantOption) =>
  v ? v.batches ?? [] : isBatchWise(p) ? p.draft!.batches.map((b): Batch => ({ id: b.id, no: b.batch, qty: b.qty, expiry: b.expiry, price: b.purchasePrice, added: b.added ?? '' })) : []
/** batches of this product with stock left, over all its variants; 0 = its stock is one number */
export const batchCount = (p: Product) =>
  (p.variants?.length ? p.variants.flatMap(v => batchesIn(p, v)) : batchesIn(p)).filter(b => Number(b.qty) > 0).length
/** a batch as the product's own form keeps it */
export const toItem = (b: Batch): BatchItem => ({ id: b.id, batch: b.no, qty: b.qty, expiry: b.expiry, purchasePrice: b.price, added: b.added })
/** purchase price it was last bought at */
export const lastCost = (p: Product, v?: VariantOption) => {
  const batches = batchesIn(p, v)
  return Number(batches[batches.length - 1]?.price) || v?.cost || p.costNum || null
}

export function addStock(p: Product, edits: StockEdits): Product {
  const cost: Record<string, number> = {}
  /** the batches of a batch-wise place with what came in, or nothing; prices go in with the others below */
  const batchesFor = (key: string, v?: VariantOption) => {
    const e = edits[key], have = batchesIn(p, v), last = e?.price ?? lastCost(p, v)
    if (!e) return
    if (!have.length || !(e.qty > 0)) { if (e.price && !have.length) cost[key] = e.price; return }
    return (e.lots ?? [{ no: nextBatchNo(have), qty: e.qty, expiry: '' }]).reduce<Batch[]>((all, lot, i) => {
      const price = lot.price ?? last, old = all.find(b => sameNo(b.no, lot.no)), was = Number(old?.qty) || 0, wasPrice = Number(old?.price) || price
      // more of a batch at another price: the batch carries the average
      const each = price && wasPrice ? Math.round((was * wasPrice + lot.qty * price) / (was + lot.qty) * 100) / 100 : price
      const next: Batch = { ...(old ?? { id: `b${Date.now()}${key}${i}`, no: lot.no, expiry: lot.expiry, added: addedToday() }), qty: String(round(was + lot.qty)), price: String(each ?? '') }
      if (each) cost[`${key}|${next.id}`] = each
      return old ? all.map(b => (b === old ? next : b)) : [...all, next]
    }, have)
  }
  let next: Product
  if (p.variants?.length) {
    const variants = p.variants.map(v => {
      const batches = batchesFor(v.id, v)
      return { ...v, stock: round(v.stock + (edits[v.id]?.qty ?? 0)), ...(batches && { batches }) }
    })
    next = { ...p, variants, stock: round(variants.reduce((n, v) => n + v.stock, 0)) }
  } else {
    const batches = batchesFor('')
    next = { ...p, stock: round((p.stock ?? 0) + (edits['']?.qty ?? 0)), ...(batches && { draft: { ...p.draft!, batches: batches.map(toItem) } }) }
  }
  return Object.keys(cost).length ? applyPrices(next, { cost }) : next
}

/** The stock of a product without variants as its own sheet left it: batch by batch, or as one number again. */
export function setOwnStock(p: Product, { stock, cost, lowAlert, batches }: VariantStockPatch): Product {
  const next: Product = { ...p, stock, lowAlert, ...(cost && { costNum: cost, cost: `₹${cost}${perOf(p.cost) || perOf(p.price)}` }) }
  const draft = draftFromProduct(next)
  return { ...next, draft: { ...draft, stockMode: batches ? 'batch' : 'single',
    batches: batches?.map(toItem) ?? [] } }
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
