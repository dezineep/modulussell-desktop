// Shared BUY Store lifecycle state across routes: 'first' -> 'review' -> 'manage'.
import { useSyncExternalStore } from 'react'

export type BuyStorePhase = 'first' | 'review' | 'manage'

export type BuyStoreProfile = {
  name: string
  link: string
  phone: string
  logo: string | null
}

type State = {
  phase: BuyStorePhase
  profile: BuyStoreProfile
}

let state: State = {
  phase: 'first',
  profile: {
    name: 'Costal Catch BLR',
    link: 'modulusbuy.com/costal-catch-blr',
    phone: '+91 - 78454 12456',
    logo: null,
  },
}

const subs = new Set<() => void>()
const emit = () => subs.forEach(f => f())

export function submitBuyStoreReview(partial: Partial<BuyStoreProfile>) {
  state = {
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

export function useBuyStoreState() {
  return useSyncExternalStore(
    f => { subs.add(f); return () => { subs.delete(f) } },
    () => state,
  )
}
