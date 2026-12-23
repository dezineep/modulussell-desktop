// Reactive Vendors & Purchase Orders store (shared between Vendors screen, Quick Add Alt+V, and Stock Purchase).
import { useSyncExternalStore } from 'react'
import { clock, dayFromNow, longDay } from '../../data/today'
import { addExpense } from '../expenses/store'
import { buyStock, products as shopProducts } from '../products/store'
import {
  INITIAL_VENDORS,
  formatUnit,
  inr,
  type PurchaseOrder,
  type PurchaseOrderItem,
  type Vendor,
  type VendorProduct,
} from './data'

type State = {
  vendors: Vendor[]
  nextPoNumber: number
}

const cloneVendor = (v: Vendor): Vendor => ({
  ...v,
  products: v.products.map(p => ({ ...p })),
  purchaseOrders: v.purchaseOrders.map(po => ({
    ...po,
    items: po.items.map(i => ({ ...i })),
  })),
})

let state: State = {
  vendors: INITIAL_VENDORS.map(cloneVendor),
  nextPoNumber: 1027,
}

const listeners = new Set<() => void>()
const emit = () => listeners.forEach(fn => fn())

export function useVendorsState(): State {
  return useSyncExternalStore(
    cb => {
      listeners.add(cb)
      return () => listeners.delete(cb)
    },
    () => state,
  )
}

export type VendorInput = {
  name: string
  phone: string
  area?: string
  gstin?: string
}

const formatPhone = (raw: string) => {
  const digits = raw.replace(/\D/g, '').slice(-10)
  if (digits.length === 10) return `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`
  const trimmed = raw.trim()
  return trimmed.startsWith('+91') ? trimmed : `+91 ${trimmed}`
}

export function addVendor(input: VendorInput): Vendor {
  const existing = state.vendors.find(
    v => v.name.toLowerCase() === input.name.trim().toLowerCase(),
  )
  if (existing) return existing

  const created: Vendor = {
    id: `v-${Date.now()}`,
    name: input.name.trim(),
    area: input.area?.trim() || 'Area not added',
    city: '',
    phone: input.phone.trim() ? formatPhone(input.phone) : 'Phone not added',
    since: new Date().toLocaleDateString('en-IN', { month: 'short', year: 'numeric' }),
    gstin: input.gstin?.trim() || undefined,
    productsCount: 0,
    lastBought: 'Never',
    lowStockCount: 0,
    bought30Days: 0,
    timesBought30Days: 0,
    lastPurchaseSummary: 'No purchases yet',
    products: [],
    purchaseOrders: [],
  }
  state = { ...state, vendors: [created, ...state.vendors] }
  emit()
  return created
}

export function updateVendor(id: string, input: VendorInput) {
  state = {
    ...state,
    vendors: state.vendors.map(v =>
      v.id === id
        ? {
            ...v,
            name: input.name.trim(),
            phone: formatPhone(input.phone),
            area: input.area?.trim() || v.area,
            gstin: input.gstin?.trim() || undefined,
          }
        : v,
    ),
  }
  emit()
}

export function deleteVendors(ids: string[]) {
  const set = new Set(ids)
  state = {
    ...state,
    vendors: state.vendors.filter(v => !set.has(v.id)),
  }
  emit()
}

export function getNextPoId() {
  return `PO-${state.nextPoNumber}`
}

export type CreatePoPayload = {
  vendorId: string
  items: PurchaseOrderItem[]
  expectedDelivery: string
  dueShort: string
  dueBadge: string
  paid: boolean
  note?: string
}

