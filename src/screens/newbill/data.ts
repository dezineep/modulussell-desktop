// Product catalogue + cart model for the New bill · Pick items screens (Figma 3465:62413).
import { PRODUCT_IMG as I } from './assets'
import { CATALOGUE, CATALOGUE_CATEGORIES } from './catalogue'
import { NEW_SHOP } from '../../data/fresh'
import { TODAY } from '../../data/today'

import { bulkPrice, offLabel, priceView, type BulkTier, type PriceView } from '../../data/pricing'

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
  /** names of the variant tags, narrowed after a comma in the New Order search (e.g. Flavour, Weight, Pack) */
  dims?: string[]
  /** bulk order discount set in Add product: the bill uses the lower price from these quantities up */
  bulk?: BulkTier[]
  /** batch-wise stock (Add product · Batch-wise stock): oldest expiry first; variant products keep it per variant */
  batches?: Batch[]
} & (
  | { kind: 'single'; unit: number }
  | { kind: 'options'; subtitle: string; groups: OptionGroup[] }
  | { kind: 'weight'; perKg: number; minG: number }
)

/** One sellable variant of a many-variant product; tags read e.g. Classic · 500 g · Box. */
export type Variant = { tags: string[]; price: number; stock: number; batches?: Batch[] }
/** One delivery of a product: its own expiry, MRP and selling price. `days` = days left to expiry; clothing has no expiry. */
export type Batch = { no: string; exp?: string; days?: number; stock: number; mrp: number; price: number }
/** Cart key of a variant line: `${productId}~${index}` */
export const variantKey = (id: string, i: number) => `${id}~${i}`

/** No photo yet: grey placeholder tile (Figma "Image · placeholder") */
const BOX_IMG = '/figma/nb-thumb-placeholder.svg'
const v = (flavour: string, weight: string, pack: string, price: number, stock: number): Variant => ({ tags: [flavour, weight, pack], price, stock })

/** Generates a full 3-attribute variant matrix (`d1 × d2 × d3`) with varied realistic stock levels (healthy, low, and occasional out-of-stock). */
function combo3(
  d1: string[],
  d2: string[],
  d3: string[],
  basePrice: number,
  thirdBump = 0,
  xlBump = 0,
  seed = 1,
): Variant[] {
  const out: Variant[] = []
  let idx = 0
  for (const a of d1) {
    for (const b of d2) {
      for (const c of d3) {
        idx++
        const k = idx * 17 + seed * 11
        const stock = k % 19 === 0 ? 0 : k % 9 === 0 ? (k % 5) + 2 : 9 + (k % 26)
        const price = basePrice + (d3.indexOf(c) > 0 ? thirdBump : 0) + (d1.indexOf(a) >= d1.length - 1 ? xlBump : 0)
        out.push({ tags: [a, b, c], price, stock })
      }
    }
  }
  return out
}

const sizes = (...c: Choice[]): OptionGroup[] => [{ name: 'Size', hint: 'Price per pack', choices: c, def: 0 }]

