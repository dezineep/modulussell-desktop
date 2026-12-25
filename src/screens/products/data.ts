import type { AddProductDraft } from './addproduct/addProductState'
import type { Batch } from './addproduct/stock/data'
import { parseBatchLabel } from '../newbill/data'
import { priceView, type BulkTier } from '../../data/pricing'

export type StockHealth = 'healthy' | 'low' | 'out'

export type VariantOption = {
  id: string
  label: string // e.g. "S · Black" or "1 kg"
  attrs: string[] // e.g. ["S", "Black"]
  price: number
  mrp?: number
  stock: number
  /** purchase price of this variant; falls back to the product's */ cost?: number
  /** remind below this; falls back to LOW_AT */ lowAlert?: number
  /** batch-wise stock: `stock` is their total */ batches?: Batch[]
  barcode?: string
  featuredOnBuy: boolean
  img?: string
}

/** A variant with no alert of its own counts as running low at or below this. */
export const LOW_AT = 5

export type Product = {
  id: string
  name: string
  category: string // e.g. "Dry Fruits & Spices › Spices & Masalas"
  categoryLeaf: string // matches CATEGORY_GROUPS tile title
  stock: number | null // null = out of stock
  lowAlert?: number
  unit: string // 'Kg', 'pc', 'L', 'pack', 'dozen'
  options: number
  variantsSubtitle: string
  price: string
  priceNum: number
  mrpNum?: number
  cost: string
  costNum: number | null // null = missing purchase price
  img: string | null // null = no photo (e.g. Desi Cow Ghee / Toor Dal)
  barcode?: string
  featuredOnBuy: boolean
  hasDiscount?: boolean
  variants?: VariantOption[]
  /** bulk order discount: cheaper from these quantities up (all variants count together) */
  bulk?: BulkTier[]
  attrRows?: { name: string; values: string }[]
  /** the filled-in form, for products saved in this session (Edit opens it again) */
  draft?: AddProductDraft
  /** main photos changed since the last save of the form */
  photos?: string[]
}

/** Price shown for a product: a range when variants or bulk discount change it, with the MRP cut and the discount. */
export function productPrice(p: Product, tiers = p.bulk) {
  const priced = p.variants?.filter(v => v.price > 0) ?? []
  return priceView(priced.length ? priced : [{ price: p.priceNum, mrp: p.mrpNum }], { tiers, min: p.unit === 'pc' ? 1 : 0, per: /\/.+$/.exec(p.price)?.[0] })
}
/** The shop's own selling price ("₹570/Kg", "₹180–600/Kg" across variants), without bulk discounts: the Products list and grid. */
export const sellingPrice = (p: Product) => productPrice(p, []).price

type CategoryGroupItem = { id: string; label: string; img: string }

export const CATEGORY_GROUPS: { name: string; countLabel: string; items: CategoryGroupItem[] }[] = [
  {
    name: 'Dairy Products',
    countLabel: '6 categories',
    items: [
      { id: 'dairy-bread-eggs', label: 'Dairy, Bread & Eggs', img: '/figma/prod-cat-dairy.png' },
      { id: 'ghee-cream-khoa', label: 'Ghee, Cream & Khoa', img: '/figma/prod-cat-ghee.png' },
      { id: 'dairy-drinks', label: 'Dairy Drinks', img: '/figma/prod-cat-drinks.png' },
      { id: 'ice-cream', label: 'Ice Creams & Desserts', img: '/figma/prod-cat-icecream.png' },
      { id: 'sweets', label: 'Sweets & Chocolates', img: '/figma/prod-cat-sweets.png' },
      { id: 'bakery', label: 'Bakery & Biscuits', img: '/figma/prod-cat-bakery.png' },
    ],
  },
  {
    name: 'Frozen Foods',
    countLabel: '3 categories',
    items: [
      { id: 'instant-food', label: 'Instant Food', img: '/figma/prod-cat-instant.png' },
      { id: 'frozen-veg', label: 'Frozen Veg & Breads', img: '/figma/prod-cat-frozen.png' },
      { id: 'ready-to-cook', label: 'Ready to Cook', img: '/figma/prod-cat-rtc.png' },
    ],
  },
  {
    name: 'Dry Fruits & Spices',
    countLabel: '3 categories',
    items: [
      { id: 'dry-fruits', label: 'Dry Fruits & Nuts', img: '/figma/prod-cat-dryfruits.png' },
      { id: 'spices', label: 'Spices & Masalas', img: '/figma/prod-cat-spices.png' },
      { id: 'gift-boxes', label: 'Gift Boxes', img: '/figma/prod-cat-gifts.png' },
    ],
  },
  {
    name: 'Restaurant',
    countLabel: '4 categories',
    items: [
      { id: 'tiffin', label: 'South Indian Tiffin', img: '/figma/prod-cat-rtc.png' },
      { id: 'meals-biryani', label: 'Meals & Biryani', img: '/figma/prod-cat-instant.png' },
      { id: 'snacks-chaats', label: 'Snacks & Chaats', img: '/figma/prod-cat-frozen.png' },
      { id: 'hot-beverages', label: 'Hot Beverages', img: '/figma/prod-cat-drinks.png' },
    ],
  },
  {
    name: 'Others',
    countLabel: '1 category',
    items: [
      { id: 'others', label: 'Others', img: '/figma/prod-cat-others.png' },
    ],
  },
]

export const ALL_CATEGORIES: CategoryGroupItem[] = CATEGORY_GROUPS.flatMap(g => g.items)

