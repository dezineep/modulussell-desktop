// New Order sells whatever the Products page holds: every Products item is turned into a New Order product
// (same id), and syncFromProducts runs again whenever Products changes, so added / edited products show up here.
import { INITIAL_PRODUCTS, type Product as CatalogProduct } from '../products/data'
import { CATEGORIES, PRODUCTS, byId, variantKey, type Product, type Tag } from './data'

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
  if (loose) return { ...common, tags: [['Loose · per kg', 'navy'], stockTag(p, true)], kind: 'weight', perKg: p.priceNum, minG: 100, chips: ['250 g', '500 g', '1 kg', '2 kg'] }
  return { ...common, tags: [[p.unit === 'pc' ? '1 pc' : p.unit, 'navy'], stockTag(p, false)], kind: 'single', unit: p.priceNum }
}

/** Category chip for a Products item: its own leaf when New Order has that chip, else its top-level group. */
const chipOf = (p: CatalogProduct) => (CATEGORIES[p.categoryLeaf] ? p.categoryLeaf : p.category.split('›')[0].trim())

/** Adds or refreshes every Products item in the New Order catalogue (items New Order already sells by name are kept). */
export function syncFromProducts(list: CatalogProduct[]) {
  const own = new Set(PRODUCTS.filter(p => !list.some(c => c.id === p.id)).map(p => base(p.name)))
  for (const c of list) {
    if (own.has(base(c.name))) continue
    const next = convert(c)
    const i = PRODUCTS.findIndex(p => p.id === c.id)
    if (i >= 0) PRODUCTS[i] = next; else PRODUCTS.unshift(next)
    byId[next.id] = next
    next.variants?.forEach((x, vi) => {
      const id = variantKey(next.id, vi)
      byId[id] = { id, name: next.name, img: next.img, tags: x.tags.map(t => [t, 'navy'] as Tag), price: '₹' + x.price.toLocaleString('en-IN'), kind: 'single', unit: x.price }
    })
    for (const ids of Object.values(CATEGORIES)) { const k = ids.indexOf(c.id); if (k >= 0) ids.splice(k, 1) }
    ;(CATEGORIES[chipOf(c)] ??= []).unshift(c.id)
  }
  // a product deleted on Products leaves New Order too
  for (let i = PRODUCTS.length - 1; i >= 0; i--) {
    const id = PRODUCTS[i].id
    if (/^p\d+[a-z]?$/.test(id) && !list.some(c => c.id === id)) { PRODUCTS.splice(i, 1); delete byId[id] }
  }
}

syncFromProducts(INITIAL_PRODUCTS)
