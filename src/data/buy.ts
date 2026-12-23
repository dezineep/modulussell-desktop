// What a BUY store charges and accepts. The BUY Store page and the BUY app in the phones (scripts/buy-app) read it here.

/** ₹, until the shop adds a delivery zone */
export const BUY_DELIVERY_FEE = 49
/** percent */
export const BUY_GST = 5

/** every store takes these through Razorpay */
export const UPI_APPS = [
  { name: 'Google Pay', colour: '#4285f4' },
  { name: 'PhonePe', colour: '#5f259f' },
  { name: 'Paytm', colour: '#00a5dc' },
  { name: 'BHIM', colour: '#f47920' },
]
export const PAY_WAYS = [
  { id: 'card', label: 'Debit or credit card', icon: '/figma/st-ea4644982fe3556a.svg' },
  { id: 'bank', label: 'Net banking', icon: '/figma/7d7d2735-827d-456c-b0c6-2f5619498fb3.svg' },
  { id: 'wallet', label: 'Wallets', icon: '/figma/a8192740-4545-433a-a81a-a14fc27f6fda.svg' },
  { id: 'later', label: 'Pay later', icon: '/figma/71fe13fa-f118-465d-9227-be1c4b6b9df6.svg' },
]

/** shown until a store has its own logo */
export const STORE_LOGO = '/figma/ae69f8c2-f7cc-4823-8370-f961cef76545.png'

/** the store on the first-time page: clothes from the BUY app's samples, at the owner's own address, days and offers */
export const SAMPLE_STORE = { name: 'Modulus Clothings', slug: 'modulus-clothings', category: 'Clothing Store', about: 'Everyday wear, festive ethnic and sharp formals for the whole family. Fresh styles every week. Honest prices. Easy returns.' }

/** the preview phones shop as one of these, picked at random */
export const SAMPLE_SHOPPERS = [
  { user: { name: 'Ananya Rao', phone: '98765 43210' }, addr: { street: 'Flat 23, Mokshith Residency', road: '4th Cross, 6th Main', area: 'HSR Layout', city: 'Bengaluru', pin: '560102' } },
  { user: { name: 'Rahul Verma', phone: '98765 43211' }, addr: { street: '12, Lakshmi Nilaya', road: 'Near Ganesha Temple, 2nd Stage', area: 'BTM Layout', city: 'Bengaluru', pin: '560076' } },
  { user: { name: 'Priya Nair', phone: '98765 43212' }, addr: { street: 'No. 8, Sunrise Apartments', road: '80 Feet Road', area: 'Koramangala', city: 'Bengaluru', pin: '560034' } },
  { user: { name: 'Arjun Shetty', phone: '98765 43213' }, addr: { street: '45, Green View', road: '100 Feet Road', area: 'Indiranagar', city: 'Bengaluru', pin: '560038' } },
  { user: { name: 'Meera Iyer', phone: '98765 43214' }, addr: { street: '3rd Floor, Shanti Homes', road: '9th Block Main Road', area: 'Jayanagar', city: 'Bengaluru', pin: '560069' } },
]
