// The search of the Orders page: order / bill ID, address with PIN code, customer name, phone number.
import type { OnlineOrder, Order } from './data'

/** "#2026-092 • F67" and "2026092" find each other */
const bare = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '')

const digitsOf = (s: string) => s.replace(/\D/g, '')

export function searchOrders<T extends Order | OnlineOrder>(list: T[], query: string): T[] {
  const text = query.trim().toLowerCase()
  if (!text) return list
  const id = bare(text)
  // a phone number or PIN code, with or without spaces; fewer digits are part of an ID
  const number = digitsOf(text).length >= 5 && /^[\d\s+-]+$/.test(text) ? digitsOf(text) : ''
  return list.filter(o =>
    (!!id && bare(o.id).includes(id)) || o.customer.toLowerCase().includes(text)
    || ('address' in o && (o.address.toLowerCase().includes(text)
      || (!!number && (digitsOf(o.phone).includes(number) || digitsOf(o.address).includes(number))))))
}
