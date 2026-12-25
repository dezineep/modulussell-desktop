// Prototype: which shop this tab shows. The sample shop, or the owner's own empty one once onboarding is finished.
// Kept for this tab only. Changing it loads the page again, so nothing from one shop is left in the other.
import type { Product } from '../screens/products/data'
import type { StoreAddress } from '../screens/settings/settingsState'
import type { StoreDraft } from '../screens/settings/StoreDetailsScreen'

/** what the owner filled in while setting up */
export type NewShop = { owner: { name: string; phone: string; email: string }; store: StoreDraft; address: StoreAddress; product: Product | null }

const SHOP = 'sell.newShop', PRACTICE = 'sell.practiceShop'
const saved = (): NewShop | null => { try { return JSON.parse(sessionStorage.getItem(SHOP) ?? 'null') } catch { return null } }
const load = () => { history.replaceState(null, '', `${location.pathname}${location.search}#/home`); location.reload() }

/** the owner's own shop is put away while they look around in the practice shop (the sample data) */
export const IN_PRACTICE = !!saved() && sessionStorage.getItem(PRACTICE) === '1'
/** null = the sample shop */
export const NEW_SHOP = IN_PRACTICE ? null : saved()
/** sample data; the owner's own shop starts without it */
export const sample = <T,>(list: T[]): T[] => (NEW_SHOP ? [] : list)

/** the owner's own shop, waiting while they look around in the sample one */
export const WAITING_SHOP = IN_PRACTICE ? saved()!.store.name : null

export const keepShop = (s: NewShop) => sessionStorage.setItem(SHOP, JSON.stringify(s))
export function openNewShop(s: NewShop) { keepShop(s); sessionStorage.removeItem(PRACTICE); load() }
/** Into the practice shop and back. False without a shop of one's own: the sample data is already showing. */
export function setPractice(on: boolean) {
  if (!saved()) return false
  if (on) sessionStorage.setItem(PRACTICE, '1'); else sessionStorage.removeItem(PRACTICE)
  load()
  return true
}
/** Onboarding skipped: the sample shop. False when it is already showing. */
export function openSampleShop() {
  if (!saved()) return false
  sessionStorage.removeItem(SHOP); sessionStorage.removeItem(PRACTICE)
  load()
  return true
}
