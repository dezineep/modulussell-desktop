// Product catalogue + cart model for the New bill · Pick items screens (Figma 3465:62413).
import { PRODUCT_IMG as I } from './assets'
import { CATALOGUE, CATALOGUE_CATEGORIES } from './catalogue'

export type TagTone = 'navy' | 'green' | 'amber' | 'red' | 'grey'
export type Tag = [label: string, tone: TagTone]

/** One selectable chip in the Choose option pop-up. `price` only on the price-bearing group. */
type Choice = { label: string; price?: number; mrp?: number; stock?: number }
export type OptionGroup = { name: string; hint?: string; choices: Choice[]; def: number }

export type Product = {
  id: string
  name: string
  img: string
  tags: Tag[]
  /** price line as printed on the tile, e.g. "₹28 – ₹54" */
  price: string
  /** strike-through MRP + "% OFF" tag shown after the price */
  mrp?: string
  off?: string
  /** grey line under the price when nothing is in the cart (falls back to Options / By weight) */
  note?: string
  /** many-variant product (03m–03p): picked in the variant list, each variant is its own cart line */
  variants?: Variant[]
  /** Quick quantity chips set in Add product · More details (counter + BUY), e.g. "500 g", "1 kg" */
  chips?: string[]
  /** names of the variant tags, shown as New Order boxes 2–4 (e.g. Flavour, Weight, Pack) */
  dims?: string[]
} & (
  | { kind: 'single'; unit: number }
  | { kind: 'options'; subtitle: string; groups: OptionGroup[] }
  | { kind: 'weight'; perKg: number; minG: number }
)

/** One sellable variant of a many-variant product; tags read e.g. Classic · 500 g · Box. */
export type Variant = { tags: string[]; price: number; stock: number }
/** Cart key of a variant line: `${productId}~${index}` */
export const variantKey = (id: string, i: number) => `${id}~${i}`

/** No photo yet: grey placeholder tile (Figma "Image · placeholder") */
const BOX_IMG = '/figma/nb-thumb-placeholder.svg'
const v = (flavour: string, weight: string, pack: string, price: number, stock: number): Variant => ({ tags: [flavour, weight, pack], price, stock })

const sizes = (...c: Choice[]): OptionGroup[] => [{ name: 'Size', hint: 'Price per pack', choices: c, def: 0 }]

