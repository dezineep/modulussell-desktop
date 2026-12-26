// Bills made on this computer (Checkout and Quick bill). Reports and Home add them to the day's figures.
import { createStore } from './store'
import type { Cart } from '../screens/newbill/data'
import type { PaidBill } from '../screens/newbill/checkout/BillPaid'

/** What was sold: one product (all its variants together) with its share of the bill and what it cost the shop. */
export type SoldLine = { id: string; name: string; img: string | null; category: string; unit: string; qty: number; amount: number; cost: number }
export type Pay = { cash: number; upi: number; card: number; /** bank transfer, cheque */ other: number; later: number }
export type SavedBill = {
  id: string; amount: number; pay: Pay; /** `online`: ordered by the customer on BUY */
  by: { name: string; role: string; online?: true }
  /** a customer who bought before, a new one, or no name on the bill */
  buyer: 'returning' | 'first' | null
  lines: SoldLine[]
  returned: { amount: number; cost: number; cart: Cart }
  cancelled?: boolean
  /** items still with the customer, and what the bill looks like when opened again */
  cart: Cart; receipt: PaidBill
}
/** POST /orders · GET /orders?from=…&to=… */
export const bills = createStore<SavedBill[]>([])
export const billById = (id: string) => bills.get().find(b => b.id === id)
