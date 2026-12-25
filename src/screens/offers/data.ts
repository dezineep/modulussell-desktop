// Offers: every screen that lists, edits or applies them (Offers, BUY Store, the BUY phones) reads this one list.
// Replace the samples with GET /offers.
import { fmtDate, parseDate } from '../../components/ui/DateRangeModal'
import { NEW_SHOP } from '../../data/fresh'
import { createStore } from '../../data/store'
import { TODAY } from '../../data/today'
import { PRODUCTS, byId } from '../newbill/data'

export type Kind = 'delivery' | 'percent' | 'flat' | 'item'
type Op = 'At Least' | 'At Most'
export type Unit = 'Kg' | 'Items'
/** every condition in a rule must match */
export type Rule = { cart?: { op: Op; amt: string }; dist?: { km: string }; /** `products`: only these count; none = every product */ qty?: { op: Op; n: string; unit: Unit; products?: string[] } }
export const WHERE = ['BUY website', 'Takeaway', 'Dine in'] as const
export type Where = (typeof WHERE)[number]

export type NewOffer = {
  name: string; kind: Kind
  /** any one is enough; none = every order */ rules: Rule[]
  where: Where[]
  /** "15 Jun, 2026"; an empty `till` = no end date */ start: string; till: string
  /** orders; empty = no limit */ limit: string
  /** percent */ pct: { pct: string; cap: string }
  /** flat: amount off */ flat: string
  /** item: product id → how many are free */ free: Record<string, number>
}
export type Offer = NewOffer & { id: string; on: boolean }

const SAMPLE_FREE = PRODUCTS.filter(p => p.kind !== 'weight').slice(0, 12)
/** what can be given free */
export const freeItems = () => (NEW_SHOP ? PRODUCTS.filter(p => p.kind !== 'weight') : SAMPLE_FREE)
const sum = (free: Record<string, number>) => Object.values(free).reduce((a, b) => a + b, 0)

/** "30% Discount", "3 Free Items" */
export function offerType(o: Pick<Offer, 'kind' | 'pct' | 'flat' | 'free'>) {
  const n = sum(o.free) || 1
  return o.kind === 'delivery' ? 'Free Delivery' : o.kind === 'percent' ? `${o.pct.pct}% Discount` : o.kind === 'flat' ? `₹${o.flat} Flat Discount` : `${n} Free Item${n > 1 ? 's' : ''}`
}
export const conditionsOf = (o: Offer) => o.rules.reduce((n, r) => n + Number(!!r.cart) + Number(!!r.dist) + Number(!!r.qty), 0)
/** "15 Jan" */
export const tillLabel = (o: Pick<Offer, 'till'>) => o.till.split(',')[0] || '—'

/* ── What a BUY customer gets ── */
type BuyOffer = {
  id: string; name: string; kind: 'del' | 'pct' | 'gift'
  /** the cart total it starts from; 0 = every order */ min: number
  title: string; short: string; unlocked: string; done: string
  pct?: number; cap?: number; flat?: number
  gift?: { name: string; value: number; img: string; qty: number; gives: Record<string, number> }
}
const money = (v: string) => Number(v.replace(/[^\d.]/g, '')) || 0
const inr = (n: number) => `₹${n.toLocaleString('en-IN')}`
const isOver = (o: Offer) => { const end = parseDate(o.till); return !!end && end < TODAY }

