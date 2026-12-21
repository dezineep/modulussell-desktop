// Reactive Vendors & Purchase Orders store (shared between Vendors screen, Quick Add Alt+V, and Stock Purchase).
import { useSyncExternalStore } from 'react'
import { ICON_BY_CAT, IMG as EXP_IMG, savedExpenses } from '../expenses/data'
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
    area: input.area?.trim() || 'Kolkata',
    city: 'Kolkata',
    phone: formatPhone(input.phone),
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
    createdAt: '1 Dec, 6:15 PM',
    shortDate: '1 Dec',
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

  const receiveDateShort = existingPo.expectedDelivery.includes('1 Dec') ? '1 Dec' : 'Today'
  const receiveDateFull = receiveDateShort === '1 Dec' ? '1 Dec, 2026' : 'Today'

  const updatedPo: PurchaseOrder = {
    ...existingPo,
    status: 'received',
    amount: params.billAmount,
    paid: params.paidNow || existingPo.paid,
    receivedAt: `${receiveDateShort}, 11:30 AM`,
    dueBadge: `Received ${receiveDateShort}`,
    items: nextItems,
  }

  const nextProducts: VendorProduct[] = target.products.map(p => {
    const matched = nextItems.find(i => i.productId === p.id)
    if (!matched) return p
    const added = matched.receivedQty ?? 0
    const nextStock = p.stock + added
    return {
      ...p,
      stock: nextStock,
      price: matched.price,
      lastBoughtNote: `Last bought at ${inr(matched.price)} / ${p.unit} · ${receiveDateShort}`,
    }
  })

  const nextLowStock = nextProducts.filter(p => p.stock <= p.lowThreshold).length

  state = {
    ...state,
    vendors: state.vendors.map(v =>
      v.id === target.id
        ? {
            ...v,
            products: nextProducts,
            lowStockCount: nextLowStock,
            lastBought: receiveDateFull,
            bought30Days: v.bought30Days + params.billAmount,
            timesBought30Days: v.timesBought30Days + 1,
            lastPurchaseSummary: `${receiveDateShort} · ${inr(params.billAmount)}`,
            purchaseOrders: v.purchaseOrders.map(po => (po.id === existingPo.id ? updatedPo : po)),
          }
        : v,
    ),
  }

  savedExpenses.unshift({
    id: `exp-${updatedPo.id}-${Date.now()}`,
    name: `Purchase order · ${updatedPo.id}`,
    sub: `${target.name} · ${updatedCount} ${updatedCount === 1 ? 'item' : 'items'}`,
    icon: ICON_BY_CAT.stock ?? EXP_IMG.package,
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

export function resetVendorsDemo() {
  state = {
    vendors: INITIAL_VENDORS.map(cloneVendor),
    nextPoNumber: 1027,
  }
  emit()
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
