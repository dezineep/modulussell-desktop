// Switch store › Add a new store: opens the onboarding store steps, then adds the store and moves into it.
import { STORES } from '../../data/stores'
import { setActiveStoreId } from '../../data/activeStore'
import type { Route } from '../../nav'
import { newStoreSettings, type StoreAddress } from '../settings/settingsState'
import type { StoreDraft } from '../settings/StoreDetailsScreen'

// Back on the first step returns to the page it was opened from
let cameFrom: Route = 'home'
export const newStoreFrom = () => cameFrom
export function openNewStore(from: Route, go: (r: Route) => void) {
  cameFrom = from
  go('newstore')
}

/** Replace with POST /stores. */
export function createStore(d: StoreDraft, address: StoreAddress) {
  const id = `s${STORES.length + 1}`
  STORES.push({ id, name: d.name, location: address.city, role: 'Owner', hasBuy: false })
  newStoreSettings(id, { ...d, address })
  setActiveStoreId(id)
}
