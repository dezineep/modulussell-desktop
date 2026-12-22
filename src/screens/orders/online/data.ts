// Demo data for the 06 · Orders · Online pop-ups (Figma 05b / 05d / 05e).
import { useSettingsState } from '../../settings/settingsState'

export type Partner = { name: string; phone: string; load: number }

/** Deliveries each partner has right now, by team id. Mock: replace with GET /deliveries/load. Load ≥ 10 shows the red "busy" pill. */
const LOAD: Record<string, number> = { m11: 2, m12: 1, m13: 6, m14: 12, m15: 3 }

/** 05d partner list (Figma 3435:59227): the delivery partners in Settings → Team, live. */
export function usePartners(): Partner[] {
  const { members } = useSettingsState()
  return members.filter(m => m.active && m.role === 'Delivery Partner').map(m => ({ name: m.name, phone: m.phone, load: LOAD[m.id] ?? 0 }))
}
export const BUSY_LOAD = 10

/** Extra per-order demo details shown in 05e rows (slot tag + delivery area), keyed by order id without '#'. */
export const ORDER_EXTRA: Record<string, { tag: string; area: string }> = {
  '2026-792': { tag: 'F67', area: 'Tavarekere, BTM Layout' },
  '2026-071': { tag: 'F67', area: 'Jayanagar 4th Block' },
}

/** Order ids are shown with a leading '#'. */
export const hashId = (id: string) => (id.startsWith('#') ? id : `#${id}`)
export const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

/** "4:12 PM" */
export const clock = (d = new Date()) => d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
