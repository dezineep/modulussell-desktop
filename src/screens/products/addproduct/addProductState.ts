export type ProductTab = 'basic' | 'discounts' | 'variants' | 'more' | 'buy'

export type BatchItem = {
  id: string
  batch: string
  qty: string
  expiry: string
  purchasePrice: string
  daysLeft?: string
}

export type DraftVariant = {
  id: string
  attrs: string[]
  mrp: string
  stock: string
  barcode: string
  featuredOnBuy: boolean
  img?: string
}

export type AttrDef = {
  id: string
  name: string
  values: string[]
}

export type BulkRange = {
  qty: string
  disc: string
}

export type AddProductDraft = {
  name: string
  mrp: string
  unit: string
  purchasePrice: string
  stockMode: 'none' | 'single' | 'batch'
  singleStock: string
  lowAlert: string
  batches: BatchItem[]
  category: string
  barcode: string
  photos: string[]
  featuredOnBuy: boolean

  // Discounts
  discountMode: 'regular' | 'bulk'
  regularDiscount: string
  regularUnit: '₹' | '%'
  variantDiscounts: Record<string, string>
  bulkUnit: '₹' | '%'
  showBulkSavings: boolean
  bulkRanges: BulkRange[]

  // Variants
  attrDefs: AttrDef[]
  variants: DraftVariant[]

  // More details
  moreSubTab: 'info' | 'tax'
  brand: string
  minQty: string
  hsn: string
  gstPct: string
  customGst: string
  taxInclusive: boolean

  // BUY settings
  buyQuickChips: string[]
  /** Quick quantity chips on (More details): used on the counter and on BUY */
  quickChipsOn: boolean
  buyDescription: string
  buyDeliveryNote: string
}

export const DEFAULT_VARIANTS: DraftVariant[] = [
  { id: 'v1', attrs: ['S', 'Black'], mrp: '399', stock: '12', barcode: '8901038215441', featuredOnBuy: true, img: '/figma/prod-tshirt.png' },
  { id: 'v2', attrs: ['S', 'White'], mrp: '399', stock: '10', barcode: '8901038215442', featuredOnBuy: true, img: '/figma/prod-tshirt.png' },
  { id: 'v3', attrs: ['M', 'Black'], mrp: '449', stock: '15', barcode: '8901038215443', featuredOnBuy: true, img: '/figma/prod-tshirt.png' },
  { id: 'v4', attrs: ['M', 'White'], mrp: '449', stock: '8', barcode: '8901038215444', featuredOnBuy: true },
  { id: 'v5', attrs: ['L', 'Black'], mrp: '499', stock: '14', barcode: '8901038215445', featuredOnBuy: true, img: '/figma/prod-tshirt.png' },
  { id: 'v6', attrs: ['L', 'White'], mrp: '499', stock: '9', barcode: '8901038215446', featuredOnBuy: true },
  { id: 'v7', attrs: ['XL', 'Black'], mrp: '549', stock: '6', barcode: '8901038215447', featuredOnBuy: true, img: '/figma/prod-tshirt.png' },
  { id: 'v8', attrs: ['XL', 'White'], mrp: '549', stock: '4', barcode: '8901038215448', featuredOnBuy: false },
]

export const SAMPLE_PRODUCT_PHOTOS = [
  '/figma/prod-cat-sweets.png',
  '/figma/prod-cat-dryfruits.png',
  '/figma/prod-cat-gifts.png',
]

export const EXISTING_BARCODE_COLLISION: Record<string, string> = {
  '8901526300129': 'Kaju Katli · 250 g',
  '8901038215010': 'Quinoa - Organic',
}

export function createInitialDraft(): AddProductDraft {
  return {
    name: '',
    mrp: '',
    unit: 'Piece',
    purchasePrice: '',
    stockMode: 'none',
    singleStock: '',
    lowAlert: '',
    batches: [
      { id: 'b1', batch: '', qty: '', expiry: '', purchasePrice: '' },
    ],
    category: '',
    barcode: '',
    photos: [],
    featuredOnBuy: false,

    discountMode: 'bulk',
    regularDiscount: '',
    regularUnit: '%',
    variantDiscounts: {},
    bulkUnit: '₹',
    showBulkSavings: true,
    // one empty range to start; the owner adds more one by one
    bulkRanges: [{ qty: '', disc: '' }],

    attrDefs: [],
    variants: [],

    moreSubTab: 'info',
    brand: '',
    minQty: '0.5',
    hsn: '2106',
    gstPct: '5',
    customGst: '',
    taxInclusive: true,

    buyQuickChips: ['500 g', '1 kg', '2 kg'],
    quickChipsOn: true,
    buyDescription: '',
    buyDeliveryNote: 'Same-day delivery available',
  }
}

export function getUnitShort(unit: string): string {
  if (unit === 'Kg') return 'kg'
  if (unit === 'Litre') return 'L'
  if (unit === 'Pack') return 'pack'
  return 'pc'
}

export function getBatchStats(batches: BatchItem[]) {
  const valid = batches.filter(b => Number(b.qty) > 0)
  const totalQty = valid.reduce((s, b) => s + (Number(b.qty) || 0), 0)
  const prices = valid.map(b => Number(b.purchasePrice)).filter(n => n > 0)
  const minCost = prices.length ? Math.min(...prices) : 0
  const maxCost = prices.length ? Math.max(...prices) : 0
  const avgCost = prices.length ? Math.round(prices.reduce((a, b) => a + b, 0) / prices.length) : 0
  return { count: valid.length, totalQty, minCost, maxCost, avgCost }
}