export const PRODUCTS: Product[] = [
  { id: 'milk', name: 'Amul Taaza Milk', img: I[0], tags: [['2 sizes', 'navy'], ['In stock: 54', 'green']], price: '₹28 – ₹54', kind: 'options', subtitle: 'Pick size', groups: sizes({ label: '500 ml', price: 28, stock: 30 }, { label: '1 L', price: 54, mrp: 56, stock: 24 }) },
  { id: 'dahi', name: 'Amul Masti Dahi', img: I[1], tags: [['3 sizes', 'navy'], ['1 kg: only 8 left', 'amber']], price: '₹25 – ₹82', kind: 'options', subtitle: 'Pick size', groups: sizes({ label: '200 g', price: 25, stock: 40 }, { label: '400 g', price: 38, mrp: 40, stock: 22 }, { label: '1 kg', price: 82, stock: 8 }) },
  { id: 'butter', name: 'Amul Butter', img: I[2], tags: [['100 g', 'navy'], ['In stock: 14', 'green']], price: '₹56', mrp: '₹58', off: '3% OFF', kind: 'single', unit: 56 },
  { id: 'pomfret', name: 'Fresh Silver Pomfret', img: I[3], tags: [['Loose · per kg', 'navy'], ['In stock: 9 kg', 'green']], price: '₹650/kg', kind: 'weight', perKg: 650, minG: 100, chips: ['250 g', '500 g', '1 kg', '2 kg', '5 kg'] },
  {
    id: 'tshirt-classic', name: 'Classic Cotton Crew-Neck T-Shirt', img: '/figma/prod-tshirt.png',
    tags: [['60 variants', 'navy'], ['In stock: 810', 'green']], price: '₹399 – ₹499', mrp: '₹599', off: '20% OFF',
    kind: 'options', subtitle: 'Pick size, colour and fit', groups: [], dims: ['Size', 'Colour', 'Fit'],
    variants: combo3(['XS', 'S', 'M', 'L', 'XL'], ['Black', 'White', 'Navy', 'Olive'], ['Regular Fit', 'Slim Fit', 'Oversized'], 399, 50, 50, 1),
  },
  {
    id: 'tshirt-polo', name: 'Premium Polo Collar T-Shirt', img: '/figma/prod-polo.svg',
    tags: [['40 variants', 'navy'], ['In stock: 540', 'green']], price: '₹549 – ₹749', mrp: '₹799', off: '13% OFF',
    kind: 'options', subtitle: 'Pick size, colour and fabric', groups: [], dims: ['Size', 'Colour', 'Fabric'],
    variants: combo3(['S', 'M', 'L', 'XL', 'XXL'], ['Forest Green', 'Maroon', 'Ivory', 'Navy'], ['Pique Cotton', 'Combed Cotton'], 549, 120, 80, 2),
  },
  {
    id: 'tshirt-oversized', name: 'Oversized Graphic Street Tee', img: '/figma/prod-oversized-tee.svg',
    tags: [['48 variants', 'navy'], ['In stock: 620', 'green']], price: '₹599 – ₹799', mrp: '₹899', off: '17% OFF',
    kind: 'options', subtitle: 'Pick size, colour and sleeve', groups: [], dims: ['Size', 'Colour', 'Sleeve'],
    variants: combo3(['S', 'M', 'L', 'XL'], ['Charcoal', 'Off-White', 'Lavender', 'Rust'], ['Half Sleeve', 'Drop Sleeve', 'Full Sleeve'], 599, 120, 80, 3),
  },
  {
    id: 'tshirt-active', name: 'Dry-Fit Gym Performance T-Shirt', img: '/figma/prod-active-tee.svg',
    tags: [['45 variants', 'navy'], ['In stock: 590', 'green']], price: '₹449 – ₹599', mrp: '₹699', off: '15% OFF',
    kind: 'options', subtitle: 'Pick size, colour and neck', groups: [], dims: ['Size', 'Colour', 'Neck'],
    variants: combo3(['S', 'M', 'L', 'XL', 'XXL'], ['Jet Black', 'Cobalt Blue', 'Neon Lime'], ['Crew Neck', 'V-Neck', 'Raglan'], 449, 90, 60, 7),
  },
  {
    id: 'sweatshirt-crew', name: 'Heavyweight Terry Crew Sweatshirt', img: '/figma/prod-sweatshirt.svg',
    tags: [['36 variants', 'navy'], ['In stock: 465', 'green']], price: '₹899 – ₹1,199',
    kind: 'options', subtitle: 'Pick size, colour and wash', groups: [], dims: ['Size', 'Colour', 'Wash'],
    variants: combo3(['S', 'M', 'L', 'XL'], ['Sand Beige', 'Plum', 'Slate Grey'], ['Classic Knit', 'Acid Washed', 'Brushed Fleece'], 899, 180, 120, 8),
  },
  {
    id: 'hoodie-zip', name: 'Lightweight Fleece Zip Hoodie', img: '/figma/prod-hoodie.svg',
    tags: [['48 variants', 'navy'], ['In stock: 615', 'green']], price: '₹999 – ₹1,399',
    kind: 'options', subtitle: 'Pick size, colour and style', groups: [], dims: ['Size', 'Colour', 'Style'],
    variants: combo3(['S', 'M', 'L', 'XL'], ['Jet Black', 'Heather Grey', 'Olive', 'Burgundy'], ['Zippered', 'Pullover', 'Cropped Zip'], 999, 250, 150, 4),
  },
  {
    id: 'shirt-oxford', name: 'Oxford Button-Down Casual Shirt', img: '/figma/prod-shirt.svg',
    tags: [['60 variants', 'navy'], ['In stock: 790', 'green']], price: '₹1,099 – ₹1,349',
    kind: 'options', subtitle: 'Pick size, colour and cut', groups: [], dims: ['Size', 'Colour', 'Cut'],
    variants: combo3(['38', '40', '42', '44', '46'], ['White', 'Sky Blue', 'Checks', 'Mint'], ['Slim Fit', 'Regular Fit', 'Tailored Fit'], 1099, 150, 100, 5),
  },
  {
    id: 'jacket-bomber', name: 'All-Weather Bomber Jacket', img: '/figma/prod-jacket.svg',
    tags: [['36 variants', 'navy'], ['In stock: 420', 'green']], price: '₹1,799 – ₹2,399',
    kind: 'options', subtitle: 'Pick size, colour and lining', groups: [], dims: ['Size', 'Colour', 'Lining'],
    variants: combo3(['S', 'M', 'L', 'XL'], ['Midnight Navy', 'Olive Green', 'Matte Black'], ['Mesh Light', 'Quilted Warm', 'Reversible'], 1799, 400, 200, 9),
  },
  {
    id: 'jeans-stretch', name: 'Stretch Slim-Fit Denim Jeans', img: '/figma/prod-jeans.svg',
    tags: [['60 variants', 'navy'], ['In stock: 760', 'green']], price: '₹1,399 – ₹1,749',
    kind: 'options', subtitle: 'Pick waist, shade and length', groups: [], dims: ['Waist', 'Shade', 'Length'],
    variants: combo3(['28', '30', '32', '34', '36'], ['Dark Indigo', 'Ice Blue', 'Charcoal', 'Raw Black'], ['Ankle 30"', 'Standard 32"', 'Tall 34"'], 1399, 200, 150, 6),
  },
  {
    id: 'kurta-cotton', name: 'Festive Lucknowi Cotton Kurta', img: '/figma/prod-kurta.svg',
    tags: [['40 variants', 'navy'], ['In stock: 510', 'green']], price: '₹799 – ₹1,049',
    kind: 'options', subtitle: 'Pick size, colour and length', groups: [], dims: ['Size', 'Colour', 'Length'],
    variants: combo3(['36', '38', '40', '42', '44'], ['Ivory', 'Mustard', 'Sage', 'Royal Blue'], ['Short Hip', 'Knee Long'], 799, 150, 100, 10),
  },
  {
    id: 'shorts-chino', name: 'Everyday Twill Chino Shorts', img: '/figma/prod-shorts.svg',
    tags: [['48 variants', 'navy'], ['In stock: 630', 'green']], price: '₹649 – ₹799',
    kind: 'options', subtitle: 'Pick waist, colour and length', groups: [], dims: ['Waist', 'Colour', 'Length'],
    variants: combo3(['28', '30', '32', '34'], ['Khaki', 'Navy', 'Stone', 'Olive'], ['Mid Thigh 5"', 'Above Knee 7"', 'Knee 9"'], 649, 90, 60, 11),
  },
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
  'Apparel & Clothing': ['tshirt-classic', 'tshirt-polo', 'tshirt-oversized', 'tshirt-active', 'sweatshirt-crew', 'hoodie-zip', 'shirt-oxford', 'jacket-bomber', 'jeans-stretch', 'kurta-cotton', 'shorts-chino'],
  'Dairy, Bread & Eggs': ['milk', 'dahi', 'butter'], 'Fruits & Vegetables': ['pomfret'], 'Atta, Rice & Dal': ['atta', 'rice', 'dal', 'sugar'],
  'Oil & Ghee': ['oil'], 'Snacks & Biscuits': ['parle', 'lays'], Beverages: ['tea'], 'Instant Food': ['maggi'], 'Sweets & Chocolates': ['choc', 'soan', 'rasgulla'],
}
export const CATEGORIES: Record<string, string[]> = Object.fromEntries(
  Object.entries(CATALOGUE_CATEGORIES).map(([c, ids]) => [c, [...(OWN[c] ?? []), ...ids]]))

