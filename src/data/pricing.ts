// Discounted prices: bulk ranges ("5 kg & above: 5% off"), and how a price reads next to its struck MRP.

/** One bulk order range from Add product · Discounts. Ranges are kept in rising order of `from`. */
export type BulkTier = { from: number; off: number; unit: '₹' | '%' }

/** GST rate (%) of a product until the shop sets its own in Add product · Tax. */
export const USUAL_GST = '5'

/** Price after a ₹ or % discount, in whole rupees, never below 0. */
export const afterOff = (price: number, off: number, unit: '₹' | '%') =>
  Math.max(0, Math.round(unit === '%' ? price * (1 - off / 100) : price - off))

/** Price per unit when `qty` is bought. */
export function bulkPrice(base: number, tiers: BulkTier[] | undefined, qty: number) {
  const t = tiers?.filter(x => qty >= x.from).pop()
  return t ? afterOff(base, t.off, t.unit) : base
}

const pctOff = (was: number, now: number) => (was > now ? Math.round((1 - now / was) * 100) : 0)
const inr = (n: number) => n.toLocaleString('en-IN')
/** "3% OFF", or nothing when the price is not reduced. */
export const offLabel = (was: number | undefined, now: number) => {
  const pct = was ? pctOff(was, now) : 0
  return pct ? `${pct}% OFF` : undefined
}

export type PriceView = { price: string; was?: string; off?: string }

const span = (lo: number, hi: number) => `₹${inr(lo)}${hi > lo ? `–${inr(hi)}` : ''}`

/** What a product costs before anything is picked: "₹513–570", MRP "₹620", "Up to 17% OFF".
 *  `items`: one per variant, each with its own MRP (a 250 g pack is never compared with the 1 kg MRP).
 *  `min`: the least a customer can buy (1 pc, or 0 for loose items). */
export function priceView(items: { price: number; mrp?: number }[], { tiers, min = 1, per = '' }: { tiers?: BulkTier[]; min?: number; per?: string } = {}): PriceView {
  const all = items.map(({ price, mrp = 0 }) => {
    const steps = [bulkPrice(price, tiers, min), ...(tiers ?? []).map(t => afterOff(price, t.off, t.unit))]
    const low = Math.min(...steps)
    return { low, high: Math.max(...steps), mrp, pct: pctOff(Math.max(mrp, price), low) }
  })
  const lo = Math.min(...all.map(x => x.low)), hi = Math.max(...all.map(x => x.high)), pct = Math.max(...all.map(x => x.pct))
  const mrps = all.map(x => x.mrp)
  return {
    price: span(lo, hi) + per,
    was: all.every(x => x.mrp > x.high) ? span(Math.min(...mrps), Math.max(...mrps)) : undefined,
    off: pct ? `${hi > lo ? 'Up to ' : ''}${pct}% OFF` : undefined,
  }
}
