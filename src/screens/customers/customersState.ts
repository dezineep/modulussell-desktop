// Reactive Customers state store for Add Customer, Notes/Details edits, Record Payment (18f), and Credit Settings (18g).
import { useMemo, useSyncExternalStore } from 'react'
import { billById, bills, type SavedBill } from '../../data/bills'
import { DEMO_NO_CREDIT } from '../../data/demo'
import { sample } from '../../data/fresh'
import { clock, hasTime, longDay } from '../../data/today'
import { parseDate } from '../../components/ui/DateRangeModal'
import type { CreditConfig } from '../../components/ui/CreditSettingsFields'
import { ownerName } from '../settings/settingsState'
import { CUSTOMERS, IMG, type Customer, type CustomerType, type DuesEntry } from './data'

/** what a customer starts with: credit off, then on with their first Pay later bill */
const NEW_CREDIT = { enabled: false, limit: 5000, settleDay: 5, whatsappReminder: true }

type State = {
  customers: Customer[]
  totalCount: number
}

let state: State = {
  customers: sample(CUSTOMERS).map(c => ({
    ...c,
    credit: c.credit ? { ...c.credit } : { ...NEW_CREDIT },
    duesLedger: c.duesLedger ? c.duesLedger.map(d => ({ ...d })) : [],
    ...(DEMO_NO_CREDIT && { credit: undefined, due: undefined, duesLedger: [] }),
  })),
  totalCount: sample(CUSTOMERS).length,
}

const listeners = new Set<() => void>()
const emit = () => listeners.forEach(fn => fn())