const TSHIRT_VARIANTS: VariantOption[] = [
  { id: 's-black', label: 'S · Black', attrs: ['S', 'Black'], price: 299, mrp: 399, stock: 6, barcode: '8901038215441', featuredOnBuy: true },
  { id: 's-white', label: 'S · White', attrs: ['S', 'White'], price: 299, mrp: 399, stock: 4, barcode: '8901038215442', featuredOnBuy: true, img: '/figma/prod-tshirt-white.png' },
  { id: 'm-black', label: 'M · Black', attrs: ['M', 'Black'], price: 299, mrp: 399, stock: 9, barcode: '8901038215443', featuredOnBuy: true },
  { id: 'm-white', label: 'M · White', attrs: ['M', 'White'], price: 299, mrp: 399, stock: 2, barcode: '8901038215444', featuredOnBuy: true, img: '/figma/prod-tshirt-white.png' },
  { id: 'l-black', label: 'L · Black', attrs: ['L', 'Black'], price: 299, mrp: 399, stock: 0, barcode: '8901038215445', featuredOnBuy: true },
  { id: 'l-white', label: 'L · White', attrs: ['L', 'White'], price: 299, mrp: 399, stock: 5, barcode: '8901038215446', featuredOnBuy: true, img: '/figma/prod-tshirt-white.png' },
  { id: 'xl-black', label: 'XL · Black', attrs: ['XL', 'Black'], price: 299, mrp: 399, stock: 3, barcode: '8901038215447', featuredOnBuy: true },
  { id: 'xl-white', label: 'XL · White', attrs: ['XL', 'White'], price: 299, mrp: 399, stock: 1, barcode: '8901038215448', featuredOnBuy: false, img: '/figma/prod-tshirt-white.png' },
]

function makeCombo3Variants(
  prefix: string,
  d1: string[],
  d2: string[],
  d3: string[],
  basePrice: number,
  mrp: number,
  bumpD3 = 0,
  bumpD1 = 0,
  img?: string,
  seed = 1,
): VariantOption[] {
  const out: VariantOption[] = []
  let idx = 0
  for (const a of d1) {
    for (const b of d2) {
      for (const c of d3) {
        idx++
        const k = idx * 17 + seed * 11
        const stock = k % 19 === 0 ? 0 : k % 9 === 0 ? (k % 5) + 2 : 8 + (k % 24)
        const price = basePrice + (d3.indexOf(c) > 0 ? bumpD3 : 0) + (d1.indexOf(a) >= d1.length - 1 ? bumpD1 : 0)
        out.push({
          id: `${prefix}-${a}-${b}-${c}`.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
          label: `${a} · ${b} · ${c}`,
          attrs: [a, b, c],
          price,
          mrp: mrp + (d3.indexOf(c) > 0 ? bumpD3 : 0),
          stock,
          barcode: `890103${seed}${String(idx).padStart(5, '0')}`,
          featuredOnBuy: k % 13 !== 0,
          img,
        })
      }
    }
  }
  return out
}

const CREW_TEE_VARIANTS = makeCombo3Variants(
  'crew', ['XS', 'S', 'M', 'L', 'XL'], ['Black', 'White', 'Navy', 'Olive'], ['Regular Fit', 'Slim Fit', 'Oversized'], 399, 599, 50, 50, '/figma/prod-tshirt.png', 11,
)
const POLO_TEE_VARIANTS = makeCombo3Variants(
  'polo', ['S', 'M', 'L', 'XL', 'XXL'], ['Forest Green', 'Maroon', 'Ivory', 'Navy'], ['Pique Cotton', 'Combed Cotton'], 549, 799, 120, 80, '/figma/prod-polo.svg', 12,
)
const STREET_TEE_VARIANTS = makeCombo3Variants(
  'street', ['S', 'M', 'L', 'XL'], ['Charcoal', 'Off-White', 'Lavender', 'Rust'], ['Half Sleeve', 'Drop Sleeve', 'Full Sleeve'], 599, 899, 120, 80, '/figma/prod-oversized-tee.svg', 13,
)
const ACTIVE_TEE_VARIANTS = makeCombo3Variants(
  'active', ['S', 'M', 'L', 'XL', 'XXL'], ['Jet Black', 'Cobalt Blue', 'Neon Lime'], ['Crew Neck', 'V-Neck', 'Raglan'], 449, 699, 90, 60, '/figma/prod-active-tee.svg', 17,
)
const SWEATSHIRT_VARIANTS = makeCombo3Variants(
  'sweatshirt', ['S', 'M', 'L', 'XL'], ['Sand Beige', 'Plum', 'Slate Grey'], ['Classic Knit', 'Acid Washed', 'Brushed Fleece'], 899, 1299, 180, 120, '/figma/prod-sweatshirt.svg', 18,
)
const HOODIE_VARIANTS = makeCombo3Variants(
  'hoodie', ['S', 'M', 'L', 'XL'], ['Jet Black', 'Heather Grey', 'Olive', 'Burgundy'], ['Zippered', 'Pullover', 'Cropped Zip'], 999, 1499, 250, 150, '/figma/prod-hoodie.svg', 14,
)
const SHIRT_VARIANTS = makeCombo3Variants(
  'shirt', ['38', '40', '42', '44', '46'], ['White', 'Sky Blue', 'Checks', 'Mint'], ['Slim Fit', 'Regular Fit', 'Tailored Fit'], 1099, 1499, 150, 100, '/figma/prod-shirt.svg', 15,
)
const JACKET_VARIANTS = makeCombo3Variants(
  'jacket', ['S', 'M', 'L', 'XL'], ['Midnight Navy', 'Olive Green', 'Matte Black'], ['Mesh Light', 'Quilted Warm', 'Reversible'], 1799, 2499, 400, 200, '/figma/prod-jacket.svg', 19,
)
const JEANS_VARIANTS = makeCombo3Variants(
  'jeans', ['28', '30', '32', '34', '36'], ['Dark Indigo', 'Ice Blue', 'Charcoal', 'Raw Black'], ['Ankle 30"', 'Standard 32"', 'Tall 34"'], 1399, 1899, 200, 150, '/figma/prod-jeans.svg', 16,
)
const KURTA_VARIANTS = makeCombo3Variants(
  'kurta', ['36', '38', '40', '42', '44'], ['Ivory', 'Mustard', 'Sage', 'Royal Blue'], ['Short Hip', 'Knee Long'], 799, 1199, 150, 100, '/figma/prod-kurta.svg', 20,
)
const SHORTS_VARIANTS = makeCombo3Variants(
  'shorts', ['28', '30', '32', '34'], ['Khaki', 'Navy', 'Stone', 'Olive'], ['Mid Thigh 5"', 'Above Knee 7"', 'Knee 9"'], 649, 899, 90, 60, '/figma/prod-shorts.svg', 21,
)
const sumStock = (vars: VariantOption[]) => vars.reduce((t, v) => t + v.stock, 0)

