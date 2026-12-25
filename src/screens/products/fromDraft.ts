// A saved Add product draft → a Products row. Shared by Products and the app-wide Alt + sheet,
// which can add a product from any screen without leaving it.
import { AUTO_BARCODE, createInitialDraft, getBatchStats, newBarcode, rangeFilled, type AddProductDraft } from './addproduct/addProductState'
import { ALL_CATEGORIES, mainPhotos, type Product, type VariantOption } from './data'
import { afterOff } from '../../data/pricing'
import { getUnitShort, unitFromShort } from '../../data/units'

/** "₹120/Kg", or "₹120–319/Kg" when the prices differ. */
export function rupeeSpan(ns: number[], per: string) {
  const lo = Math.min(...ns), hi = Math.max(...ns)
  return `₹${lo}${hi > lo ? `–${hi}` : ''}${per}`
}

const categoryPhoto = (leaf: string) => ALL_CATEGORIES.find(c => c.label === leaf)?.img || null
/** The product with other main photos; the first one is its thumbnail. */
export const withPhotos = (p: Product, photos: string[]): Product => ({ ...p, photos, img: photos[0] || categoryPhoto(p.categoryLeaf) })

const text = (n?: number | null) => (n ? String(n) : '')

/** Edit product: the form filled with what the product holds now (bills and Add stock may have moved its stock). */
export function draftFromProduct(p: Product): AddProductDraft {
  const was = p.draft, vs = p.variants ?? []
  const cut = !p.bulk && [...vs, { price: p.priceNum, mrp: p.mrpNum }].some(v => (v.mrp ?? 0) > v.price)
  const discounts: Partial<AddProductDraft> = was ? {} : p.bulk
    ? { discountMode: 'bulk', bulkUnit: p.bulk[0].unit, bulkRanges: p.bulk.map(t => ({ qty: String(t.from), disc: String(t.off) })) }
    : cut ? { discountMode: 'regular', regularUnit: '₹', regularDiscount: text(p.mrpNum && p.mrpNum - p.priceNum),
      variantDiscounts: Object.fromEntries(vs.map(v => [v.id, String((v.mrp ?? v.price) - v.price)])) } : {}
  const keepBatches = was?.stockMode === 'batch' && getBatchStats(was.batches).totalQty === p.stock
  return {
    ...createInitialDraft(), ...was, ...discounts,
    name: p.name, category: p.category, unit: unitFromShort(p.unit), featuredOnBuy: p.featuredOnBuy, barcode: p.barcode ?? '',
    mrp: was?.mrp ?? String((cut && p.mrpNum) || p.priceNum), purchasePrice: text(p.costNum), lowAlert: text(p.lowAlert),
    stockMode: keepBatches ? 'batch' : p.stock == null ? 'none' : 'single', singleStock: text(p.stock), photos: mainPhotos(p),
    attrDefs: was?.attrDefs ?? (vs[0]?.attrs ?? []).map((_, i) => ({ id: `a${i}`, name: p.attrRows?.[i]?.name ?? 'Option', values: [...new Set(vs.map(v => v.attrs[i]))] })),
    variants: vs.map(v => ({ id: v.id, attrs: v.attrs, mrp: String(v.mrp ?? v.price), stock: String(v.stock), barcode: v.barcode ?? '', featuredOnBuy: v.featuredOnBuy,
      img: v.img, cost: text(v.cost), batches: v.batches })),
  }
}

/** `old`: the product being edited; it keeps its id. */
export function productFromDraft(draft: AddProductDraft, old?: Product): Product {
  const id = old?.id ?? `p-new-${Date.now()}`
  const u = old && unitFromShort(old.unit) === draft.unit ? old.unit : getUnitShort(draft.unit)
  const mrpNum = Number(draft.mrp) || Math.min(...draft.variants.map(v => Number(v.mrp) || Infinity))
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
      : null
  // batch-wise stock is priced per batch: the product carries their average
  const batchCost = !draft.variants.length && draft.stockMode === 'batch' ? getBatchStats(draft.batches).avgCost : 0
  const typedCost = batchCost || (draft.purchasePrice ? Number(draft.purchasePrice) : null)
  const variants = draft.variants.map((v): VariantOption => ({
    id: v.id, label: v.attrs.join(' · '), attrs: v.attrs, price: sell(Number(v.mrp) || mrpNum, draft.variantDiscounts[v.id]), mrp: Number(v.mrp) || mrpNum, stock: Number(v.stock) || 0,
    cost: Number(v.cost) || undefined, batches: v.batches?.length ? v.batches : undefined,
    barcode: v.barcode === AUTO_BARCODE ? newBarcode() : v.barcode || undefined, featuredOnBuy: v.featuredOnBuy, img: v.img,
  }))
  // variants bought at their own prices: the product shows the range
  const costs = variants.flatMap(v => v.cost ?? typedCost ?? [])
  const costNum = typedCost ?? costs[0] ?? null
  const categoryLeaf = draft.category.split('›').pop()?.trim() || 'Others'
  return {
    id,
    draft: { ...draft, moreSubTab: 'info' },
    name: draft.name.trim(),
    category: draft.category || 'Others › Others',
    categoryLeaf,
    stock: stockNum,
    lowAlert: Number(draft.lowAlert) || 5,
    unit: u,
    options: Math.max(1, draft.variants.length),
    variantsSubtitle: draft.variants.length
      ? draft.attrDefs.map(a => `${a.name}: ${a.values.join(', ')}`).join(' · ')
      : 'No Variants',
    variants: variants.length ? variants : undefined,
    attrRows: variants.length ? draft.attrDefs.map(a => ({ name: a.name, values: a.values.join(', ') })) : undefined,
    price: `₹${priceNum}/${u}`,
    priceNum,
    mrpNum: priceNum < mrpNum ? mrpNum : old?.bulk && old.priceNum === priceNum ? old.mrpNum : undefined,
    bulk: bulk.length ? bulk : undefined,
    cost: costs.length ? rupeeSpan(costs, `/${u}`) : costNum != null ? `₹${costNum}/${u}` : '—',
    costNum,
    img: draft.photos[0] || categoryPhoto(categoryLeaf),
    barcode: draft.barcode === AUTO_BARCODE ? newBarcode() : draft.barcode || undefined, // backend creates a generated code on save
    featuredOnBuy: draft.featuredOnBuy,
    hasDiscount: regular ? priceNum < mrpNum || variants.some(v => v.price < (v.mrp ?? 0)) : bulk.length > 0,
  }
}