export function createPurchaseOrder(payload: CreatePoPayload): PurchaseOrder | null {
  const target = state.vendors.find(v => v.id === payload.vendorId)
  if (!target) return null
  const poId = `PO-${state.nextPoNumber}`
  const amount = payload.items.reduce((sum, item) => sum + item.orderedQty * item.price, 0)
  const po: PurchaseOrder = {
    id: poId,
    vendorId: target.id,
    vendorName: target.name,
    status: 'pending',
    amount,
    orderedAmount: amount,
    createdAt: `${dayFromNow()}, ${clock()}`,
    shortDate: dayFromNow(),
    expectedDelivery: payload.expectedDelivery,
    dueShort: payload.dueShort,
    dueBadge: payload.dueBadge,
    paid: payload.paid,
    note: payload.note?.trim() || undefined,
    items: payload.items.map(i => ({ ...i })),
  }

  state = {
    vendors: state.vendors.map(v =>
      v.id === target.id
        ? { ...v, purchaseOrders: [po, ...v.purchaseOrders] }
        : v,
    ),
    nextPoNumber: state.nextPoNumber + 1,
  }
  emit()
  return po
}

/** the vendor's product list after buying these (call after buyStock): the shop's stock, the new price, and any product bought here for the first time */
function withBought(products: VendorProduct[], items: PurchaseOrderItem[]): VendorProduct[] {
  const note = (i: PurchaseOrderItem) => `Last bought at ${inr(i.price)} / ${i.unit} · ${dayFromNow()}`
  const inShop = (i: PurchaseOrderItem) => shopProducts.get().find(p => p.id === i.productId)?.stock
  const fresh = items.filter(i => i.receivedQty && !products.some(p => p.id === i.productId))
  return [
    ...products.map(p => {
      const i = items.find(x => x.productId === p.id)
      return i ? { ...p, stock: inShop(i) ?? p.stock + (i.receivedQty ?? 0), price: i.price, lastBoughtNote: note(i) } : p
    }),
    ...fresh.map(i => ({ id: i.productId, name: i.name, unit: i.unit, unitPlural: i.unitPlural, price: i.price, stock: inShop(i) ?? i.receivedQty ?? 0, lowThreshold: 5, reorderQty: i.orderedQty, lastBoughtNote: note(i) })),
  ]
}

/** Add expense › Stock purchase: stock already bought and brought in. The vendor (if picked) gets the purchase order and Products the stock. */
export function recordPurchase({ vendorId, items, paid }: { vendorId?: string; items: (PurchaseOrderItem & { inStock?: boolean })[]; paid: boolean }) {
  const id = getNextPoId(), amount = items.reduce((a, i) => a + i.orderedQty * i.price, 0)
  const got = items.map(({ inStock: _, ...i }) => ({ ...i, receivedQty: i.orderedQty }))
  buyStock(items.filter(i => !i.inStock).map(i => ({ id: i.productId, name: i.name, qty: i.orderedQty, price: i.price })))
  const at = `${dayFromNow()}, ${clock()}`
  state = {
    nextPoNumber: state.nextPoNumber + 1,
    vendors: state.vendors.map(v => {
      if (v.id !== vendorId) return v
      const products = withBought(v.products, got)
      return {
        ...v, products, productsCount: v.productsCount + products.length - v.products.length,
        lowStockCount: products.filter(p => p.stock <= p.lowThreshold).length, lastBought: longDay(), bought30Days: v.bought30Days + amount,
        timesBought30Days: v.timesBought30Days + 1, lastPurchaseSummary: `${dayFromNow()} · ${inr(amount)}`,
        purchaseOrders: [{ id, vendorId: v.id, vendorName: v.name, status: 'received', amount, orderedAmount: amount, createdAt: at, shortDate: dayFromNow(), expectedDelivery: dayFromNow(),
          dueShort: '', dueBadge: `Received ${dayFromNow()}`, paid, receivedAt: at, items: got }, ...v.purchaseOrders],
      }
    }),
  }
  emit()
  return id
}