const PARMESAN_VARIANTS: VariantOption[] = [
  { id: '100g', label: '100 g', attrs: ['100 g'], price: 250, stock: 0, featuredOnBuy: false },
  { id: '200g', label: '200 g', attrs: ['200 g'], price: 350, stock: 0, featuredOnBuy: false },
]

const EGG_VARIANTS: VariantOption[] = [
  { id: 'm-6', label: 'Medium · 6', attrs: ['Medium', '6'], price: 370, mrp: 390, stock: 140, featuredOnBuy: true },
  { id: 'm-12', label: 'Medium · 12', attrs: ['Medium', '12'], price: 380, mrp: 400, stock: 130, featuredOnBuy: true },
  { id: 'l-6', label: 'Large · 6', attrs: ['Large', '6'], price: 380, mrp: 400, stock: 140, featuredOnBuy: true },
  { id: 'l-12', label: 'Large · 12', attrs: ['Large', '12'], price: 390, mrp: 410, stock: 140, featuredOnBuy: true },
]

const PINK_SALT_VARIANTS: VariantOption[] = [
  { id: '1kg', label: '1 kg', attrs: ['1 kg'], price: 570, mrp: 600, stock: 220, barcode: '2 9 0 0 0 0 0 0 0 4 2 1', featuredOnBuy: true, img: '/figma/prod-pink-salt-thumb.png' },
  { id: '500g', label: '500 g', attrs: ['500 g'], price: 300, mrp: 340, stock: 180, barcode: '2 9 0 0 0 0 0 0 0 4 2 2', featuredOnBuy: true, img: '/figma/prod-pink-salt-thumb.png' },
  { id: '250g', label: '250 g', attrs: ['250 g'], price: 160, mrp: 180, stock: 150, barcode: '2 9 0 0 0 0 0 0 0 4 2 3', featuredOnBuy: true, img: '/figma/prod-pink-salt-thumb.png' },
]

/* ---------- Restaurant menu (a Bengaluru darshini / family restaurant) ---------- */

const MENU_GROUP: Record<string, string> = { 'Sweets & Chocolates': 'Dairy Products' }

let menuSeq = 0
/** Dish photo (Figma AI, public/figma/menu): "Set Dosa with Sagu" → set-dosa.jpg, "Mysore Pak (250 g)" → mysore-pak.jpg */
const dishImg = (name: string) => `/figma/menu/${name.replace(/\s*\(.*\)|\s+with\s.*$/gi, '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '-')}.jpg`
/** One dish sold per plate (pc). `sizes`: [label, price][] makes Half / Full or By-two / Full variants. */
function dish(name: string, leaf: string, price: number, cost: number, stock: number | null, opts: { sizes?: [string, number][]; buy?: boolean; mrp?: number } = {}): Product {
  const n = ++menuSeq
  const id = `r${n}`
  const img = dishImg(name)
  const barcode = `89010382${String(16000 + n).padStart(5, '0')}`
  const variants = opts.sizes?.map(([label, p], i): VariantOption => ({
    id: label.toLowerCase().replace(/\W+/g, '-'), label, attrs: [label], price: p, stock: Math.round((stock ?? 0) / opts.sizes!.length),
    barcode: `${barcode.slice(0, -1)}${i}`, featuredOnBuy: opts.buy ?? true, img,
  }))
  const prices = variants?.map(v => v.price) ?? [price]
  const lo = Math.min(...prices), hi = Math.max(...prices)
  return {
    id, name, category: `${MENU_GROUP[leaf] ?? 'Restaurant'} › ${leaf}`, categoryLeaf: leaf,
    stock, lowAlert: 10, unit: 'pc', options: variants?.length ?? 1,
    variantsSubtitle: variants ? `Size: ${variants.map(v => v.label).join(', ')}` : 'No Variants',
    price: lo === hi ? `₹${lo}` : `₹${lo}–${hi}`, priceNum: lo, mrpNum: opts.mrp,
    cost: `₹${cost}`, costNum: cost, img, barcode: variants ? undefined : barcode,
    featuredOnBuy: opts.buy ?? true, hasDiscount: !!opts.mrp,
    ...(variants && { variants, attrRows: [{ name: 'Size', values: variants.map(v => v.label).join(', ') }] }),
  }
}

const RESTAURANT_PRODUCTS: Product[] = [
  dish('Benne Masala Dosa', 'South Indian Tiffin', 90, 38, 120),
  dish('Plain Dosa', 'South Indian Tiffin', 60, 22, 150),
  dish('Set Dosa with Sagu', 'South Indian Tiffin', 75, 30, 80),
  dish('Rava Idli with Chutney', 'South Indian Tiffin', 55, 20, 90),
  dish('Thatte Idli', 'South Indian Tiffin', 50, 18, 6),
  dish('Ghee Podi Idli', 'South Indian Tiffin', 70, 28, 60, { mrp: 80 }),
  dish('Medu Vada', 'South Indian Tiffin', 40, 14, 140),
  dish('Khara Bath', 'South Indian Tiffin', 45, 15, 70),
  dish('Kesari Bath', 'South Indian Tiffin', 45, 16, 70),
  dish('Chow Chow Bath', 'South Indian Tiffin', 80, 30, 50),
  dish('Akki Roti with Chutney', 'South Indian Tiffin', 65, 24, null, { buy: false }),
  dish('Mangalore Buns', 'South Indian Tiffin', 50, 18, 40),
  dish('Bisi Bele Bath', 'Meals & Biryani', 85, 32, 75),
  dish('Chicken Donne Biryani', 'Meals & Biryani', 180, 85, 60, { sizes: [['Half', 180], ['Full', 290]] }),
  dish('Mutton Donne Biryani', 'Meals & Biryani', 260, 140, 8, { sizes: [['Half', 260], ['Full', 420]] }),
  dish('Veg Pulao with Raita', 'Meals & Biryani', 120, 45, 45),
  dish('South Indian Meals (Unlimited)', 'Meals & Biryani', 150, 70, 100),
  dish('Ragi Mudde with Saaru', 'Meals & Biryani', 110, 40, 35),
  dish('Curd Rice', 'Meals & Biryani', 70, 24, 80),
  dish('Gobi Manchurian', 'Snacks & Chaats', 120, 45, 56, { sizes: [['Half', 120], ['Full', 180]] }),
  dish('Masala Puri', 'Snacks & Chaats', 60, 20, 65),
  dish('Pani Puri', 'Snacks & Chaats', 50, 16, null),
  dish('Mysore Bonda', 'Snacks & Chaats', 45, 15, 90),
  dish('Filter Coffee', 'Hot Beverages', 25, 8, 300, { sizes: [['By-two', 15], ['Full', 25]] }),
  dish('Masala Chai', 'Hot Beverages', 20, 6, 250),
  dish('Badam Milk (Hot)', 'Hot Beverages', 40, 15, 4),
  dish('Mysore Pak (250 g)', 'Sweets & Chocolates', 180, 95, 30, { mrp: 200 }),
  dish('Dharwad Peda (250 g)', 'Sweets & Chocolates', 160, 85, 25),
]

