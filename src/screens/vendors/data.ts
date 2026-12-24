// Vendors & Purchase Orders data & formatting helpers (Figma section 5750:148296).
import type { Extras } from '../newbill/checkout/extras'
export { VENDOR_ICONS as VIMG } from '../../components/ui/icons'

export type VendorProduct = {
  id: string
  name: string
  unit: string
  unitPlural: string
  price: number
  stock: number
  lowThreshold: number
  reorderQty: number
  lastBoughtNote: string
  /** chosen by the shopkeeper, not bought here yet */
  linked?: boolean
  /** stock is kept per variant, so it comes in through Add stock and not a purchase order */
  hasVariants?: boolean
  /** its price was typed in for this vendor, so it no longer follows the product's */
  ownPrice?: boolean
  /** when it was last bought here in this session (ms) */
  boughtAt?: number
}

export type PurchaseOrderItem = {
  productId: string
  name: string
  orderedQty: number
  receivedQty?: number
  stockLeftNote: string
  unit: string
  unitPlural: string
  price: number
}

export type PurchaseOrder = Extras & {
  id: string
  vendorId: string
  vendorName: string
  status: 'pending' | 'received'
  amount: number
  orderedAmount: number
  createdAt: string
  shortDate: string
  expectedDelivery: string
  dueShort: string
  dueBadge: string
  paid: boolean
  note?: string
  items: PurchaseOrderItem[]
  receivedAt?: string
}

export type Vendor = {
  id: string
  name: string
  area: string
  city: string
  phone: string
  since: string
  gstin?: string
  productsCount: number
  lastBought: string
  lowStockCount: number
  bought30Days: number
  timesBought30Days: number
  lastPurchaseSummary: string
  products: VendorProduct[]
  purchaseOrders: PurchaseOrder[]
}

export const inr = (n: number) => '₹' + Math.round(n).toLocaleString('en-IN')

export const formatUnit = (qty: number, unit: string, plural: string) =>
  qty === 1 ? unit : plural

