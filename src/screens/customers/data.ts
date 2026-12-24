// Customers (Figma section 3465:62427 · 18 list, 18a add customer, 18b–18e customer details, 18f record payment, 18g credit settings).
import type { CreditConfig } from '../../components/ui/CreditSettingsFields'


export const IMG = {
  add: '/figma/cust-add.svg',
  avA: '/figma/cust-av-a.svg',
  avB: '/figma/cust-av-b.svg',
  avBiz: '/figma/cust-av-biz.svg',
  individual: '/figma/cust-individual.svg',
  business: '/figma/cust-business.svg',
  potential: '/figma/cust-potential.svg',
  call: '/figma/cust-call.svg',
  pin: '/figma/a42be9bd-5ef8-44a2-9455-aafcc73b8972.svg',
  whatsapp: '/figma/st-8f22751092ffe79c.svg',
  rupeeAdd: '/figma/nb-rupee-add.svg',
  plus: '/figma/cust-plus.svg',
  remove: '/figma/cust-remove.svg',
  cash: '/figma/a668100f-114a-4ee6-8c2c-ac3d7dc1a986.svg',
  upi: '/figma/1506f2cf-3c57-4b9d-bd78-accb5829e2a8.svg',
  card: '/figma/824cdcb2-fb66-4172-8b8e-f9f396b83f1e.svg',
  down: '/figma/cust-down.svg',
  dash: '/figma/cust-dash.svg',
  trend: '/figma/cust-trend.svg',
  search: '/figma/2e340f88-8813-453e-b86e-75a831310b2f.svg',
  mic: '/figma/cust-mic.svg',
  filter: '/figma/cust-filter.svg',
  paid: '/figma/cust-paid.svg',
  pending: '/figma/cust-pending.svg',
}

export type CustomerType = 'Individual' | 'Business'

export type DuesEntry = {
  id: string
  date: string
  time: string
  title: string
  sub: string
  status?: { label: string; tone: 'amber' | 'red' | 'green' }
  billAmount?: number
  unpaidAmount?: number
  paidAmount?: number
  balanceAfter: number
}

export type BuysOn = 'BUY' | 'Offline'

export type Customer = {
  id: string
  name: string
  phone: string
  type: CustomerType
  lastOrder: string
  orders: number
  purchased: number
  /** list glyph (Figma uses two person glyphs + a store glyph) */
  avatar: string
  inactive?: boolean
  /** where they buy from: the BUY store, the shop itself, or both; empty until the first order */
  buysOn: BuysOn[]
  /** Credit due (sold on credit, unpaid). overdue = past the settle day. */
  due?: { amount: number; note: string; overdue?: boolean }
  address: string
  gst?: string
  pan?: string
  notes?: string
  credit?: CreditConfig
  duesLedger?: DuesEntry[]
  /** Insights */
  aov: string
  every: number
}

const ADDR = 'No. 24, 15th Cross, JP Nagar 6th Phase, Bangalore, Karnataka, 560078'
const biz = { gst: '29ABCDE1234F2Z5', pan: 'AACPD4114R' }

const PREETI_LEDGER: DuesEntry[] = [
  {
    id: 'd1',
    date: '14 Dec, 2026',
    time: '7:10 PM',
    title: 'Bill #21126601268 on credit',
    sub: '3× Amul Butter, 2× Tata Salt +2 more',
    status: { label: 'Due 5 Jan', tone: 'amber' },
    billAmount: 1450,
    unpaidAmount: 1450,
    balanceAfter: 3450,
  },
  {
    id: 'd2',
    date: '2 Dec, 2026',
    time: '11:20 AM',
    title: 'Payment received',
    sub: 'Cash · recorded by Souradeep',
    paidAmount: 1000,
    balanceAfter: 2000,
  },
  {
    id: 'd3',
    date: '22 Nov, 2026',
    time: '6:45 PM',
    title: 'Bill #21126601252 on credit',
    sub: '5× Maggi Noodles, 2× Pepsi +3 more',
    status: { label: 'Overdue 12 days', tone: 'red' },
    billAmount: 2000,
    unpaidAmount: 2000,
    balanceAfter: 3000,
  },
  {
    id: 'd4',
    date: '18 Nov, 2026',
    time: '8:05 PM',
    title: 'Bill #21126601230 on credit',
    sub: '2× Parle G Biscuits, 1× GoodDay +1 more',
    status: { label: 'Paid', tone: 'green' },
    billAmount: 1000,
    unpaidAmount: 0,
    balanceAfter: 1000,
  },
]

