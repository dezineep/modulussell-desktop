// The store in use, shared by the sidebar, Switch store and every screen that names the store.
import { useEffect, useState } from 'react'
import { switchStoreSettings } from '../screens/settings/settingsState'
import { STORES, type StoreInfo } from './stores'

let currentStoreId = 's1'
const storeListeners = new Set<() => void>()

export const activeStoreId = () => currentStoreId
/** outside a component; returns the unsubscribe */
export const onStoreChange = (f: () => void) => { storeListeners.add(f); return () => { storeListeners.delete(f) } }

export function getActiveStore(): StoreInfo {
  return STORES.find(s => s.id === currentStoreId) ?? STORES[0]
}

export function setActiveStoreId(id: string) {
  switchStoreSettings(currentStoreId, id)
  currentStoreId = id
  storeListeners.forEach(fn => fn())
}

export function useActiveStore(): StoreInfo {
  const [, setTick] = useState(0)
  useEffect(() => {
    const fn = () => setTick(t => t + 1)
    storeListeners.add(fn)
    return () => {
      storeListeners.delete(fn)
    }
  }, [])
  return getActiveStore()
}