export function receivePurchaseOrder(params: {
  vendorId: string
  poId: string
  receivedQtys: Record<string, number>
  billAmount: number
  paidNow: boolean
}): { po: PurchaseOrder; addedSummary: string; updatedCount: number } | null {
  const target = state.vendors.find(v => v.id === params.vendorId)
  const existingPo = target?.purchaseOrders.find(p => p.id === params.poId)
  if (!target || !existingPo) return null

  const receivedParts: string[] = []
  let updatedCount = 0

  const nextItems = existingPo.items.map(item => {
    const qty = Math.max(0, params.receivedQtys[item.productId] ?? item.orderedQty)
    if (qty > 0) {
      updatedCount += 1
      const shortName = item.name.split(' - ')[0]
      receivedParts.push(`${shortName} +${qty} ${formatUnit(qty, item.unit, item.unitPlural)}`)
    }
    return { ...item, receivedQty: qty }
  })

  const receiveDateShort = dayFromNow()

  const updatedPo: PurchaseOrder = {
    ...existingPo,
    status: 'received',
    amount: params.billAmount,
    paid: params.paidNow || existingPo.paid,
    receivedAt: `${receiveDateShort}, ${clock()}`,
    dueBadge: `Received ${receiveDateShort}`,
    items: nextItems,
  }

  buyStock(nextItems.map(i => ({ id: i.productId, name: i.name, qty: i.receivedQty ?? 0, price: i.price })))
  const nextProducts = withBought(target.products, nextItems)

  const nextLowStock = nextProducts.filter(p => p.stock <= p.lowThreshold).length

  state = {
    ...state,
    vendors: state.vendors.map(v =>
      v.id === target.id
        ? {
            ...v,
            products: nextProducts,
            productsCount: v.productsCount + nextProducts.length - v.products.length,
            lowStockCount: nextLowStock,
            lastBought: longDay(),
            bought30Days: v.bought30Days + params.billAmount,
            timesBought30Days: v.timesBought30Days + 1,
            lastPurchaseSummary: `${receiveDateShort} · ${inr(params.billAmount)}`,
            purchaseOrders: v.purchaseOrders.map(po => (po.id === existingPo.id ? updatedPo : po)),
          }
        : v,
    ),
  }

  addExpense({
    name: `Purchase order · ${updatedPo.id}`,
    sub: `${target.name} · ${updatedCount} ${updatedCount === 1 ? 'item' : 'items'}`,
    cat: 'stock',
    via: params.paidNow ? 'Cash' : 'Unpaid',
    date: receiveDateShort,
    amount: params.billAmount,
  })

  emit()
  return {
    po: updatedPo,
    addedSummary: receivedParts.join(' · '),
    updatedCount,
  }
}

// ── Product overview › Vendor card ──
const STOP = new Set(['premium', 'grade', 'classic', 'fresh', 'pack', 'whole', 'loose', 'coarse'])
const words = (s: string) => s.toLowerCase().split(/[^a-z]+/).filter(w => w.length >= 4 && !STOP.has(w))
/** The vendor this product is bought from: a vendor product sharing a word with its name (Amul Butter → Amul Dairy Agency),
 *  else by category (sweets, dairy, vegetables, groceries). Null when nobody supplies it yet (e.g. clothing). */
export function vendorForProduct(name: string, category = ''): { vendor: Vendor; item?: VendorProduct } | null {
  const mine = new Set(words(name))
  let best: { vendor: Vendor; item: VendorProduct; n: number } | null = null
  for (const vendor of state.vendors) for (const item of vendor.products) {
    const n = words(item.name).filter(w => mine.has(w)).length
    if (n && (!best || n > best.n)) best = { vendor, item, n }
  }
  if (best) return { vendor: best.vendor, item: best.item }
  const c = category.toLowerCase()
  // groceries first: "Dry Fruits & Spices" must not land on the vegetable vendor
  const id = /sweet|mithai/.test(c) ? 'v-kolkata-mithai' : /dairy|milk/.test(c) ? 'v-mother-dairy'
    : /atta|rice|dal|oil|ghee|spice|masala|snack|beverage|instant|dry fruit/.test(c) ? 'v-sharma' : /vegetable|fruit/.test(c) ? 'v-fresh-farm' : null
  const vendor = id ? state.vendors.find(v => v.id === id) : undefined
  return vendor ? { vendor } : null
}
/** "View vendor" from another screen: Vendors opens this vendor's details on arrival. */
let openNext: string | null = null
export const openVendorNext = (id: string) => { openNext = id }
export const vendorToOpen = () => openNext
/** called once Vendors has mounted (not in the state initialiser: StrictMode runs that twice) */
export const clearVendorToOpen = () => { openNext = null }