const defaultCredit = (enabled: boolean, limit: number | null = 5000): CreditConfig => ({
  enabled,
  limit,
  settleDay: 5,
  whatsappReminder: true,
})

export const CUSTOMERS: Customer[] = [
  {
    id: 'c0',
    name: 'Abhradeep Debnath',
    phone: '+91 85090 85674',
    type: 'Individual',
    buysOn: [],
    lastOrder: 'Just added',
    orders: 0,
    purchased: 0,
    avatar: IMG.avA,
    address: 'Address not added yet',
    credit: defaultCredit(false),
    duesLedger: [],
    aov: '—',
    every: 0,
  },
  {
    id: 'c1',
    due: { amount: 3450, note: 'Overdue 12 days', overdue: true },
    name: 'Preeti Nath',
    phone: '+91 98765 11024',
    type: 'Individual',
    buysOn: ['BUY', 'Offline'],
    lastOrder: '21 Nov, 2026',
    orders: 100,
    purchased: 45000,
    avatar: IMG.avA,
    address: ADDR,
    credit: defaultCredit(true, 5000),
    duesLedger: PREETI_LEDGER,
    aov: '₹750–1,500',
    every: 9,
  },
  {
    id: 'c2',
    name: 'Aarav Bhatia',
    phone: '+91 98450 22113',
    type: 'Individual',
    buysOn: ['Offline'],
    lastOrder: '2 Jul, 2026',
    orders: 20,
    purchased: 18400,
    avatar: IMG.avB,
    inactive: true,
    address: 'Flat 3B, Lake View Apartments, Salt Lake Sector II, Kolkata, 700091',
    credit: defaultCredit(false, 5000),
    duesLedger: [],
    aov: '₹600–1,200',
    every: 21,
  },
  {
    id: 'c3',
    due: { amount: 12800, note: 'Due 5 Jan' },
    name: 'Martiyala Retail Store',
    phone: '+91 99001 45632',
    type: 'Business',
    buysOn: ['BUY', 'Offline'],
    lastOrder: '20 Nov, 2026',
    orders: 64,
    purchased: 284000,
    avatar: IMG.avBiz,
    address: 'Shop 12, Market Road, Chanditala, Hooghly, West Bengal, 712702',
    ...biz,
    credit: defaultCredit(true, 25000),
    duesLedger: [
      { id: 'm1', date: '15 Dec, 2026', time: '4:30 PM', title: 'Bill #21126601271 on credit', sub: '12× Basmati Rice 5kg, 6× Sunflower Oil +4 more', status: { label: 'Due 5 Jan', tone: 'amber' }, billAmount: 7800, unpaidAmount: 7800, balanceAfter: 12800 },
      { id: 'm2', date: '1 Dec, 2026', time: '12:15 PM', title: 'Payment received', sub: 'UPI · recorded by Souradeep', paidAmount: 5000, balanceAfter: 5000 },
      { id: 'm3', date: '24 Nov, 2026', time: '6:00 PM', title: 'Bill #21126601249 on credit', sub: '10× Whole Wheat Atta 10kg', status: { label: 'Due 5 Jan', tone: 'amber' }, billAmount: 10000, unpaidAmount: 5000, balanceAfter: 10000 },
    ],
    aov: '₹3,500–5,000',
    every: 5,
  },
  {
    id: 'c4',
    name: 'Aarav Bharjatiya',
    phone: '+91 98861 77210',
    type: 'Individual',
    buysOn: ['BUY'],
    lastOrder: '18 Nov, 2026',
    orders: 10,
    purchased: 6200,
    avatar: IMG.avB,
    address: ADDR,
    credit: defaultCredit(false, 2000),
    duesLedger: [],
    aov: '₹500–700',
    every: 14,
  },
  {
    id: 'c5',
    due: { amount: 8200, note: 'Overdue 3 days', overdue: true },
    name: 'Gupta Traders',
    phone: '+91 98300 55421',
    type: 'Business',
    buysOn: ['Offline'],
    lastOrder: '21 Nov, 2026',
    orders: 142,
    purchased: 512800,
    avatar: IMG.avBiz,
    address: '45, Burrabazar Main Road, Kolkata, West Bengal, 700007',
    gst: '19AAKFG2231M1Z8',
    pan: 'AAKFG2231M',
    credit: defaultCredit(true, 15000),
    duesLedger: [
      { id: 'g1', date: '10 Dec, 2026', time: '2:15 PM', title: 'Bill #21126601261 on credit', sub: '8× Garam Masala Pack, 4× Toor Dal 5kg', status: { label: 'Overdue 3 days', tone: 'red' }, billAmount: 8200, unpaidAmount: 8200, balanceAfter: 8200 },
    ],
    aov: '₹3,000–4,500',
    every: 3,
  },
  {
    id: 'c6',
    name: 'Anita Singh',
    phone: '+91 97480 33190',
    type: 'Individual',
    buysOn: ['BUY'],
    lastOrder: '19 Nov, 2026',
    orders: 36,
    purchased: 24650,
    avatar: IMG.avA,
    address: ADDR,
    credit: defaultCredit(true, 5000),
    duesLedger: [],
    aov: '₹550–900',
    every: 8,
  },
  {
    id: 'c7',
    due: { amount: 2150, note: 'Due 5 Jan' },
    name: 'Sharma & Sons',
    phone: '+91 90510 88764',
    type: 'Business',
    buysOn: ['Offline'],
    lastOrder: '21 Nov, 2026',
    orders: 88,
    purchased: 340000,
    avatar: IMG.avBiz,
    address: '7, Station Road, Serampore, Hooghly, West Bengal, 712201',
    gst: '19AAHFS7781Q1Z2',
    pan: 'AAHFS7781Q',
    credit: defaultCredit(true, 10000),
    duesLedger: [
      { id: 's1', date: '13 Dec, 2026', time: '5:20 PM', title: 'Bill #21126601265 on credit', sub: '5× Classic Cotton T-Shirt, 3× Amul Ghee', status: { label: 'Due 5 Jan', tone: 'amber' }, billAmount: 2150, unpaidAmount: 2150, balanceAfter: 2150 },
    ],
    aov: '₹3,200–4,200',
    every: 4,
  },
  {
    id: 'c8',
    name: 'Rahul Kumar',
    phone: '+91 98450 12345',
    type: 'Individual',
    buysOn: ['Offline'],
    lastOrder: '11 Nov, 2026',
    orders: 12,
    purchased: 9840,
    avatar: IMG.avB,
    address: ADDR,
    credit: defaultCredit(false, 5000),
    duesLedger: [],
    aov: '₹700–900',
    every: 18,
  },
  {
    id: 'c9',
    name: 'Meera Joshi',
    phone: '+91 99330 41877',
    type: 'Individual',
    buysOn: ['Offline'],
    lastOrder: '28 Aug, 2026',
    orders: 6,
    purchased: 3120,
    avatar: IMG.avA,
    inactive: true,
    address: ADDR,
    credit: defaultCredit(false, 2000),
    duesLedger: [],
    aov: '₹400–600',
    every: 30,
  },
]