// ── batch-wise stock: every clothing variant (no expiry), plus 9 of every 20 groceries (minus the out-of-stock ones) ──
const expiry = (days: number) => new Date(TODAY.getTime() + days * 864e5).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
/** 2–3 batches that add up to `stock`: the oldest runs out soonest, the newest may carry a new MRP (price moves with it). */
function makeBatches(stock: number, price: number, mrp: number, seed: number, expires = true): Batch[] | undefined {
  if (stock < 2) return undefined
  const n = stock >= 6 && seed % 2 ? 3 : 2
  const first = Math.max(1, Math.round(stock / (n + 1)))
  const sizes = n === 3 ? [first, Math.ceil((stock - first) / 2), Math.floor((stock - first) / 2)] : [first, stock - first]
  let days = 4 + (seed % 9)
  return sizes.map((s, i) => {
    const up = i === n - 1 && seed % 3 === 0 ? Math.max(2, Math.round(mrp * 0.04)) : 0
    const b = { no: `B-${1100 + ((seed * 37 + i * 16) % 900)}`, ...(expires && { exp: expiry(days), days }), stock: s, mrp: mrp + up, price: price + up }
    days += 20 + ((seed + i) % 4) * 7
    return b
  })
}
const stockNum = (p: Product) => Number(p.tags.find(t => t[1] !== 'navy')?.[0].match(/\d+/)?.[0] ?? 0)
const APPAREL = new Set(CATEGORIES['Apparel & Clothing'])
const money = (s?: string) => Number(s?.replace(/\D/g, '')) || 0
// variant lines carry no MRP of their own, so a batch's MRP is the variant price (the bill shows no extra discount)
PRODUCTS.filter(p => APPAREL.has(p.id)).forEach((p, i) =>
  p.variants?.forEach((x, vi) => { x.batches = makeBatches(x.stock, x.price, x.price, i * 13 + vi, false) }))
