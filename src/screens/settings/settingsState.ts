// Shared reactive state for Store Profile / Settings (Figma section 3465:62431),
// Label Designer (18e-18e12), Practice Shop toggle, Profile Editor (15e), and Learn Tutorials (18h/18h2).
import { useSyncExternalStore } from 'react'
import type { Route } from '../../nav'

export type SettingsTab = 'store-info' | 'team' | 'payments' | 'settings'
type SettingsSubview =
  | null
  | 'address'
  | 'contact'
  | 'business-docs'
  | 'print-bill'
  | 'barcode'
  | 'label-design'
  | 'printers'
  | 'order-settings'
  | 'notifications'

export type { TeamRole, TeamMember } from '../../data/team'
import { TEAM, type TeamMember } from '../../data/team'

export type CertDoc = {
  id: 'gst' | 'trade'
  title: string
  fileName: string
  size: string
}

type PrinterItem = {
  id: string
  name: string
  connection: 'USB' | 'Wi-Fi' | 'Bluetooth'
  paper: string
  isDefault: boolean
  online: boolean
  /** cut the paper after every bill and label; off until the shop says the printer has a cutter */
  autoCut?: boolean
}

export type LabelItemKey =
  | 'logo'
  | 'storeName'
  | 'address'
  | 'phone'
  | 'productName'
  | 'barcode'
  | 'price'
  | 'bestBefore'
  | 'packedOn'
  | 'netQty'
  | 'vegMark'
  | 'fssai'
  | 'batchNo'
  | 'productCode'
  | 'customText'

export type LabelItemConfig = {
  id: LabelItemKey
  label: string
  sampleText: string
  visible: boolean
  textSize: 'Small' | 'Medium' | 'Large'
  widthPct: number
  align: 'left' | 'center' | 'right'
  offsetXMm: number
  offsetYMm: number
  /** item-specific options (mobile BC2b–BC2i); missing keys fall back to LABEL_OPTS */
  opts?: Partial<LabelOpts>
}

export type LabelOpts = {
  logoSrc: 'Same as bill' | 'Own logo'
  shortName: string
  bold: boolean
  maxLines: '1 line' | '2 lines'
  variant: boolean
  showNumber: boolean
  showSelling: boolean
  showMrp: boolean
  inclTax: boolean
  savings: boolean
  words: 'Best before' | 'Use by' | 'Expiry'
  days: number
  dateStyle: '20 Dec 26' | '20/12/26'
}
export const LABEL_OPTS: LabelOpts = {
  logoSrc: 'Same as bill', shortName: '', bold: true, maxLines: '2 lines', variant: false, showNumber: true,
  showSelling: true, showMrp: true, inclTax: false, savings: false, words: 'Best before', days: 3, dateStyle: '20 Dec 26',
}

export type LabelLayoutId = 'classic' | 'side-by-side' | 'big-price' | 'name-first'

export type ManagerPermissionKey =
  | 'editBills'
  | 'cancelBills'
  | 'processReturns'
  | 'giveDiscounts'
  | 'assignDelivery'
  | 'deliveryChargesAreas'
  | 'acceptRejectOrders'
  | 'updateOrderStatus'
  | 'cancelOnlineOrders'
  | 'createEditOffers'
  | 'seeCustomerPhones'
  | 'addTeamMembers'
  | 'addEditProducts'
  | 'changePrices'
  | 'adjustStock'
  | 'featureOnBuy'
  | 'viewSalesReports'
  | 'viewProfit'
  | 'addExpenses'

export type ManagerPermissions = Record<ManagerPermissionKey, boolean>

const DEFAULT_MANAGER_PERMS: ManagerPermissions = {
  editBills: true,
  cancelBills: true,
  processReturns: true,
  giveDiscounts: true,
  assignDelivery: true,
  deliveryChargesAreas: false,
  acceptRejectOrders: true,
  updateOrderStatus: true,
  cancelOnlineOrders: false,
  createEditOffers: false,
  seeCustomerPhones: true,
  addTeamMembers: false,
  addEditProducts: true,
  changePrices: false,
  adjustStock: true,
  featureOnBuy: false,
  viewSalesReports: true,
  viewProfit: false,
  addExpenses: true,
}

