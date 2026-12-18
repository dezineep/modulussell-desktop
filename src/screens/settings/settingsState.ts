// Shared reactive state for Store Profile / Settings (Figma section 3465:62431),
// Label Designer (18e-18e12), Practice Shop toggle, Profile Editor (15e), and Learn Tutorials (18h/18h2).
import { useSyncExternalStore } from 'react'

export type SettingsTab = 'store-info' | 'team' | 'payments' | 'settings'
export type SettingsSubview =
  | null
  | 'address'
  | 'business-docs'
  | 'print-bill'
  | 'barcode'
  | 'label-design'
  | 'printers'
  | 'order-settings'
  | 'notifications'
  | 'help-support'

export type TeamRole = 'Owner' | 'Manager' | 'Employee' | 'Delivery Partner'

export type TeamMember = {
  id: string
  name: string
  phone: string
  role: TeamRole
  joined: string
  active: boolean
}

export type CertDoc = {
  id: 'gst' | 'trade'
  title: string
  fileName: string
  size: string
}

export type PrinterItem = {
  id: string
  name: string
  connection: 'USB' | 'Wi-Fi' | 'Bluetooth'
  paper: string
  isDefault: boolean
  online: boolean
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

export const DEFAULT_MANAGER_PERMS: ManagerPermissions = {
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

export type SettingsState = {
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
    tagline: string
    upiId: string
    contactPhone: string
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

const INITIAL_MEMBERS: TeamMember[] = [
  { id: 'm1', name: 'Souradeep Debnath', phone: '+91 98765 43210', role: 'Owner', joined: 'May 2024', active: true },
  { id: 'm2', name: 'Anirban Nandy', phone: '+91 98301 44120', role: 'Manager', joined: 'Aug 2024', active: true },
  { id: 'm3', name: 'Koushik Saha', phone: '+91 90512 77890', role: 'Manager', joined: 'Nov 2024', active: true },
  { id: 'm4', name: 'Rohan Tewari', phone: '+91 81002 33114', role: 'Employee', joined: 'Jan 2025', active: true },
  { id: 'm5', name: 'Megha Karmakar', phone: '+91 94321 55678', role: 'Employee', joined: 'Feb 2025', active: true },
  { id: 'm6', name: 'Tania Naskar', phone: '+91 98364 11229', role: 'Employee', joined: 'Feb 2025', active: true },
  { id: 'm7', name: 'Arjun Ghosh', phone: '+91 97482 60190', role: 'Employee', joined: 'Mar 2025', active: true },
  { id: 'm8', name: 'Suman Mondal', phone: '+91 89811 22450', role: 'Employee', joined: 'Apr 2025', active: true },
  { id: 'm9', name: 'Neha Roy', phone: '+91 96740 88210', role: 'Employee', joined: 'May 2025', active: true },
  { id: 'm10', name: 'Bikram Pal', phone: '+91 91632 45901', role: 'Employee', joined: 'Jun 2025', active: true },
  { id: 'm11', name: 'Yash Mal', phone: '+91 82401 77654', role: 'Delivery Partner', joined: 'Jul 2025', active: true },
  { id: 'm12', name: 'Subhajit Yadav', phone: '+91 98744 21098', role: 'Delivery Partner', joined: 'Aug 2025', active: true },
  { id: 'm13', name: 'Jitendra Sheikh', phone: '+91 93310 66543', role: 'Delivery Partner', joined: 'Sep 2025', active: true },
  { id: 'm14', name: 'Imran Khan', phone: '+91 90076 34122', role: 'Delivery Partner', joined: 'Oct 2025', active: true },
  { id: 'm15', name: 'Raju Pramanik', phone: '+91 86970 11902', role: 'Delivery Partner', joined: 'Nov 2025', active: true },
]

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
    tagline: 'Fresh groceries, daily essentials & quick local delivery',
    upiId: 'costalcatchblr@oksbi',
    contactPhone: '+91 78454 12456',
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
  members: INITIAL_MEMBERS,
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

export function getSettingsState() {
  return state
}

export function patchSettings(fn: (prev: SettingsState) => SettingsState) {
  state = fn(state)
  emit()
}

export function openSettingsAt(tab: SettingsTab, subview: SettingsSubview = null) {
  state = { ...state, tab, subview }
  emit()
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