PRODUCTS.filter(p => !APPAREL.has(p.id)).forEach((p, i) => {
  if (!(i % 20 < 9 || p.id === 'butter' || p.id === 'pomfret')) return
  if (p.variants) p.variants.forEach((x, vi) => { x.batches = makeBatches(x.stock, x.price, x.price, i * 7 + vi) })
  else {
    const price = p.kind === 'single' ? p.unit : p.kind === 'weight' ? p.perKg : 0
    p.batches = makeBatches(stockNum(p), price, money(p.mrp) || price, i)
  }
})
/** "3 batches" when this sellable line (product or variant) has more than one */
export const batchCount = (b?: Batch[]) => (b && b.length > 1 ? b.length : 0)

export const byId = Object.fromEntries(PRODUCTS.map(p => [p.id, p])) as Record<string, Product>
// each variant is also a plain product, so the cart, Bill items and checkout show it like any line
for (const p of PRODUCTS) p.variants?.forEach((x, i) => {
  const id = variantKey(p.id, i)
  byId[id] = { id, name: p.name, img: p.img, tags: x.tags.map(t => [t, 'navy'] as Tag), mrp: p.mrp, price: '₹' + x.price.toLocaleString('en-IN'), kind: 'single', unit: x.price }
})
/** Known barcodes → product (+ option index for products with sizes). Anything else is a "New product found". */
export const BARCODES: Record<string, { id: string; choice?: number }> = {
  '8901725121457': { id: 'dahi', choice: 1 },
  '8901262150019': { id: 'butter' },
  '8904155711649': { id: 'dal' },
  '8901725181222': { id: 'milk', choice: 1 },
}
/** Barcode a click on the scanner illustration "scans" (simulated hardware scan). */
export const DEMO_SCAN = '8901725121457'

/** A cart line — one per product (re-choosing an option replaces the variant). */
export type CartLine = { qty: number; label?: string; unit: number; grams?: number; /** `unit` was typed by hand for this bill, so bulk prices leave it alone */ priced?: true }
export type Cart = Record<string, CartLine>

const amountOf = (s?: string) => (s ? Number(s.replace(/[^\d.]/g, '')) : 0)
const basePrice = (p?: Product) => (p?.kind === 'single' ? p.unit : p?.kind === 'weight' ? p.perKg : 0)

