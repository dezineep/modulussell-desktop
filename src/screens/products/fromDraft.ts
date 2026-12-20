// A saved Add product draft → a Products row. Shared by Products and the app-wide Alt + sheet,
// which can add a product from any screen without leaving it.
import { AUTO_BARCODE, getBatchStats, getUnitShort, newBarcode, type AddProductDraft } from './addproduct/addProductState'
import type { Product } from './data'

/** products added from other screens (Alt +): Products shows them at the top next time it opens */
export const addedProducts: Product[] = []

export function productFromDraft(draft: AddProductDraft): Product {
  const id = `p-new-${Date.now()}`
  const u = getUnitShort(draft.unit)
  const priceNum = Number(draft.mrp) || 1100
  const stockNum =
    draft.stockMode === 'batch'
      ? getBatchStats(draft.batches).totalQty
      : draft.stockMode === 'single'
      ? Number(draft.singleStock) || 0
      : draft.variants.length
      ? draft.variants.reduce((s, v) => s + (Number(v.stock) || 0), 0)
      : 10
  const costNum = draft.purchasePrice ? Number(draft.purchasePrice) : null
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
    price: `₹${priceNum}/${u}`,
    priceNum,
    cost: costNum != null ? `₹${costNum}/${u}` : '—',
    costNum,
    img: draft.photos[0] || '/figma/prod-cat-sweets.png',
    barcode: draft.barcode === AUTO_BARCODE ? newBarcode() : draft.barcode || undefined, // backend creates a generated code on save
    featuredOnBuy: draft.featuredOnBuy,
    hasDiscount: draft.discountMode === 'regular' ? Number(draft.regularDiscount) > 0 : draft.bulkRanges.some(r => Number(r.qty) > 0 && Number(r.disc) > 0),
  }
  return created
}