export function makeDefaultLabelItems(): LabelItemConfig[] {
  return [
    { id: 'logo', label: 'Logo', sampleText: 'DEMO BAKERY', visible: true, textSize: 'Medium', widthPct: 100, align: 'center', offsetXMm: 0, offsetYMm: 0 },
    { id: 'storeName', label: 'Store name', sampleText: 'Demo Bakery', visible: true, textSize: 'Medium', widthPct: 100, align: 'center', offsetXMm: 0, offsetYMm: 0 },
    { id: 'address', label: 'Address', sampleText: 'Sri Ranga Building, 182, Ramappa Layout, BTM 1st Stage, Bengaluru', visible: true, textSize: 'Medium', widthPct: 75, align: 'center', offsetXMm: -4.5, offsetYMm: 0 },
    { id: 'phone', label: 'Phone', sampleText: 'Ph: 87745 56545', visible: true, textSize: 'Small', widthPct: 100, align: 'center', offsetXMm: 0, offsetYMm: 0 },
    { id: 'productName', label: 'Product name', sampleText: 'Basmati Rice Premium 1 kg', visible: true, textSize: 'Medium', widthPct: 100, align: 'center', offsetXMm: 0, offsetYMm: 0 },
    { id: 'barcode', label: 'Barcode', sampleText: '8901234567890', visible: true, textSize: 'Medium', widthPct: 100, align: 'center', offsetXMm: 0, offsetYMm: 0 },
    { id: 'price', label: 'Price', sampleText: 'MRP ₹135   ₹120', visible: true, textSize: 'Medium', widthPct: 100, align: 'center', offsetXMm: 0, offsetYMm: 0 },
  ]
}

export type Upi = { id: string; bank?: string }

type SettingsState = {
  tab: SettingsTab
  subview: SettingsSubview
  practiceShop: boolean
  profile: {
    fullName: string
    initials: string
    phone: string
    email: string
    photo: string | null
  }
  storeDetails: {
    /** empty = the active store's own name */
    businessName: string
    /** up to 5, from storeTypes.ts */
    storeTypes: string[]
    sellAs: string[]
    tagline: string
    /** the default UPI ID: billing QR, refunds, Store info */
    upiId: string
    /** more UPI IDs the shop can take a payment on */
    otherUpis: Upi[]
    /** bank of the default UPI ID, if given */
    upiBank?: string
    /** the main number: prints on bills */
    contactPhone: string
    /** what the main number is for, e.g. Billing */
    contactUse?: string
    /** more numbers, shown in the BUY store */
    otherPhones: { number: string; use?: string }[]
    contactEmail: string
    buyUrl: string
  }
  address: {
    shopNo: string
    road: string
    landmark: string
    pincode: string
    city: string
    district: string
    state: string
    pinX: number
    pinY: number
  }
  docs: {
    gstin: string
    gstLegalName: string
    printGstinOnBills: boolean
    tradeLicenceNo: string
    certs: CertDoc[]
  }
  members: TeamMember[]
  managerPerms: ManagerPermissions
  printBill: {
    paperSize: '80 mm' | '58 mm' | 'A4'
    showStoreName: boolean
    showAddress: boolean
    showPhone: boolean
    showGstin: boolean
    showHsn: boolean
    showSavings: boolean
    showUpiQr: boolean
    showFooterNote: boolean
    footerNote: string
  }
  barcode: {
    size: '50 × 25 mm' | '38 × 25 mm' | '50 × 30 mm' | '50 × 38 mm'
    stickersPerRow: string
    orientation: 'Portrait' | 'Landscape'
    showLogo: boolean
    showStoreName: boolean
    showProductName: boolean
    showPriceMrp: boolean
    showExpiry: boolean
    logoUploaded: boolean
  }
  labelDesign: {
    activeTab: 'content' | 'size'
    layout: LabelLayoutId
    widthMm: number
    heightMm: number
    orientation: 'Portrait' | 'Landscape'
    selectedId: LabelItemKey
    items: LabelItemConfig[]
    saved: boolean
  }
  printers: PrinterItem[]
  orderSettings: {
    showPurchasePrice: boolean
    skipUpiQrScreen: boolean
  }
  notifications: {
    newOrders: boolean
    cancelledOrders: boolean
    deliveryUpdates: boolean
    lowStock: boolean
    outOfStock: boolean
    teamInvites: boolean
    newDeviceLogin: boolean
    dailySalesSummary: boolean
    tipsAndOffers: boolean
    orderAlertSound: string
    quietHours: boolean
  }
  learn: {
    hubOpen: boolean
    playerOpen: boolean
    activeVideoIndex: number
    lang: 'en' | 'hi'
    completedIds: string[]
  }
}


