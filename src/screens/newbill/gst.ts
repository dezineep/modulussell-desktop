// GST on a bill, worked out from each item's own rate (Add product · More details · Tax).
import { products } from '../products/store'
import type { Product } from '../products/data'
import { USUAL_GST } from '../../data/pricing'
import { byId, lineTotal, type Cart } from './data'

const base = (name: string) => name.split(' - ')[0].trim().toLowerCase()

/** The products by id and by name, looked up again only when the list changes (4,000 products). */
let known: { list?: Product[]; id: Map<string, Product>; name: Map<string, Product> } = { id: new Map(), name: new Map() }
function lookUp() {
  const list = products.get()
  if (known.list !== list) {
    known = { list, id: new Map(list.map(p => [p.id, p])), name: new Map() }
    for (const p of list) if (!known.name.has(base(p.name))) known.name.set(base(p.name), p)
  }
  return known
}

/** The Products item (and variant) behind a cart key like `p2~1@B-1100`. */
export function productOf(key: string): { p?: Product; variant?: number } {
  const [id, vi] = key.split('@')[0].split('~')
  const all = lookUp(), own = all.id.get(id)
  if (own) return { p: own, variant: vi != null && own.variants?.[+vi] ? +vi : undefined }
  const sold = byId[id], p = sold && all.name.get(base(sold.name))
  if (!p) return {}
  const tags = vi != null ? sold.variants?.[+vi]?.tags ?? [] : []
  const at = p.variants?.findIndex(v => v.attrs.every(a => tags.includes(a))) ?? -1
  return { p, variant: at >= 0 ? at : undefined }
}

/** `included`: the GST inside the prices. `added`: GST on top, for items whose price doesn't include it (whole rupees).
 *  `extra` (charges less discount) is spread over every item. An amount typed in, not a product, has no rate. */
export function gstOf(cart: Cart, extra = 0) {
  const keys = Object.keys(cart), total = keys.reduce((t, k) => t + lineTotal(cart[k]), 0)
  const share = total ? Math.max(0, total + extra) / total : 0
  let included = 0, added = 0
  for (const k of keys) {
    if (k.startsWith('amt-')) continue
    const d = productOf(k).p?.draft, rate = Number(d?.gstPct ?? USUAL_GST) || 0, amount = lineTotal(cart[k]) * share
    if (d && !d.taxInclusive) added += (amount * rate) / 100
    else included += (amount * rate) / (100 + rate)
  }
  return { included: Math.round(included * 100) / 100, added: Math.round(added) }
}

const money = (n: number) => `₹${n.toLocaleString('en-IN', { minimumFractionDigits: Number.isInteger(n) ? 0 : 2 })}`
/** A shop sells in its own state: half the GST goes to the centre (CGST), half to the state (SGST). */
export const gstHalves = (gst: number, label = '') => {
  const value = money(Math.round(gst * 50) / 100)
  return gst ? ['CGST', 'SGST'].map(t => ({ label: t + label, value })) : []
}
/** The GST lines of a bill, for Checkout and the receipt: only the ones that apply. "included": already inside the prices. */
export const gstRows = ({ included, added }: ReturnType<typeof gstOf>) => [
  ...gstHalves(included, ' included'),
  ...gstHalves(added),
]
