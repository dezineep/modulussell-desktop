// Mock offers. Replace OFFERS with GET /offers.
export type Kind = 'delivery' | 'percent' | 'flat' | 'item'
export type Offer = { id: string; name: string; kind: Kind; type: string; till: string; conditions: number; on: boolean }

export const OFFERS: Offer[] = [
  { id: 'o1', name: 'Free Delivery Diwali Offer', kind: 'delivery', type: 'Free Delivery', till: '15 Sep', conditions: 2, on: true },
  { id: 'o2', name: 'Promo Discount', kind: 'percent', type: '30% Discount', till: '15 Sep', conditions: 2, on: true },
  { id: 'o3', name: 'Dhamaka Offer', kind: 'item', type: '3 Free Items', till: '—', conditions: 1, on: true },
  { id: 'o4', name: 'Promo Discount', kind: 'percent', type: '30% Discount', till: '15 Sep', conditions: 2, on: true },
  { id: 'o5', name: 'Buy 1 Get 1', kind: 'item', type: '2 Free Items', till: '10 Oct', conditions: 0, on: true },
  { id: 'o6', name: 'Dussehra Special Discount', kind: 'percent', type: '30% Discount', till: '15 Sep', conditions: 2, on: true },
  { id: 'o7', name: 'Flat Rs. 100 off', kind: 'flat', type: '₹100 Flat Discount', till: '15 Sep', conditions: 2, on: true },
  { id: 'o8', name: 'Free Umbrella', kind: 'item', type: '1 Free Items', till: '—', conditions: 1, on: true },
  { id: 'o9', name: 'Flat Rs. 100 off', kind: 'flat', type: '₹100 Flat Discount', till: '15 Sep', conditions: 2, on: true },
  { id: 'o10', name: 'Seasonal Sale', kind: 'percent', type: '50% Off', till: '30 Nov', conditions: 0, on: true },
]
