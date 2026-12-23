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

/** Puts one Products item in the New Order catalogue (or refreshes it); each variant is also a plain product, for its bill line. */
function addToNewOrder(c: CatalogProduct): Product {
  const next = convert(c)
  const i = PRODUCTS.findIndex(p => p.id === c.id)
  if (i >= 0) PRODUCTS[i] = next; else PRODUCTS.unshift(next)
  byId[next.id] = next
  next.variants?.forEach((x, vi) => {
    const id = variantKey(next.id, vi)
    const mrp = c.variants?.[vi].mrp
    byId[id] = { id, name: next.name, img: next.img, tags: x.tags.map(t => [t, 'navy'] as Tag), mrp: mrp ? '₹' + mrp : undefined, price: '₹' + x.price.toLocaleString('en-IN'), kind: 'single', unit: x.price }
  })
  return next
}

/** Category chip for a Products item: its own leaf when New Order has that chip, else its top-level group. */
const chipOf = (p: CatalogProduct) => (CATEGORIES[p.categoryLeaf] ? p.categoryLeaf : p.category.split('›')[0].trim() || 'Others')

const synced = new Set<string>() // ids that came from Products

/** Takes a product off New Order (its name stays known, for bills already made). */
function remove(id: string) {
  const i = PRODUCTS.findIndex(p => p.id === id)
  if (i >= 0) PRODUCTS.splice(i, 1)
  for (const ids of Object.values(CATEGORIES)) { const k = ids.indexOf(id); if (k >= 0) ids.splice(k, 1) }
}

/** Adds or refreshes every Products item in the New Order catalogue (items New Order already sells by name are kept). */
export function syncFromProducts(list: CatalogProduct[]) {
  // one the owner saved replaces New Order's own sample of the same name
  for (const c of list) if (c.draft) PRODUCTS.filter(p => !synced.has(p.id) && p.id !== c.id && base(p.name) === base(c.name)).forEach(p => remove(p.id))
  const own = new Set(PRODUCTS.filter(p => !list.some(c => c.id === p.id)).map(p => base(p.name)))
  for (const c of list) {
    if (own.has(base(c.name))) {
      // New Order sells it under its own id: only its bulk discount comes from Products
      const mine = PRODUCTS.find(p => base(p.name) === base(c.name))
      if (mine) mine.bulk = c.bulk
      continue
    }
    addToNewOrder(c)
    synced.add(c.id)
    LEAF[c.id] = c.categoryLeaf
    for (const ids of Object.values(CATEGORIES)) { const k = ids.indexOf(c.id); if (k >= 0) ids.splice(k, 1) }
    ;(CATEGORIES[chipOf(c)] ??= []).unshift(c.id)
  }
  // their saved barcodes scan straight to them (items New Order sells under its own id: matched by name, then by option)
  setCatalogCodes(list.flatMap(c => {
    const p = PRODUCTS.find(x => x.id === c.id) ?? PRODUCTS.find(x => base(x.name) === base(c.name))
    if (!p) return []
    const choiceOf = (i: number, label: string) => p.variants && (p.id === c.id ? i : Math.max(0, p.variants.findIndex(v => v.tags.includes(label))))
    return [
      ...(c.variants ?? []).map((v, i): [string | undefined, { id: string; choice?: number }] => [v.barcode, { id: p.id, choice: choiceOf(i, v.label) }]),
      [c.barcode, { id: p.id, choice: p.variants && 0 }],
    ]
  }))
  // a product deleted on Products leaves New Order too
  for (const id of synced) if (!list.some(c => c.id === id)) { remove(id); synced.delete(id) }
}

syncFromProducts(INITIAL_PRODUCTS)