/** Every line at its price for the quantity in the bill. All variants (and batches) of a product count together. */
export function withBulkPrices(cart: Cart): Cart {
  const root = (id: string) => id.split(/[~@]/)[0]
  const qty: Record<string, number> = {}
  for (const id in cart) if (byId[root(id)]?.bulk) qty[root(id)] = (qty[root(id)] ?? 0) + (cart[id].grams != null ? cart[id].grams! / 1000 : cart[id].qty)
  return Object.fromEntries(Object.entries(cart).map(([id, l]) => {
    const base = basePrice(byId[id])
    return [id, root(id) in qty && base && !l.priced ? { ...l, unit: bulkPrice(base, byId[root(id)].bulk, qty[root(id)]) } : l]
  }))
}

/** What tells a bill line apart, for one grey line: its options (S · Maroon) or size, and the batch no. when it was picked from one. */
export function lineAttrs(id: string): string {
  const p = byId[id], batch = id.split('@')[1]
  return [...(id.includes('~') ? p.tags.map(t => t[0]) : p.kind === 'single' ? [p.tags[0][0]] : []), ...(batch ? [batch] : [])].join(' · ')
}

/** What a line costs without a price typed by hand. */
export function usualPrice(cart: Cart, id: string): number {
  const { priced, ...l } = cart[id]
  return priced ? withBulkPrices({ ...cart, [id]: { ...l, unit: basePrice(byId[id]) || l.unit } })[id].unit : l.unit
}
/** Edit price: this bill only. null goes back to the usual price. */
export function withPrice(cart: Cart, id: string, price: number | null): Cart {
  if (!cart[id]) return cart
  const { priced: _, ...l } = cart[id]
  return { ...cart, [id]: price == null ? { ...l, unit: usualPrice(cart, id) } : { ...l, unit: price, priced: true } }
}
/** A price can't go over the MRP; no limit without one. */
export const topPrice = (p: Product | undefined) => (p?.mrp ? Math.max(amountOf(p.mrp), basePrice(p)) : Infinity)

/** The price a bill line is cut from: the MRP, or the usual price once a bulk discount applies. */
export function lineWas(p: Product | undefined, unit: number): number | undefined {
  const was = Math.max(amountOf(p?.mrp), basePrice(p))
  return was > unit ? was : undefined
}
/** What the items' own discounts take off the bill: their MRP less the price they sell at. */
export const cutOf = (cart: Cart) => Object.entries(cart).reduce((t, [id, l]) => {
  const was = lineWas(byId[id], l.unit)
  return was ? t + lineTotal({ ...l, unit: was }) - lineTotal(l) : t
}, 0)
/** A bill line's price with its MRP cut. */
export const linePrice = (p: Product | undefined, l: CartLine): PriceView => {
  const was = lineWas(p, l.unit)
  return { price: `${rupees(l.unit)}${l.grams != null ? '/kg' : ''}`, was: was ? rupees(was) : undefined, off: offLabel(was, l.unit) }
}

/** Price before the item is in the bill: a range when variants or bulk discount change it. */
export function catalogPrice(p: Product): PriceView {
  const mrp = amountOf(p.mrp)
  if (p.kind === 'weight') return priceView([{ price: p.perKg, mrp }], { tiers: p.bulk, min: 0, per: '/kg' })
  const items = p.kind === 'single' ? [{ price: p.unit, mrp }]
    : p.variants ? p.variants.map((v, i) => ({ price: v.price, mrp: amountOf(byId[variantKey(p.id, i)]?.mrp) }))
    : p.groups.flatMap(g => g.choices).flatMap(c => (c.price ? [{ price: c.price, mrp: c.mrp }] : []))
  return items.length ? priceView(items, { tiers: p.bulk }) : { price: p.price, was: p.mrp, off: p.off }
}

export const lineTotal = (l: CartLine) => (l.grams != null ? Math.round((l.grams / 1000) * l.unit) : l.qty * l.unit)
export const rupees = (n: number) => '₹' + n.toLocaleString('en-IN')
export const fmtWeight = (g: number) => (g >= 1000 ? `${+(g / 1000).toFixed(3)} kg` : `${g} g`)

