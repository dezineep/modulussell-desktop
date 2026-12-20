// One-shot: another screen (Home profit card) asks Reports to open on a tab. Peek in render, clear in an effect (StrictMode-safe).
type ReportsTab = 'Overview' | 'Sales' | 'Products' | 'Profit' | 'Expenses'
let next: ReportsTab | null = null
export const openReportsTab = (t: ReportsTab) => { next = t }
export const peekReportsTab = () => next
export const clearReportsTab = () => { next = null }