/** Is this full barcode (or its batch label, "…-B1150") saved on the product or one of its variants? */
export const hasBarcode = (p: { barcode?: string; variants?: { barcode?: string }[] }, code: string) => {
  const clean = (c = '') => c.replace(/\s/g, '').toUpperCase()
  const want = clean(code), base = parseBatchLabel(want)?.base ?? want
  return [p.barcode, ...(p.variants ?? []).map(v => v.barcode)].some(c => c && [want, base].includes(clean(c)))
}

export const INITIAL_PRODUCTS: Product[] = [
  {
    id: 'p1',
    name: 'Fresh Silver Pomfret - Big',
    category: 'Frozen Foods › Ready to Cook',
    categoryLeaf: 'Ready to Cook',
    stock: 290,
    lowAlert: 10,
    unit: 'Kg',
    options: 1,
    variantsSubtitle: 'No Variants',
    price: '₹570/Kg',
    priceNum: 570,
    mrpNum: 620,
    cost: '₹120/Kg',
    costNum: 120,
    img: '/figma/prod-pomfret.jpg',
    featuredOnBuy: true,
    hasDiscount: true,
    bulk: [{ from: 5, off: 5, unit: '%' }, { from: 10, off: 10, unit: '%' }],
  },
  {
    id: 'p2',
    name: 'Himalayan Pink Salt - Coarse',
    category: 'Dry Fruits & Spices › Spices & Masalas',
    categoryLeaf: 'Spices & Masalas',
    stock: 550,
    lowAlert: 20,
    unit: 'Kg',
    options: 3,
    variantsSubtitle: 'Pack: 250 g, 500 g, 1 kg',
    price: '₹570/Kg',
    priceNum: 570,
    mrpNum: 600,
    cost: '₹120/Kg',
    costNum: 120,
    img: '/figma/prod-pink-salt.jpg',
    barcode: '2 9 0 0 0 0 0 0 0 4 2 1',
    featuredOnBuy: true,
    hasDiscount: true,
    variants: PINK_SALT_VARIANTS,
    attrRows: [{ name: 'Pack', values: '250 g, 500 g, 1 kg' }],
  },
  {
    id: 'p3',
    name: 'Quinoa - Organic',
    category: 'Dry Fruits & Spices › Dry Fruits & Nuts',
    categoryLeaf: 'Dry Fruits & Nuts',
    stock: 1000,
    lowAlert: 25,
    unit: 'Kg',
    options: 1,
    variantsSubtitle: 'No Variants',
    price: '₹400/Kg',
    priceNum: 400,
    cost: '₹250/Kg',
    costNum: 250,
    img: '/figma/prod-quinoa.jpg',
    barcode: '8901038215010',
    featuredOnBuy: true,
  },
  {
    id: 'p4',
    name: 'Italian Parmesan Cheese - Grated',
    category: 'Dairy Products › Dairy, Bread & Eggs',
    categoryLeaf: 'Dairy, Bread & Eggs',
    stock: null,
    lowAlert: 5,
    unit: 'Kg',
    options: 2,
    variantsSubtitle: 'Pack: 100 g, 200 g',
    price: '₹250–350/Kg',
    priceNum: 250,
    cost: '₹150/Kg',
    costNum: 150,
    img: '/figma/prod-parmesan.jpg',
    barcode: '8901038215011',
    featuredOnBuy: false,
    variants: PARMESAN_VARIANTS,
    attrRows: [{ name: 'Pack', values: '100 g, 200 g' }],
  },
  {
    id: 'p5',
    name: 'Organic Green Lentils',
    category: 'Dry Fruits & Spices › Dry Fruits & Nuts',
    categoryLeaf: 'Dry Fruits & Nuts',
    stock: 400,
    lowAlert: 20,
    unit: 'Kg',
    options: 1,
    variantsSubtitle: 'No Variants',
    price: '₹200/Kg',
    priceNum: 200,
    cost: '₹100/Kg',
    costNum: 100,
    img: '/figma/prod-lentils.jpg',
    barcode: '8901038215012',
    featuredOnBuy: true,
  },
  {
    id: 'p6',
    name: 'Organic Brown Eggs',
    category: 'Dairy Products › Dairy, Bread & Eggs',
    categoryLeaf: 'Dairy, Bread & Eggs',
    stock: 550,
    lowAlert: 30,
    unit: 'Kg',
    options: 4,
    variantsSubtitle: 'Size: Medium, Large · Pack: 6, 12',
    price: '₹370–390/Kg',
    priceNum: 370,
    cost: '₹120/Kg',
    costNum: 120,
    img: '/figma/prod-eggs.jpg',
    barcode: '8901038215013',
    featuredOnBuy: true,
    hasDiscount: true,
    variants: EGG_VARIANTS,
    attrRows: [{ name: 'Size', values: 'Medium, Large' }, { name: 'Pack', values: '6, 12' }],
  },
  {
    id: 'p7',
    name: 'Alaskan King Crab - Whole',
    category: 'Frozen Foods › Frozen Veg & Breads',
    categoryLeaf: 'Frozen Veg & Breads',
    stock: 150,
    lowAlert: 10,
    unit: 'pc',
    options: 1,
    variantsSubtitle: 'No Variants',
    price: '₹3000',
    priceNum: 3000,
    cost: '₹2000',
    costNum: 2000,
    img: '/figma/prod-crab.jpg',
    barcode: '8901038215014',
    featuredOnBuy: true,
  },
  {
    id: 'p8',
    name: 'Vegan Almond Milk',
    category: 'Dairy Products › Dairy Drinks',
    categoryLeaf: 'Dairy Drinks',
    stock: 800,
    lowAlert: 25,
    unit: 'pc',
    options: 1,
    variantsSubtitle: 'No Variants',
    price: '₹150',
    priceNum: 150,
    cost: '₹80',
    costNum: 80,
    img: '/figma/prod-almond-milk.jpg',
    barcode: '8901038215015',
    featuredOnBuy: false,
  },
  {
    id: 'p9',
    name: 'Cotton T-Shirt',
    category: 'Others › Others',
    categoryLeaf: 'Others',
    stock: 30,
    lowAlert: 2,
    unit: 'pc',
    options: 8,
    variantsSubtitle: 'Size: S, M, L, XL · Colour: Black, White',
    price: '₹299/pc',
    priceNum: 299,
    mrpNum: 399,
    cost: '₹180/pc',
    costNum: 180,
    img: '/figma/prod-tshirt.png',
    barcode: '8901 0382 1544 7',
    featuredOnBuy: true,
    hasDiscount: true,
    variants: TSHIRT_VARIANTS,
    attrRows: [
      { name: 'Size', values: 'S, M, L, XL' },
      { name: 'Colour', values: 'Black, White' },
    ],
    bulk: [{ from: 5, off: 7, unit: '%' }, { from: 10, off: 12, unit: '%' }],
  },
  {
    id: 'p9b',
    name: 'Classic Cotton Crew-Neck T-Shirt',
    category: 'Others › Others',
    categoryLeaf: 'Others',
    stock: sumStock(CREW_TEE_VARIANTS),
    lowAlert: 5,
    unit: 'pc',
    options: CREW_TEE_VARIANTS.length,
    variantsSubtitle: 'Size: XS–XL · Colour: 4 · Fit: Regular, Slim, Oversized',
    price: '₹399–499/pc',
    priceNum: 399,
    mrpNum: 599,
    cost: '₹220/pc',
    costNum: 220,
    img: '/figma/prod-tshirt.png',
    barcode: '8901031100001',
    featuredOnBuy: true,
    hasDiscount: true,
    variants: CREW_TEE_VARIANTS,
    attrRows: [
      { name: 'Size', values: 'XS, S, M, L, XL' },
      { name: 'Colour', values: 'Black, White, Navy, Olive' },
      { name: 'Fit', values: 'Regular Fit, Slim Fit, Oversized' },
    ],
    bulk: [{ from: 3, off: 8, unit: '%' }, { from: 6, off: 15, unit: '%' }],
  },
  {
    id: 'p9c',
    name: 'Premium Polo Collar T-Shirt',
    category: 'Others › Others',
    categoryLeaf: 'Others',
    stock: sumStock(POLO_TEE_VARIANTS),
    lowAlert: 5,
    unit: 'pc',
    options: POLO_TEE_VARIANTS.length,
    variantsSubtitle: 'Size: S–XXL · Colour: 4 · Fabric: Pique, Combed',
    price: '₹549–749/pc',
    priceNum: 549,
    mrpNum: 799,
    cost: '₹310/pc',
    costNum: 310,
    img: '/figma/prod-polo.svg',
    barcode: '8901031200001',
    featuredOnBuy: true,
    hasDiscount: true,
    variants: POLO_TEE_VARIANTS,
    attrRows: [
      { name: 'Size', values: 'S, M, L, XL, XXL' },
      { name: 'Colour', values: 'Forest Green, Maroon, Ivory, Navy' },
      { name: 'Fabric', values: 'Pique Cotton, Combed Cotton' },
    ],
  },
  {
    id: 'p9d',
    name: 'Oversized Graphic Street Tee',
    category: 'Others › Others',
    categoryLeaf: 'Others',
    stock: sumStock(STREET_TEE_VARIANTS),
    lowAlert: 5,
    unit: 'pc',
    options: STREET_TEE_VARIANTS.length,
    variantsSubtitle: 'Size: S–XL · Colour: 4 · Sleeve: Half, Drop, Full',
    price: '₹599–799/pc',
    priceNum: 599,
    mrpNum: 899,
    cost: '₹340/pc',
    costNum: 340,
    img: '/figma/prod-oversized-tee.svg',
    barcode: '8901031300001',
    featuredOnBuy: true,
    variants: STREET_TEE_VARIANTS,
    attrRows: [
      { name: 'Size', values: 'S, M, L, XL' },
      { name: 'Colour', values: 'Charcoal, Off-White, Lavender, Rust' },
      { name: 'Sleeve', values: 'Half Sleeve, Drop Sleeve, Full Sleeve' },
    ],
  },
  {
    id: 'p9e',
    name: 'Dry-Fit Gym Performance T-Shirt',
    category: 'Others › Others',
    categoryLeaf: 'Others',
    stock: sumStock(ACTIVE_TEE_VARIANTS),
    lowAlert: 5,
    unit: 'pc',
    options: ACTIVE_TEE_VARIANTS.length,
    variantsSubtitle: 'Size: S–XXL · Colour: 3 · Neck: Crew, V-Neck, Raglan',
    price: '₹449–599/pc',
    priceNum: 449,
    mrpNum: 699,
    cost: '₹260/pc',
    costNum: 260,
    img: '/figma/prod-active-tee.svg',
    barcode: '8901031700001',
    featuredOnBuy: true,
    hasDiscount: true,
    variants: ACTIVE_TEE_VARIANTS,
    attrRows: [
      { name: 'Size', values: 'S, M, L, XL, XXL' },
      { name: 'Colour', values: 'Jet Black, Cobalt Blue, Neon Lime' },
      { name: 'Neck', values: 'Crew Neck, V-Neck, Raglan' },
    ],
  },
  {
    id: 'p9f',
    name: 'Heavyweight Terry Crew Sweatshirt',
    category: 'Others › Others',
    categoryLeaf: 'Others',
    stock: sumStock(SWEATSHIRT_VARIANTS),
    lowAlert: 5,
    unit: 'pc',
    options: SWEATSHIRT_VARIANTS.length,
    variantsSubtitle: 'Size: S–XL · Colour: 3 · Wash: Knit, Washed, Fleece',
    price: '₹899–1,199/pc',
    priceNum: 899,
    mrpNum: 1299,
    cost: '₹520/pc',
    costNum: 520,
    img: '/figma/prod-sweatshirt.svg',
    barcode: '8901031800001',
    featuredOnBuy: true,
    variants: SWEATSHIRT_VARIANTS,
    attrRows: [
      { name: 'Size', values: 'S, M, L, XL' },
      { name: 'Colour', values: 'Sand Beige, Plum, Slate Grey' },
      { name: 'Wash', values: 'Classic Knit, Acid Washed, Brushed Fleece' },
    ],
  },
  {
    id: 'p9g',
    name: 'Lightweight Fleece Zip Hoodie',
    category: 'Others › Others',
    categoryLeaf: 'Others',
    stock: sumStock(HOODIE_VARIANTS),
    lowAlert: 5,
    unit: 'pc',
    options: HOODIE_VARIANTS.length,
    variantsSubtitle: 'Size: S–XL · Colour: 4 · Style: Zip, Pullover, Cropped',
    price: '₹999–1,399/pc',
    priceNum: 999,
    mrpNum: 1499,
    cost: '₹620/pc',
    costNum: 620,
    img: '/figma/prod-hoodie.svg',
    barcode: '8901031400001',
    featuredOnBuy: true,
    variants: HOODIE_VARIANTS,
    attrRows: [
      { name: 'Size', values: 'S, M, L, XL' },
      { name: 'Colour', values: 'Jet Black, Heather Grey, Olive, Burgundy' },
      { name: 'Style', values: 'Zippered, Pullover, Cropped Zip' },
    ],
  },
  {
    id: 'p9h',
    name: 'Oxford Button-Down Casual Shirt',
    category: 'Others › Others',
    categoryLeaf: 'Others',
    stock: sumStock(SHIRT_VARIANTS),
    lowAlert: 5,
    unit: 'pc',
    options: SHIRT_VARIANTS.length,
    variantsSubtitle: 'Size: 38–46 · Colour: 4 · Cut: Slim, Regular, Tailored',
    price: '₹1,099–1,349/pc',
    priceNum: 1099,
    mrpNum: 1499,
    cost: '₹640/pc',
    costNum: 640,
    img: '/figma/prod-shirt.svg',
    barcode: '8901031500001',
    featuredOnBuy: true,
    variants: SHIRT_VARIANTS,
    attrRows: [
      { name: 'Size', values: '38, 40, 42, 44, 46' },
      { name: 'Colour', values: 'White, Sky Blue, Checks, Mint' },
      { name: 'Cut', values: 'Slim Fit, Regular Fit, Tailored Fit' },
    ],
  },
  {
    id: 'p9i',
    name: 'All-Weather Bomber Jacket',
    category: 'Others › Others',
    categoryLeaf: 'Others',
    stock: sumStock(JACKET_VARIANTS),
    lowAlert: 5,
    unit: 'pc',
    options: JACKET_VARIANTS.length,
    variantsSubtitle: 'Size: S–XL · Colour: 3 · Lining: Mesh, Quilted, Rev.',
    price: '₹1,799–2,399/pc',
    priceNum: 1799,
    mrpNum: 2499,
    cost: '₹1050/pc',
    costNum: 1050,
    img: '/figma/prod-jacket.svg',
    barcode: '8901031900001',
    featuredOnBuy: true,
    variants: JACKET_VARIANTS,
    attrRows: [
      { name: 'Size', values: 'S, M, L, XL' },
      { name: 'Colour', values: 'Midnight Navy, Olive Green, Matte Black' },
      { name: 'Lining', values: 'Mesh Light, Quilted Warm, Reversible' },
    ],
  },
  {
    id: 'p9j',
    name: 'Stretch Slim-Fit Denim Jeans',
    category: 'Others › Others',
    categoryLeaf: 'Others',
    stock: sumStock(JEANS_VARIANTS),
    lowAlert: 5,
    unit: 'pc',
    options: JEANS_VARIANTS.length,
    variantsSubtitle: 'Waist: 28–36 · Shade: 4 · Length: 30", 32", 34"',
    price: '₹1,399–1,749/pc',
    priceNum: 1399,
    mrpNum: 1899,
    cost: '₹820/pc',
    costNum: 820,
    img: '/figma/prod-jeans.svg',
    barcode: '8901031600001',
    featuredOnBuy: true,
    variants: JEANS_VARIANTS,
    attrRows: [
      { name: 'Waist', values: '28, 30, 32, 34, 36' },
      { name: 'Shade', values: 'Dark Indigo, Ice Blue, Charcoal, Raw Black' },
      { name: 'Length', values: 'Ankle 30", Standard 32", Tall 34"' },
    ],
  },
  {
    id: 'p9k',
    name: 'Festive Lucknowi Cotton Kurta',
    category: 'Others › Others',
    categoryLeaf: 'Others',
    stock: sumStock(KURTA_VARIANTS),
    lowAlert: 5,
    unit: 'pc',
    options: KURTA_VARIANTS.length,
    variantsSubtitle: 'Size: 36–44 · Colour: 4 · Length: Short, Knee Long',
    price: '₹799–1,049/pc',
    priceNum: 799,
    mrpNum: 1199,
    cost: '₹440/pc',
    costNum: 440,
    img: '/figma/prod-kurta.svg',
    barcode: '8901032000001',
    featuredOnBuy: true,
    variants: KURTA_VARIANTS,
    attrRows: [
      { name: 'Size', values: '36, 38, 40, 42, 44' },
      { name: 'Colour', values: 'Ivory, Mustard, Sage, Royal Blue' },
      { name: 'Length', values: 'Short Hip, Knee Long' },
    ],
  },
  {
    id: 'p9l',
    name: 'Everyday Twill Chino Shorts',
    category: 'Others › Others',
    categoryLeaf: 'Others',
    stock: sumStock(SHORTS_VARIANTS),
    lowAlert: 5,
    unit: 'pc',
    options: SHORTS_VARIANTS.length,
    variantsSubtitle: 'Waist: 28–34 · Colour: 4 · Length: 5", 7", 9"',
    price: '₹649–799/pc',
    priceNum: 649,
    mrpNum: 899,
    cost: '₹350/pc',
    costNum: 350,
    img: '/figma/prod-shorts.svg',
    barcode: '8901032100001',
    featuredOnBuy: true,
    variants: SHORTS_VARIANTS,
    attrRows: [
      { name: 'Waist', values: '28, 30, 32, 34' },
      { name: 'Colour', values: 'Khaki, Navy, Stone, Olive' },
      { name: 'Length', values: 'Mid Thigh 5", Above Knee 7", Knee 9"' },
    ],
  },
  {
    id: 'p10',
    name: 'Sri Lankan Cinnamon Sticks',
    category: 'Dry Fruits & Spices › Spices & Masalas',
    categoryLeaf: 'Spices & Masalas',
    stock: 600,
    lowAlert: 20,
    unit: 'Kg',
    options: 2,
    variantsSubtitle: 'Pack: 100 g, 250 g',
    price: '₹700/Kg',
    priceNum: 700,
    cost: '₹300/Kg',
    costNum: 300,
    img: '/figma/prod-cinnamon.jpg',
    barcode: '8901038215016',
    featuredOnBuy: true,
  },
  {
    id: 'p11',
    name: 'Wild Caught Salmon Fillet',
    category: 'Frozen Foods › Instant Food',
    categoryLeaf: 'Instant Food',
    stock: 220,
    lowAlert: 10,
    unit: 'Kg',
    options: 1,
    variantsSubtitle: 'No Variants',
    price: '₹1200/Kg',
    priceNum: 1200,
    cost: '₹800/Kg',
    costNum: 800,
    img: '/figma/prod-salmon.jpg',
    barcode: '8901038215017',
    featuredOnBuy: true,
  },
  {
    id: 'p12',
    name: 'Desi Cow Ghee - 1 L',
    category: '',
    categoryLeaf: '', // missing category + photo -> Fix list in Feature all on BUY
    stock: 42,
    lowAlert: 5,
    unit: 'L',
    options: 1,
    variantsSubtitle: 'No Variants',
    price: '₹650',
    priceNum: 650,
    cost: '₹490',
    costNum: 490,
    img: null,
    barcode: '8901038215018',
    featuredOnBuy: false,
  },
  {
    id: 'p13',
    name: 'Toor Dal - 1 kg',
    category: 'Dry Fruits & Spices › Dry Fruits & Nuts',
    categoryLeaf: 'Dry Fruits & Nuts',
    stock: 95,
    lowAlert: 10,
    unit: 'Kg',
    options: 1,
    variantsSubtitle: 'No Variants',
    price: '₹160',
    priceNum: 160,
    cost: '—',
    costNum: null,
    img: null, // missing photo + missing cost
    barcode: '8901038215019',
    featuredOnBuy: false,
  },
  {
    id: 'p14',
    name: 'Artisan Sourdough Loaf',
    category: 'Dairy Products › Bakery & Biscuits',
    categoryLeaf: 'Bakery & Biscuits',
    stock: 4,
    lowAlert: 10, // Running low (1/3)
    unit: 'pc',
    options: 1,
    variantsSubtitle: 'No Variants',
    price: '₹220',
    priceNum: 220,
    cost: '₹110',
    costNum: 110,
    img: '/figma/sub-bread.png',
    barcode: '8901038215020',
    featuredOnBuy: true,
  },
  {
    id: 'p15',
    name: 'Cultured Farmhouse Butter',
    category: 'Dairy Products › Dairy, Bread & Eggs',
    categoryLeaf: 'Dairy, Bread & Eggs',
    stock: 6,
    lowAlert: 10, // Running low (2/3)
    unit: 'pack',
    options: 2,
    variantsSubtitle: 'Pack: 200 g, 500 g',
    price: '₹280',
    priceNum: 280,
    cost: '₹190',
    costNum: 190,
    img: '/figma/sub-butter.png',
    barcode: '8901038215021',
    featuredOnBuy: true,
    hasDiscount: true,
  },
  {
    id: 'p16',
    name: 'Aged Cheddar Block',
    category: 'Dairy Products › Dairy, Bread & Eggs',
    categoryLeaf: 'Dairy, Bread & Eggs',
    stock: 3,
    lowAlert: 8, // Running low (3/3)
    unit: 'pack',
    options: 1,
    variantsSubtitle: 'No Variants',
    price: '₹490',
    priceNum: 490,
    cost: '—',
    costNum: null, // second missing purchase price product
    img: '/figma/sub-cheese.png',
    barcode: '8901038215022',
    featuredOnBuy: true,
  },
  {
    id: 'p17',
    name: 'Malai Fresh Paneer',
    category: 'Dairy Products › Dairy, Bread & Eggs',
    categoryLeaf: 'Dairy, Bread & Eggs',
    stock: 120,
    lowAlert: 10,
    unit: 'Kg',
    options: 2,
    variantsSubtitle: 'Pack: 200 g, 500 g',
    price: '₹420/Kg',
    priceNum: 420,
    cost: '₹290/Kg',
    costNum: 290,
    img: '/figma/sub-paneer.png',
    barcode: '8901038215023',
    featuredOnBuy: true,
    hasDiscount: true,
  },
  {
    id: 'p18',
    name: 'Set Homestyle Curd',
    category: 'Dairy Products › Dairy, Bread & Eggs',
    categoryLeaf: 'Dairy, Bread & Eggs',
    stock: 180,
    lowAlert: 15,
    unit: 'pack',
    options: 1,
    variantsSubtitle: 'No Variants',
    price: '₹75',
    priceNum: 75,
    cost: '₹52',
    costNum: 52,
    img: '/figma/sub-curd.png',
    barcode: '8901038215024',
    featuredOnBuy: true,
  },
  {
    id: 'p19',
    name: 'Kashmiri Mamra Almonds',
    category: 'Dry Fruits & Spices › Dry Fruits & Nuts',
    categoryLeaf: 'Dry Fruits & Nuts',
    stock: 85,
    lowAlert: 10,
    unit: 'Kg',
    options: 2,
    variantsSubtitle: 'Pack: 250 g, 500 g',
    price: '₹1450/Kg',
    priceNum: 1450,
    cost: '₹980/Kg',
    costNum: 980,
    img: '/figma/prod-cat-dryfruits.png',
    barcode: '8901038215025',
    featuredOnBuy: true,
    hasDiscount: true,
  },
  {
    id: 'p20',
    name: 'Belgian Dark Chocolate Truffles',
    category: 'Dairy Products › Sweets & Chocolates',
    categoryLeaf: 'Sweets & Chocolates',
    stock: null, // Out of stock (2/2)
    lowAlert: 5,
    unit: 'pack',
    options: 1,
    variantsSubtitle: 'No Variants',
    price: '₹540',
    priceNum: 540,
    cost: '₹340',
    costNum: 340,
    img: '/figma/prod-cat-sweets.png',
    barcode: '8901038215026',
    featuredOnBuy: true,
  },
  {
    id: 'p21',
    name: 'Chakki Fresh Whole Wheat Atta',
    category: 'Dry Fruits & Spices › Dry Fruits & Nuts',
    categoryLeaf: 'Dry Fruits & Nuts',
    stock: 340,
    lowAlert: 25,
    unit: 'Kg',
    options: 2,
    variantsSubtitle: 'Pack: 5 kg, 10 kg',
    price: '₹58/Kg',
    priceNum: 58,
    cost: '₹42/Kg',
    costNum: 42,
    img: '/figma/rep-p-atta.png',
    barcode: '8901038215027',
    featuredOnBuy: true,
  },
  {
    id: 'p22',
    name: 'A2 Gir Cow Full Cream Milk',
    category: 'Dairy Products › Dairy Drinks',
    categoryLeaf: 'Dairy Drinks',
    stock: 210,
    lowAlert: 20,
    unit: 'L',
    options: 1,
    variantsSubtitle: 'No Variants',
    price: '₹95/L',
    priceNum: 95,
    cost: '₹68/L',
    costNum: 68,
    img: '/figma/rep-p-milk.png',
    barcode: '8901038215028',
    featuredOnBuy: true,
  },
  {
    id: 'p23',
    name: 'Aged Basmati Royal Grain',
    category: 'Dry Fruits & Spices › Dry Fruits & Nuts',
    categoryLeaf: 'Dry Fruits & Nuts',
    stock: 520,
    lowAlert: 30,
    unit: 'Kg',
    options: 2,
    variantsSubtitle: 'Pack: 1 kg, 5 kg',
    price: '₹185/Kg',
    priceNum: 185,
    cost: '₹130/Kg',
    costNum: 130,
    img: '/figma/rep-p-rice.png',
    barcode: '8901038215029',
    featuredOnBuy: true,
  },
  {
    id: 'p24',
    name: 'Madurai Kulfi Artisanal Scoop',
    category: 'Dairy Products › Ice Creams & Desserts',
    categoryLeaf: 'Ice Creams & Desserts',
    stock: 64,
    lowAlert: 10,
    unit: 'pc',
    options: 1,
    variantsSubtitle: 'No Variants',
    price: '₹120',
    priceNum: 120,
    cost: '₹65',
    costNum: 65,
    img: '/figma/prod-cat-icecream.png',
    barcode: '8901038215030',
    featuredOnBuy: true,
  },
  {
    id: 'p25',
    name: 'Festive Dry Fruit Hamper',
    category: 'Dry Fruits & Spices › Gift Boxes',
    categoryLeaf: 'Gift Boxes',
    stock: 38,
    lowAlert: 5,
    unit: 'pc',
    options: 1,
    variantsSubtitle: 'No Variants',
    price: '₹1499',
    priceNum: 1499,
    cost: '₹920',
    costNum: 920,
    img: '/figma/prod-cat-gifts.png',
    barcode: '8901038215031',
    featuredOnBuy: true,
    hasDiscount: true,
  },
  ...RESTAURANT_PRODUCTS,
]