export const TAG_TONE: Record<TagTone, string> = {
  navy: 'bg-brand/12 text-brand',
  green: 'bg-success/10 text-success',
  amber: 'bg-warning-600/10 text-warning-600',
  red: 'bg-danger-540/10 text-danger-540',
  grey: 'bg-surface-muted text-label',
}

/** Figma 03 grid state: what's already in the cart when you first add items (used by "demo" seeding only). */
export const DEMO_CART: Cart = NEW_SHOP ? {} : {
  [variantKey('milk', 1)]: { qty: 2, unit: 54 },
  [variantKey('dahi', 1)]: { qty: 2, unit: 38 },
  butter: { qty: 1, unit: 56 },
  pomfret: { qty: 1, unit: 650, grams: 1500 },
  [variantKey('atta', 0)]: { qty: 1, unit: 265 },
  dal: { qty: 1, unit: 165 },
}

/** Name for an unnamed by-amount line: "Item", then "Item 2", "Item 3"… so lines in one bill can be told apart. */
export function nextItemName(cart: Record<string, unknown>): string {
  const n = Object.keys(cart).filter(id => id.startsWith('amt-') && /^Item( \d+)?$/.test(byId[id]?.name ?? '')).length
  return n ? `Item ${n + 1}` : 'Item'
}

/** One-off line by amount (Add by amount, a Quick bill): registered as a plain product so the bill and checkout can show it. */
export function amountLine(amount: number, name: string, tag = 'By amount'): string {
  const id = `amt-${Date.now()}`
  byId[id] = { id, name, img: BOX_IMG, tags: [[tag, 'navy']], price: rupees(amount), kind: 'single', unit: amount }
  return id
}

/** Cart key of a line picked from one batch: `${lineKey}@${batchNo}` (lineKey = product id or variant key). */
export const batchKey = (key: string, no: string) => `${key}@${no}`
/** Registers the batch line in byId (same product, the batch's MRP and price) and returns its cart key. */
export function batchLine(key: string, b: Batch): string {
  const id = batchKey(key, b.no), base = byId[key]
  const mrp = b.mrp > b.price ? rupees(b.mrp) : undefined
  if (!byId[id]) byId[id] = base.kind === 'weight' ? { ...base, id, mrp, perKg: b.price, price: `${rupees(b.price)}/kg` } : { ...base, id, mrp, kind: 'single', unit: b.price, price: rupees(b.price) } as Product
  return id
}

/** Batches of one sellable line (product id or variant key), oldest expiry first. */
export function batchesOf(key: string): Batch[] | undefined {
  const [id, vi] = key.split('~'), p = byId[id]
  return vi != null ? p?.variants?.[+vi]?.batches : p?.batches
}
/** Nothing left of a bill line's product, or of its variant. */
export function isOut(key: string): boolean {
  const [id, vi] = key.split('@')[0].split('~'), p = byId[id]
  return !!p && (vi != null ? !p.variants?.[+vi]?.stock : stockLabel(p)[0] === 'Out')
}
/** "Exp 12 Jan" for a batch that expires; nothing for clothing-style batches. */
export const expShort = (b: Batch) => (b.exp ? `Exp ${b.exp.split(' ').slice(0, 2).join(' ')}` : null)

/** Batch label barcode (Print labels · batch-wise stock): product barcode + batch no, e.g. 8901262150019-B1187.
 *  Returns the product barcode and "B-1187", or null for a plain product barcode. */
export function parseBatchLabel(code: string): { base: string; no: string } | null {
  const m = /^(\d{6,})-?B-?(\d{3,})$/i.exec(code)
  return m ? { base: m[1], no: `B-${m[2]}` } : null
}
/** Expired batches: off the shelf list (never billed, never picked first), kept so a scanned old label can say why.
 *  Demo: Amul Butter's B-1150 ran out on 02 Dec — scan 8901262150019-B1150. */
export const EXPIRED: Record<string, Batch[]> = {
  butter: [{ no: 'B-1150', exp: '02 Dec 2026', days: -17, stock: 3, mrp: 58, price: 56 }],
}

// the owner’s own shop sells only what is on its Products page (fromProducts.ts adds it)
if (NEW_SHOP) {
  PRODUCTS.length = 0
  for (const own of [CATEGORIES, BARCODES, byId]) for (const k of Object.keys(own)) delete own[k]
}
