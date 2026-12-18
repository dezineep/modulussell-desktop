// New Order result rows: products (03a / 03 grid) or the picked product's variants (03n / 03n-grid).
import { CATEGORIES, PRODUCTS, rupees, stockLabel, variantBadge, variantKey, type Product, type TagTone } from '../data'

export type Row = {
  /** cart key: product id, or `${id}~${i}` for a variant */
  key: string
  p: Product
  name: string
  img: string
  /** Variant column: one badge (products) or the variant's tags (variant mode) */
  badges: [string, TagTone][]
  stock: [string, TagTone | null]
  price: string
  /** variant line price, so it can be added straight away */
  unit?: number
}

const low = (s: string) => s.trim().toLowerCase()

export function productRows(query: string, chip: string): Row[] {
  const q = low(query)
  const ids = CATEGORIES[chip]
  return PRODUCTS.filter(p => (!ids || ids.includes(p.id)) && (!q || low(p.name).includes(q))).map(p => ({
    key: p.id, p, name: p.name, img: p.img, badges: [variantBadge(p)], stock: stockLabel(p),
    price: p.kind === 'single' ? rupees(p.unit) : p.kind === 'weight' ? `${rupees(p.perKg)}/kg` : p.price.split(' – ')[0],
  }))
}

/** Variant rows of a picked product; box i+1 filters tag i (prefix or substring, case-insensitive). */
export function variantRows(p: Product, filters: string[]): Row[] {
  return (p.variants ?? []).flatMap((v, i) =>
    filters.every((f, d) => !low(f) || low(v.tags[d] ?? '').includes(low(f)))
      ? [{
          key: variantKey(p.id, i), p, name: p.name, img: p.img, badges: v.tags.map(t => [t, 'grey'] as [string, TagTone]),
          stock: (v.stock ? (v.stock <= 8 ? [`${v.stock} low`, 'amber'] : [String(v.stock), null]) : ['Out', 'red']) as Row['stock'],
          price: rupees(v.price), unit: v.price,
        }]
      : [],
  )
}
