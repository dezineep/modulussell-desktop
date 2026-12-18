// 100 more grocery products for testing New Order, the scanner and checkout: packs, sizes (each size is a variant),
// multi-option products and loose per-kg items, spread over the category chips. No photos: placeholder tile.
import type { OptionGroup, Product, Tag } from './data'

const IMG = '/figma/nb-thumb-placeholder.svg'
const THUMB_BY_ID: Record<string, string> = {
  'vneck-linen-tee': '/figma/prod-linen-tee.svg',
  'supima-vneck': '/figma/prod-linen-tee.svg',
  'henley-tee': '/figma/prod-oversized-tee.svg',
  'resort-shirt': '/figma/prod-shirt.svg',
  'chino-trouser': '/figma/prod-jeans.svg',
  'track-jogger': '/figma/prod-shorts.svg',
  'cargo-jogger': '/figma/prod-jeans.svg',
}
type Row = [id: string, name: string, spec: string]

/**
 * spec forms:  "1 kg:165"                 one pack at ₹165
 *              "500 ml:28|1 L:54"         sizes → variants
 *              "kg:46"                    loose, ₹46 per kg
 *              "Flavour=A,B;250 g:60|500 g:110"   an extra option group × sizes
 */
const ROWS: Record<string, Row[]> = {
  'Apparel & Clothing': [
    ['vneck-linen-tee', 'Linen V-Neck T-Shirt', 'Colour=Terracotta,Ivory,Navy,Sage;Fit=Regular,Relaxed,Tapered;XS:429|S:449|M:449|L:479|XL:499'],
    ['supima-vneck', 'Supima Soft V-Neck Tee', 'Colour=White,Black,Heather Grey,Burgundy;Pack=Single,Pack of 2,Pack of 3;S:599|M:599|L:629|XL:649'],
    ['henley-tee', 'Cotton Henley Full-Sleeve Tee', 'Colour=Olive,Charcoal,Sand,Maroon;Collar=3-Button,2-Button,Piped;S:549|M:549|L:579|XL:599'],
    ['resort-shirt', 'Breezy Linen Resort Shirt', 'Colour=Off-White,Teal,Sand,Coral;Sleeve=Half Sleeve,Roll-Up;S:899|M:899|L:949|XL:999|XXL:1049'],
    ['chino-trouser', 'Stretch Slim Chino Trousers', 'Colour=Khaki,Navy,Olive,Stone;Fit=Slim,Tapered,Relaxed;28:1149|30:1199|32:1199|34:1249|36:1299'],
    ['track-jogger', 'Cotton Fleece Track Joggers', 'Colour=Black,Heather Grey,Navy,Olive;Cuff=Ribbed,Open Hem,Zip Ankle;S:749|M:749|L:799|XL:849'],
    ['cargo-jogger', 'Multi-Pocket Utility Cargo Pants', 'Colour=Olive,Khaki,Charcoal,Black;Length=Regular,Tall;28:1299|30:1299|32:1349|34:1399|36:1449'],
  ],
  'Dairy, Bread & Eggs': [
    ['mother-milk', 'Mother Dairy Toned Milk', '500 ml:27|1 L:54'], ['amul-gold', 'Amul Gold Full Cream Milk', '500 ml:33|1 L:66'],
    ['paneer', 'Amul Fresh Paneer', '200 g:90|500 g:215'], ['cheese', 'Amul Cheese Slices', '100 g:72|200 g:140'],
    ['ghee-amul', 'Amul Pure Ghee', '500 ml:315|1 L:620'], ['curd-cup', 'Mother Dairy Classic Curd', '400 g:45|1 kg:95'],
    ['bread-brown', 'Britannia Brown Bread', '400 g:50'], ['bread-white', 'Harvest Gold White Bread', '350 g:40|700 g:65'],
    ['pav', 'English Oven Pav', '200 g:30'], ['eggs', 'Farm Fresh Eggs', 'Pack=6 pcs,12 pcs,30 pcs;Brown:0|White:0'],
    ['lassi', 'Amul Masti Lassi', '200 ml:20|1 L:75'],
  ],
  'Fruits & Vegetables': [
    ['onion', 'Onion', 'kg:40'], ['potato', 'Potato', 'kg:30'], ['tomato', 'Tomato', 'kg:36'], ['ginger', 'Ginger', 'kg:120'],
    ['garlic', 'Garlic', 'kg:180'], ['banana', 'Banana Robusta', 'kg:55'], ['apple', 'Shimla Apple', 'kg:160'],
    ['green-chilli', 'Green Chilli', 'kg:80'], ['coriander', 'Coriander Bunch', '1 bunch:10'], ['lemon', 'Lemon', 'Pack=3 pcs,6 pcs;Small:0|Large:0'],
    ['carrot', 'Carrot (Ooty)', 'kg:60'],
  ],
  'Atta, Rice & Dal': [
    ['atta-pills', 'Pillsbury Chakki Atta', '5 kg:245|10 kg:475'], ['rice-sona', 'Sona Masoori Rice', '1 kg:72|5 kg:340|10 kg:660'],
    ['rice-loose', 'Gobindobhog Rice (Loose)', 'kg:110'], ['moong', 'Tata Sampann Moong Dal', '500 g:85|1 kg:160'],
    ['masoor', 'Masoor Dal (Loose)', 'kg:98'], ['chana', 'Chana Dal', '500 g:62|1 kg:118'], ['rajma', 'Rajma Chitra', '500 g:95|1 kg:182'],
    ['poha', 'Poha (Thick)', '500 g:38|1 kg:70'], ['suji', 'Rava / Sooji', '500 g:32|1 kg:60'], ['besan', 'Rajdhani Besan', '500 g:58|1 kg:110'],
  ],
  'Oil & Ghee': [
    ['mustard', 'Fortune Kachi Ghani Mustard Oil', '500 ml:92|1 L:180|5 L:870'], ['saffola', 'Saffola Gold Oil', '1 L:205|5 L:990'],
    ['groundnut', 'Dhara Groundnut Oil', '1 L:220'], ['coconut-oil', 'Parachute Coconut Oil', '200 ml:95|500 ml:220'],
    ['ghee-patanjali', 'Patanjali Cow Ghee', '500 ml:330|1 L:640'], ['vanaspati', 'Dalda Vanaspati', '1 L:165'],
  ],
  'Masala & Spices': [
    ['turmeric', 'Everest Turmeric Powder', '100 g:32|200 g:60'], ['chilli', 'MDH Deggi Mirch', '100 g:78|500 g:360'],
    ['garam', 'Everest Garam Masala', '50 g:42|100 g:80'], ['jeera', 'Cumin Seeds (Jeera)', '100 g:55|250 g:130'],
    ['salt', 'Tata Salt', '1 kg:28'], ['kitchen-king', 'MDH Kitchen King', '100 g:85'],
    ['chaat', 'Catch Chaat Masala', '100 g:62'], ['pepper', 'Black Pepper Whole', '50 g:70|100 g:135'],
  ],
  'Snacks & Biscuits': [
    ['bourbon', 'Britannia Bourbon', '₹10 pack:10|₹30 pack:30'], ['goodday', 'Britannia Good Day Cashew', '₹10 pack:10|₹40 pack:40'],
    ['marie', 'Parle Marie Gold', '250 g:35'], ['oreo', 'Cadbury Oreo', 'Flavour=Vanilla,Chocolate,Strawberry;₹10 pack:10|₹35 pack:35'],
    ['kurkure', 'Kurkure Masala Munch', '₹10 pack:10|₹20 pack:20'], ['bhujia', "Haldiram's Aloo Bhujia", '200 g:55|400 g:105|1 kg:240'],
    ['namkeen', 'Bikaji Navratan Mix', '200 g:52|400 g:99'], ['hide-seek', 'Parle Hide & Seek', '₹30 pack:30'],
    ['makhana', 'Roasted Makhana', 'Flavour=Peri Peri,Cream & Onion,Salted;60 g:99'], ['bingo', 'Bingo Mad Angles', '₹10 pack:10|₹20 pack:20'],
    ['peanuts', 'Peanuts (Loose)', 'kg:140'],
  ],
  Beverages: [
    ['red-label', 'Brooke Bond Red Label', '250 g:130|500 g:255|1 kg:500'], ['nescafe', 'Nescafé Classic', '50 g:175|100 g:340'],
    ['bru', 'Bru Instant Coffee', '50 g:140|100 g:270'], ['horlicks', 'Horlicks Classic Malt', '500 g:265|1 kg:510'],
    ['bournvita', 'Cadbury Bournvita', '500 g:230|1 kg:445'], ['coke', 'Coca-Cola', '250 ml:20|750 ml:40|2 L:95'],
    ['thumsup', 'Thums Up', '250 ml:20|750 ml:40|2 L:95'], ['frooti', 'Frooti Mango Drink', '160 ml:10|600 ml:35'],
    ['real-juice', 'Real Fruit Juice', 'Flavour=Mixed Fruit,Orange,Guava;200 ml:25|1 L:115'], ['water', 'Bisleri Water', '500 ml:10|1 L:20|5 L:70'],
  ],
  'Instant Food': [
    ['yippee', 'Sunfeast Yippee Noodles', 'Single:14|Pack of 4:56'], ['cup-noodles', 'Maggi Cup Noodles', 'Flavour=Masala,Chicken;70 g:50'],
    ['oats', 'Quaker Oats', '500 g:110|1 kg:210'], ['cornflakes', "Kellogg's Corn Flakes", '250 g:110|475 g:195'],
    ['pasta', 'Sunfeast Pasta Treat', 'Flavour=Masala,Tomato Cheese;65 g:30'], ['mtr-upma', 'MTR Rava Upma Mix', '160 g:65'],
    ['ketchup', 'Kissan Tomato Ketchup', '500 g:120|1 kg:180'], ['jam', 'Kissan Mixed Fruit Jam', '200 g:75|500 g:160'],
    ['pickle', 'Mother’s Mango Pickle', '300 g:95|500 g:150'],
  ],
  'Sweets & Chocolates': [
    ['dairy-milk', 'Cadbury Dairy Milk', '₹10:10|₹20:20|₹50:50|₹100:100'], ['kitkat', 'Nestlé KitKat', '₹10:10|₹20:20|₹50:50'],
    ['5star', 'Cadbury 5 Star', '₹10:10|₹20:20'], ['gulab-jamun', "Haldiram's Gulab Jamun", '500 g:130|1 kg:240'],
    ['kaju-katli', 'Kaju Katli (Loose)', 'kg:960'], ['ladoo', 'Besan Ladoo (Loose)', 'kg:480'], ['sandesh', 'Nolen Gur Sandesh', 'Pack=4 pcs,8 pcs;Box:0'],
  ],
  'Personal Care': [
    ['dove', 'Dove Cream Beauty Bar', '75 g:55|3 × 100 g:175'], ['lux', 'Lux Soft Touch Soap', '100 g:38|4 × 100 g:140'],
    ['colgate', 'Colgate Strong Teeth', '100 g:58|200 g:110'], ['closeup', 'Closeup Red Hot Gel', '150 g:105'],
    ['clinic', 'Clinic Plus Shampoo', '₹2 sachet:2|175 ml:125|355 ml:230'], ['dettol', 'Dettol Liquid Handwash', '200 ml:99|750 ml:250'],
    ['coconut-hair', 'Dabur Amla Hair Oil', '100 ml:60|275 ml:150'], ['razor', 'Gillette Guard Razor', '1 pc:30'],
  ],
  'Cleaning & Household': [
    ['surf', 'Surf Excel Easy Wash', '500 g:70|1 kg:135|4 kg:520'], ['ariel', 'Ariel Matic Liquid', '500 ml:130|1 L:250'],
    ['vim', 'Vim Dishwash Bar', '₹10 bar:10|300 g:35'], ['vim-gel', 'Vim Dishwash Gel', '250 ml:55|750 ml:150'],
    ['harpic', 'Harpic Power Plus', '500 ml:105|1 L:199'], ['lizol', 'Lizol Floor Cleaner', 'Fragrance=Citrus,Floral,Pine;500 ml:110|1 L:210'],
    ['good-knight', 'Good Knight Refill', '1 pc:85'], ['agarbatti', 'Cycle Agarbatti', '₹10 pack:10|₹50 pack:50'],
    ['matchbox', 'Ship Matchbox', 'Pack of 10:20'],
  ],
}

