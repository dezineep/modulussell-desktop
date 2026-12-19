// Store types (Figma 2996:25971 "All store types"). Mock list: replace with GET /store-types.
// Each picture is /figma/stype-<slug>.png. The last group can bill in SELL but can't take online payments.
export type StoreTypeGroup = { name: string; chip: StoreTypeChip; types: string[] }
export type StoreTypeChip = 'food' | 'fashion' | 'home' | 'electronics' | 'auto' | 'health' | 'garden' | 'gifts' | 'services' | 'general' | 'restricted'

export const STORE_TYPE_GROUPS: StoreTypeGroup[] = [
  { name: "Grocery, Fresh Food & Essentials", chip: 'food', types: ["Dairy Products", "Drinking Water Supplier", "Dry Fruits & Spices", "Frozen Foods", "Fruits & Vegetables", "Grocery", "Meat & Poultry", "Non-Alcoholic Beverages", "Organic Food Store", "Packaged Snacks"] },
  { name: "Food Services, Cafes & Desserts", chip: 'food', types: ["Bakery & Breads", "Cafes & Tea Shops", "Ice Cream & Desserts", "Restaurant", "Sweets & Treats", "Tiffin & Catering"] },
  { name: "Fashion, Beauty & Personal Care", chip: 'fashion', types: ["Accessories", "Bags & Luggage", "Clothing & Apparel", "Cosmetics & Beauty", "Fabrics & Textiles", "Footwear", "Jewellery", "Laundry & Dry Cleaning", "Optical Store", "Salon & Spa", "Tailoring & Boutique"] },
  { name: "Home, Living & Interior", chip: 'home', types: ["Furniture", "Home Appliances", "Home Décor", "Home Services", "Kitchenware & Home"] },
  { name: "Hardware & Electricals", chip: 'home', types: ["Building Materials", "Electricals", "Hardware & Tools"] },
  { name: "Electronics, Mobiles & Digital Tech", chip: 'electronics', types: ["Computer & Gaming", "Electronic Appliances", "Electronics Repair", "Mobiles & Accessories"] },
  { name: "Automobile & Mobility", chip: 'auto', types: ["Auto Parts & Accessories", "Automobile", "Garage & Car Wash"] },
  { name: "Health, Fitness & Pets", chip: 'health', types: ["Baby & Mother Care", "Clinic & Diagnostics", "Gym & Fitness Centre", "Health & Wellness", "Pet Care & Vet Clinic", "Pet Food & Supplies", "Pharmacy", "Sports & Fitness"] },
  { name: "Gardening, Plants & Floral", chip: 'garden', types: ["Agri & Farm Supplies", "Flower Shop", "Gardening Supplies", "Plant Nursery"] },
  { name: "Stationery, Hobbies & Gifts", chip: 'gifts', types: ["Antique & Collectibles", "Art, Craft & DIY Supplies", "Bookstore", "Gifts & Novelties", "Handicrafts & Handloom", "Musical Instruments", "Photo Studio & Printing", "Pooja & Religious Store", "Stationery & Office", "Toys & Games"] },
  { name: "Education, Travel & Local Services", chip: 'services', types: ["Coaching & Classes", "Courier & Parcel", "Cyber Cafe & Online Services", "Events & Decoration", "Hotels & Stays", "Rentals", "Travel & Tours"] },
  { name: "General & Multi-category Stores", chip: 'general', types: ["Convenience Store", "Departmental Store", "E-commerce", "General Store", "Hypermarket", "Street Vendor", "Supermarket", "Warehouse & Storage"] },
  { name: "Not allowed with online payments", chip: 'restricted', types: ["Tobacco & Smoking", "Wine & Liquor", "Fireworks & Crackers", "Lottery & Betting", "Arms & Ammunition"] },
]

export const STORE_TYPE_CHIPS: { id: 'all' | StoreTypeChip; label: string }[] = [
  { id: 'all', label: 'All' }, { id: 'food', label: 'Food' }, { id: 'fashion', label: 'Fashion' }, { id: 'home', label: 'Home' },
  { id: 'electronics', label: 'Electronics' }, { id: 'health', label: 'Health' }, { id: 'services', label: 'Services' },
  { id: 'general', label: 'General' }, { id: 'restricted', label: 'Billing only' },
]

/** Shown first on Store details (Figma 2996:25028), before "See all". */
export const POPULAR_STORE_TYPES = ['Grocery', 'Pharmacy', 'Clothing & Apparel', 'Electronic Appliances', 'Restaurant', 'Bakery & Breads', 'Jewellery']

export const SELL_AS = ['Retailer', 'Wholesaler', 'Distributor', 'Manufacturer', 'Service provider'] as const

export const MAX_STORE_TYPES = 5
export const storeTypeImg = (name: string) => `/figma/stype-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}.png`
export const isBillingOnly = (name: string) => STORE_TYPE_GROUPS.some(g => g.chip === 'restricted' && g.types.includes(name))
