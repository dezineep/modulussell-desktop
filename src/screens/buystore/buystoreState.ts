// Shared BUY Store lifecycle state across routes: 'first' -> 'review' -> 'manage'.
import { useSyncExternalStore } from 'react'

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
  profile: BuyStoreProfile
  acceptingOrders: boolean
}

let state: State = {
  phase: 'first',
  profile: {
    name: 'Costal Catch BLR',
    link: 'modulusbuy.com/costal-catch-blr',
    phone: '+91 78454 12456',
    logo: null,
    banner: null,
  },
  acceptingOrders: false,
}

const subs = new Set<() => void>()
const emit = () => subs.forEach(f => f())

export function submitBuyStoreReview(partial: Partial<BuyStoreProfile>) {
  state = {
    ...state,
    phase: 'review',
    profile: {
      ...state.profile,
      ...partial,
      name: partial.name?.trim() || state.profile.name,
      link: partial.link?.trim() || state.profile.link,
      phone: partial.phone?.trim() || state.profile.phone,
    },
  }
  emit()
}

export function openBuyStoreManage() {
  state = { ...state, phase: 'manage' }
  emit()
}

export function updateBuyStoreProfile(partial: Partial<BuyStoreProfile>) {
  state = { ...state, profile: { ...state.profile, ...partial } }
  emit()
}

export function setAcceptingOrders(acceptingOrders: boolean) {
  state = { ...state, acceptingOrders }
  emit()
}

export function useBuyStoreState() {
  return useSyncExternalStore(
    f => { subs.add(f); return () => { subs.delete(f) } },
    () => state,
  )
}
