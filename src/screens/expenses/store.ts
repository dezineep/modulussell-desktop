// Every expense, shared by Expenses, Home, Reports, Products and Vendors (purchase orders). GET /expenses
import { createStore } from '../../data/store'
import { TODAY } from '../../data/today'
import { parseDate } from '../../components/ui/DateRangeModal'
import { SAMPLE_EXPENSES } from '../reports/sample'
import { ICON_BY_CAT, IMG, type Expense } from './data'

export const expenses = createStore<Expense[]>(SAMPLE_EXPENSES)

/** The day an expense was paid: "Today", "Yesterday", "20 Nov" or "20 Nov 2026". */
export const expenseDay = (e: Expense): Date => {
  if (e.date === 'Yesterday') return new Date(TODAY.getFullYear(), TODAY.getMonth(), TODAY.getDate() - 1)
  const d = parseDate(e.date)
  // no year typed: a date still to come is last year's (in January, "28 Dec")
  if (d && !/\d{4}/.test(e.date) && +d - +TODAY > 31 * 864e5) d.setFullYear(d.getFullYear() - 1)
  return d ?? TODAY
}

/** Saves a filled-in expense form and returns the row. */
export function addExpense(d: Omit<Expense, 'id' | 'icon'>): Expense {
  const e = { ...d, id: 'n' + Date.now(), icon: ICON_BY_CAT[d.cat] ?? IMG.package1 }
  expenses.set(l => [e, ...l])
  return e
}