const digits = (phone?: string) => phone?.replace(/\D/g, '').slice(-10)
const count = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`
export const billsOf = (c: { phone: string }, list: SavedBill[]) => list.filter(b => !b.cancelled && !b.sample && digits(b.receipt.customer?.phone) === digits(c.phone))

/** the customer with this session's bills counted in */
function withBills(c: Customer, list: SavedBill[]): Customer {
  const own = billsOf(c, list)
  if (!own.length) return c
  const orders = c.orders + own.length, purchased = c.purchased + own.reduce((a, b) => a + b.amount - b.returned.amount, 0)
  const buysOn = [...new Set([...c.buysOn, ...own.map(b => (b.by.online ? 'BUY' as const : 'Offline' as const))])].sort()
  const last = new Date(Math.max(...own.map(b => +b.receipt.at), +(parseDate(c.lastOrder) ?? 0))) // a bill can be dated before their last order
  return { ...c, buysOn, orders, purchased, lastOrder: longDay(last), inactive: false, aov: c.orders ? c.aov : count(purchased / orders) }
}

export function useCustomersState(): State {
  const s = useSyncExternalStore(
    cb => {
      listeners.add(cb)
      return () => listeners.delete(cb)
    },
    () => state,
  )
  const made = bills.use()
  return useMemo(() => (made.length ? { ...s, customers: s.customers.map(c => withBills(c, made)) } : s), [s, made])
}

export type NewCustomerInput = {
  phone: string
  type: CustomerType
  name: string
  address?: string
  gst?: string
  pan?: string
  credit?: CreditConfig
}

/** The saved customer with exactly this phone number (written any way), so nobody is added twice. */
const withPhone = (list: Customer[], phone: string) => {
  const ten = digits(phone)
  return ten?.length === 10 ? list.find(c => c.phone.replace(/\D/g, '').endsWith(ten)) : undefined
}
export const useCustomerWith = (phone: string) => withPhone(useCustomersState().customers, phone)
export const customerWith = (phone: string) => withPhone(state.customers, phone)

export function addCustomer(input: NewCustomerInput): Customer {
  const cleanDigits = input.phone.replace(/\D/g, '').slice(-10)
  const formattedPhone = cleanDigits.length === 10
    ? `+91 ${cleanDigits.slice(0, 5)} ${cleanDigits.slice(5)}`
    : `+91 ${input.phone.trim()}`

  const created: Customer = {
    id: `c-${Date.now()}`,
    name: input.name.trim(),
    phone: formattedPhone,
    type: input.type,
    lastOrder: 'Just added',
    buysOn: [],
    orders: 0,
    purchased: 0,
    avatar: input.type === 'Business' ? IMG.avBiz : IMG.avA,
    address: input.address?.trim() || 'Address not added yet',
    gst: input.gst?.trim() || undefined,
    pan: input.pan?.trim() || undefined,
    credit: input.credit ? { ...input.credit } : { ...NEW_CREDIT },
    duesLedger: [],
    aov: '—',
    every: 0,
  }

  state = {
    customers: [created, ...state.customers],
    totalCount: state.totalCount + 1,
  }
  emit()
  return created
}

/** Bulk delete from the Customers list (only customers without dues are passed in). */
export function deleteCustomers(ids: string[]) {
  const gone = new Set(ids)
  state = { ...state, customers: state.customers.filter(c => !gone.has(c.id)), totalCount: state.totalCount - ids.length }
  emit()
}

function updateCustomer(id: string, fn: (c: Customer) => Customer) {
  state = {
    ...state,
    customers: state.customers.map(c => (c.id === id ? fn(c) : c)),
  }
  emit()
}

export function updateCustomerNotes(id: string, notes: string) {
  updateCustomer(id, c => ({ ...c, notes }))
}

export function updateCustomerCredit(id: string, credit: CreditConfig) {
  updateCustomer(id, c => ({ ...c, credit: { ...credit } }))
}

export function recordCustomerPayment(
  id: string,
  payload: { amount: number; method: 'Cash' | 'UPI' | 'Card'; date: string; note?: string },
) {
  const paid = Math.max(0, Math.round(payload.amount))
  if (!paid) return

  updateCustomer(id, c => {
    const prevDue = c.due?.amount ?? 0
    const nextDueAmt = Math.max(0, prevDue - paid)
    // Clone oldest-to-newest ledger order, clear oldest unpaid bills FIFO, then restore newest-first
    const chrono = [...(c.duesLedger ?? [])].reverse()
    let remaining = paid
    for (const entry of chrono) {
      if (remaining <= 0) break
      if (entry.billAmount != null && (entry.unpaidAmount ?? 0) > 0) {
        const take = Math.min(remaining, entry.unpaidAmount ?? 0)
        entry.unpaidAmount = (entry.unpaidAmount ?? 0) - take
        remaining -= take
        if (entry.unpaidAmount === 0) {
          entry.status = { label: 'Paid', tone: 'green' }
        }
      }
    }
    const updatedChrono = chrono.reverse()
    const payEntry: DuesEntry = {
      id: `pay-${Date.now()}`,
      date: payload.date.trim() || longDay(),
      time: 'Just now',
      title: 'Payment received',
      sub: `${payload.method} · ${payload.note?.trim() || `recorded by ${ownerName().split(' ')[0]}`}`,
      paidAmount: paid,
      balanceAfter: nextDueAmt,
    }
    const nextLedger = [payEntry, ...updatedChrono]

    // Recompute remaining due badge from oldest remaining unpaid bill
    const remainingUnpaid = updatedChrono.filter(e => (e.unpaidAmount ?? 0) > 0)
    const oldestUnpaid = remainingUnpaid[remainingUnpaid.length - 1]
    const nextDue = nextDueAmt > 0
      ? {
          amount: nextDueAmt,
          note: oldestUnpaid?.status?.label ?? c.due?.note ?? 'Due next cycle',
          overdue: oldestUnpaid?.status?.tone === 'red',
        }
      : undefined

    return {
      ...c,
      due: nextDue,
      duesLedger: nextLedger,
    }
  })
}

/** this bill's line in the customer's dues */
export const creditEntry = (b: SavedBill) => state.customers.find(c => digits(c.phone) === digits(b.receipt.customer?.phone ?? '-'))?.duesLedger?.find(e => e.id === b.id)
/** What is still to be paid on a bill: its Pay later part, less what was recorded or returned since */
export const owedOn = (b: SavedBill) => (b.pay.later && !b.cancelled ? creditEntry(b)?.unpaidAmount ?? Math.max(0, b.pay.later - b.returned.amount) : 0)
export const owedFor = (id: string) => { const b = billById(id); return b ? owedOn(b) : 0 }

/** A bill on credit adds to what the customer owes and turns on Sell on credit for them; editing it changes that by `diff`, cancelling it takes the rest away. */
export function creditBill(phone: string | undefined, bill: { id: string; at: Date; amount: number; sub: string }) {
  const c = state.customers.find(x => digits(x.phone) === digits(phone))
  if (!c) return
  updateCustomer(c.id, x => {
    const ledger = x.duesLedger ?? [], old = ledger.find(e => e.id === bill.id)
    const left = Math.max(0, (old?.unpaidAmount ?? 0) + bill.amount - (old?.billAmount ?? 0)), due = Math.max(0, (x.due?.amount ?? 0) + left - (old?.unpaidAmount ?? 0))
    const day = x.credit?.settleDay ?? 5, now = bill.at
    const by = new Date(now.getFullYear(), now.getMonth() + (now.getDate() >= day ? 1 : 0), day).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
    const entry: DuesEntry = {
      id: bill.id, date: longDay(bill.at), time: hasTime(bill.at) ? clock(bill.at) : '', title: `Bill ${bill.id} on credit`, sub: bill.sub,
      status: left ? { label: `Due ${by}`, tone: 'amber' } : { label: 'Paid', tone: 'green' }, billAmount: bill.amount, unpaidAmount: left, balanceAfter: due,
    }
    return {
      ...x, credit: { ...(x.credit ?? NEW_CREDIT), enabled: left > 0 || !!x.credit?.enabled }, due: due ? { ...(x.due ?? { note: `Due ${by}` }), amount: due } : undefined,
      duesLedger: !bill.amount ? ledger.filter(e => e.id !== bill.id) : old ? ledger.map(e => (e === old ? { ...entry, date: old.date, time: old.time } : e)) : [entry, ...ledger],
    }
  })
}
