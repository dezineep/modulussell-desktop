// One-shot: another screen (Home profit card) asks Reports to open on a tab. Peek in render, clear in an effect (StrictMode-safe).
export type ReportsTab = 'Overview' | 'Sales' | 'Products' | 'Profit'
let next: ReportsTab | null = null
export const openReportsTab = (t: ReportsTab) => { next = t }
export const peekReportsTab = () => next
export const clearReportsTab = () => { next = null }
