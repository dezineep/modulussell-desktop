/** Today at midnight: bills and expenses land on it, and every report ends on it. */
const now = new Date()
export const TODAY = new Date(now.getFullYear(), now.getMonth(), now.getDate())

/** "23 Dec", `n` days from today */
export const dayFromNow = (n = 0) => new Date(TODAY.getFullYear(), TODAY.getMonth(), TODAY.getDate() + n).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }).replace('Sept', 'Sep')
/** false for a bill written down for an earlier day: only its date is known, so no time shows */
export const hasTime = (d: Date) => +d !== new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
/** "6:15 PM" */
export const clock = (d = new Date()) => d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
/** "23 Dec, 2026", as customers' and vendors' dates are written */
export const longDay = (d = new Date()) => `${d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }).replace('Sept', 'Sep')}, ${d.getFullYear()}`
