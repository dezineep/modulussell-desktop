// Mock top products for Reports. Replace TOP_PRODUCTS with GET /reports/top-products.
export const TOP_PRODUCTS = [
  { img: '/figma/rep-p-milk.png', name: 'Amul Taaza Milk', value: '₹58,960', pct: 92.3, note: '1,240 sold' },
  { img: '/figma/rep-p-pomfret.png', name: 'Fresh Silver Pomfret', value: '₹54,600', pct: 84.8, note: '84 kg' },
  { img: '/figma/rep-p-atta.png', name: 'Aashirvaad Atta', value: '₹46,200', pct: 72, note: '160 sold' },
  { img: '/figma/rep-p-rice.png', name: 'India Gate Basmati', value: '₹38,400', pct: 60, note: '120 sold' },
]

/** GET /reports/counter-vs-buy?range=7d: orders a day, counter bills vs BUY online orders */
export const COUNTER_VS_BUY = {
  changePct: 9,
  days: [
    { day: 'Mon', counter: 35, buy: 12 }, { day: 'Tue', counter: 45, buy: 14 }, { day: 'Wed', counter: 33, buy: 11 },
    { day: 'Thu', counter: 42, buy: 16 }, { day: 'Fri', counter: 48, buy: 18 }, { day: 'Sat', counter: 61, buy: 26 },
    { day: 'Sun', counter: 38, buy: 13 },
  ],
}

/** GET /reports/alerts */
export const STORE_ALERTS = [
  { tone: 'success', title: '12 BUY orders today', note: '₹9,680 from your online store · 2 to confirm', to: 'orders' },
  { tone: 'warning', title: '3 products below reorder level', note: 'Amul Butter, Basmati Rice +1', to: 'products' },
  { tone: 'warning', title: '₹9,360 COD to collect', note: 'Yadhu, Suresh, Manoj · confirm handover', to: 'delivery' },
  { tone: 'brand', title: 'GST return due 11 Dec', note: '₹22,680 · GSTR-1 ready to export', to: 'reports' },
] as const

/** GET /reports/products/summary */
export const PRODUCT_KPIS = { unitsSold: 3420, unitsChangePct: 8, productsSold: 186, productsTotal: 248, lowStock: 3, outOfStock: 2 }

/** GET /reports/sales-by-category: share is % of sales */
export const CATEGORY_SALES = {
  total: 384220, vsLastMonthPct: 12, lastMonth: 'October',
  rows: [{ name: 'Dairy', share: 48 }, { name: 'Grocery & staples', share: 22 }, { name: 'Fish & meat', share: 13 }, { name: 'Snacks', share: 8 }, { name: 'Others', share: 5 }],
}

export type StockStatus = 'In stock' | 'Low stock' | 'Out of stock'
/** GET /reports/product-performance */
export const PRODUCT_PERFORMANCE: { name: string; category: string; sold: string; sales: number; left: string; status: StockStatus }[] = [
  { name: 'Amul Taaza Milk · 1 L', category: 'Dairy', sold: '1,240', sales: 58960, left: '54', status: 'In stock' },
  { name: 'Fresh Silver Pomfret · 1 kg', category: 'Fish & meat', sold: '84 kg', sales: 54600, left: '12 kg', status: 'In stock' },
  { name: 'Aashirvaad Atta · 5 kg', category: 'Grocery & staples', sold: '160', sales: 46200, left: '8', status: 'Low stock' },
  { name: 'India Gate Basmati · 1 kg', category: 'Grocery & staples', sold: '120', sales: 38400, left: '6', status: 'Low stock' },
  { name: 'Amul Butter · 500 g', category: 'Dairy', sold: '96', sales: 26880, left: '0', status: 'Out of stock' },
  { name: 'Amul Masti Dahi · 400 g', category: 'Dairy', sold: '210', sales: 18900, left: '22', status: 'In stock' },
  { name: 'Lay’s Classic · 52 g', category: 'Snacks', sold: '340', sales: 6800, left: '0', status: 'Out of stock' },
]

/** GET /reports/profit: Profit tab (the Home profit card reads the same response, see home/data.ts PROFIT) */
export const PROFIT_MONTH = {
  sales: 2737316, costs: 2634484, monthEndEstimate: 350487,
  /** shop cost a day, by kind */
  cost: { Salary: 3361, Rent: 2478, Electricity: 483, Other: 838 },
  usual: { sales: 161019, goods: 142552 },
  goals: [360000, 450000, 550000, 725000],
  rankNote: 'Among grocery shops · You are a top seller. Keep it up!', rankUpdated: '16 Dec 2026',
}
