// Demo data for the Stock & purchase price panel (Figma 4 / 4b / 4c). Kaju Katli batches per the handoff.
export const TODAY = new Date(2026, 10, 24) // Figma's "today" (24 Nov 2026)

export type Batch = { id: string; no: string; qty: string; expiry: string; price: string; added: string }
export const BATCHES: Batch[] = [
  { id: 'b1', no: 'B-2041', qty: '4', expiry: '21 Nov 2026', price: '770', added: '18 Nov' },
  { id: 'b2', no: 'B-2042', qty: '5', expiry: '28 Nov 2026', price: '780', added: '20 Nov' },
]

/** Figma 4b/4c purchase prices for the first variants (S Black, S White, M Black). */
export const DEMO_PRICES = ['250', '250', '280']
/** Figma 4b/4c: the 4th variant (M White) is tracked in 2 batches. */
export const DEMO_BATCHED_INDEX = 3

/** "26 Nov 2026" → days from TODAY (null if not a date). */
export function daysLeft(expiry: string): number | null {
  const d = new Date(expiry)
  if (isNaN(d.getTime())) return null
  return Math.round((d.getTime() - TODAY.getTime()) / 86400000)
}
export const shortDate = (expiry: string) => expiry.split(' ').slice(0, 2).join(' ')

export const batchTotal = (bs: Batch[]) => bs.reduce((s, b) => s + (parseFloat(b.qty) || 0), 0)
/** Quantity-weighted average purchase price (4h "becomes the average ₹776/kg"). */
export function weightedAvgPrice(bs: Batch[]): number {
  let qty = 0, cost = 0
  for (const b of bs) {
    const q = parseFloat(b.qty) || 0, p = parseFloat(b.price) || 0
    if (q > 0 && p > 0) { qty += q; cost += q * p }
  }
  return qty ? Math.round(cost / qty) : 0
}