export const PRODUCTS: Product[] = [
  { id: 'milk', name: 'Amul Taaza Milk', img: I[0], tags: [['2 sizes', 'navy'], ['In stock: 54', 'green']], price: '₹28 – ₹54', kind: 'options', subtitle: 'Pick size', groups: sizes({ label: '500 ml', price: 28, stock: 30 }, { label: '1 L', price: 54, mrp: 56, stock: 24 }) },
  { id: 'dahi', name: 'Amul Masti Dahi', img: I[1], tags: [['3 sizes', 'navy'], ['1 kg: only 8 left', 'amber']], price: '₹25 – ₹82', kind: 'options', subtitle: 'Pick size', groups: sizes({ label: '200 g', price: 25, stock: 40 }, { label: '400 g', price: 38, mrp: 40, stock: 22 }, { label: '1 kg', price: 82, stock: 8 }) },
  { id: 'butter', name: 'Amul Butter', img: I[2], tags: [['100 g', 'navy'], ['In stock: 14', 'green']], price: '₹56', mrp: '₹58', off: '3% OFF', kind: 'single', unit: 56 },
  { id: 'pomfret', name: 'Fresh Silver Pomfret', img: I[3], tags: [['Loose · per kg', 'navy'], ['In stock: 9 kg', 'green']], price: '₹650/kg', kind: 'weight', perKg: 650, minG: 100, chips: ['250 g', '500 g', '1 kg', '2 kg', '5 kg'] },
  {
    id: 'choc', name: 'Amul Dark Chocolate', img: I[4], tags: [['16 variants', 'navy'], ['In stock: 36', 'green']], price: '₹50 – ₹150', kind: 'options', subtitle: 'Pick flavour and weight',
    // Figma 03a (3233:34784) option set
    groups: [
      { name: 'Flavour', choices: [{ label: 'Classic' }, { label: 'Elaichi' }, { label: 'Kesar Pista' }, { label: 'Chocolate' }], def: 0 },
      { name: 'Weight', hint: 'Price per pack', choices: [{ label: '250 g', price: 60, stock: 12 }, { label: '500 g', price: 110, mrp: 120, stock: 18 }, { label: '1 kg', price: 210, stock: 6 }, { label: '2 kg', price: 400, stock: 0 }], def: 1 },
    ],
  },
  { id: 'atta', name: 'Aashirvaad Whole Wheat Atta', img: I[5], tags: [['5 kg · 10 kg', 'navy'], ['In stock: 25', 'green']], price: '₹265 – ₹510', kind: 'options', subtitle: 'Pick size', groups: sizes({ label: '5 kg', price: 265, mrp: 285, stock: 15 }, { label: '10 kg', price: 510, stock: 10 }) },
  { id: 'rice', name: 'India Gate Basmati Rice', img: I[6], tags: [['3 sizes', 'navy'], ['1 kg: only 6 left', 'amber']], price: '₹120 – ₹560', kind: 'options', subtitle: 'Pick size', groups: sizes({ label: '1 kg', price: 120, stock: 6 }, { label: '2 kg', price: 230, stock: 14 }, { label: '5 kg', price: 560, stock: 9 }) },
  { id: 'dal', name: 'Tata Sampann Toor Dal', img: I[7], tags: [['1 kg', 'navy'], ['In stock: 30', 'green']], price: '₹165', mrp: '₹180', off: '8% OFF', kind: 'single', unit: 165 },
  { id: 'oil', name: 'Fortune Sunflower Oil', img: I[8], tags: [['1 L · 5 L', 'navy'], ['In stock: 20', 'green']], price: '₹155 – ₹740', kind: 'options', subtitle: 'Pick size', groups: sizes({ label: '1 L', price: 155, stock: 14 }, { label: '5 L', price: 740, stock: 6 }) },
  { id: 'sugar', name: 'Sugar (Loose)', img: I[9], tags: [['Loose · per kg', 'navy'], ['In stock: 40 kg', 'green']], price: '₹46/kg', kind: 'weight', perKg: 46, minG: 100 },
  { id: 'tea', name: 'Tata Tea Gold', img: I[10], tags: [['250 g · 500 g', 'navy'], ['In stock: 16', 'green']], price: '₹140 – ₹275', kind: 'options', subtitle: 'Pick size', groups: sizes({ label: '250 g', price: 140, stock: 9 }, { label: '500 g', price: 275, stock: 7 }) },
  { id: 'parle', name: 'Parle-G Biscuits', img: I[11], tags: [['3 sizes', 'navy'], ['In stock: 120', 'green']], price: '₹5 – ₹50', note: '₹10 pack · ₹30', kind: 'options', subtitle: 'Pick size', groups: sizes({ label: '₹5 pack', price: 5, stock: 60 }, { label: '₹10 pack', price: 10, stock: 40 }, { label: 'Family pack', price: 50, stock: 20 }) },
  { id: 'maggi', name: 'Maggi Masala Noodles', img: I[12], tags: [['Pack of 4', 'navy'], ['In stock: 48', 'green']], price: '₹56', kind: 'options', subtitle: 'Pick pack', groups: sizes({ label: 'Single', price: 14, stock: 30 }, { label: 'Pack of 4', price: 56, stock: 18 }) },
  { id: 'lays', name: "Lay's Classic Salted", img: I[13], tags: [['2 sizes', 'navy'], ['In stock: 60', 'green']], price: '₹10 – ₹20', note: '52 g · ₹40', kind: 'options', subtitle: 'Pick size', groups: sizes({ label: '26 g', price: 10, stock: 30 }, { label: '52 g', price: 20, stock: 30 }) },
  {
    id: 'soan', name: "Haldiram's Soan Papdi", img: BOX_IMG, tags: [['12 variants', 'navy'], ['In stock: 170', 'green']], price: '₹25 – ₹260',
    kind: 'options', subtitle: '12 variants · most sold first', groups: [], dims: ['Flavour', 'Weight', 'Pack'],
    // Figma 03m (4962:110695), most sold first
    variants: [
      v('Classic', '500 g', 'Box', 110, 18), v('Classic', '250 g', 'Box', 60, 24), v('Kesar Pista', '500 g', 'Tin', 135, 9), v('Elaichi', '500 g', 'Box', 110, 12),
      v('Classic', '1 kg', 'Box', 210, 6), v('Kesar Pista', '250 g', 'Box', 70, 15), v('Kesar Pista', '1 kg', 'Tin', 260, 4), v('Elaichi', '250 g', 'Box', 60, 20),
      v('Chocolate', '250 g', 'Box', 75, 10), v('Classic', '100 g', 'Pouch', 25, 40), v('Elaichi', '1 kg', 'Box', 210, 5), v('Chocolate', '500 g', 'Box', 140, 7),
    ],
  },
  { id: 'rasgulla', name: 'Bengali Rasgulla', img: I[14], tags: [['Out of stock', 'red']], price: '₹220', mrp: '₹260', off: '15% OFF', kind: 'options', subtitle: 'Pick size', groups: sizes({ label: '500 g', price: 220, stock: 0 }, { label: '1 kg', price: 420, stock: 0 }) },
  ...CATALOGUE,
]

