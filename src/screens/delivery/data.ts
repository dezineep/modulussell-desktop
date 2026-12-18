// Typed data for 11 · Delivery settings (3159:30832), 11a · Empty (5517:126123),
// 12b · Choose zone type (5520:117970), 12a/12 · Add zone (5518:55882 / 3199:32870), and 12c · Radius (5521:56280).
import { useEffect, useState } from 'react'

export type ZoneType = 'Radius' | 'PIN Code' | 'State or UT' | 'All India'

export type FeeTier = {
  id: string
  amount: string
  range: string
  base?: boolean
}

export type DeliveryZone = {
  id: string
  name: string
  deliveryMode: 'Own Delivery' | 'External Delivery'
  zoneType: ZoneType
  radiusKm?: number
  chargeText: string
  active: boolean
  areas: string[]
  tiers: FeeTier[]
  minOrder: string
  maxCod?: string
}

// First time: no delivery zones added yet (Figma 5517:126123)
export const INITIAL_ZONES: DeliveryZone[] = []

let zoneStore: DeliveryZone[] = INITIAL_ZONES
const zoneListeners = new Set<() => void>()

export function getDeliveryZones(): DeliveryZone[] {
  return zoneStore
}

export function setDeliveryZones(updater: DeliveryZone[] | ((prev: DeliveryZone[]) => DeliveryZone[])) {
  zoneStore = typeof updater === 'function' ? updater(zoneStore) : updater
  zoneListeners.forEach(fn => fn())
}

export function useDeliveryZones(): DeliveryZone[] {
  const [, setTick] = useState(0)
  useEffect(() => {
    const fn = () => setTick(t => t + 1)
    zoneListeners.add(fn)
    return () => {
      zoneListeners.delete(fn)
    }
  }, [])
  return zoneStore
}

export const ADD_ZONE_PRESET = {
  name: 'Koramangala',
  zoneType: 'State or UT' as ZoneType,
  areas: ['Karnataka', 'Maharashtra', 'Tamilnadu', 'West Bengal'],
  tiers: [
    { id: 'f1', amount: '25', range: '0–15 Km', base: true },
    { id: 'f2', amount: '20', range: '15–40 Km' },
    { id: 'f3', amount: '30', range: '40–100 Km' },
  ] as FeeTier[],
  minOrder: '100',
  maxCod: '2,000',
}

export const STATE_SUGGESTIONS = [
  'Karnataka',
  'Maharashtra',
  'Tamilnadu',
  'West Bengal',
  'Kerala',
  'Telangana',
  'Andhra Pradesh',
  'Gujarat',
  'Rajasthan',
  'Delhi',
]

export const PIN_SUGGESTIONS = ['560034', '560068', '560095', '560029', '560076']

export const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const
export type Weekday = (typeof WEEKDAYS)[number]

export function summarizeCharge(tiers: FeeTier[], zoneType?: ZoneType): string {
  const valid = tiers.filter(t => Number(t.amount) > 0 || t.amount.trim() !== '')
  if (zoneType === 'State or UT' || zoneType === 'All India') {
    if (valid.length === 0) return 'Partner rates · set by delivery partner'
  }
  const base = valid.find(t => t.base) ?? valid[0]
  const next = valid.find(t => t !== base)
  if (!base) return 'Partner rates · set by delivery partner'
  const baseStr = `₹${base.amount || '0'} base (${base.range.replace(/-/g, '–').toLowerCase()})`
  if (!next) return baseStr
  return `${baseStr} + ₹${next.amount || '0'}/km after`
}
