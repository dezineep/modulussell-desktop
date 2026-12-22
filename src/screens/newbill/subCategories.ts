// Sub-categories of each New Order category, for the side rail (names and pictures: Figma 2413:16107).
// Each entry is [sub-category, "product ids"]. Products added later join by their own category leaf.
import { CATEGORIES } from './data'

type Sub = [name: string, ids: string]
const SUBS: Record<string, Sub[]> = {
  'Apparel & Clothing': [
    ['T-Shirts', 'tshirt-classic tshirt-oversized tshirt-active vneck-linen-tee supima-vneck henley-tee'], ['Polo T-Shirts', 'tshirt-polo'],
    ['Shirts', 'shirt-oxford resort-shirt'], ['Hoodies', 'sweatshirt-crew hoodie-zip'], ['Jackets', 'jacket-bomber'], ['Jeans', 'jeans-stretch'],
    ['Trousers & Pants', 'chino-trouser cargo-jogger'], ['Track Pants', 'track-jogger'], ['Shorts', 'shorts-chino'], ["Men's Kurtas", 'kurta-cotton'],
  ],
  'Dairy, Bread & Eggs': [
    ['Milk', 'milk mother-milk amul-gold'], ['Curd & Yogurt', 'dahi curd-cup p18'], ['Paneer & Tofu', 'paneer p17'], ['Cheese', 'cheese p16 p4'],
    ['Butter & Spreads', 'butter p15'], ['Eggs', 'eggs p6'], ['Bread & Pav', 'bread-brown bread-white pav'], ['Ghee', 'ghee-amul'], ['Flavoured Milk & Lassi', 'lassi'],
  ],
  'Fruits & Vegetables': [
    ['Fresh Fruits', 'banana apple lemon'], ['Fresh Vegetables', 'carrot'], ['Onions, Potatoes & Tomatoes', 'onion potato tomato'],
    ['Ginger, Garlic & Chillies', 'ginger garlic green-chilli'], ['Fresh Herbs', 'coriander'], ['Sea Fish', 'pomfret'],
  ],
  'Atta, Rice & Dal': [
    ['Atta & Flours', 'atta atta-pills'], ['Rice & Rice Products', 'rice rice-sona rice-loose'], ['Dal & Pulses', 'dal moong masoor chana rajma'],
    ['Besan, Sooji & Maida', 'besan suji'], ['Poha & Millets', 'poha'], ['Salt, Sugar & Jaggery', 'sugar'],
  ],
  'Oil & Ghee': [['Cooking Oils', 'oil mustard saffola groundnut coconut-oil vanaspati'], ['Ghee', 'ghee-patanjali']],
  'Masala & Spices': [['Powdered Spices & Masalas', 'turmeric chilli garam kitchen-king chaat'], ['Whole Spices', 'jeera pepper'], ['Salt, Sugar & Jaggery', 'salt']],
  'Snacks & Biscuits': [
    ['Biscuits & Cookies', 'parle bourbon goodday marie oreo hide-seek'], ['Chips & Crisps', 'lays kurkure bingo'],
    ['Namkeen & Bhujia', 'bhujia namkeen peanuts'], ['Healthy Snacks', 'makhana'],
  ],
  Beverages: [
    ['Tea', 'tea red-label'], ['Coffee', 'nescafe bru'], ['Health Drinks', 'horlicks bournvita'], ['Soft Drinks', 'coke thumsup'],
    ['Fruit Juices', 'frooti real-juice'], ['Packaged Water', 'water'],
  ],
  'Instant Food': [
    ['Noodles & Pasta', 'maggi yippee cup-noodles pasta'], ['Instant Mixes', 'mtr-upma'], ['Oats & Muesli', 'oats'], ['Breakfast Cereals', 'cornflakes'],
    ['Ketchup & Sauces', 'ketchup'], ['Jams & Spreads', 'jam'], ['Pickles & Chutneys', 'pickle'], ['Sea Fish', 'p11'],
  ],
  'Sweets & Chocolates': [['Chocolates', 'choc dairy-milk kitkat 5star p20'], ['Indian Sweets', 'soan gulab-jamun kaju-katli ladoo r27 r28'], ['Bengali Sweets', 'rasgulla sandesh']],
  'Personal Care': [
    ['Soaps & Body Wash', 'dove lux'], ['Toothpaste', 'colgate closeup'], ['Shampoo & Conditioner', 'clinic'], ['Hand Wash & Sanitisers', 'dettol'],
    ['Hair Oil & Serum', 'coconut-hair'], ['Shaving Essentials', 'razor'],
  ],
  'Cleaning & Household': [
    ['Laundry', 'surf ariel'], ['Dishwash', 'vim vim-gel'], ['Toilet & Floor Cleaners', 'harpic lizol'], ['Mosquito Repellent', 'good-knight'],
    ['Agarbatti & Dhoop', 'agarbatti'], ['Lighters & Matches', 'matchbox'],
  ],
  'Dry Fruits & Spices': [
    ['Dry Fruits & Nuts', 'p19'], ['Dry Fruit Boxes', 'p25'], ['Dal & Pulses', 'p13 p5'], ['Rice & Rice Products', 'p23'], ['Atta & Flours', 'p21'],
    ['Poha & Millets', 'p3'], ['Whole Spices', 'p10'], ['Salt, Sugar & Jaggery', 'p2'],
  ],
  'Frozen Foods': [['Sea Fish', 'p7']],
  Others: [['T-Shirts', 'p9'], ['Ghee', 'p12']],
  'Dairy Products': [['Milk', 'p22'], ['Kulfi', 'p24'], ['Bread & Pav', 'p14'], ['Plant Based Drinks', 'p8']],
  Restaurant: [
    ['Dosa', 'r1 r2 r3'], ['Idli & Vada', 'r4 r5 r6 r7 r23'], ['Breakfast', 'r8 r9 r10 r11 r12'], ['Biryani & Rice', 'r13 r14 r15 r16 r19'],
    ['Meals', 'r17 r18'], ['Manchurian & Chilli', 'r20'], ['Chaat', 'r21 r22'], ['Tea & Coffee', 'r24 r25 r26'],
  ],
}

