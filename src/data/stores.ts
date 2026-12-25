// Mock stores the owner can switch between. Replace STORES with GET /stores.
import { NEW_SHOP } from './fresh'

export type StoreInfo = {
  id: string
  name: string
  location: string
  role: 'Owner' | 'Manager'
  hasBuy: boolean
  avatar?: string
}

export const STORES: StoreInfo[] = NEW_SHOP ? [{ id: 's1', name: NEW_SHOP.store.name, location: NEW_SHOP.address.city, role: 'Owner', hasBuy: false }] : [
  {
    id: 's1',
    name: 'Store M17 test',
    location: 'Chanditala',
    role: 'Owner',
    hasBuy: true,
    avatar: '/figma/sw-store1.png',
  },
  {
    id: 's2',
    name: 'Store M17 Salt Lake',
    location: 'Kolkata',
    role: 'Owner',
    hasBuy: false,
  },
  {
    id: 's3',
    name: 'M17 Express',
    location: 'Howrah',
    role: 'Owner',
    hasBuy: true,
    avatar: '/figma/sw-store3.png',
  },
  {
    id: 's4',
    name: 'Chantara Stores M17',
    location: 'Chanditala',
    role: 'Manager',
    hasBuy: false,
  },
]
