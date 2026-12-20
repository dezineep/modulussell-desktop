// Mock numbers for Home. Each block is one API response; swap the constant for the call named beside it.
// Amounts are plain rupees (numbers); the cards format them, so the API can send raw values.

export const inr = (n: number) => '₹' + Math.round(n).toLocaleString('en-IN')

/** GET /home/attention: things the owner should act on now */
export const ATTENTION = { ordersToConfirm: 4, lowStock: 3, outForDelivery: 2, codToCollect: 1250 }

export const CHANNEL_PERIODS = ['Today', 'Last 7 days', 'This month'] as const
export type ChannelPeriod = (typeof CHANNEL_PERIODS)[number]
/** GET /home/sales-by-channel?range=…: counter (offline) vs BUY (online) takings for the picked period */
export const CHANNELS: Record<ChannelPeriod, { counter: number; buy: number }> = {
  Today: { counter: 15800, buy: 9680 },
  'Last 7 days': { counter: 104600, buy: 61240 },
  'This month': { counter: 412300, buy: 238900 },
}

/** GET /home/kpis: the four cards under the chart */
export const KPIS = {
  newOrders: 12, newOrdersChangePct: 23,
  expensesToday: 3240, expenseEntriesToday: 8,
  lowStockItems: 3,
}

/** GET /home/profit: "My profit this month" card */
export const PROFIT = {
  thisMonth: 102832, vsLastMonthPct: 9,
  shopCostPerDay: 7160, breakEvenPerDay: 62435, usualPerDay: 161019,
  soldToday: 138500,
  /** how many of 100 shops this store beats */
  rankOutOf100: 95,
}

export const TOP_RANGES = ['Today', '1 Week', '1 Month'] as const
export type TopRange = (typeof TOP_RANGES)[number]
export type TopProduct = { name: string; category: string; img: string | null; sold: number; amount: number }
/** GET /home/top-products?range=today|week|month: totals for the range + products ranked by units sold */
export const TOP_PRODUCTS: Record<TopRange, { sell: number; profit: number; returns: number; items: TopProduct[] }> = {
  Today: {
    sell: 261038.18, profit: 15852.08, returns: 0,
    items: [
      { name: 'Amul Taaza Milk 500 ml', category: 'Dairy', img: '/figma/rep-p-milk.png', sold: 225, amount: 6300 },
      { name: 'Aashirvaad Atta 5 kg', category: 'Grocery & staples', img: '/figma/rep-p-atta.png', sold: 151, amount: 35862.5 },
      { name: 'Farm Eggs · 6 pcs', category: 'Dairy', img: '/figma/prod-eggs.jpg', sold: 120, amount: 6600 },
      { name: 'Amul Butter 100 g', category: 'Dairy', img: '/figma/sub-butter.png', sold: 96, amount: 5280 },
      { name: 'India Gate Basmati 1 kg', category: 'Grocery & staples', img: '/figma/rep-p-rice.png', sold: 64, amount: 9600 },
      { name: 'Fresh Paneer 200 g', category: 'Dairy', img: '/figma/sub-paneer.png', sold: 48, amount: 4320 },
      { name: 'Brown Bread 400 g', category: 'Bakery', img: '/figma/sub-bread.png', sold: 42, amount: 2100 },
      { name: 'Fresh Silver Pomfret', category: 'Fish & meat', img: '/figma/rep-p-pomfret.png', sold: 18, amount: 11700 },
      { name: 'Tata Sampann Toor Dal 1 kg', category: 'Grocery & staples', img: null, sold: 16, amount: 2560 },
    ],
  },
  '1 Week': {
    sell: 1482540, profit: 90240, returns: 860,
    items: [
      { name: 'Amul Taaza Milk 500 ml', category: 'Dairy', img: '/figma/rep-p-milk.png', sold: 1480, amount: 41440 },
      { name: 'Aashirvaad Atta 5 kg', category: 'Grocery & staples', img: '/figma/rep-p-atta.png', sold: 910, amount: 216125 },
      { name: 'Farm Eggs · 6 pcs', category: 'Dairy', img: '/figma/prod-eggs.jpg', sold: 760, amount: 41800 },
      { name: 'Amul Butter 100 g', category: 'Dairy', img: '/figma/sub-butter.png', sold: 590, amount: 32450 },
      { name: 'India Gate Basmati 1 kg', category: 'Grocery & staples', img: '/figma/rep-p-rice.png', sold: 402, amount: 60300 },
      { name: 'Fresh Paneer 200 g', category: 'Dairy', img: '/figma/sub-paneer.png', sold: 318, amount: 28620 },
      { name: 'Brown Bread 400 g', category: 'Bakery', img: '/figma/sub-bread.png', sold: 284, amount: 14200 },
      { name: 'Fresh Silver Pomfret', category: 'Fish & meat', img: '/figma/rep-p-pomfret.png', sold: 96, amount: 62400 },
    ],
  },
  '1 Month': {
    sell: 6284220, profit: 388960, returns: 3420,
    items: [
      { name: 'Amul Taaza Milk 500 ml', category: 'Dairy', img: '/figma/rep-p-milk.png', sold: 6240, amount: 174720 },
      { name: 'Aashirvaad Atta 5 kg', category: 'Grocery & staples', img: '/figma/rep-p-atta.png', sold: 3820, amount: 907250 },
      { name: 'Farm Eggs · 6 pcs', category: 'Dairy', img: '/figma/prod-eggs.jpg', sold: 3110, amount: 171050 },
      { name: 'Amul Butter 100 g', category: 'Dairy', img: '/figma/sub-butter.png', sold: 2460, amount: 135300 },
      { name: 'India Gate Basmati 1 kg', category: 'Grocery & staples', img: '/figma/rep-p-rice.png', sold: 1690, amount: 253500 },
      { name: 'Fresh Paneer 200 g', category: 'Dairy', img: '/figma/sub-paneer.png', sold: 1320, amount: 118800 },
      { name: 'Brown Bread 400 g', category: 'Bakery', img: '/figma/sub-bread.png', sold: 1180, amount: 59000 },
      { name: 'Fresh Silver Pomfret', category: 'Fish & meat', img: '/figma/rep-p-pomfret.png', sold: 410, amount: 266500 },
      { name: 'Tata Sampann Toor Dal 1 kg', category: 'Grocery & staples', img: null, sold: 380, amount: 60800 },
    ],
  },
}
