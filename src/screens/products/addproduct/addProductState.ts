import type { Batch } from './stock/data'
import { USUAL_GST } from '../../../data/pricing'

export type ProductTab = 'basic' | 'discounts' | 'variants' | 'more' | 'buy'

export type BatchItem = {
  id: string
  batch: string
  qty: string
  expiry: string
  purchasePrice: string
  daysLeft?: string
  /** "26 Dec", the day it came in */ added?: string
}

export type DraftVariant = {
  id: string
  attrs: string[]
  mrp: string
  stock: string
  barcode: string
  /** on by default: goes live on BUY as soon as it has stock */
  featuredOnBuy: boolean
  img?: string
  /** purchase price */ cost?: string
  /** batch-wise stock; `stock` is their total */ batches?: Batch[]
}

export type AttrDef = {
  id: string
  name: string
  values: string[]
}

type BulkRange = {
  qty: string
  disc: string
}

/** A range counts once its quantity is typed (0 and 0.2 are fine) and it gives some discount. */
export const rangeFilled = (r: BulkRange) => r.qty.trim() !== '' && !Number.isNaN(Number(r.qty)) && Number(r.disc) > 0

export type UnitConversion = {
  id: string
  fromUnit: string
  qty: string
  toUnit: string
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
  otherUnits: UnitConversion[]

  // BUY settings
  buyQuickChips: string[]
  /** Quick quantity chips on (More details): used on the counter and on BUY */
  quickChipsOn: boolean
  /** BUY: customers may type their own amount (min. qty or more) */
  customQtyOn: boolean
  buyDescription: string
  buyDeliveryNote: string
}

export const EXISTING_BARCODE_COLLISION: Record<string, string> = {
  '8901526300129': 'Kaju Katli · 250 g',
  '8901038215010': 'Quinoa - Organic',
}

/** "Generate" in Add barcode: the backend creates the real number once the product is saved. */
export const AUTO_BARCODE = 'auto'
export const newBarcode = () => `8901526${Math.floor(100000 + Math.random() * 899999)}`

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
    minQty: '1',
    hsn: '2106',
    gstPct: USUAL_GST,
    customGst: '',
    taxInclusive: true,
    otherUnits: [],

    buyQuickChips: ['500 g', '1 kg', '2 kg'],
    quickChipsOn: true,
    customQtyOn: true,
    buyDescription: '',
    buyDeliveryNote: 'Same-day delivery available',
  }
}

export function getBatchStats(batches: BatchItem[]) {
  const valid = batches.filter(b => Number(b.qty) > 0)
  const totalQty = valid.reduce((s, b) => s + (Number(b.qty) || 0), 0)
  const prices = valid.map(b => Number(b.purchasePrice)).filter(n => n > 0)
  const minCost = prices.length ? Math.min(...prices) : 0
  const maxCost = prices.length ? Math.max(...prices) : 0
  const priced = valid.filter(b => Number(b.purchasePrice) > 0), pricedQty = priced.reduce((s, b) => s + Number(b.qty), 0)
  // by quantity: 700 at ₹250 and 5 at ₹300 is still ₹250
  const avgCost = prices.length === 1 ? prices[0] : pricedQty ? Math.round(priced.reduce((s, b) => s + Number(b.qty) * Number(b.purchasePrice), 0) / pricedQty) : 0
  return { count: valid.length, totalQty, minCost, maxCost, avgCost }
}
