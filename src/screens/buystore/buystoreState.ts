// Shared BUY Store lifecycle state across routes: 'first' -> 'review' -> 'manage'.
import { useSyncExternalStore } from 'react'
import { activeStoreId, getActiveStore, onStoreChange } from '../../data/activeStore'
import { NEW_SHOP } from '../../data/fresh'
import { shareLink } from '../../components/ui/shareLink'
import { useSettingsState } from '../settings/settingsState'

type BuyStorePhase = 'first' | 'review' | 'manage'

type BuyStoreProfile = {
  name: string
  link: string
  phone: string
  logo: string | null
  banner: string | null
}

type State = {
  phase: BuyStorePhase
  /** off = the shop paused its store: the link is offline */
  live: boolean
  profile: BuyStoreProfile
  acceptingOrders: boolean
  /** customers may pay in cash when the order arrives */
  cod: boolean
}

/** "Maa Tara Stores" → "maa-tara-stores" */
export const slugify = (s: string) => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')

/** Each store has its own; one that already sells on BUY starts set up, open and taking orders */
const states = new Map<string, State>()
function current(): State {
  const id = activeStoreId(), kept = states.get(id)
  if (kept) return kept
  const { name, hasBuy } = getActiveStore(), shown = NEW_SHOP || !hasBuy ? name : 'Costal Catch BLR'
  const fresh: State = {
    phase: hasBuy ? 'manage' : 'first', live: true, acceptingOrders: hasBuy, cod: true,
    profile: { name: shown, link: `modulusbuy.com/${slugify(shown)}`, phone: NEW_SHOP?.owner.phone ?? '+91 78454 12456', logo: null, banner: null },
  }
  states.set(id, fresh)
  return fresh
}

const subs = new Set<() => void>()
const save = (change: Partial<State>) => { states.set(activeStoreId(), { ...current(), ...change }); subs.forEach(f => f()) }

export function submitBuyStoreReview(partial: Partial<BuyStoreProfile>) {
  const { profile } = current()
  save({
    phase: 'review',
    profile: {
      ...profile, ...partial,
      name: partial.name?.trim() || profile.name, link: partial.link?.trim() || profile.link, phone: partial.phone?.trim() || profile.phone,
    },
  })
}
export const openBuyStoreManage = () => save({ phase: 'manage', acceptingOrders: true })
export const updateBuyStoreProfile = (partial: Partial<BuyStoreProfile>) => save({ profile: { ...current().profile, ...partial } })
export const setStoreLive = (live: boolean) => save({ live })
export const setCod = (cod: boolean) => save({ cod })
export const setAcceptingOrders = (acceptingOrders: boolean) => save({ acceptingOrders })

/** The system share sheet with the store's link; 'copied' where the computer has none. */
export const shareStore = () => {
  const { name, link } = current().profile
  return shareLink(name, `https://${link}`, `Order from ${name} on BUY`)
}

export function useBuyStoreState() {
  return useSyncExternalStore(
    f => { subs.add(f); const off = onStoreChange(f); return () => { subs.delete(f); off() } },
    current,
  )
}

/** Cash on delivery is on. Without Razorpay it always is: customers would have no way to pay. */
export function useCod() {
  const { cod } = useBuyStoreState(), { razorpay } = useSettingsState().storeDetails
  return cod || !razorpay
}
