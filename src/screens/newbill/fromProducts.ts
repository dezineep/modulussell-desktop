// New Order sells whatever the Products page holds: every Products item is turned into a New Order product
// (same id), and syncFromProducts runs again whenever Products changes, so added / edited products show up here.
import { INITIAL_PRODUCTS, type Product as CatalogProduct } from '../products/data'
import { setCatalogCodes } from './scanLookup'
import { CATEGORIES, PRODUCTS, byId, variantKey, type Product, type Tag } from './data'
import { LEAF } from './subCategories'

const BOX_IMG = '/figma/nb-thumb-placeholder.svg'
const base = (name: string) => name.split(' - ')[0].trim().toLowerCase()

function stockTag(p: CatalogProduct, loose: boolean): Tag {
  if (p.stock == null || p.stock <= 0) return ['Out of stock', 'red']
  const n = `${p.stock}${loose ? ' kg' : ''}`
  return p.stock <= (p.lowAlert ?? 5) ? [`Low: ${n}`, 'amber'] : [`In stock: ${n}`, 'green']
}

function convert(p: CatalogProduct): Product {
  const loose = p.unit.toLowerCase() === 'kg' && !(p.variants && p.variants.length > 1)
  const common = {
    id: p.id,
    name: p.name,
    img: p.img ?? BOX_IMG,
    price: p.price,
    bulk: p.bulk,
    ...(p.mrpNum && p.mrpNum > p.priceNum && { mrp: '₹' + p.mrpNum, off: `${Math.round((1 - p.priceNum / p.mrpNum) * 100)}% OFF` }),
  }
  if (p.variants && p.variants.length > 1) {
    return {
      ...common,
      tags: [[`${p.variants.length} variants`, 'navy'], stockTag(p, false)],
      kind: 'options', subtitle: 'Pick a variant', groups: [],
      dims: p.attrRows?.map(r => r.name) ?? ['Option'],
      variants: p.variants.map(v => ({ tags: v.attrs.length ? v.attrs : [v.label], price: v.price, stock: v.stock })),
    }
  }
  if (loose) return { ...common, tags: [['Loose · per kg', 'navy'], stockTag(p, true)], kind: 'weight', perKg: p.priceNum, minG: 100, chips: p.draft ? (p.draft.quickChipsOn ? p.draft.buyQuickChips : []) : ['250 g', '500 g', '1 kg', '2 kg'] }
  return { ...common, tags: [[p.unit === 'pc' ? '1 pc' : p.unit, 'navy'], stockTag(p, false)], kind: 'single', unit: p.priceNum }
}

/** Each variant is also a plain product, for its bill line. */
function addVariants(p: Product, c: CatalogProduct) {
  p.variants?.forEach((x, vi) => {
    const id = variantKey(p.id, vi)
    const mrp = c.variants?.[vi].mrp
    byId[id] = { id, name: p.name, img: p.img, tags: x.tags.map(t => [t, 'navy'] as Tag), mrp: mrp ? '₹' + mrp : undefined, price: '₹' + x.price.toLocaleString('en-IN'), kind: 'single', unit: x.price }
  })
}

/** Category chip for a Products item: its own leaf when New Order has that chip, else its top-level group. */
const chipOf = (p: CatalogProduct) => (CATEGORIES[p.categoryLeaf] ? p.categoryLeaf : p.category.split('›')[0].trim() || 'Others')

/** what came from Products, as it was then: only what changed since is turned into a New Order product again */
const synced = new Map<string, CatalogProduct>()

/** Takes products off New Order (their names stay known, for bills already made). */
function remove(gone: Set<string>) {
  if (!gone.size) return
  for (const list of [PRODUCTS, ...Object.values(CATEGORIES)] as (Product | string)[][]) {
    const kept = list.filter(x => !gone.has(typeof x === 'string' ? x : x.id))
    if (kept.length < list.length) list.splice(0, list.length, ...kept)
  }
}

let version = 0
/** Goes up each time New Order's products may have changed. */
export const catalogueVersion = () => version

/** Adds or refreshes every Products item in the New Order catalogue (items New Order already sells by name are kept).
 *  Runs after every sale and stock change, so it looks things up instead of searching the list for each product. */
export function syncFromProducts(list: CatalogProduct[]) {
  version++
  const inList = new Set(list.map(c => c.id))
  // one the owner saved replaces New Order's own sample of the same name
  const saved = new Map<string, string[]>()
  for (const c of list) if (c.draft) { const name = base(c.name), ids = saved.get(name); if (ids) ids.push(c.id); else saved.set(name, [c.id]) }
  remove(new Set(PRODUCTS.filter(p => !synced.has(p.id) && saved.get(base(p.name))?.some(id => id !== p.id)).map(p => p.id)))

  const own = new Map<string, Product>() // by name, the first one wins
  for (const p of PRODUCTS) if (!inList.has(p.id) && !own.has(base(p.name))) own.set(base(p.name), p)
  const place = new Map(PRODUCTS.map((p, i) => [p.id, i])), added: Product[] = [], chips = new Map<string, string[]>()
  for (const c of list) {
    const mine = own.get(base(c.name))
    if (mine) { mine.bulk = c.bulk; continue } // New Order sells it under its own id: only its bulk discount comes from Products
    if (synced.get(c.id) !== c) {
      const next = convert(c), at = place.get(c.id)
      if (at == null) added.push(next); else PRODUCTS[at] = next
      byId[c.id] = next
      addVariants(next, c)
      synced.set(c.id, c)
      LEAF[c.id] = c.categoryLeaf
    }
    const chip = chipOf(c)
    CATEGORIES[chip] ??= []
    const ids = chips.get(chip)
    if (ids) ids.push(c.id); else chips.set(chip, [c.id])
  }
  PRODUCTS.splice(0, 0, ...added.reverse()) // the last one added comes first, here and in its category
  const placed = new Set([...chips.values()].flat())
  for (const [chip, ids] of Object.entries(CATEGORIES)) ids.splice(0, ids.length, ...(chips.get(chip) ?? []).reverse(), ...ids.filter(id => !placed.has(id)))

  // their saved barcodes scan straight to them (items New Order sells under its own id: matched by name, then by option)
  setCatalogCodes(list.flatMap(c => {
    const p = synced.has(c.id) ? byId[c.id] : own.get(base(c.name))
    if (!p) return []
    const choiceOf = (i: number, label: string) => p.variants && (p.id === c.id ? i : Math.max(0, p.variants.findIndex(v => v.tags.includes(label))))
    return [
      ...(c.variants ?? []).map((v, i): [string | undefined, { id: string; choice?: number }] => [v.barcode, { id: p.id, choice: choiceOf(i, v.label) }]),
      [c.barcode, { id: p.id, choice: p.variants && 0 }],
    ]
  }))
  // a product deleted on Products leaves New Order too
  const gone = new Set([...synced.keys()].filter(id => !inList.has(id)))
  gone.forEach(id => synced.delete(id))
  remove(gone)
}

syncFromProducts(INITIAL_PRODUCTS)
