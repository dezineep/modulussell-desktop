// The shop's products, shared by Products, New Order (syncFromProducts), Home and Reports. GET /products
import { createStore } from '../../data/store'
import { syncFromProducts } from '../newbill/fromProducts'
import { INITIAL_PRODUCTS, type Product, type VariantOption } from './data'

export const products = createStore<Product[]>(INITIAL_PRODUCTS)
products.subscribe(() => syncFromProducts(products.get())) // New Order sells this same list

const round = (n: number) => Math.max(0, Math.round(n * 1000) / 1000)
/** takes `qty` out of a variant (or puts it back when negative); batches go oldest first */
function moveVariant(v: VariantOption, qty: number): VariantOption {
  const stock = round(v.stock - qty)
  if (!v.batches?.length) return { ...v, stock }
  let left = qty
  const batches = v.batches.map((b, i, all) => {
    const have = Number(b.qty) || 0, take = i === all.length - 1 ? left : Math.min(have, left)
    left -= take
    return { ...b, qty: String(round(have - take)) }
  })
  return { ...v, stock, batches }
}

export type StockMove = { id: string; variant?: number; qty: number }
/** Stock sold (dir 1) or back on the shelf (dir −1). */
export function moveStock(moves: StockMove[], dir: 1 | -1) {
  if (!moves.length) return
  products.set(list => list.map(p => moves.filter(m => m.id === p.id).reduce<Product>((q, m) => {
    const variants = m.variant == null ? q.variants : q.variants?.map((v, i) => (i === m.variant ? moveVariant(v, dir * m.qty) : v))
    return { ...q, variants, stock: round((q.stock ?? 0) - dir * m.qty) }
  }, p)))
}
