// A saved Add product draft → a Products row. Shared by Products and the app-wide Alt + sheet,
// which can add a product from any screen without leaving it.
import { AUTO_BARCODE, getBatchStats, getUnitShort, newBarcode, rangeFilled, type AddProductDraft } from './addproduct/addProductState'
import type { Product, VariantOption } from './data'
import { afterOff } from '../../data/pricing'

/** products added from other screens (Alt +): Products shows them at the top next time it opens */
export const addedProducts: Product[] = []

export function productFromDraft(draft: AddProductDraft): Product {
  const id = `p-new-${Date.now()}`
  const u = getUnitShort(draft.unit)
  const mrpNum = Number(draft.mrp) || 1100
  // Regular discount comes off the MRP at once (a variant can have its own); bulk ranges only from their quantity up
  const regular = draft.discountMode === 'regular'
  const sell = (mrp: number, disc = draft.regularDiscount) => (regular ? afterOff(mrp, Number(disc) || 0, draft.regularUnit) : mrp)
  const priceNum = sell(mrpNum)
  const bulk = regular ? [] : draft.bulkRanges.filter(rangeFilled)
    .map(r => ({ from: Number(r.qty), off: Number(r.disc), unit: draft.bulkUnit })).sort((a, b) => a.from - b.from)
  const stockNum =
    draft.variants.length
      ? draft.variants.reduce((s, v) => s + (Number(v.stock) || 0), 0)
      : draft.stockMode === 'batch'
      ? getBatchStats(draft.batches).totalQty
      : draft.stockMode === 'single'
      ? Number(draft.singleStock) || 0
      : 10
  const costNum = draft.purchasePrice ? Number(draft.purchasePrice) : null
  const variants = draft.variants.map((v): VariantOption => ({
    id: v.id, label: v.attrs.join(' · '), attrs: v.attrs, price: sell(Number(v.mrp) || mrpNum, draft.variantDiscounts[v.id]), mrp: Number(v.mrp) || mrpNum, stock: Number(v.stock) || 0,
    cost: Number(v.cost) || undefined, batches: v.batches?.length ? v.batches : undefined,
    barcode: v.barcode === AUTO_BARCODE ? newBarcode() : v.barcode || undefined, featuredOnBuy: v.featuredOnBuy, img: v.img,
  }))
  const created: Product = {
    id,
    name: draft.name.trim() || 'Kaju Katli',
    category: draft.category || 'Dairy Products › Sweets & Chocolates',
    categoryLeaf: draft.category.split('›').pop()?.trim() || 'Sweets & Chocolates',
    stock: stockNum,
    lowAlert: Number(draft.lowAlert) || 5,
    unit: u,
    options: Math.max(1, draft.variants.length),
    variantsSubtitle: draft.variants.length
      ? draft.attrDefs.map(a => `${a.name}: ${a.values.join(', ')}`).join(' · ')
      : 'No Variants',
    variants: variants.length ? variants : undefined,
    price: `₹${priceNum}/${u}`,
    priceNum,
    mrpNum: priceNum < mrpNum ? mrpNum : undefined,
    bulk: bulk.length ? bulk : undefined,
    cost: costNum != null ? `₹${costNum}/${u}` : '—',
    costNum,
    img: draft.photos[0] || '/figma/prod-cat-sweets.png',
    barcode: draft.barcode === AUTO_BARCODE ? newBarcode() : draft.barcode || undefined, // backend creates a generated code on save
    featuredOnBuy: draft.featuredOnBuy,
    hasDiscount: regular ? Number(draft.regularDiscount) > 0 : bulk.length > 0,
  }
  return created
}
