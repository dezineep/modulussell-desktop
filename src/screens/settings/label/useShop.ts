import { useActiveStore } from '../../../data/activeStore'
import { useSettingsState } from '../settingsState'

/** The shop details a label can print. */
export function useShop() {
  const store = useActiveStore()
  const { storeDetails: details, address } = useSettingsState()
  return { store, details, address }
}
