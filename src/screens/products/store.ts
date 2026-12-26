// The shop's products, shared by Products, New Order (syncFromProducts), Home and Reports. GET /products
import { NEW_SHOP } from '../../data/fresh'
import { createStore } from '../../data/store'
import { syncFromProducts } from '../newbill/fromProducts'
import type { Batch } from './addproduct/stock/data'
import { INITIAL_PRODUCTS, type Product, type VariantOption } from './data'
import { withDemoBatches } from './demoBatches'
import { isBatchWise } from './prices'
import { addStock, batchesIn, toItem } from './stock'

export const products = createStore<Product[]>(!NEW_SHOP ? INITIAL_PRODUCTS.map(withDemoBatches) : NEW_SHOP.product ? [NEW_SHOP.product] : [])
syncFromProducts(products.get())
products.subscribe(() => syncFromProducts(products.get())) // New Order sells this same list

const round = (n: number) => Math.max(0, Math.round(n * 1000) / 1000)
const expires = (b: Batch) => Date.parse(b.expiry) || Infinity
/** takes `qty` out of the batches (or puts it back when negative), the earliest expiry first, then the oldest */
function takeOut(batches: Batch[], qty: number): Batch[] {
  const order = [...batches].sort((a, b) => (expires(a) === expires(b) ? 0 : expires(a) - expires(b)))
  let left = qty
  const now = new Map(order.map((b, i) => {
    const have = Number(b.qty) || 0, take = i === order.length - 1 ? left : Math.min(have, left)
    left -= take
    return [b, { ...b, qty: String(round(have - take)) }]
  }))
  return batches.map(b => now.get(b)!)
}
const moveVariant = (v: VariantOption, qty: number): VariantOption =>
  ({ ...v, stock: round(v.stock - qty), ...(v.batches?.length && { batches: takeOut(v.batches, qty) }) })

export type StockMove = { id: string; variant?: number; qty: number }
/** Stock sold (dir 1) or back on the shelf (dir −1). */
export function moveStock(moves: StockMove[], dir: 1 | -1) {
  if (!moves.length) return
  products.set(list => list.map(p => moves.filter(m => m.id === p.id).reduce<Product>((q, m) => {
    const variants = m.variant == null ? q.variants : q.variants?.map((v, i) => (i === m.variant ? moveVariant(v, dir * m.qty) : v))
    const next = { ...q, variants, stock: round((q.stock ?? 0) - dir * m.qty) }
    return isBatchWise(q) ? { ...next, draft: { ...q.draft!, batches: takeOut(batchesIn(q), dir * m.qty).map(toItem) } } : next
  }, p)))
}

/** Stock bought from a vendor: added to the product with this id, or else this name, with its new purchase price.
 *  A product with variants keeps its stock per variant, so it is left for Add stock. */
export function buyStock(items: { id: string; name: string; qty: number; price: number }[]) {
  const base = (n: string) => n.split(/ - | · /)[0].trim().toLowerCase()
  const list = products.get()
  const hits = items.flatMap(i => {
    const p = list.find(x => x.id === i.id) ?? list.find(x => base(x.name) === base(i.name))
    return p && !p.variants?.length && i.qty > 0 ? [{ ...i, id: p.id }] : []
  })
  if (!hits.length) return
  products.set(all => all.map(p => {
    const h = hits.find(x => x.id === p.id)
    if (h && isBatchWise(p)) return addStock(p, { '': { qty: h.qty, price: h.price || undefined } }) // its own new batch
    return h ? { ...p, stock: round((p.stock ?? 0) + h.qty), ...(h.price > 0 && { costNum: h.price, cost: `₹${h.price}/${p.unit}` }) } : p
  }))
}