export type StoreAddress = SettingsState['address']

let state: SettingsState = {
  tab: 'store-info',
  subview: null,
  practiceShop: false,
  profile: {
    fullName: 'Souradeep Debnath',
    initials: 'SD',
    phone: '+91 98765 43210',
    email: '',
    photo: null,
  },
  storeDetails: {
    businessName: '',
    storeTypes: ['Grocery', 'Dairy Products'],
    sellAs: ['Retailer'],
    tagline: 'Fresh groceries, daily essentials & quick local delivery',
    upiId: 'dezineep@slc',
    otherUpis: [],
    contactPhone: '+91 78454 12456',
    otherPhones: [],
    contactEmail: 'storem17@sellapp.in',
    buyUrl: 'modulusbuy.com/store-m17-test',
  },
  address: {
    shopNo: 'Shop 14',
    road: 'Station Road, Chanditala',
    landmark: 'Near Chanditala Rail Station',
    pincode: '712702',
    city: 'Chanditala',
    district: 'Hooghly',
    state: 'West Bengal',
    pinX: 46,
    pinY: 45,
  },
  docs: {
    gstin: '19ABCDE1234F1Z5',
    gstLegalName: 'Verified · STORE M17 TEST, West Bengal',
    printGstinOnBills: true,
    tradeLicenceNo: 'TL/HGL/2026/04512',
    certs: [
      { id: 'gst', title: 'GST certificate', fileName: 'gst-certificate.pdf', size: '1.2 MB' },
      { id: 'trade', title: 'Trade licence', fileName: 'trade-licence.jpg', size: '840 KB' },
    ],
  },
  members: TEAM,
  managerPerms: { ...DEFAULT_MANAGER_PERMS },
  printBill: {
    paperSize: '80 mm',
    showStoreName: true,
    showAddress: true,
    showPhone: true,
    showGstin: true,
    showHsn: false,
    showSavings: true,
    showUpiQr: true,
    showFooterNote: true,
    footerNote: 'Thank you for shopping with us! Visit again.',
  },
  barcode: {
    size: '50 × 25 mm',
    stickersPerRow: '2 stickers',
    orientation: 'Portrait',
    showLogo: true,
    showStoreName: true,
    showProductName: true,
    showPriceMrp: true,
    showExpiry: false,
    logoUploaded: true,
  },
  labelDesign: {
    activeTab: 'content',
    layout: 'classic',
    widthMm: 50,
    heightMm: 25,
    orientation: 'Portrait',
    selectedId: 'address',
    items: makeDefaultLabelItems(),
    saved: true,
  },
  printers: [
    { id: 'p1', name: 'TVS RP-3200 Star', connection: 'USB', paper: '80 mm thermal', isDefault: true, online: true },
    { id: 'p2', name: 'TSC TE244 Label Printer', connection: 'USB', paper: '50 × 25 mm stickers', isDefault: false, online: true },
  ],
  orderSettings: {
    showPurchasePrice: true,
    skipUpiQrScreen: false,
  },
  notifications: {
    newOrders: true,
    cancelledOrders: true,
    deliveryUpdates: true,
    lowStock: true,
    outOfStock: true,
    teamInvites: true,
    newDeviceLogin: true,
    dailySalesSummary: true,
    tipsAndOffers: false,
    orderAlertSound: 'Sell chime',
    quietHours: false,
  },
  learn: {
    hubOpen: false,
    playerOpen: false,
    activeVideoIndex: 0,
    lang: 'en',
    completedIds: [],
  },
}

