// Changes to one product's prices and stock. The file reader and the boxes on screen both go through here.
// A list gives each variant its own value, in order; a single value goes to all of them.
import { afterOff } from '../../../data/pricing'
import { usualMin } from '../../../data/units'
import { addedToday, nextBatchNo } from '../addproduct/stock/data'
import type { AddProductDraft, BatchItem, DraftVariant } from '../addproduct/addProductState'

type Value = string | string[]
type Edit = (d: AddProductDraft, v: Value) => AddProductDraft

const pick = (v: Value, i: number) => (Array.isArray(v) ? v[i] ?? '' : v)
const each = (d: AddProductDraft, patch: (v: DraftVariant, i: number) => Partial<DraftVariant>) => d.variants.map((v, i) => ({ ...v, ...patch(v, i) }))
const lowest = (v: Value) => (Array.isArray(v) ? String(Math.min(...v.map(Number).filter(n => n > 0))).replace('Infinity', '') : v)

export const setMrp: Edit = (d, v) => ({ ...d, mrp: lowest(v), variants: each(d, (_, i) => ({ mrp: pick(v, i) })) })
export const setCost: Edit = (d, v) => ({ ...d, purchasePrice: Array.isArray(v) ? '' : v, variants: each(d, (_, i) => ({ cost: Array.isArray(v) ? pick(v, i) : undefined })) })
export const setStock: Edit = (d, v) => (d.variants.length ? { ...d, variants: each(d, (_, i) => ({ stock: pick(v, i) })) } : { ...d, stockMode: pick(v, 0) || v ? 'single' : 'none', singleStock: lowest(v) })

/** The usual minimum quantity of a unit moves along with it (half a kg, one piece). */
export const setUnit = (d: AddProductDraft, unit: string): AddProductDraft => ({ ...d, unit, minQty: d.minQty === usualMin(d.unit) ? usualMin(unit) : d.minQty })
/** A rate that is not one of the Tax tab's own is its "Custom" one. */
export const setGst = (d: AddProductDraft, gstPct: string): AddProductDraft => ({ ...d, gstPct, customGst: gstPct })

/** The list has one batch for a product: all of its stock. */
export const setBatch = (d: AddProductDraft, patch: Partial<BatchItem>): AddProductDraft => ({ ...d, batches: [{ ...d.batches[0], ...patch }] })
/** Its stock as that batch, the way Batch-wise stock saves it; no stock, no batch. */
export function stockInBatch(d: AddProductDraft): AddProductDraft {
  const { batch, expiry } = d.batches[0], no = batch.trim() || nextBatchNo([])
  if (!batch.trim() && !expiry) return d
  if (!d.variants.length) return Number(d.singleStock) > 0 ? { ...setBatch(d, { batch: no, qty: d.singleStock, purchasePrice: d.purchasePrice }), stockMode: 'batch' } : d
  return { ...d, variants: each(d, v => (Number(v.stock) > 0 ? { batches: [{ id: 'b1', no, qty: v.stock, expiry: expiry.replace(',', ''), price: v.cost || d.purchasePrice, added: addedToday() }] } : {})) }
}

/** No discount keeps the "bulk" mode of a new product: its price then stays exactly the MRP. */
export const setDiscount = (d: AddProductDraft, off: string, unit = d.regularUnit): AddProductDraft =>
  ({ ...d, discountMode: off ? 'regular' : 'bulk', regularDiscount: off, regularUnit: unit, variantDiscounts: {} })

/** A selling price is kept as rupees off the MRP. */
export const setSell: Edit = (d, v) => {
  const off = (mrp: string, sell: string) => (sell ? String(Math.round((Number(mrp) - Number(sell)) * 100) / 100) : '0')
  if (!d.variants.length) { const o = off(d.mrp, pick(v, 0) && lowest(v)); return setDiscount(d, o === '0' ? '' : o, '₹') }
  const offs = d.variants.map((x, i) => off(x.mrp || d.mrp, pick(v, i)))
  if (offs.every(o => o === offs[0])) return setDiscount(d, offs[0] === '0' ? '' : offs[0], '₹')
  return { ...setDiscount(d, offs[0], '₹'), variantDiscounts: Object.fromEntries(d.variants.map((x, i) => [x.id, offs[i]])) }
}

export type Numbers = Record<'mrp' | 'sell' | 'cost' | 'stock', string[]>
/** Every variant gets its own MRP, where the Variants tab leaves "same as the product" empty. */
export const ownMrp = (d: AddProductDraft): AddProductDraft => ({ ...d, variants: each(d, v => ({ mrp: v.mrp || d.mrp })) })

/** What the boxes show: one value, or one for each variant. */
export function numbersOf(d: AddProductDraft): Numbers {
  const list: Pick<DraftVariant, 'id' | 'mrp' | 'cost' | 'stock'>[] = d.variants.length ? d.variants : [{ id: '', mrp: d.mrp, stock: d.stockMode === 'none' ? '' : d.singleStock }]
  const sell = (mrp: string, id: string) =>
    (!Number(mrp) || d.discountMode !== 'regular' ? mrp : String(afterOff(Number(mrp), Number(d.variantDiscounts[id] ?? d.regularDiscount) || 0, d.regularUnit)))
  const own = list.some(v => v.mrp), mrp = (v: { mrp: string }) => (own ? v.mrp : d.mrp)
  return {
    mrp: list.map(mrp), sell: list.map(v => sell(mrp(v), v.id)),
    cost: list.map(v => v.cost || d.purchasePrice), stock: list.map(v => v.stock),
  }
}