function forBuy(o: Offer): BuyOffer[] {
  // BUY unlocks offers by the cart total, so a rule on item quantity or "at most" can't be shown there
  const mins = o.rules.length ? o.rules.filter(r => !r.qty && r.cart?.op !== 'At Most').map(r => (r.cart ? money(r.cart.amt) : 0)) : [0]
  if (!mins.length) return []
  const base = { id: o.id, name: o.name, min: Math.min(...mins) }
  if (o.kind === 'delivery') return [{ ...base, kind: 'del', title: 'Unlock free delivery', short: 'Get Free delivery', unlocked: 'Free delivery', done: 'Free delivery applied' }]
  if (o.kind === 'item') {
    const items = Object.entries(o.free).flatMap(([id, n]) => (byId[id] ? [{ p: byId[id], n }] : []))
    if (!items.length) return []
    const qty = sum(o.free), name = items.length > 1 ? `${qty} free items` : `${qty > 1 ? `${qty} x ` : ''}${items[0].p.name}`
    const value = items.reduce((v, { p, n }) => v + n * money(p.price.split('–')[0]), 0)
    return [{ ...base, kind: 'gift', title: items.length > 1 ? `Get ${name}` : `Get free ${name}`, short: `Get ${items.length > 1 ? name : 'a free gift'}`, unlocked: name, done: `${name} added`, gift: { name, value, qty, gives: o.free, img: items[0].p.img } }]
  }
  const cap = o.kind === 'percent' ? money(o.pct.cap) : 0
  const off = o.kind === 'percent' ? `${o.pct.pct}% off` : `${inr(money(o.flat))} off`
  return [{ ...base, kind: 'pct', title: `Unlock ${off}`, short: `Get ${off}`, unlocked: off, done: `${off} applied${cap ? ` (up to ${inr(cap)})` : ''}`,
    ...(o.kind === 'percent' ? { pct: money(o.pct.pct), cap: cap || undefined } : { flat: money(o.flat) }) }]
}
/** the offers customers can use on BUY now, smallest cart total first */
export const buyOffersOf = (list: Offer[]) => list.filter(o => o.on && o.where.includes('BUY website') && !isOver(o)).flatMap(forBuy).sort((a, b) => a.min - b.min)

/* ── Samples ── */
const inDays = (n: number) => fmtDate(new Date(TODAY.getFullYear(), TODAY.getMonth(), TODAY.getDate() + n))
const cart = (amt: string, km?: string): Rule[] => [{ cart: { op: 'At Least', amt }, ...(km && { dist: { km } }) }]
const free = (...qty: number[]) => Object.fromEntries(qty.flatMap((n, i) => (n ? [[SAMPLE_FREE[i].id, n]] : [])))
const sample = (id: string, name: string, kind: Kind, more: Partial<Offer>): Offer =>
  ({ id, name, kind, rules: [], where: ['BUY website'], start: inDays(-14), till: inDays(23), limit: '', pct: { pct: '', cap: '' }, flat: '', free: {}, on: true, ...more })

export const offersStore = createStore<Offer[]>(NEW_SHOP ? [] : [
  sample('o1', 'Free Delivery Diwali Offer', 'delivery', { rules: cart('500', '20') }),
  sample('o2', 'Promo Discount', 'percent', { pct: { pct: '30', cap: '500' }, rules: cart('1999', '20') }),
  sample('o3', 'Dhamaka Offer', 'item', { free: free(1, 1, 1), rules: cart('4999'), till: '' }),
  sample('o4', 'Promo Discount', 'percent', { pct: { pct: '30', cap: '300' }, rules: cart('999', '5'), where: ['Takeaway'] }),
  sample('o5', 'Buy 1 Get 1', 'item', { free: free(2), where: ['Dine in'], till: inDays(48) }),
  sample('o6', 'Dussehra Special Discount', 'percent', { pct: { pct: '30', cap: '400' }, rules: cart('1499', '5'), where: ['Takeaway'] }),
  sample('o7', 'Flat Rs. 100 off', 'flat', { flat: '100', rules: cart('999', '20') }),
  sample('o8', 'Free Umbrella', 'item', { free: free(0, 1), rules: cart('2999'), till: '' }),
  sample('o9', 'Flat Rs. 100 off', 'flat', { flat: '100', rules: cart('999', '5'), where: ['Dine in'] }),
  sample('o10', 'Seasonal Sale', 'percent', { pct: { pct: '50', cap: '200' }, where: ['Takeaway'], till: inDays(99) }),
])