const subs = new Set<() => void>()
const emit = () => subs.forEach(f => f())

export function patchSettings(fn: (prev: SettingsState) => SettingsState) {
  state = fn(state)
  emit()
}

/* Stores added here keep their own details; the sample stores share one set. The set in use is always in `state`. */
type StoreSettings = Pick<SettingsState, 'storeDetails' | 'address' | 'docs'>
const kept = new Map<string, StoreSettings>()
const keyOf = (id: string) => (kept.has(id) ? id : 'sample')
/** Leaving one store for another: put its details away and bring out the other's. */
export function switchStoreSettings(from: string, to: string) {
  if (keyOf(from) === keyOf(to)) return
  const { storeDetails, address, docs } = state
  kept.set(keyOf(from), { storeDetails, address, docs })
  patchSettings(p => ({ ...p, ...kept.get(keyOf(to)) }))
}
/** A new store starts with only what was filled in. The owner's UPI ID and contacts carry over; change them in Store info. */
export function newStoreSettings(id: string, d: { types: string[]; sellAs: string[]; gstin: string; address: StoreAddress }) {
  kept.set(id, {
    storeDetails: { ...state.storeDetails, businessName: '', storeTypes: d.types, sellAs: d.sellAs, tagline: '', buyUrl: '' },
    address: d.address,
    docs: { gstin: d.gstin, gstLegalName: '', printGstinOnBills: !!d.gstin, tradeLicenceNo: '', certs: [] },
  })
}

/** What is wrong with a UPI ID being added, or null: "name@bank", not already in the list. */
export function upiIdError(id: string, d: SettingsState['storeDetails']): string | null {
  if (!/^[\w.-]{2,}@[a-z][a-z0-9]+$/i.test(id)) return 'Enter it like name@bank'
  return [d.upiId, ...d.otherUpis.map(u => u.id)].some(x => x.toLowerCase() === id.toLowerCase()) ? 'You already have this UPI ID' : null
}
const patchUpi = (fn: (d: SettingsState['storeDetails']) => Partial<SettingsState['storeDetails']>) =>
  patchSettings(p => ({ ...p, storeDetails: { ...p.storeDetails, ...fn(p.storeDetails) } }))
/** New UPI ID; as the default it takes the place on the QR and the old one stays in the list. */
export const addUpi = (upi: Upi, isDefault: boolean) => { patchUpi(d => ({ otherUpis: [...d.otherUpis, upi] })); if (isDefault) makeUpiDefault(upi.id) }
export const removeUpi = (id: string) => patchUpi(d => ({ otherUpis: d.otherUpis.filter(u => u.id !== id) }))
export const makeUpiDefault = (id: string) => patchUpi(d => ({
  upiId: id, upiBank: d.otherUpis.find(u => u.id === id)?.bank,
  otherUpis: [{ id: d.upiId, bank: d.upiBank }, ...d.otherUpis.filter(u => u.id !== id)],
}))

export function openSettingsAt(tab: SettingsTab, subview: SettingsSubview = null) {
  state = { ...state, tab, subview }
  emit()
}

// Help & support is its own page: remember where it was opened, so Back returns there
let cameFrom: Route = 'home'
export const helpFrom = () => cameFrom
export function openHelp(from: Route, go: (r: Route) => void) {
  if (from !== 'help') cameFrom = from
  go('help')
}

export function setSettingsTab(tab: SettingsTab) {
  state = { ...state, tab, subview: null }
  emit()
}

export function setSettingsSubview(subview: SettingsSubview) {
  state = { ...state, subview }
  emit()
}

export function computeInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return 'SD'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

export function useSettingsState() {
  return useSyncExternalStore(
    f => { subs.add(f); return () => { subs.delete(f) } },
    () => state,
  )
}
