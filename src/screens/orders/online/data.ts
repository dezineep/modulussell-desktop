// Demo data for the 06 · Orders · Online pop-ups (Figma 05b / 05d / 05e).
import { useSettingsState } from '../../settings/settingsState'
import type { Assigned, OnlineOrder } from '../data'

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

/** `min` minutes after "1:50 PM" */
const later = (time: string, min: number) => {
  const [h, m, pm] = time.match(/(\d+):(\d+)\s*(AM|PM)/)?.slice(1) ?? ['12', '0', 'PM']
  return clock(new Date(2026, 0, 1, (+h % 12) + (pm === 'PM' ? 12 : 0), +m + min))
}
/** Sample times: minutes after the order until it is placed · packed · dispatched · delivered, and given to a partner. */
const TAKES = [0, 15, 25, 45], ASSIGNED = 10
/** Row status ↔ details stepper index (Order placed · Packed · Dispatched · Delivered). */
export const STATUS_AT = ['Awaiting', 'Packed', 'On the way', 'Delivered'] as const
/** a cancelled order was packed when it was called off */
export const stepOf = (o: OnlineOrder) => (o.status === 'Cancelled' ? 1 : STATUS_AT.indexOf(o.status))
/** when the order got to the step it is at */
export const stepTime = (o: OnlineOrder) => o.stepAt ?? later(o.time, TAKES[stepOf(o)])
/** the order's delivery partner; a new order has none yet */
export const partnerOf = (o: OnlineOrder, partners: Partner[]): Assigned | undefined =>
  o.partner ?? (o.status === 'Awaiting' || o.stepAt || !partners[0] ? undefined : { name: partners[0].name, phone: partners[0].phone, at: later(o.time, ASSIGNED) })