export const INITIAL_VENDORS: Vendor[] = [
  {
    id: 'v-kolkata-mithai',
    name: 'Kolkata Mithai Wholesale',
    area: 'Burrabazar',
    city: 'Kolkata',
    phone: '+91 98744 30112',
    since: 'Aug 2026',
    gstin: '19ABCPS1234K1Z5',
    productsCount: 9,
    lastBought: '26 Nov, 2026',
    lowStockCount: 2,
    bought30Days: 18400,
    timesBought30Days: 4,
    lastPurchaseSummary: '26 Nov · ₹7,800',
    products: [
      {
        id: 'vp-kaju',
        name: 'Kaju Katli - Premium',
        unit: 'kg',
        unitPlural: 'kg',
        price: 780,
        stock: 2,
        lowThreshold: 5,
        reorderQty: 5,
        lastBoughtNote: 'Last bought at ₹780 / kg · 26 Nov',
      },
      {
        id: 'vp-rasgulla',
        name: 'Rasgulla - 1 kg Tin',
        unit: 'tin',
        unitPlural: 'tins',
        price: 140,
        stock: 3,
        lowThreshold: 5,
        reorderQty: 10,
        lastBoughtNote: 'Last bought at ₹140 / tin · 26 Nov',
      },
      {
        id: 'vp-soan',
        name: 'Soan Papdi - 500 g',
        unit: 'pc',
        unitPlural: 'pcs',
        price: 85,
        stock: 40,
        lowThreshold: 10,
        reorderQty: 20,
        lastBoughtNote: 'Last bought at ₹85 / pc · 12 Nov',
      },
      {
        id: 'vp-kalakand',
        name: 'Kalakand - 250 g Box',
        unit: 'box',
        unitPlural: 'boxes',
        price: 120,
        stock: 18,
        lowThreshold: 6,
        reorderQty: 12,
        lastBoughtNote: 'Last bought at ₹120 / box · 12 Nov',
      },
      {
        id: 'vp-gulab',
        name: 'Gulab Jamun - 1 kg Tin',
        unit: 'tin',
        unitPlural: 'tins',
        price: 155,
        stock: 22,
        lowThreshold: 6,
        reorderQty: 10,
        lastBoughtNote: 'Last bought at ₹155 / tin · 10 Nov',
      },
      {
        id: 'vp-sandesh',
        name: 'Sandesh - 500 g Box',
        unit: 'box',
        unitPlural: 'boxes',
        price: 240,
        stock: 14,
        lowThreshold: 5,
        reorderQty: 8,
        lastBoughtNote: 'Last bought at ₹240 / box · 8 Nov',
      },
      {
        id: 'vp-laddu',
        name: 'Motichoor Laddu - 1 kg',
        unit: 'kg',
        unitPlural: 'kg',
        price: 310,
        stock: 12,
        lowThreshold: 4,
        reorderQty: 6,
        lastBoughtNote: 'Last bought at ₹310 / kg · 6 Nov',
      },
      {
        id: 'vp-chamcham',
        name: 'Chamcham - 500 g Box',
        unit: 'box',
        unitPlural: 'boxes',
        price: 190,
        stock: 16,
        lowThreshold: 5,
        reorderQty: 10,
        lastBoughtNote: 'Last bought at ₹190 / box · 4 Nov',
      },
      {
        id: 'vp-doi',
        name: 'Misti Doi - 400 g Cup',
        unit: 'cup',
        unitPlural: 'cups',
        price: 65,
        stock: 30,
        lowThreshold: 8,
        reorderQty: 15,
        lastBoughtNote: 'Last bought at ₹65 / cup · 2 Nov',
      },
    ],
    purchaseOrders: [
      {
        id: 'PO-1026',
        vendorId: 'v-kolkata-mithai',
        vendorName: 'Kolkata Mithai Wholesale',
        status: 'pending',
        amount: 5300,
        orderedAmount: 5300,
        createdAt: '30 Nov, 6:15 PM',
        shortDate: '30 Nov',
        expectedDelivery: 'Tomorrow, 1 Dec',
        dueShort: 'due 1 Dec',
        dueBadge: 'Due tomorrow, 1 Dec',
        paid: false,
        items: [
          {
            productId: 'vp-kaju',
            name: 'Kaju Katli - Premium',
            orderedQty: 5,
            stockLeftNote: 'Low · 2 kg left',
            unit: 'kg',
            unitPlural: 'kg',
            price: 780,
          },
          {
            productId: 'vp-rasgulla',
            name: 'Rasgulla - 1 kg Tin',
            orderedQty: 10,
            stockLeftNote: 'Low · 3 tins left',
            unit: 'tin',
            unitPlural: 'tins',
            price: 140,
          },
        ],
      },
      {
        id: 'PO-1023',
        vendorId: 'v-kolkata-mithai',
        vendorName: 'Kolkata Mithai Wholesale',
        status: 'received',
        amount: 7800,
        orderedAmount: 7800,
        createdAt: '26 Nov, 11:20 AM',
        shortDate: '26 Nov',
        expectedDelivery: '26 Nov',
        dueShort: '26 Nov',
        dueBadge: 'Received 26 Nov',
        paid: true,
        receivedAt: '26 Nov, 2:10 PM',
        items: [
          {
            productId: 'vp-kaju',
            name: 'Kaju Katli - Premium',
            orderedQty: 10,
            receivedQty: 10,
            stockLeftNote: 'In stock',
            unit: 'kg',
            unitPlural: 'kg',
            price: 780,
          },
        ],
      },
      {
        id: 'PO-1019',
        vendorId: 'v-kolkata-mithai',
        vendorName: 'Kolkata Mithai Wholesale',
        status: 'received',
        amount: 6400,
        orderedAmount: 6400,
        createdAt: '12 Nov, 4:05 PM',
        shortDate: '12 Nov',
        expectedDelivery: '13 Nov',
        dueShort: '13 Nov',
        dueBadge: 'Received 13 Nov',
        paid: true,
        receivedAt: '13 Nov, 10:30 AM',
        items: [
          {
            productId: 'vp-soan',
            name: 'Soan Papdi - 500 g',
            orderedQty: 40,
            receivedQty: 40,
            stockLeftNote: 'In stock',
            unit: 'pc',
            unitPlural: 'pcs',
            price: 85,
          },
          {
            productId: 'vp-kalakand',
            name: 'Kalakand - 250 g Box',
            orderedQty: 25,
            receivedQty: 25,
            stockLeftNote: 'In stock',
            unit: 'box',
            unitPlural: 'boxes',
            price: 120,
          },
        ],
      },
      {
        id: 'PO-1014',
        vendorId: 'v-kolkata-mithai',
        vendorName: 'Kolkata Mithai Wholesale',
        status: 'received',
        amount: 4200,
        orderedAmount: 4200,
        createdAt: '2 Nov, 10:40 AM',
        shortDate: '2 Nov',
        expectedDelivery: '2 Nov',
        dueShort: '2 Nov',
        dueBadge: 'Received 2 Nov',
        paid: true,
        receivedAt: '2 Nov, 5:00 PM',
        items: [
          {
            productId: 'vp-gulab',
            name: 'Gulab Jamun - 1 kg Tin',
            orderedQty: 20,
            receivedQty: 20,
            stockLeftNote: 'In stock',
            unit: 'tin',
            unitPlural: 'tins',
            price: 155,
          },
        ],
      },
    ],
  },
  {
    id: 'v-sharma',
    name: 'Sharma Distributors',
    area: 'Howrah',
    city: 'Kolkata',
    phone: '+91 98300 12345',
    since: 'Jun 2026',
    gstin: '19AABCS4412M1Z8',
    productsCount: 14,
    lastBought: '22 Nov, 2026',
    lowStockCount: 1,
    bought30Days: 12600,
    timesBought30Days: 3,
    lastPurchaseSummary: '22 Nov · ₹4,900',
    products: [
      {
        id: 'vp-besan',
        name: 'Tata Sampann Besan - 1 kg',
        unit: 'pack',
        unitPlural: 'packs',
        price: 112,
        stock: 4,
        lowThreshold: 8,
        reorderQty: 20,
        lastBoughtNote: 'Last bought at ₹112 / pack · 22 Nov',
      },
      {
        id: 'vp-oil',
        name: 'Fortune Sunlite Oil - 1 L',
        unit: 'pouch',
        unitPlural: 'pouches',
        price: 138,
        stock: 36,
        lowThreshold: 12,
        reorderQty: 24,
        lastBoughtNote: 'Last bought at ₹138 / pouch · 22 Nov',
      },
      {
        id: 'vp-rice',
        name: 'India Gate Basmati - 5 kg',
        unit: 'bag',
        unitPlural: 'bags',
        price: 540,
        stock: 15,
        lowThreshold: 5,
        reorderQty: 10,
        lastBoughtNote: 'Last bought at ₹540 / bag · 14 Nov',
      },
    ],
    purchaseOrders: [
      {
        id: 'PO-1021',
        vendorId: 'v-sharma',
        vendorName: 'Sharma Distributors',
        status: 'received',
        amount: 4900,
        orderedAmount: 4900,
        createdAt: '22 Nov, 1:15 PM',
        shortDate: '22 Nov',
        expectedDelivery: '22 Nov',
        dueShort: '22 Nov',
        dueBadge: 'Received 22 Nov',
        paid: true,
        receivedAt: '22 Nov, 5:45 PM',
        items: [
          {
            productId: 'vp-oil',
            name: 'Fortune Sunlite Oil - 1 L',
            orderedQty: 20,
            receivedQty: 20,
            stockLeftNote: 'In stock',
            unit: 'pouch',
            unitPlural: 'pouches',
            price: 138,
          },
        ],
      },
    ],
  },
  {
    id: 'v-fresh-farm',
    name: 'Fresh Farm Vegetables',
    area: 'Koley Market',
    city: 'Kolkata',
    phone: '+91 70032 66511',
    since: 'Sep 2026',
    productsCount: 17,
    lastBought: 'Today',
    lowStockCount: 0,
    bought30Days: 9850,
    timesBought30Days: 8,
    lastPurchaseSummary: 'Today · ₹1,450',
    products: [
      {
        id: 'vp-tomato',
        name: 'Desi Tomatoes - Grade A',
        unit: 'kg',
        unitPlural: 'kg',
        price: 38,
        stock: 28,
        lowThreshold: 10,
        reorderQty: 20,
        lastBoughtNote: 'Last bought at ₹38 / kg · Today',
      },
      {
        id: 'vp-onion',
        name: 'Nasik Red Onions',
        unit: 'kg',
        unitPlural: 'kg',
        price: 42,
        stock: 45,
        lowThreshold: 15,
        reorderQty: 30,
        lastBoughtNote: 'Last bought at ₹42 / kg · Today',
      },
    ],
    purchaseOrders: [],
  },
  {
    id: 'v-mother-dairy',
    name: 'Mother Dairy Point',
    area: 'Gariahat',
    city: 'Kolkata',
    phone: '+91 90070 51234',
    since: 'Jul 2026',
    gstin: '19AAACM8812F1Z2',
    productsCount: 4,
    lastBought: '29 Nov, 2026',
    lowStockCount: 0,
    bought30Days: 6200,
    timesBought30Days: 6,
    lastPurchaseSummary: '29 Nov · ₹1,100',
    products: [
      {
        id: 'vp-milk',
        name: 'Full Cream Milk - 1 L',
        unit: 'pack',
        unitPlural: 'packs',
        price: 62,
        stock: 24,
        lowThreshold: 8,
        reorderQty: 20,
        lastBoughtNote: 'Last bought at ₹62 / pack · 29 Nov',
      },
      {
        id: 'vp-curd',
        name: 'Classic Dahi - 400 g',
        unit: 'cup',
        unitPlural: 'cups',
        price: 44,
        stock: 16,
        lowThreshold: 6,
        reorderQty: 15,
        lastBoughtNote: 'Last bought at ₹44 / cup · 29 Nov',
      },
    ],
    purchaseOrders: [],
  },
  {
    id: 'v-amul-dairy',
    name: 'Amul Dairy Agency',
    area: 'Salt Lake',
    city: 'Kolkata',
    phone: '+91 90510 44321',
    since: 'Aug 2026',
    gstin: '19AAACA7521N1Z9',
    productsCount: 6,
    lastBought: '28 Nov, 2026',
    lowStockCount: 0,
    bought30Days: 4480,
    timesBought30Days: 3,
    lastPurchaseSummary: '28 Nov · ₹1,620',
    products: [
      {
        id: 'vp-butter',
        name: 'Amul Butter - 100 g',
        unit: 'pc',
        unitPlural: 'pcs',
        price: 52,
        stock: 32,
        lowThreshold: 10,
        reorderQty: 20,
        lastBoughtNote: 'Last bought at ₹52 / pc · 28 Nov',
      },
      {
        id: 'vp-cheese',
        name: 'Amul Cheese Block - 200 g',
        unit: 'pack',
        unitPlural: 'packs',
        price: 118,
        stock: 14,
        lowThreshold: 5,
        reorderQty: 10,
        lastBoughtNote: 'Last bought at ₹118 / pack · 28 Nov',
      },
    ],
    purchaseOrders: [],
  },
  {
    id: 'v-gupta-wholesale',
    name: 'Gupta Wholesale',
    area: 'Posta Bazar',
    city: 'Kolkata',
    phone: '+91 98744 20981',
    since: 'Oct 2026',
    productsCount: 3,
    lastBought: '12 Nov, 2026',
    lowStockCount: 0,
    bought30Days: 2150,
    timesBought30Days: 1,
    lastPurchaseSummary: '12 Nov · ₹2,150',
    products: [
      {
        id: 'vp-boxes',
        name: 'Sweet Packaging Boxes - 500 g',
        unit: 'bundle',
        unitPlural: 'bundles',
        price: 340,
        stock: 10,
        lowThreshold: 3,
        reorderQty: 5,
        lastBoughtNote: 'Last bought at ₹340 / bundle · 12 Nov',
      },
    ],
    purchaseOrders: [],
  },
]
