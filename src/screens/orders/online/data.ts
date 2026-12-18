// Demo data for the 06 · Orders · Online pop-ups (Figma 05b / 05d / 05e).

export type Partner = { name: string; phone: string; load: number }

/** 05d partner list (Figma 3435:59227). Load ≥ 10 shows the red "busy" pill. */
export const PARTNERS: Partner[] = [
  { name: 'Suresh Yadav', phone: '+91 98744 30112', load: 2 },
  { name: 'Yadhu MR Gowda', phone: '+91 98300 12345', load: 1 },
  { name: 'Jasmin Stokes', phone: '+91 90510 44321', load: 6 },
  { name: 'Anaya Verma', phone: '+91 98744 20981', load: 12 },
]
export const DEFAULT_PARTNER = 'Yadhu MR Gowda'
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
