// One-shot: another screen (Home graph and profit card, Expenses) asks Reports to open on a tab and period.
// Peek in render, clear in an effect (StrictMode-safe).
import { THIS_MONTH, getRange, setRange } from './ledger'
import type { DateRange } from '../../components/ui/DateRangeModal'

type ReportsTab = 'Overview' | 'Sales' | 'Products' | 'Profit' | 'Expenses'
let next: ReportsTab | null = null
let sent: DateRange | null = null // the period a link asked for
export const openReportsTab = (t: ReportsTab, range: DateRange = THIS_MONTH) => { next = t; sent = range; setRange(range) }
/** Opened from the sidebar instead: Overview, and a link's period from earlier goes back to the month (a period the user picked stays). */
export const firstReportsTab = (): ReportsTab => {
  if (next) return next
  if (sent && getRange() === sent) setRange(THIS_MONTH)
  sent = null
  return 'Overview'
}
export const clearReportsTab = () => { next = null }