export const getHealth = (p: Product): StockHealth => {
  if (p.stock == null || p.stock <= 0) return 'out'
  if (p.lowAlert != null && p.stock <= p.lowAlert) return 'low'
  return 'healthy'
}


/** The product's variants: its own list, or one made from its option rows (e.g. Pack: 100 g, 200 g). Empty for a single item. */
export function variantsOf(p: Product): VariantOption[] {
  if (p.variants?.length) return p.variants
  const rows = (p.attrRows ?? []).map(r => r.values.split(',').map(v => v.trim()).filter(Boolean)).filter(r => r.length)
  if (!rows.length || p.options < 2) return []
  const combos = rows.reduce<string[][]>((acc, vals) => acc.flatMap(a => vals.map(v => [...a, v])), [[]])
  const each = p.stock && p.stock > 0 ? Math.max(1, Math.floor(p.stock / combos.length)) : 0
  return combos.map(attrs => ({
    id: attrs.join('-').toLowerCase().replace(/[^a-z0-9]+/g, '-'),
    label: attrs.join(' · '),
    attrs,
    price: p.priceNum,
    mrp: p.mrpNum,
    stock: each,
    featuredOnBuy: p.featuredOnBuy,
    img: p.img ?? undefined,
  }))
}

/** A product's own photos, thumbnail first (variant photos are on the variants). */
export const mainPhotos = (p: Product) => p.photos ?? p.draft?.photos ?? (p.img ? [p.img] : [])

/** Variants that look the same share a photo: `values` tells them apart ("Black"), `shared` is what they come in ("S", "M", "L"). */
export type Look = { ids: string[]; values: string[]; shared: string[]; /** a photo of their own, not the product's */ img?: string }
const LOOKS = /colou?r|shade|design|pattern|print|flavou?r|scent|रंग/i

/** One look for each colour (design, flavour…) when the product has that; otherwise every variant is its own. */
export function looksOf(p: Product): Look[] {
  const vs = p.variants ?? [], main = mainPhotos(p), by = p.attrRows?.findIndex(a => LOOKS.test(a.name)) ?? -1
  const groups = new Map<string, VariantOption[]>()
  for (const v of vs) { const k = by < 0 ? v.id : v.attrs[by]; groups.set(k, [...(groups.get(k) ?? []), v]) }
  return [...groups.values()].map(g => ({
    ids: g.map(v => v.id), values: by < 0 ? g[0].attrs : [g[0].attrs[by]], shared: by < 0 ? [] : [...new Set(g.map(v => v.attrs[by ? 0 : 1]).filter(Boolean))],
    img: g.find(v => v.img && !main.includes(v.img))?.img,
  }))
}
