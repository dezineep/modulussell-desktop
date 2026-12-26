// Selling price and purchase price, changed outside the Add product form (Products list and Edit prices pop-up).
// A price sits on the product, on each variant, or (purchase price of batch-wise stock) on each batch: one `PriceLine` for each place.
// The discount stays as it was set: a new selling price moves the MRP behind it (₹50 off, now sells at 600 → MRP 650), as Add product would hold it.
import { getBatchStats } from './addproduct/addProductState'
import { weightedAvgPrice } from './addproduct/stock/data'
import { draftFromProduct, rupeeSpan } from './fromDraft'
import type { Product, VariantOption } from './data'

export type PriceKind = 'sell' | 'cost'
export type PriceLine = { key: string; kind: PriceKind; value: number | null; variant?: VariantOption; /** "Batch B-0001 · 5 pc" */ batch?: string }
/** new prices by line key */
export type PriceEdits = Partial<Record<PriceKind, Record<string, number>>>

const MAX = 9999999 // a longer number is a barcode or a slip
const inr = (n: number) => '₹' + n.toLocaleString('en-IN')

/** A product without variants whose stock is kept batch by batch: only while the batches add up to it, the same rule as its Edit form */
export const isBatchWise = (p: Product) =>
  !p.variants?.length && p.draft?.stockMode === 'batch' && p.draft.batches.length > 0 && getBatchStats(p.draft.batches).totalQty === (p.stock ?? 0)
/** its batches that still have stock */
export const ownBatches = (p: Product) => (isBatchWise(p) ? p.draft!.batches.filter(b => Number(b.qty) > 0) : [])

const batchName = (no: string, i: number, qty: string, unit: string) => `Batch ${no || i + 1} · ${qty} ${unit}`

export function priceLines(p: Product, kind: PriceKind): PriceLine[] {
  const own: { variant?: VariantOption }[] = p.variants?.length ? p.variants.map(variant => ({ variant })) : [{}]
  return own.flatMap(({ variant: v }): PriceLine[] => {
    const key = v?.id ?? ''
    if (kind === 'sell') return [{ key, kind, variant: v, value: (v ? v.price : p.priceNum) || null }]
    const batches = v ? (v.batches ?? []).map(b => ({ id: b.id, no: b.no, qty: b.qty, price: b.price })) : ownBatches(p).map(b => ({ id: b.id, no: b.batch, qty: b.qty, price: b.purchasePrice }))
    if (batches.length) return batches.map((b, i) => ({ key: `${key}|${b.id}`, kind, variant: v, value: Number(b.price) || null, batch: batchName(b.no, i, b.qty, p.unit) }))
    return [{ key, kind, variant: v, value: v?.cost ?? p.costNum }]
  })
}

/** One plain price, typed straight in the list; anything else opens the pop-up. */
export const isSinglePrice = (lines: PriceLine[]) => lines.length === 1 && !lines[0].variant && !lines[0].batch

/** "399", or "180–600" across variants or batches. */
export function priceSpan(lines: { value: number | null }[]) {
  const all = lines.flatMap(l => (l.value ? [l.value] : []))
  if (!all.length) return ''
  const lo = Math.min(...all), hi = Math.max(...all)
  return lo.toLocaleString('en-IN') + (hi > lo ? `–${hi.toLocaleString('en-IN')}` : '')
}

function discountOf(p: Product, v?: VariantOption): { off: number; unit: '₹' | '%' } {
  const d = p.draft
  if (d?.discountMode === 'regular') return { off: Number((v && d.variantDiscounts[v.id]) ?? d.regularDiscount) || 0, unit: d.regularUnit }
  const now = v ?? { price: p.priceNum, mrp: p.mrpNum }
  return { off: Math.max(0, (now.mrp ?? now.price) - now.price), unit: '₹' }
}

/** The MRP that sells at `price` with the discount this product (or variant) has. */
function mrpFor(p: Product, price: number, v?: VariantOption) {
  const { off, unit } = discountOf(p, v)
  if (!off) return price
  if (unit === '₹') return price + off
  return off < 100 ? Math.round(price / (1 - off / 100)) : v?.mrp ?? p.mrpNum ?? price
}

/** Why this price can't be saved, or nothing. `edits`: prices changed along with it, not saved yet. */
export function priceError(p: Product, line: PriceLine, n: number, edits: PriceEdits = {}): string | undefined {
  if (!(n > 0)) return 'Type a price'
  if (n > MAX) return 'Too high'
  const other: PriceKind = line.kind === 'sell' ? 'cost' : 'sell'
  const others = priceLines(p, other).filter(l => l.variant?.id === line.variant?.id).map(l => edits[other]?.[l.key] ?? l.value ?? 0)
  if (line.kind === 'cost') return others[0] && n > others[0] ? `Above selling ${inr(others[0])}` : undefined
  const cost = Math.max(...others)
  return n < cost ? `Below purchase ${inr(cost)}` : undefined
}

export const perOf = (text: string) => /\/.+$/.exec(text)?.[0] ?? ''

export function applyPrices(p: Product, { sell = {}, cost = {} }: PriceEdits): Product {
  const draft = p.draft ?? draftFromProduct(p) // Edit product opens with these prices, and New Order sells at them
  const newCost = Object.keys(cost).length > 0
  if (p.variants?.length) {
    const variants = p.variants.map((v): VariantOption => {
      const s = sell[v.id]
      const next = s ? { ...v, price: s, mrp: mrpFor(p, s, v) } : v
      if (!newCost) return next
      const batches = v.batches?.map(b => { const c = cost[`${v.id}|${b.id}`]; return c ? { ...b, price: String(c) } : b })
      return batches?.length ? { ...next, batches, cost: weightedAvgPrice(batches) || v.cost } : { ...next, cost: cost[v.id] ?? v.cost ?? p.costNum ?? undefined }
    })
    const priced = variants.filter(v => v.price > 0), cheapest = priced.reduce<VariantOption | undefined>((a, v) => (!a || v.price < a.price ? v : a), undefined)
    const costs = variants.flatMap(v => (v.cost ? [v.cost] : []))
    return {
      ...p, variants, draft,
      ...(Object.keys(sell).length > 0 && cheapest && {
        priceNum: cheapest.price, mrpNum: (cheapest.mrp ?? 0) > cheapest.price ? cheapest.mrp : undefined, price: rupeeSpan(priced.map(v => v.price), perOf(p.price)),
      }),
      ...(newCost && costs.length > 0 && { costNum: cheapest?.cost ?? costs[0], cost: rupeeSpan(costs, perOf(p.cost) || perOf(p.price)) }),
    }
  }
  const next: Product = { ...p, draft: { ...draft } }
  const s = sell['']
  if (s) {
    const mrp = mrpFor(p, s)
    next.priceNum = s
    next.mrpNum = s < mrp ? mrp : undefined
    next.price = `₹${s}${perOf(p.price)}`
    next.draft!.mrp = String(p.bulk ? s : mrp) // with a bulk discount the form's MRP is the price it comes off
  }
  if (newCost) {
    next.draft!.batches = draft.batches.map(b => { const c = cost[`|${b.id}`]; return c ? { ...b, purchasePrice: String(c) } : b })
    next.costNum = cost[''] ?? (getBatchStats(next.draft!.batches).avgCost || p.costNum)
    next.cost = `₹${next.costNum}${perOf(p.cost) || perOf(p.price)}`
    next.draft!.purchasePrice = String(next.costNum ?? '')
  }
  return next
}
