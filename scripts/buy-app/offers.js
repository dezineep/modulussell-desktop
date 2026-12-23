// The shop's offers on a cart: free delivery, the best discount and the best gift it has reached.
import { inr, DELIVERY, OFFERS } from '@buy/data.js'

const discount = (o, sub) => Math.min(sub, o.flat ?? Math.min(o.cap ?? Infinity, Math.round(sub * o.pct / 100)))
const worth = { del: () => 0, pct: discount, gift: o => o.gift.value }

/** the offers in use at this cart total; the bill, the pop-ups and the cart bar all follow it */
export const offersOn = sub => ['del', 'pct', 'gift'].flatMap(kind => OFFERS.filter(o => sub && o.kind === kind && sub >= o.min).sort((a, b) => worth[kind](b, sub) - worth[kind](a, sub)).slice(0, 1))
export const offersBill = sub => {
  const on = offersOn(sub), of = kind => on.find(o => o.kind === kind)
  return { on, delivery: !sub || of('del') ? 0 : DELIVERY, disc: of('pct') ? discount(of('pct'), sub) : 0, gift: of('gift')?.gift }
}
export const savedBy = (o, b) => (o.kind === 'del' ? DELIVERY : o.kind === 'pct' ? b.disc : o.gift.value)
/** when nothing more can be unlocked */
export const allUnlocked = b => (b.on.length > 1 ? 'All offers unlocked' : b.on.length ? `${b.on[0].unlocked} unlocked` : 'Ready to order')
export const fromTotal = o => (o.min ? ['For cart total ', `₹ ${o.min.toLocaleString('en-IN')}`, ' and more'] : ['On every order'])
export const toGo = (o, b) => (b.sub < o.min ? ['Shop for ', inr(o.min - b.sub), ' more'] : [b.on.includes(o) ? 'Applied to your cart' : 'A better offer is applied'])