// one size list (Pick size) → variant rows, same sheet as mobile VS1–VS5; multi-group options (03a) keep the option pop-up
// Every option product opens the variant picker (03m): each combination of its groups is one variant;
// price and stock come from the group that has them (e.g. Weight).
for (const p of PRODUCTS) if (p.kind === 'options' && !p.variants && p.groups.length) {
  let combos: Choice[][] = [[]]
  for (const g of p.groups) combos = combos.flatMap(c => g.choices.map(ch => [...c, ch]))
  p.variants = combos.map(c => ({ tags: c.map(x => x.label), price: c.find(x => x.price != null)?.price ?? 0, stock: c.find(x => x.stock != null)?.stock ?? 0 }))
}
// first tag of any product with variants reads "N variants" (not sizes / a size list)
for (const p of PRODUCTS) if (p.variants && p.tags[0]?.[1] === 'navy') p.tags[0] = [`${p.variants.length} variants`, 'navy']

for (const p of PRODUCTS) if (!p.dims && p.kind === 'options') p.dims = p.groups.map(g => g.name)

/** New Order "Variant" column / tile sub-line: "3 variants" · "Loose · per kg" · the pack size. */
export const variantBadge = (p: Product): Tag =>
  p.variants ? [`${p.variants.length} variants`, 'navy'] : p.kind === 'weight' ? ['Loose · per kg', 'amber'] : [p.tags[0][0], 'grey']

/** New Order "Stock" column: "54", "9 kg", "1 low" (amber), "Out" (red). */
export const stockLabel = (p: Product): [string, TagTone | null] => {
  const t = p.tags.find(x => x[1] !== 'navy')
  if (!t) return ['—', null]
  if (t[1] === 'green') return [t[0].replace('In stock: ', ''), null]
  return t[1] === 'red' ? ['Out', 'red'] : ['1 low', 'amber']
}

/** Category chips on New Order (Figma 03a: All · N + categories); the first-party products, then the test catalogue. */
const OWN: Record<string, string[]> = {
  'Dairy, Bread & Eggs': ['milk', 'dahi', 'butter'], 'Fruits & Vegetables': ['pomfret'], 'Atta, Rice & Dal': ['atta', 'rice', 'dal', 'sugar'],
  'Oil & Ghee': ['oil'], 'Snacks & Biscuits': ['parle', 'lays'], Beverages: ['tea'], 'Instant Food': ['maggi'], 'Sweets & Chocolates': ['choc', 'soan', 'rasgulla'],
}
export const CATEGORIES: Record<string, string[]> = Object.fromEntries(
  Object.entries(CATALOGUE_CATEGORIES).map(([c, ids]) => [c, [...(OWN[c] ?? []), ...ids]]))

export const byId = Object.fromEntries(PRODUCTS.map(p => [p.id, p])) as Record<string, Product>
// each variant is also a plain product, so the cart, Bill items and checkout show it like any line
for (const p of PRODUCTS) p.variants?.forEach((x, i) => {
  const id = variantKey(p.id, i)
  byId[id] = { id, name: p.name, img: p.img, tags: x.tags.map(t => [t, 'navy'] as Tag), price: '₹' + x.price.toLocaleString('en-IN'), kind: 'single', unit: x.price }
})
/** Known barcodes → product (+ option index for products with sizes). Anything else is a "New product found". */
export const BARCODES: Record<string, { id: string; choice?: number }> = {
  '8901725121457': { id: 'dahi', choice: 1 },
  '8901262150019': { id: 'butter' },
  '8901725181222': { id: 'milk', choice: 1 },
}
/** Barcode a click on the scanner illustration "scans" (simulated hardware scan). */
export const DEMO_SCAN = '8901725121457'

/** A cart line — one per product (re-choosing an option replaces the variant). */
export type CartLine = { qty: number; label?: string; unit: number; grams?: number }
export type Cart = Record<string, CartLine>

export const lineTotal = (l: CartLine) => (l.grams != null ? Math.round((l.grams / 1000) * l.unit) : l.qty * l.unit)
export const rupees = (n: number) => '₹' + n.toLocaleString('en-IN')
export const fmtWeight = (g: number) => (g >= 1000 ? `${+(g / 1000).toFixed(3)} kg` : `${g} g`)

export const TAG_TONE: Record<TagTone, string> = {
  navy: 'bg-[rgba(38,31,142,0.1)] text-[#261f8e]',
  green: 'bg-[rgba(1,174,15,0.1)] text-[#01ae0f]',
  amber: 'bg-[rgba(194,124,14,0.1)] text-[#c27c0e]',
  red: 'bg-[rgba(217,54,62,0.1)] text-[#d9363e]',
  grey: 'bg-[#efefef] text-[#5f5f5f]',
}

/** Figma 03 grid state: what's already in the cart when you first add items (used by "demo" seeding only). */
export const DEMO_CART: Cart = {
  [variantKey('milk', 1)]: { qty: 2, unit: 54 },
  [variantKey('dahi', 1)]: { qty: 2, unit: 38 },
  butter: { qty: 1, unit: 56 },
  pomfret: { qty: 1, unit: 650, grams: 1500 },
  [variantKey('atta', 0)]: { qty: 1, unit: 265 },
  dal: { qty: 1, unit: 165 },
}