/** 18c · recent orders of the open customer (Figma rows #21126601245 … #451). */
export type CustomerOrder = { id: string; items: string; note?: string; date: string; status: 'Paid' | 'Pending'; amount: number; channel: 'Online' | 'Offline' }

export const CUSTOMER_ORDERS: CustomerOrder[] = [
  { id: '#21126601245', items: '2× Parle G Biscuits, 1× GoodDay +3 more', date: '1:30 PM · 15 Jun, 2025', status: 'Paid', amount: 2200, channel: 'Online' },
  { id: '#21126601030', items: '2× Parle G Biscuits, 1× GoodDay +3 more', note: '10% off applied', date: '1:30 PM · 15 Jun, 2025', status: 'Paid', amount: 2200, channel: 'Offline' },
  { id: '#875', items: '1× Cadbury Dairy Milk, 3× Oreo Cookies +2 more', date: '2:00 PM · 15 Jun, 2025', status: 'Pending', amount: 1500, channel: 'Online' },
  { id: '#658', items: '5× Lays Chips, 4× Thums Up +1 more', date: '2:30 PM · 8 Jun, 2025', status: 'Paid', amount: 1000, channel: 'Offline' },
  { id: '#451', items: '3× Maggi Noodles, 2× Pepsi +2 more', note: '560 coins applied', date: '3:00 PM · 8 Jun, 2025', status: 'Paid', amount: 800, channel: 'Offline' },
]

export const inr = (n: number) => `₹${n.toLocaleString('en-IN')}`
export const firstName = (n: string) => n.split(' ')[0]