// pictures the app already had
const IMG: Record<string, string> = {
  'Curd & Yogurt': '/figma/sub-curd.png', 'Paneer & Tofu': '/figma/sub-paneer.png', Cheese: '/figma/sub-cheese.png',
  'Butter & Spreads': '/figma/sub-butter.png', Eggs: '/figma/sub-eggs.png', 'Bread & Pav': '/figma/sub-bread.png',
}
const imgOf = (name: string) => IMG[name] ?? `/figma/sub/${name.toLowerCase().replace(/'/g, '').replace(/[^a-z0-9]+/g, '-')}.png`

/** The category's own picture, shown on All (as on mobile). */
const CATEGORY_IMG: Record<string, string> = {
  'Apparel & Clothing': imgOf('Shirts'), 'Dairy, Bread & Eggs': imgOf('Milk'), 'Fruits & Vegetables': imgOf('Fresh Vegetables'), 'Atta, Rice & Dal': imgOf('Atta & Flours'),
  'Oil & Ghee': imgOf('Cooking Oils'), 'Masala & Spices': imgOf('Whole Spices'), 'Snacks & Biscuits': imgOf('Chips & Crisps'), Beverages: imgOf('Soft Drinks'),
  'Instant Food': imgOf('Noodles & Pasta'), 'Sweets & Chocolates': imgOf('Chocolates'), 'Personal Care': imgOf('Soaps & Body Wash'), 'Cleaning & Household': '/figma/sub/category-cleaning.png',
  'Frozen Foods': imgOf('Sea Fish'), 'Dry Fruits & Spices': imgOf('Dry Fruits & Nuts'), 'Dairy Products': imgOf('Flavoured Milk & Lassi'), Restaurant: '/figma/sub/category-restaurant.png',
}
export const categoryImg = (category: string) => CATEGORY_IMG[category] ?? CATEGORY_IMG['Fruits & Vegetables']

/** Category leaf of items that came from Products, filled by the sync. */
export const LEAF: Record<string, string> = {}

export type SubCategory = { name: string; img: string; ids: string[] }

/** Sub-categories of one category that have products right now. */
function ofCategory(category: string): SubCategory[] {
  const here = CATEGORIES[category]
  const defs = (SUBS[category] ?? []).map(([name, ids]) => ({ name, ids: ids.split(' ') }))
  const listed = new Set(defs.flatMap(d => d.ids))
  return defs
    .map(d => ({ name: d.name, img: imgOf(d.name), ids: here.filter(id => d.ids.includes(id) || (!listed.has(id) && LEAF[id] === d.name)) }))
    .filter(s => s.ids.length)
}

/** Sub-categories to show for a category chip. All shows every one, with same-named ones (Ghee, Milk…) joined. */
export function subCategories(category: string): SubCategory[] {
  if (CATEGORIES[category]) return ofCategory(category)
  const all = new Map<string, SubCategory>()
  for (const s of Object.keys(CATEGORIES).flatMap(ofCategory)) {
    const same = all.get(s.name)
    all.set(s.name, same ? { ...same, ids: [...same.ids, ...s.ids] } : s)
  }
  return [...all.values()]
}
