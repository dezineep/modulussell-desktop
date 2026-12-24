// New Order result rows: products (03a / 03 grid) or the picked product's variants (03n / 03n-grid).
import type { PriceView } from '../../../data/pricing'
import { catalogueVersion } from '../fromProducts'
import { CATEGORIES, PRODUCTS, byId, catalogPrice, stockLabel, variantBadge, variantKey, type Batch, type Product, type TagTone } from '../data'

export type Row = {
  /** cart key: product id, or `${id}~${i}` for a variant */
  key: string
  p: Product
  name: string
  img: string
  /** Variant column: one badge (products) or the variant's tags (variant mode) */
  badges: [string, TagTone][]
  stock: [string, TagTone | null]
  price: PriceView
  /** variant line price, so it can be added straight away */
  unit?: number
  /** batch-wise stock: Space (or the pill) opens Pick from stock */
  batches?: Batch[]
}

const low = (s: string) => s.trim().toLowerCase()
/** Spaces, hyphens, apostrophes and dots don't count: "tshirt", "t shirt", "t-shirt" and "T-Shirt" are the same. */
export const squash = (s: string) => s.toLowerCase().replace(/[\s\-'’.]/g, '')
/** The name from each of its words on, squashed ("Amul Taaza Milk" → amultaazamilk, taazamilk, milk). Kept: names repeat on every key typed. */
const STARTS = new Map<string, string[]>()
function startsOf(name: string) {
  let starts = STARTS.get(name)
  if (!starts) STARTS.set(name, starts = name.split(/(?<=[\s-])(?=[^\s-])/).map((_, i, words) => squash(words.slice(i).join(''))))
  return starts
}
/** Does the text start at the start of the name (0), at a later word (1), or not at all (-1)? Separators ignored on both sides. */
export function wordMatch(name: string, q: string): number {
  const s = squash(q)
  if (!s) return 0
  const at = startsOf(name).findIndex(w => w.startsWith(s))
  return at <= 0 ? at : s.length < 2 ? -1 : 1
}

/** Rows made so far, kept until New Order's products change: the same ones come back on every key typed. */
let made = new Map<Product, Row>(), madeAt = -1
function rowOf(p: Product): Row {
  if (madeAt !== catalogueVersion()) { made = new Map(); madeAt = catalogueVersion() }
  let row = made.get(p)
  if (!row) made.set(p, row = { key: p.id, p, name: p.name, img: p.img, badges: [variantBadge(p)], stock: stockLabel(p), batches: p.batches, price: catalogPrice(p) })
  return row
}

/** `only`: the chosen sub-category's product ids, a narrower list than the whole category. */
export function productRows(query: string, chip: string, only?: string[]): Row[] {
  const q = low(query)
  const list = only ?? CATEGORIES[chip], ids = list && new Set(list)
  // names starting with the text come first; from 2 letters on, a later word starting with it also matches ("taaza" → Amul Taaza Milk). Never mid-word.
  const rank = (name: string) => wordMatch(name, q)
  return PRODUCTS.map(p => [p, rank(p.name)] as const)
    .filter(([p, r]) => r >= 0 && (!ids || ids.has(p.id)))
    .sort((a, b) => a[1] - b[1])
    .map(([p]) => rowOf(p))
}

/** Variant rows of a picked product. Each comma part ("s", "maroon") must match one of the variant's options, in any order:
 *  a part that is an option name exactly ("S") only matches that option; otherwise any option word starting with it. */
export function variantRows(p: Product, parts: string[]): Row[] {
  const all = new Set((p.variants ?? []).flatMap(v => v.tags.map(squash)))
  const fits = (tags: string[], f: string) => tags.some(t => (all.has(squash(f)) ? squash(t) === squash(f) : wordMatch(t, f) >= 0))
  const filters = parts.map(low).filter(Boolean)
  return (p.variants ?? []).flatMap((v, i) =>
    filters.every(f => fits(v.tags, f))
      ? [{
          key: variantKey(p.id, i), p, name: p.name, img: p.img, badges: v.tags.map(t => [t, 'grey'] as [string, TagTone]),
          stock: (v.stock ? (v.stock <= 8 ? [`${v.stock} low`, 'amber'] : [String(v.stock), null]) : ['Out', 'red']) as Row['stock'],
          price: catalogPrice({ ...byId[variantKey(p.id, i)], bulk: p.bulk }), unit: v.price, batches: v.batches,
        }]
      : [],
  )
}
