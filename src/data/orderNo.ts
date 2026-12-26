// Order IDs follow one pattern everywhere: # + store code 211266 + a 5-digit running number, e.g. #21126600006.
// Mock: the next number would come from the server (POST /orders) — here it counts up from today's last bill.
import { NEW_SHOP } from './fresh'
import { hasTime } from './today'

const STORE_CODE = '211266'

export const orderNo = (seq: number) => `#${STORE_CODE}${String(seq).padStart(5, '0')}`

let last = NEW_SHOP ? 0 : 1050 // the newest bill in the Orders list (data.ts)
/** A fresh ID for a new bill (Checkout, Quick bill). */
export const nextOrderNo = () => orderNo(++last)

/** "11 Nov at 10:42 AM" — when a bill was paid. */
export const paidAt = (d: Date) =>
  `${d.getDate()} ${d.toLocaleString('en-IN', { month: 'short' })}${hasTime(d) ? ` at ${d.toLocaleString('en-US', { hour: 'numeric', minute: '2-digit' })}` : ''}`