/** Category of each new product, for the New Order chips. */
export const CATALOGUE_CATEGORIES: Record<string, string[]> = Object.fromEntries(Object.entries(ROWS).map(([c, rows]) => [c, rows.map(r => r[0])]))

let n = 0
/** Stock varies by row: every 13th is out of stock, every 7th runs low. */
const stockOf = () => { n++; return n % 13 === 0 ? 0 : n % 7 === 0 ? 3 : 6 + ((n * 37) % 70) }
const stockTag = (s: number, loose = false): Tag => (s === 0 ? ['Out of stock', 'red'] : s <= 3 ? [`Only ${s} left`, 'amber'] : [`In stock: ${s}${loose ? ' kg' : ''}`, 'green'])
const range = (ps: number[]) => (Math.min(...ps) === Math.max(...ps) ? `₹${ps[0]}` : `₹${Math.min(...ps)} – ₹${Math.max(...ps)}`)

function build([id, name, spec]: Row): Product {
  const thumb = THUMB_BY_ID[id] ?? IMG
  if (spec.startsWith('kg:')) {
    const perKg = Number(spec.slice(3)); const s = stockOf()
    return { id, name, img: thumb, tags: [['Loose · per kg', 'navy'], stockTag(s, true)], price: `₹${perKg}/kg`, kind: 'weight', perKg, minG: 100, chips: ['250 g', '500 g', '1 kg', '2 kg'] }
  }
  const parts = spec.split(';')
  const sizeSpec = parts[parts.length - 1]
  const extraParts = parts.slice(0, -1)
  const sizes = sizeSpec.split('|').map(x => { const [label, p] = x.split(':'); return { label, price: Number(p), stock: stockOf() } })
  // option group(s) before sizes; when sizes have price 0, the first option group carries the price instead
  const groups: OptionGroup[] = []
  if (extraParts.length) {
    const priced = sizes.every(s => s.price === 0)
    const base = [60, 110, 260]
    if (!priced || sizes.length > 1) {
      groups.push({ name: priced ? 'Type' : 'Size', hint: priced ? undefined : 'Price per item', choices: sizes.map(s => (priced ? { label: s.label } : s)), def: 0 })
    }
    extraParts.forEach((extra, gi) => {
      const [gName, list] = extra.split('=')
      groups.push({
        name: gName,
        choices: list.split(',').map((label, i) => (priced && gi === 0 ? { label, price: base[i] ?? 300, stock: stockOf() } : { label })),
        def: 0,
      })
    })
  }
  const stock = sizes.reduce((t, s) => t + s.stock, 0)
  if (!extraParts.length && sizes.length === 1) {
    const [s] = sizes
    return { id, name, img: thumb, tags: [[s.label, 'navy'], stockTag(s.stock)], price: `₹${s.price}`, kind: 'single', unit: s.price }
  }
  const prices = groups.flatMap(g => g.choices.map(c => c.price ?? 0)).filter(Boolean)
  return {
    id, name, img: thumb, tags: [['sizes', 'navy'], stockTag(stock)], price: range(prices.length ? prices : sizes.map(s => s.price)),
    kind: 'options', subtitle: groups.length > 1 ? `Pick ${groups.map(g => g.name.toLowerCase()).join(', ')}` : 'Pick size',
    groups: groups.length ? groups : [{ name: 'Size', hint: 'Price per pack', choices: sizes, def: 0 }],
  }
}

export const CATALOGUE: Product[] = Object.values(ROWS).flat().map(build)
