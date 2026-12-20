// Reactive Customers state store for Add Customer, Notes/Details edits, Record Payment (18f), and Credit Settings (18g).
import { useSyncExternalStore } from 'react'
import type { CreditConfig } from '../../components/ui/CreditSettingsFields'
import { CUSTOMERS, IMG, TOTAL_CUSTOMERS, type Customer, type CustomerType, type DuesEntry } from './data'

type State = {
  customers: Customer[]
  totalCount: number
}

let state: State = {
  customers: CUSTOMERS.map(c => ({
    ...c,
    credit: c.credit ? { ...c.credit } : { enabled: false, limit: 5000, settleDay: 5, whatsappReminder: true },
    duesLedger: c.duesLedger ? c.duesLedger.map(d => ({ ...d })) : [],
  })),
  totalCount: TOTAL_CUSTOMERS,
}

const listeners = new Set<() => void>()
const emit = () => listeners.forEach(fn => fn())

export function useCustomersState(): State {
  return useSyncExternalStore(
    cb => {
      listeners.add(cb)
      return () => listeners.delete(cb)
    },
    () => state,
  )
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
    orders: 0,
    purchased: 0,
    avatar: input.type === 'Business' ? IMG.avBiz : IMG.avA,
    address: input.address?.trim() || 'Address not added yet',
    gst: input.gst?.trim() || undefined,
    pan: input.pan?.trim() || undefined,
    credit: input.credit ? { ...input.credit } : { enabled: false, limit: 5000, settleDay: 5, whatsappReminder: true },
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

export function updateCustomer(id: string, fn: (c: Customer) => Customer) {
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
      date: payload.date.trim() || '17 Dec, 2026',
      time: 'Just now',
      title: 'Payment received',
      sub: `${payload.method} · ${payload.note?.trim() || 'recorded by Souradeep'}`,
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
