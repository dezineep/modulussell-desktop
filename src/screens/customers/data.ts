// Customers (Figma section 3465:62427 · 18 list, 18b–18d customer details pop-up).
export const TOTAL_CUSTOMERS = 750

export const IMG = {
  add: '/figma/cust-add.svg',
  sort: '/figma/06f78f89-dde9-48c1-ab78-a20b56677a8e.svg',
  avA: '/figma/cust-av-a.svg',
  avB: '/figma/cust-av-b.svg',
  avBiz: '/figma/cust-av-biz.svg',
  individual: '/figma/cust-individual.svg',
  business: '/figma/cust-business.svg',
  potential: '/figma/cust-potential.svg',
  call: '/figma/cust-call.svg',
  down: '/figma/cust-down.svg',
  dash: '/figma/cust-dash.svg',
  periodDown: '/figma/7905ddf2-c59d-427c-9c6e-8eedd8e72f12.svg',
  trend: '/figma/cust-trend.svg',
  search: '/figma/2e340f88-8813-453e-b86e-75a831310b2f.svg',
  mic: '/figma/cust-mic.svg',
  filter: '/figma/cust-filter.svg',
  paid: '/figma/cust-paid.svg',
  pending: '/figma/cust-pending.svg',
}

export type CustomerType = 'Individual' | 'Business'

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
  online?: boolean
  address: string
  gst?: string
  pan?: string
  /** Insights */
  aov: string
  every: number
}

const ADDR = 'No. 24, 15th Cross, JP Nagar 6th Phase, Bangalore, Karnataka, 560078'
const biz = { gst: '29ABCDE1234F2Z5', pan: 'AACPD4114R' }

export const CUSTOMERS: Customer[] = [
  { id: 'c1', name: 'Preeti Nath', phone: '+91 98765 11024', type: 'Individual', lastOrder: '21 Nov, 2026', orders: 100, purchased: 45000, avatar: IMG.avA, address: ADDR, aov: '₹750–1,500', every: 9 },
  { id: 'c2', name: 'Aarav Bhatia', phone: '+91 98450 22113', type: 'Individual', lastOrder: '2 Jul, 2026', orders: 20, purchased: 18400, avatar: IMG.avB, inactive: true, address: 'Flat 3B, Lake View Apartments, Salt Lake Sector II, Kolkata, 700091', aov: '₹600–1,200', every: 21 },
  { id: 'c3', name: 'Martiyala Retail Store', phone: '+91 99001 45632', type: 'Business', lastOrder: '20 Nov, 2026', orders: 64, purchased: 284000, avatar: IMG.avBiz, online: true, address: 'Shop 12, Market Road, Chanditala, Hooghly, West Bengal, 712702', ...biz, aov: '₹3,500–5,000', every: 5 },
  { id: 'c4', name: 'Aarav Bharjatiya', phone: '+91 98861 77210', type: 'Individual', lastOrder: '18 Nov, 2026', orders: 10, purchased: 6200, avatar: IMG.avB, online: true, address: ADDR, aov: '₹500–700', every: 14 },
  { id: 'c5', name: 'Gupta Traders', phone: '+91 98300 55421', type: 'Business', lastOrder: '21 Nov, 2026', orders: 142, purchased: 512800, avatar: IMG.avBiz, address: '45, Burrabazar Main Road, Kolkata, West Bengal, 700007', gst: '19AAKFG2231M1Z8', pan: 'AAKFG2231M', aov: '₹3,000–4,500', every: 3 },
  { id: 'c6', name: 'Anita Singh', phone: '+91 97480 33190', type: 'Individual', lastOrder: '19 Nov, 2026', orders: 36, purchased: 24650, avatar: IMG.avA, online: true, address: ADDR, aov: '₹550–900', every: 8 },
  { id: 'c7', name: 'Sharma & Sons', phone: '+91 90510 88764', type: 'Business', lastOrder: '21 Nov, 2026', orders: 88, purchased: 340000, avatar: IMG.avBiz, address: '7, Station Road, Serampore, Hooghly, West Bengal, 712201', gst: '19AAHFS7781Q1Z2', pan: 'AAHFS7781Q', aov: '₹3,200–4,200', every: 4 },
  { id: 'c8', name: 'Rahul Kumar', phone: '+91 98450 12345', type: 'Individual', lastOrder: '11 Nov, 2026', orders: 12, purchased: 9840, avatar: IMG.avB, address: ADDR, aov: '₹700–900', every: 18 },
  { id: 'c9', name: 'Meera Joshi', phone: '+91 99330 41877', type: 'Individual', lastOrder: '28 Aug, 2026', orders: 6, purchased: 3120, avatar: IMG.avA, inactive: true, address: ADDR, aov: '₹400–600', every: 30 },
]

/** 18c · recent orders of the open customer (Figma rows #1245 … #451). */
export type CustomerOrder = { id: string; items: string; note?: string; date: string; status: 'Paid' | 'Pending'; amount: number }

export const CUSTOMER_ORDERS: CustomerOrder[] = [
  { id: '#1245', items: '2× Parle G Biscuits, 1× GoodDay +3 more', date: '1:30 PM · 15 Jun, 2025', status: 'Paid', amount: 2200 },
  { id: '#1030', items: '2× Parle G Biscuits, 1× GoodDay +3 more', note: '10% off applied', date: '1:30 PM · 15 Jun, 2025', status: 'Paid', amount: 2200 },
  { id: '#875', items: '1× Cadbury Dairy Milk, 3× Oreo Cookies +2 more', date: '2:00 PM · 15 Jun, 2025', status: 'Pending', amount: 1500 },
  { id: '#658', items: '5× Lays Chips, 4× Thums Up +1 more', date: '2:30 PM · 8 Jun, 2025', status: 'Paid', amount: 1000 },
  { id: '#451', items: '3× Maggi Noodles, 2× Pepsi +2 more', note: '560 coins applied', date: '3:00 PM · 8 Jun, 2025', status: 'Paid', amount: 800 },
]

export const inr = (n: number) => `₹${n.toLocaleString('en-IN')}`
export const firstName = (n: string) => n.split(' ')[0]
